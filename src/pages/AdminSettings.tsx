import React from 'react';
import AdminLayout from '@/layouts/AdminLayout';
import { useSettings } from '@/contexts/SettingsContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import PageHeader from '@/components/shared/PageHeader';
import { Settings as SettingsIcon } from 'lucide-react';

const AdminSettings: React.FC = () => {
  const { settings, setSettings } = useSettings();
  const [hospitalName, setHospitalName] = React.useState<string>(settings.hospitalName);
  const [saving, setSaving] = React.useState(false);

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSettings({ hospitalName });
    setTimeout(() => setSaving(false), 300);
  };

  return (
    <AdminLayout>
      <div className="max-w-2xl mx-auto space-y-6 text-foreground">
        <PageHeader
          title="Settings"
          description="Configure hospital identity and administrative preferences"
          icon={<SettingsIcon className="h-5 w-5" />}
        />
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Organization Profile</CardTitle>
            <CardDescription>Displayed on administrative headers and documents.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="admin-hospital-name">Hospital Name</Label>
                <Input
                  id="admin-hospital-name"
                  type="text"
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  placeholder="Enter hospital name"
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setHospitalName(settings.hospitalName)}
                >
                  Reset
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminSettings;
