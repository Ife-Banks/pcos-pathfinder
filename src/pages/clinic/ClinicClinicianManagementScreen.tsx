import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Stethoscope, Plus, AlertTriangle, CheckCircle, UserPlus, Copy, Check, ShieldCheck,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import apiClient from '@/services/apiClient';

interface Clinician {
  id: string;
  user_email: string;
  user_full_name: string;
  user_is_active: boolean;
  specialization: string;
  license_number: string;
  years_of_experience: number;
  bio: string;
  is_verified: boolean;
  onboarded: boolean;
  created_at: string;
}

const SPECIALIZATIONS = [
  ['general_practice', 'General Practice'],
  ['family_medicine', 'Family Medicine'],
  ['internal_medicine', 'Internal Medicine'],
  ['obstetrics_gynae', 'Obstetrics & Gynaecology'],
  ['reproductive_endocrinology', 'Reproductive Endocrinology & Infertility'],
  ['endocrinology', 'Endocrinology'],
  ['diabetology', 'Diabetology'],
  ['cardiology', 'Cardiology'],
  ['hypertension', 'Hypertension & Vascular Medicine'],
  ['obesity_medicine', 'Obesity Medicine'],
  ['behavioral_medicine', 'Behavioral Medicine'],
  ['gastroenterology', 'Gastroenterology'],
  ['hepatology', 'Hepatology'],
  ['sleep_medicine', 'Sleep Medicine'],
  ['pulmonology', 'Pulmonology'],
  ['ent', 'ENT'],
  ['psychiatry', 'Psychiatry'],
  ['clinical_psychology', 'Clinical Psychology'],
  ['community_mental_health', 'Community Mental Health'],
  ['dermatology', 'Dermatology'],
  ['urology', 'Urology'],
  ['andrology', 'Andrology & Male Health'],
  ['nutrition', 'Nutrition & Dietetics'],
  ['community_health', 'Community Health'],
  ['public_health', 'Public Health & Epidemiology'],
  ['midwifery', 'Midwifery'],
  ['nursing', 'Nursing'],
  ['doctor', 'Doctor / Medical Officer'],
  ['other', 'Other'],
] as const;

const getInitials = (name: string) =>
  name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || '??';

const specLabel = (key: string) => SPECIALIZATIONS.find(([k]) => k === key)?.[1] ?? key;

