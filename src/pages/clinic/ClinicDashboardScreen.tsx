import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Users, UserCheck, Stethoscope, ClipboardList,
  Loader2, ArrowRight,
} from 'lucide-react';
import apiClient from '@/services/apiClient';

interface ClinicProfile {
  name?: string;
  code?: string;
  [key: string]: any;
}

interface ClinicRecord {
  id: string;
  patient_name: string;
  condition: string;
  severity: string;
  status: string;
  clinician_name: string | null;
  created_at: string | null;
}

const unwrap = (res: any): any => res?.data?.data ?? res?.data ?? null;

const CONDITION_LABELS: Record<string, string> = {
  pcos: 'PCOS',
  maternal: 'Maternal',
  cardiovascular: 'Cardiovascular',
  mens_endocrine: 'Men\'s Endocrine',
  mens_reproductive: 'Men\'s Reproductive',
  mental_health: 'Mental Health',
};

const STATUS_STYLES: Record<string, string> = {
  new: 'bg-blue-100 text-blue-700',
  under_review: 'bg-amber-100 text-amber-700',
  action_taken: 'bg-green-100 text-green-700',
  escalated: 'bg-red-100 text-red-700',
  discharged: 'bg-gray-100 text-gray-600',
};

const ClinicDashboardScreen = () => {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ClinicProfile | null>(null);
  const [staffCount, setStaffCount] = useState(0);
  const [clinicianCount, setClinicianCount] = useState(0);
  const [verifiedCount, setVerifiedCount] = useState(0);
  const [records, setRecords] = useState<ClinicRecord[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const [profileRes, staffRes, clinRes, recRes] = await Promise.allSettled([
        apiClient.get('/centers/clinic/profile/'),
        apiClient.get('/centers/clinic/staff/'),
        apiClient.get('/centers/clinic/clinicians/'),
        apiClient.get('/centers/clinic/records/'),
      ]);
      if (cancelled) return;

      if (profileRes.status === 'fulfilled') setProfile(unwrap(profileRes.value));

      if (staffRes.status === 'fulfilled') {
        const d = unwrap(staffRes.value);
        const arr = Array.isArray(d) ? d : d ? [d] : [];
        setStaffCount(arr.filter((s: any) => s.is_active !== false).length);
      }

      if (clinRes.status === 'fulfilled') {
        const d = unwrap(clinRes.value);
        const arr = Array.isArray(d) ? d : d ? [d] : [];
        setClinicianCount(arr.length);
        setVerifiedCount(arr.filter((c: any) => c.is_verified).length);
      }

      if (recRes.status === 'fulfilled') {
        const d = unwrap(recRes.value);
        setRecords(Array.isArray(d) ? d : []);
      }

      setLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const pendingCount = records.filter(r => r.status === 'new').length;
  const underReviewCount = records.filter(r => r.status === 'under_review').length;
  const unassignedCount = records.filter(r => !r.clinician_name && (r.status === 'new' || r.status === 'under_review')).length;

  const stats = [
    { label: 'Patient Records', value: records.length, icon: ClipboardList, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Pending Review', value: pendingCount, icon: Users, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Under Review', value: underReviewCount, icon: LayoutDashboard, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Staff', value: staffCount, icon: UserCheck, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Clinicians', value: `${verifiedCount}/${clinicianCount}`, icon: Stethoscope, color: 'text-orange-600', bg: 'bg-orange-50', hint: 'verified / total' },
  ];

  const recentRecords = [...records]
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .slice(0, 8);

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[40vh]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Clinic Dashboard</h1>
        <p className="text-gray-500">
          {profile?.name ? `${profile.name} — ` : ''}Welcome back
        </p>
      </div>

      {unassignedCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between">
          <p className="text-sm text-amber-800">
            <strong>{unassignedCount}</strong> record{unassignedCount === 1 ? '' : 's'} awaiting clinician assignment.
          </p>
          <Link to="/clinic/records" className="text-sm font-medium text-amber-800 hover:underline flex items-center gap-1 shrink-0">
            Review <ArrowRight className="h-4 w-4" />
          </Link>

        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="bg-white rounded-xl p-4 shadow-sm border border-gray-100"
          >
            <div className={`w-10 h-10 ${stat.bg} rounded-lg flex items-center justify-center mb-3`}>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </div>
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-sm text-gray-500">{stat.label}</p>
            {stat.hint && <p className="text-xs text-gray-400 mt-0.5">{stat.hint}</p>}
          </motion.div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Recent Patient Records</h2>
          <Link to="/clinic/records" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
            View all <ArrowRight className="h-4 w-4" />
          </Link>

        </div>
        {recentRecords.length === 0 ? (
          <p className="px-5 py-8 text-sm text-gray-500 text-center">No patient records yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-100">
                  <th className="px-5 py-3 font-medium">Patient</th>
                  <th className="px-5 py-3 font-medium">Condition</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Clinician</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentRecords.map(r => (
                  <tr key={r.id} className="border-b border-gray-50 last:border-0">
                    <td className="px-5 py-3 font-medium text-gray-900">{r.patient_name}</td>
                    <td className="px-5 py-3 text-gray-600">{CONDITION_LABELS[r.condition] || r.condition}</td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[r.status] || 'bg-gray-100 text-gray-600'}`}>
                        {r.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{r.clinician_name || <span className="text-amber-600">Unassigned</span>}</td>
                    <td className="px-5 py-3 text-gray-500">
                      {r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClinicDashboardScreen;
