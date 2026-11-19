import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ClipboardList, Search, Loader2, RefreshCw, UserCheck, Zap,
} from 'lucide-react';
import apiClient from '@/services/apiClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

interface ClinicRecord {
  id: string;
  patient_name: string;
  patient_email: string;
  condition: string;
  severity: string;
  status: string;
  opening_score: number | null;
  latest_score: number | null;
  clinician_name: string | null;
  notes: string;
  created_at: string | null;
}

interface Clinician {
  id: string;
  user_full_name: string;
  user_email: string;
  specialization: string;
  is_verified: boolean;
  onboarded: boolean;
  user_is_active: boolean;
}

const unwrap = (res: any): any => res?.data?.data ?? res?.data ?? null;

const CONDITION_LABELS: Record<string, string> = {
  pcos: 'PCOS',
  maternal: 'Maternal',
  cardiovascular: 'Cardiovascular',
  mens_endocrine: "Men's Endocrine",
  mens_reproductive: "Men's Reproductive",
  mental_health: 'Mental Health',
};

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'new', label: 'New' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'action_taken', label: 'Action Taken' },
  { value: 'escalated', label: 'Escalated' },
  { value: 'discharged', label: 'Discharged' },
];

const STATUS_STYLES: Record<string, string> = {
  new: 'bg-blue-100 text-blue-700',
  under_review: 'bg-amber-100 text-amber-700',
  action_taken: 'bg-green-100 text-green-700',
  escalated: 'bg-red-100 text-red-700',
  discharged: 'bg-gray-100 text-gray-600',
};

const SEVERITY_STYLES: Record<string, string> = {
  low: 'bg-green-100 text-green-700',
  moderate: 'bg-yellow-100 text-yellow-700',
  high: 'bg-orange-100 text-orange-700',
  severe: 'bg-red-100 text-red-700',
};

const ClinicRecordsScreen = () => {
  const { toast } = useToast();
  const [records, setRecords] = useState<ClinicRecord[]>([]);
  const [clinicians, setClinicians] = useState<Clinician[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [assigningId, setAssigningId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [recRes, clinRes] = await Promise.allSettled([
      apiClient.get('/centers/clinic/records/'),
      apiClient.get('/centers/clinic/clinicians/'),
    ]);
    if (recRes.status === 'fulfilled') {
      const d = unwrap(recRes.value);
      setRecords(Array.isArray(d) ? d : []);
    }
    if (clinRes.status === 'fulfilled') {
      const d = unwrap(clinRes.value);
      const arr: Clinician[] = Array.isArray(d) ? d : d ? [d] : [];
      setClinicians(arr.filter(c => c.is_verified && c.user_is_active !== false));
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter(r => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (r.patient_name || '').toLowerCase().includes(q)
        || (r.patient_email || '').toLowerCase().includes(q)
        || (r.clinician_name || '').toLowerCase().includes(q);
    });
  }, [records, search, statusFilter]);

  const assign = async (recordId: string, clinicianId: string | null) => {
    setAssigningId(recordId);
    try {
      await apiClient.post(`/centers/clinic/records/${recordId}/assign/`,
        clinicianId ? { clinician_id: clinicianId } : {});
      toast({ title: clinicianId ? 'Clinician assigned' : 'Clinician auto-assigned' });
      await load();
    } catch (err: any) {
      toast({
        title: err?.response?.data?.message || 'Assignment failed',
        variant: 'destructive',
      });
    } finally {
      setAssigningId(null);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Patient Records</h1>
          <p className="text-gray-500">Review records and assign clinicians</p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search patient, email, or clinician..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <ClipboardList className="h-10 w-10 mx-auto mb-3 text-gray-300" />
            <p>No patient records found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-100 bg-gray-50">
                  <th className="px-5 py-3 font-medium">Patient</th>
                  <th className="px-5 py-3 font-medium">Condition</th>
                  <th className="px-5 py-3 font-medium">Severity</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Score</th>
                  <th className="px-5 py-3 font-medium">Clinician</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium text-right">Assign</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => (
                  <motion.tr
                    key={r.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(i * 0.02, 0.3) }}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-5 py-3">
                      <p className="font-medium text-gray-900">{r.patient_name}</p>
                      <p className="text-xs text-gray-400">{r.patient_email}</p>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{CONDITION_LABELS[r.condition] || r.condition}</td>
                    <td className="px-5 py-3">
                      {r.severity && (
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${SEVERITY_STYLES[r.severity] || 'bg-gray-100 text-gray-600'}`}>
                          {r.severity}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_STYLES[r.status] || 'bg-gray-100 text-gray-600'}`}>
                        {r.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-600">
                      {r.latest_score ?? r.opening_score ?? '—'}
                    </td>
                    <td className="px-5 py-3">
                      {r.clinician_name ? (
                        <span className="text-gray-700">{r.clinician_name}</span>
                      ) : (
                        <span className="text-amber-600 text-xs font-medium">Unassigned</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-gray-500">
                      {r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Select
                          value=""
                          onValueChange={(v) => assign(r.id, v)}
                          disabled={assigningId === r.id || clinicians.length === 0}
                        >
                          <SelectTrigger className="h-8 w-40 text-xs">
                            <SelectValue placeholder={clinicians.length ? 'Assign…' : 'No clinicians'} />
                          </SelectTrigger>
                          <SelectContent>
                            {clinicians.map(c => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.user_full_name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2"
                          disabled={assigningId === r.id}
                          onClick={() => assign(r.id, null)}
                          title="Auto-assign by specialty + lowest caseload"
                        >
                          {assigningId === r.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Zap className="h-3.5 w-3.5 text-amber-500" />
                          )}
                        </Button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {clinicians.length === 0 && !loading && (
        <p className="text-sm text-gray-500 flex items-center gap-2">
          <UserCheck className="h-4 w-4" />
          No verified clinicians yet — add and verify clinicians under{' '}
          <a href="/clinic/clinicians" className="text-blue-600 hover:underline">Clinicians</a> to enable assignment.
        </p>
      )}
    </div>
  );
};

export default ClinicRecordsScreen;
