import React, { useEffect, useMemo, useState } from 'react';
import { BarChart2, Loader2, Users, Stethoscope, TrendingUp } from 'lucide-react';
import apiClient from '@/services/apiClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface ClinicRecord {
  id: string;
  condition: string;
  severity: string;
  status: string;
  clinician_name: string | null;
  created_at: string | null;
}

const unwrap = (res: any): any => res?.data?.data ?? res?.data ?? null;

const CONDITIONS: Record<string, string> = {
  pcos: 'PCOS', maternal: 'Maternal', cardiovascular: 'Cardiovascular',
  mens_endocrine: "Men's Endocrine", mens_reproductive: "Men's Reproductive",
  mental_health: 'Mental Health',
};

const ClinicAnalyticsScreen = () => {
  const [records, setRecords] = useState<ClinicRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/centers/clinic/records/')
      .then(res => {
        const d = unwrap(res);
        setRecords(Array.isArray(d) ? d : []);
      })
      .catch(() => setRecords([]))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const byCondition: Record<string, number> = {};
    const byStatus: Record<string, number> = {};
    const bySeverity: Record<string, number> = {};
    const byClinician: Record<string, number> = {};
    const weekly: { week: string; count: number }[] = [];

    records.forEach(r => {
      byCondition[r.condition] = (byCondition[r.condition] || 0) + 1;
      byStatus[r.status] = (byStatus[r.status] || 0) + 1;
      bySeverity[r.severity] = (bySeverity[r.severity] || 0) + 1;
      const c = r.clinician_name || 'Unassigned';
      byClinician[c] = (byClinician[c] || 0) + 1;
    });

    // Last 8 weeks bucketed by ISO week start
    const now = new Date();
    for (let i = 7; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - d.getDay() - i * 7);
      const key = d.toISOString().slice(0, 10);
      weekly.push({ week: key, count: 0 });
    }
    const weekMap = new Map(weekly.map(w => [w.week, w]));
    records.forEach(r => {
      if (!r.created_at) return;
      const d = new Date(r.created_at);
      const wk = new Date(d);
      wk.setDate(d.getDate() - d.getDay());
      const key = wk.toISOString().slice(0, 10);
      const bucket = weekMap.get(key);
      if (bucket) bucket.count += 1;
    });

    const maxWeekly = Math.max(...weekly.map(w => w.count), 1);
    const sortedConditions = Object.entries(byCondition).sort((a, b) => b[1] - a[1]);
    const sortedClinicians = Object.entries(byClinician).sort((a, b) => b[1] - a[1]);

    return { byStatus, bySeverity, sortedConditions, sortedClinicians, weekly, maxWeekly };
  }, [records]);

  if (loading) {
    return <div className="p-6 flex justify-center min-h-[40vh]"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  }

  const total = records.length;
  const discharged = stats.byStatus['discharged'] || 0;
  const completionRate = total ? Math.round((discharged / total) * 100) : 0;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-gray-500">Clinic activity overview</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Total Records', value: total, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Active (not discharged)', value: total - discharged, icon: TrendingUp, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Completion Rate', value: `${completionRate}%`, icon: BarChart2, color: 'text-green-600', bg: 'bg-green-50' },
        ].map((s, i) => (
          <Card key={s.label}>
            <CardContent className="pt-6">
              <div className={`w-10 h-10 ${s.bg} rounded-lg flex items-center justify-center mb-3`}>
                <s.icon className={`h-5 w-5 ${s.color}`} />
              </div>
              <p className="text-2xl font-bold text-gray-900">{s.value}</p>
              <p className="text-sm text-gray-500">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">New Records — Last 8 Weeks</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-end gap-2 h-40">
              {stats.weekly.map(w => (
                <div key={w.week} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs text-gray-500">{w.count || ''}</span>
                  <div
                    className="w-full bg-orange-400 rounded-t"
                    style={{ height: `${Math.max((w.count / stats.maxWeekly) * 100, w.count ? 4 : 2)}%` }}
                    title={`${w.week}: ${w.count}`}
                  />
                  <span className="text-[10px] text-gray-400">{w.week.slice(5)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">By Condition</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {stats.sortedConditions.length === 0 && <p className="text-sm text-gray-500">No data yet.</p>}
            {stats.sortedConditions.map(([cond, count]) => (
              <div key={cond} className="flex items-center justify-between text-sm">
                <span className="text-gray-700">{CONDITIONS[cond] || cond}</span>
                <div className="flex items-center gap-2">
                  <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-orange-400" style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
                  </div>
                  <span className="font-medium w-6 text-right">{count}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">By Status</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(stats.byStatus).map(([st, count]) => (
              <div key={st} className="flex items-center justify-between text-sm">
                <span className="text-gray-700 capitalize">{st.replace(/_/g, ' ')}</span>
                <span className="font-medium">{count}</span>
              </div>
            ))}
            {Object.keys(stats.byStatus).length === 0 && <p className="text-sm text-gray-500">No data yet.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Stethoscope className="h-4 w-4" /> Caseload by Clinician</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {stats.sortedClinicians.map(([name, count]) => (
              <div key={name} className="flex items-center justify-between text-sm">
                <span className="text-gray-700">{name}</span>
                <span className="font-medium">{count} record{count === 1 ? '' : 's'}</span>
              </div>
            ))}
            {stats.sortedClinicians.length === 0 && <p className="text-sm text-gray-500">No assignments yet.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ClinicAnalyticsScreen;