export default function ClinicClinicianManagementScreen() {
  const { toast } = useToast();
  const [clinicians, setClinicians] = useState<Clinician[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({
    full_name: '', email: '', specialization: 'general_practice',
    license_number: '', years_of_experience: '', bio: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const [showTempPassword, setShowTempPassword] = useState(false);
  const [tempPasswordData, setTempPasswordData] = useState<{ email: string; temp_password: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const [deactivateTarget, setDeactivateTarget] = useState<Clinician | null>(null);
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const load = () => {
    apiClient.get('/centers/clinic/clinicians/')
      .then((res) => {
        const data = res.data?.data ?? res.data ?? [];
        setClinicians(Array.isArray(data) ? data : [data]);
      })
      .catch(() => setClinicians([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleAdd = async () => {
    if (!form.full_name || !form.email) return;
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        full_name: form.full_name,
        email: form.email,
        specialization: form.specialization,
      };
      if (form.license_number.trim()) payload.license_number = form.license_number.trim();
      if (form.years_of_experience.trim()) payload.years_of_experience = parseInt(form.years_of_experience, 10);
      if (form.bio.trim()) payload.bio = form.bio.trim();

      const res = await apiClient.post('/centers/clinic/clinicians/', payload);
      const body = res.data?.status && res.data.status !== 'success' ? res.data : res.data;
      const data = body.data ?? body;

      if (data.temp_password) {
        setTempPasswordData({ email: data.user_email || form.email, temp_password: data.temp_password });
        setShowTempPassword(true);
      }
      setClinicians((prev) => [...prev, data as Clinician]);
      setShowAddModal(false);
      setForm({ full_name: '', email: '', specialization: 'general_practice', license_number: '', years_of_experience: '', bio: '' });
      toast({ title: 'Clinician account created' });
    } catch (err: any) {
      toast({ title: err?.response?.data?.message || 'Failed to create clinician account', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (c: Clinician) => {
    try {
      await apiClient.post(`/centers/clinic/clinicians/${c.id}/verify/`);
      setClinicians((prev) => prev.map((x) => x.id === c.id ? { ...x, is_verified: true } : x));
      toast({ title: 'Clinician verified' });
    } catch {
      toast({ title: 'Failed to verify clinician', variant: 'destructive' });
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    setDeactivating(true);
    try {
      await apiClient.delete(`/centers/clinic/clinicians/${deactivateTarget.id}/`);
      setClinicians((prev) => prev.map((x) => x.id === deactivateTarget.id ? { ...x, user_is_active: false } : x));
      setShowDeactivateDialog(false);
      setDeactivateTarget(null);
      toast({ title: 'Clinician account deactivated' });
    } catch {
      toast({ title: 'Failed to deactivate clinician', variant: 'destructive' });
    } finally {
      setDeactivating(false);
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <>
      <div className="max-w-4xl mx-auto space-y-6 pb-12">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Stethoscope className="w-6 h-6 text-[#2E8B57]" />
              <h1 className="text-2xl font-bold text-gray-900">Clinic Clinicians</h1>
            </div>
            <p className="text-sm text-gray-500 mt-1 ml-9">
              {clinicians.filter((c) => c.user_is_active).length} active · {clinicians.filter((c) => c.is_verified).length} verified
            </p>
          </div>
          <Button className="bg-[#2E8B57] hover:bg-[#246b47]" onClick={() => setShowAddModal(true)}>
            <Plus className="w-4 h-4 mr-2" /> Add Clinic Clinician
          </Button>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">Clinicians</CardTitle></CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="animate-pulse h-16 bg-gray-50 rounded-lg" />)}</div>
            ) : clinicians.length === 0 ? (
              <div className="text-center py-14">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Stethoscope className="w-8 h-8 text-gray-300" />
                </div>
                <p className="text-sm font-medium text-gray-600 mb-1">No clinicians yet</p>
                <p className="text-xs text-gray-400 mb-4">Add clinicians so cases can be auto-assigned by specialty.</p>
                <Button size="sm" className="bg-[#2E8B57] hover:bg-[#246b47]" onClick={() => setShowAddModal(true)}>
                  <Plus className="w-4 h-4 mr-1" /> Add Clinic Clinician
                </Button>
              </div>
            ) : (
              <div className="divide-y">
                {clinicians.map((c, index) => (
                  <motion.div key={c.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}
                    className="flex items-center gap-4 py-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${c.user_is_active ? 'bg-emerald-100' : 'bg-gray-100'}`}>
                      <span className={`text-sm font-semibold ${c.user_is_active ? 'text-emerald-700' : 'text-gray-400'}`}>{getInitials(c.user_full_name)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium text-gray-900">{c.user_full_name}</p>
                        <Badge className="bg-blue-100 text-blue-800">{specLabel(c.specialization)}</Badge>
                        {c.is_verified
                          ? <Badge className="bg-green-100 text-green-800">Verified</Badge>
                          : <Badge className="bg-amber-100 text-amber-800">Pending</Badge>}
                        {c.onboarded && <Badge className="bg-purple-100 text-purple-800">Onboarded</Badge>}
                        {!c.user_is_active && <Badge className="bg-gray-100 text-gray-500">Inactive</Badge>}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{c.user_email}</p>
                      {c.license_number && <p className="text-xs text-gray-400">License: {c.license_number}</p>}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {c.user_is_active && !c.is_verified && (
                        <Button variant="outline" size="sm" className="text-xs h-7" onClick={() => handleVerify(c)}>
                          <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Verify
                        </Button>
                      )}
                      {c.user_is_active && (
                        <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-600 hover:bg-red-50 text-xs h-7 px-2"
                          onClick={() => { setDeactivateTarget(c); setShowDeactivateDialog(true); }}>
                          Deactivate
                        </Button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Clinic Clinician Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><UserPlus className="w-5 h-5" /> Add Clinic Clinician</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Full Name <span className="text-red-500">*</span></Label>
              <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Dr. Jane Doe" className="mt-1" />
            </div>
            <div>
              <Label>Email <span className="text-red-500">*</span></Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="clinician@email.com" className="mt-1" />
            </div>
            <div>
              <Label>Specialization</Label>
              <select value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                className="w-full h-10 px-3 border rounded-md text-sm mt-1">
                {SPECIALIZATIONS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>License No. <span className="text-gray-400 font-normal">(optional)</span></Label>
                <Input value={form.license_number} onChange={(e) => setForm({ ...form, license_number: e.target.value })} className="mt-1" />
              </div>
              <div>
                <Label>Years Exp. <span className="text-gray-400 font-normal">(optional)</span></Label>
                <Input type="number" min={0} value={form.years_of_experience} onChange={(e) => setForm({ ...form, years_of_experience: e.target.value })} className="mt-1" />
              </div>
            </div>
            <div>
              <Label>Bio <span className="text-gray-400 font-normal">(optional)</span></Label>
              <Input value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Brief background" className="mt-1" />
            </div>
            <p className="text-xs text-gray-400">The clinician will complete their full profile (specialties, diseases they manage) on first login.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={!form.full_name || !form.email || submitting} className="bg-[#2E8B57] hover:bg-[#246b47]">
              {submitting ? 'Creating...' : 'Create Account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Temp Password Modal */}
      <Dialog open={showTempPassword} onOpenChange={setShowTempPassword}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-green-600" /> Clinician Account Created</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <Alert className="border-amber-200 bg-amber-50">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800 text-sm">
                Share these credentials securely. The clinician must change their password and complete onboarding on first login.
              </AlertDescription>
            </Alert>
            {[
              { key: 'email', label: 'Email', value: tempPasswordData?.email || '', mono: false },
              { key: 'pass', label: 'Temporary Password', value: tempPasswordData?.temp_password || '', mono: true },
            ].map((f) => (
              <div key={f.key}>
                <Label className="text-xs text-gray-500">{f.label}</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Input value={f.value} readOnly className={`flex-1 ${f.mono ? 'font-mono' : ''}`} />
                  <Button size="sm" variant="outline" onClick={() => copyToClipboard(f.value, f.key)}>
                    {copied === f.key ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button onClick={() => { setShowTempPassword(false); setTempPasswordData(null); }} className="bg-[#2E8B57] hover:bg-[#246b47] w-full">Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deactivate Dialog */}
      <Dialog open={showDeactivateDialog} onOpenChange={setShowDeactivateDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600"><AlertTriangle className="w-5 h-5" /> Deactivate Clinician</DialogTitle>
          </DialogHeader>
          <p className="py-4 text-sm">
            Are you sure you want to deactivate <strong>{deactivateTarget?.user_full_name}</strong>? They will no longer be able to access the portal.
          </p>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setShowDeactivateDialog(false); setDeactivateTarget(null); }}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeactivate} disabled={deactivating}>
              {deactivating ? 'Deactivating...' : 'Deactivate'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
