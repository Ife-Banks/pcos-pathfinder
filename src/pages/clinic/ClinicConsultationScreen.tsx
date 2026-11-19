import React, { useCallback, useEffect, useState } from 'react';
import { FileText, Loader2, Save, RefreshCw } from 'lucide-react';
import apiClient from '@/services/apiClient';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

interface ClinicRecord {
  id: string;
  patient_name: string;
  patient_email: string;
  patient_phone: string;
  condition: string;
  severity: string;
  status: string;
  opening_score: number | null;
  latest_score: number | null;
  clinician_name: string | null;
  notes: string;
  created_at: string | null;
  updated_at: string | null;
}

const unwrap = (res: any): any => res?.data?.data ?? res?.data ?? null;

const CONDITIONS: Record<string, string> = {
  pcos: 'PCOS', maternal: 'Maternal Health', cardiovascular: 'Cardiovascular',
  mens_endocrine: "Men's Endocrine Health", mens_reproductive: "Men's Reproductive Health",
  mental_health: 'Mental Health',
};

const STATUSES = [
  { value: 'new', label: 'New — Awaiting Review' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'action_taken', label: 'Action Taken' },
  { value: 'escalated', label: 'Escalated to FMC' },
  { value: 'discharged', label: 'Discharged' },
];

const ClinicConsultationScreen = () => {
  const { toast } = useToast();
  const [records, setRecords] = useState<ClinicRecord[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<ClinicRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('');
  const [score, setScore] = useState('');

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/centers/clinic/records/');
      const d = unwrap(res);
      const arr: ClinicRecord[] = Array.isArray(d) ? d : [];
      setRecords(arr);
      if (arr.length && !selectedId) setSelectedId(arr[0].id);
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => { loadRecords(); }, []);

  useEffect(() => {
    if (!selectedId) { setDetail(null); return; }
    apiClient.get(`/centers/clinic/records/${selectedId}/`)
      .then(res => {
        const d = unwrap(res);
        setDetail(d);
        setNotes(d?.notes || '');
        setStatus(d?.status || '');
        setScore(d?.latest_score != null ? String(d.latest_score) : '');
      })
      .catch(() => setDetail(null));
  }, [selectedId]);

  const save = async () => {
    if (!detail) return;
    setSaving(true);
    try {
      const payload: any = {};
      if (status && status !== detail.status) payload.status = status;
      if (notes !== (detail.notes || '')) payload.notes = notes;
      if (score && score !== String(detail.latest_score ?? '')) payload.latest_score = parseInt(score, 10);
      if (Object.keys(payload).length === 0) {
        toast({ title: 'No changes to save' });
        setSaving(false);
        return;
      }
      const res = await apiClient.patch(`/centers/clinic/records/${detail.id}/`, payload);
      const d = unwrap(res);
      setDetail(d || { ...detail, ...payload });
      toast({ title: 'Record updated' });
      loadRecords();
    } catch (err: any) {
      toast({ title: err?.response?.data?.message || 'Update failed', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Consultation</h1>
          <p className="text-gray-500">Review a patient record and update its status</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadRecords} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="text-base">Records</CardTitle></CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>
            ) : records.length === 0 ? (
              <p className="p-6 text-sm text-gray-500 text-center">No records yet.</p>
            ) : (
              <div className="max-h-[60vh] overflow-y-auto divide-y divide-gray-100">
                {records.map(r => (
                  <button
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={`w-full text-left px-4 py-3 hover:bg-gray-50 ${selectedId === r.id ? 'bg-orange-50 border-l-2 border-orange-500' : ''}`}
                  >
                    <p className="text-sm font-medium text-gray-900">{r.patient_name}</p>
                    <p className="text-xs text-gray-500">{CONDITIONS[r.condition] || r.condition} · {r.status.replace(/_/g, ' ')}</p>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          {!detail ? (
            <CardContent className="p-12 text-center text-gray-500">
              <FileText className="h-10 w-10 mx-auto mb-3 text-gray-300" />
              <p>Select a record to view details.</p>
            </CardContent>
          ) : (
            <CardContent className="pt-6 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                <div><p className="text-gray-500">Patient</p><p className="font-medium">{detail.patient_name}</p></div>
                <div><p className="text-gray-500">Email</p><p className="font-medium">{detail.patient_email}</p></div>
                <div><p className="text-gray-500">Phone</p><p className="font-medium">{detail.patient_phone || '—'}</p></div>
                <div><p className="text-gray-500">Condition</p><p className="font-medium">{CONDITIONS[detail.condition] || detail.condition}</p></div>
                <div><p className="text-gray-500">Severity</p><p className="font-medium capitalize">{detail.severity}</p></div>
                <div><p className="text-gray-500">Clinician</p><p className="font-medium">{detail.clinician_name || 'Unassigned'}</p></div>
                <div><p className="text-gray-500">Opening Score</p><p className="font-medium">{detail.opening_score ?? '—'}</p></div>
                <div><p className="text-gray-500">Latest Score</p><p className="font-medium">{detail.latest_score ?? '—'}</p></div>
                <div><p className="text-gray-500">Registered</p><p className="font-medium">{detail.created_at ? new Date(detail.created_at).toLocaleDateString() : '—'}</p></div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="score">Latest Score</Label>
                  <Input id="score" type="number" value={score} onChange={e => setScore(e.target.value)} placeholder="e.g. 32" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Consultation Notes</Label>
                <Textarea id="notes" rows={5} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Clinical notes, advice given, follow-up plan..." />
              </div>

              <Button onClick={save} disabled={saving} className="bg-orange-600 hover:bg-orange-700">
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Changes
              </Button>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
};

export default ClinicConsultationScreen;
