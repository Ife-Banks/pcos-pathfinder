import React, { useEffect, useState } from 'react';
import { Settings, Loader2, Save } from 'lucide-react';
import apiClient from '@/services/apiClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

const unwrap = (res: any): any => res?.data?.data ?? res?.data ?? null;

const ClinicProfileScreen = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [readOnly, setReadOnly] = useState<Record<string, any>>({});
  const [form, setForm] = useState({ name: '', address: '', phone: '', email: '', lga: '' });

  useEffect(() => {
    apiClient.get('/centers/clinic/profile/')
      .then(res => {
        const d = unwrap(res) || {};
        setReadOnly(d);
        setForm({
          name: d.name || '',
          address: d.address || '',
          phone: d.phone || '',
          email: d.email || '',
          lga: d.lga || '',
        });
      })
      .catch(() => toast({ title: 'Failed to load profile', variant: 'destructive' }))
      .finally(() => setLoading(false));
  }, []);

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      const payload: any = {};
      (['name', 'address', 'phone', 'email', 'lga'] as const).forEach(k => {
        if (form[k] !== (readOnly[k] || '')) payload[k] = form[k];
      });
      if (Object.keys(payload).length === 0) {
        toast({ title: 'No changes to save' });
        setSaving(false);
        return;
      }
      const res = await apiClient.patch('/centers/clinic/profile/', payload);
      const d = unwrap(res);
      if (d) {
        setReadOnly(d);
        setForm({ name: d.name || '', address: d.address || '', phone: d.phone || '', email: d.email || '', lga: d.lga || '' });
      }
      toast({ title: 'Profile updated' });
    } catch (err: any) {
      toast({ title: err?.response?.data?.message || 'Update failed', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 flex justify-center min-h-[40vh]"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Clinic Settings</h1>
        <p className="text-gray-500">Manage your clinic profile</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Settings className="h-4 w-4" /> Facility Profile</CardTitle>
          <CardDescription>Visible to staff and used in patient communications</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><p className="text-gray-500">Code</p><p className="font-medium">{readOnly.code || '—'}</p></div>
            <div><p className="text-gray-500">State</p><p className="font-medium">{readOnly.state || '—'}</p></div>
            <div><p className="text-gray-500">Zone</p><p className="font-medium">{readOnly.zone || '—'}</p></div>
            <div><p className="text-gray-500">Status</p><p className="font-medium capitalize">{readOnly.status || '—'}</p></div>
          </div>

          <div className="border-t pt-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Clinic Name</Label>
              <Input id="name" value={form.name} onChange={e => set('name', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" value={form.address} onChange={e => set('address', e.target.value)} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" value={form.phone} onChange={e => set('phone', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={form.email} onChange={e => set('email', e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lga">LGA</Label>
              <Input id="lga" value={form.lga} onChange={e => set('lga', e.target.value)} />
            </div>
          </div>

          <Button onClick={save} disabled={saving} className="bg-orange-600 hover:bg-orange-700">
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save Changes
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default ClinicProfileScreen;
