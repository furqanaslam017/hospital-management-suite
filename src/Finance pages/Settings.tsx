import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import PageHeader from '@/components/shared/PageHeader';
import { Settings as SettingsIcon, Save } from 'lucide-react';

export default function FinanceSettings() {
  const [orgName, setOrgName] = useState('Finance & Accounts');
  const [currency, setCurrency] = useState('PKR');
  const [defaultRange, setDefaultRange] = useState<'today' | 'thisMonth' | 'thisYear'>('thisMonth');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('finance_settings');
      if (raw) {
        const data = JSON.parse(raw);
        if (data) {
          setOrgName(data.orgName ?? orgName);
          setCurrency(data.currency ?? currency);
          setDefaultRange(data.defaultRange ?? defaultRange);
        }
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      localStorage.setItem(
        'finance_settings',
        JSON.stringify({ orgName, currency, defaultRange })
      );
      try {
        window.dispatchEvent(
          new CustomEvent('finance_settings_updated', {
            detail: { orgName, currency, defaultRange },
          })
        );
      } catch {}
      setMessage('Settings saved locally');
    } catch {
      setMessage('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Finance Settings"
        description="Configure defaults for the finance portal"
        icon={<SettingsIcon className="h-5 w-5" />}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Organization & Reporting Defaults</CardTitle>
          <CardDescription>
            Settings are saved locally and applied across finance reports.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 max-w-xl">
          <div className="space-y-1.5">
            <Label htmlFor="finance-org-name">Organization Name</Label>
            <Input
              id="finance-org-name"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Currency</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger>
                <SelectValue placeholder="Currency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PKR">PKR</SelectItem>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="EUR">EUR</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Default Date Range</Label>
            <Select
              value={defaultRange}
              onValueChange={(v) => setDefaultRange(v as 'today' | 'thisMonth' | 'thisYear')}
            >
              <SelectTrigger>
                <SelectValue placeholder="Default range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="thisMonth">This Month</SelectItem>
                <SelectItem value="thisYear">This Year</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <Button onClick={save} disabled={saving}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
            {message && <span className="text-sm text-muted-foreground">{message}</span>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
