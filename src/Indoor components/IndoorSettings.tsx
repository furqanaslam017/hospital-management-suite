import React from 'react';
import { useIndoorSettings } from '@/Indoor contexts/SettingsContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PageHeader from '@/components/shared/PageHeader';
import { Settings as SettingsIcon, Building, Save } from 'lucide-react';

const IndoorSettings: React.FC = () => {
  const { settings, updateSettings } = useIndoorSettings();
  const [form, setForm] = React.useState({ ...settings });
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setForm({ ...settings });
  }, [settings]);

  const onChange = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const onLogoChange = (file?: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onChange('logo', String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const onSave = async () => {
    setSaving(true);
    try {
      await updateSettings(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Settings"
        description="Configure indoor pharmacy branding, billing footer, and pricing rules"
        icon={<SettingsIcon className="h-5 w-5" />}
        actions={
          <Button onClick={onSave} disabled={saving}>
            <Save className="h-4 w-4 mr-1.5" />
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        }
      />

      <Tabs defaultValue="company">
        <TabsList>
          <TabsTrigger value="company">
            <Building className="h-4 w-4 mr-1.5" />
            Company Settings
          </TabsTrigger>
          <TabsTrigger value="system">
            <SettingsIcon className="h-4 w-4 mr-1.5" />
            System Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="company">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Company Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Company Name</Label>
                  <Input
                    value={form.companyName || ''}
                    onChange={(e) => onChange('companyName', e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Phone Number</Label>
                  <Input
                    value={form.companyPhone || ''}
                    onChange={(e) => onChange('companyPhone', e.target.value)}
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <Label>Company Address</Label>
                  <Textarea
                    rows={3}
                    value={form.companyAddress || ''}
                    onChange={(e) => onChange('companyAddress', e.target.value)}
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <Label>Email Address</Label>
                  <Input
                    value={form.companyEmail || ''}
                    onChange={(e) => onChange('companyEmail', e.target.value)}
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <Label>Billing Footer</Label>
                  <Textarea
                    rows={3}
                    value={form.footerText || ''}
                    onChange={(e) => onChange('footerText', e.target.value)}
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <Label>Company Logo</Label>
                  <div className="flex items-center gap-3">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => onLogoChange(e.target.files?.[0])}
                      className="max-w-xs"
                    />
                    {form.logo && (
                      <img
                        src={form.logo}
                        alt="logo"
                        className="h-12 w-12 object-contain border border-border rounded-lg bg-card p-1"
                      />
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">System Settings</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>Tax Rate (%)</Label>
                <Input
                  value={form.taxRate || ''}
                  onChange={(e) => onChange('taxRate', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Discount Rate (%)</Label>
                <Input
                  value={form.discountRate || ''}
                  onChange={(e) => onChange('discountRate', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Currency</Label>
                <Input
                  value={form.currency || ''}
                  onChange={(e) => onChange('currency', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Date Format</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={form.dateFormat || ''}
                  onChange={(e) => onChange('dateFormat', e.target.value)}
                >
                  <option value="dd/mm/yyyy">DD/MM/YYYY</option>
                  <option value="mm/dd/yyyy">MM/DD/YYYY</option>
                  <option value="yyyy-mm-dd">YYYY-MM-DD</option>
                </select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default IndoorSettings;
