import React, { useEffect, useState } from 'react';
import { Pill, Loader2, RefreshCw } from 'lucide-react';
import apiClient from '@/services/apiClient';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Prescription {
  id: string;
  patient_name: string;
  patient_email: string;
  clinician_name: string;
  medications: any[];
  is_active: boolean;
  created_at: string | null;
}

const unwrap = (res: any): any => res?.data?.data ?? res?.data ?? null;

const ClinicPrescriptionsScreen = () => {
  const [items, setItems] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/centers/clinic/prescriptions/');
      const d = unwrap(res);
      setItems(Array.isArray(d) ? d : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Prescriptions</h1>
          <p className="text-gray-500">Medications prescribed by clinic clinicians</p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <Pill className="h-10 w-10 mx-auto mb-3 text-gray-300" />
            <p>No prescriptions yet. Clinicians create them from their portal.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {items.map(rx => (
              <div key={rx.id} className="px-5 py-4 flex items-start gap-4">
                <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center shrink-0">
                  <Pill className="h-5 w-5 text-orange-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900">{rx.patient_name}</p>
                    {!rx.is_active && <Badge variant="secondary">Inactive</Badge>}
                  </div>
                  <p className="text-sm text-gray-500">{rx.patient_email} · by {rx.clinician_name}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(Array.isArray(rx.medications) ? rx.medications : []).map((m: any, i: number) => (
                      <Badge key={i} variant="outline" className="text-xs">
                        {typeof m === 'string' ? m : m?.name || m?.medication || JSON.stringify(m)}
                      </Badge>
                    ))}
                    {(!Array.isArray(rx.medications) || rx.medications.length === 0) && (
                      <span className="text-xs text-gray-400">No medication details</span>
                    )}
                  </div>
                </div>
                <p className="text-xs text-gray-400 shrink-0">
                  {rx.created_at ? new Date(rx.created_at).toLocaleDateString() : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClinicPrescriptionsScreen;
