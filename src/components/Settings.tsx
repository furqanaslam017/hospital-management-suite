
import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Hospital, Save, Camera, Phone, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useSettings } from '@/contexts/SettingsContext';

const Settings = () => {
  // License & Security UI removed

  const { settings, setSettings } = useSettings();
  const [hospitalName, setHospitalName] = useState('');
  const [hospitalPhone, setHospitalPhone] = useState('');
  const [hospitalAddress, setHospitalAddress] = useState('');
  const [hospitalLogo, setHospitalLogo] = useState('');
  const [hospitalCode, setHospitalCode] = useState(localStorage.getItem('hospitalCode') || 'SAFH');
  const [mrFormat, setMrFormat] = useState(localStorage.getItem('mrNumberFormat') || '{HOSP}/{DEPT}/{YEAR}/{MONTH}/{SERIAL}');
  // Auth context not required here

  // Departments management removed; OPD assumed as default in examples

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    loadSettings();
    // Also fetch from backend so values persist across devices
    (async () => {
      try {
        const res = await fetch('/api/settings');
        if (!res.ok) return;
        const data = await res.json();
        if (data) {
          if (typeof data.hospitalName === 'string') setHospitalName(data.hospitalName);
          if (typeof data.hospitalLogo === 'string') setHospitalLogo(data.hospitalLogo);
          if (typeof data.hospitalCode === 'string') setHospitalCode(data.hospitalCode);
          // Reflect in context and cache for components that still rely on localStorage
          try {
            if (data.hospitalName) localStorage.setItem('hospitalName', data.hospitalName);
            if (data.hospitalLogo) localStorage.setItem('hospitalLogo', data.hospitalLogo);
            if (data.hospitalCode) localStorage.setItem('hospitalCode', data.hospitalCode);
          } catch {}
          setSettings({ hospitalName: data.hospitalName || settings.hospitalName });
        }
      } catch {}
    })();
  }, []);

  const loadSettings = () => {
    setHospitalName(localStorage.getItem('hospitalName') || settings.hospitalName || 'Hospital Name');
    setHospitalPhone(localStorage.getItem('hospitalPhone') || '+1-XXX-XXX-XXXX');
    setHospitalAddress(localStorage.getItem('hospitalAddress') || 'Hospital Address, City, Country');
    setHospitalLogo(localStorage.getItem('hospitalLogo') || '');
    setHospitalCode(localStorage.getItem('hospitalCode') || 'SAFH');
    setMrFormat(localStorage.getItem('mrNumberFormat') || '{HOSP}/{DEPT}/{YEAR}/{MONTH}/{SERIAL}');
  };

  const [showSavedModal, setShowSavedModal] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');

  const saveSettings = async () => {
    // Save to backend (source of truth)
    try {
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalName: hospitalName?.trim() || '',
          hospitalLogo: hospitalLogo || '',
          hospitalCode: hospitalCode?.trim() || '',
        }),
      });
    } catch {}

    // Keep local caches for other components
    localStorage.setItem('hospitalName', hospitalName);
    localStorage.setItem('hospitalPhone', hospitalPhone);
    localStorage.setItem('hospitalAddress', hospitalAddress);
    localStorage.setItem('hospitalLogo', hospitalLogo);
    localStorage.setItem('hospitalCode', hospitalCode);
    localStorage.setItem('mrNumberFormat', mrFormat);
    localStorage.setItem('hospitalInfo', JSON.stringify({
      name: hospitalName,
      phone: hospitalPhone,
      address: hospitalAddress,
      logoUrl: hospitalLogo,
      code: hospitalCode,
    }));
    setSettings({ hospitalName: hospitalName || 'Hospital Name' });
    setShowSavedModal(true);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setHospitalLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogoRemove = () => {
    setHospitalLogo('');
    localStorage.removeItem('hospitalLogo');
  };

  const handlePasswordChange = () => {
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      alert('Please fill in all password fields');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('New passwords do not match');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      alert('New password must be at least 6 characters long');
      return;
    }

    // In a real app, you would validate the current password here
    alert('Password changed successfully');
    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
  };

  const clearAllData = () => {
    const confirmMessage = `This action will permanently delete:
    • All patient tokens and records
    • All doctor information
    • All financial data and expenses
    • All reports and analytics
    
    Hospital settings and password will be preserved.
    Token counter will reset to 1.
    
    This action cannot be undone. Are you sure?`;
    
    if (confirm(confirmMessage)) {
      const doubleConfirm = confirm('Are you absolutely sure? This will delete ALL hospital data except settings.');
      
      if (doubleConfirm) {
        // Clear all data except settings and password
        localStorage.removeItem('tokens');
        localStorage.removeItem('patients');
        localStorage.removeItem('doctors');
        localStorage.removeItem('expenses');
        localStorage.removeItem('dailyTokenCounter');
        localStorage.removeItem('lastTokenDate');
        localStorage.removeItem('mrCounter_2024');
        localStorage.removeItem('mrCounter_2025');
        localStorage.removeItem('lastMRYear');
        
        // Reset counters
        localStorage.setItem('dailyTokenCounter', '1');
        localStorage.setItem('lastTokenDate', new Date().toDateString());
        
        alert('All data has been cleared successfully. Token counter reset to 1.');
        window.location.reload();
      }
    }
  };

  const exportData = () => {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) as string;
      data[key] = localStorage.getItem(key);
    }
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hospital-data-backup.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string);
          for (const key in data) {
            localStorage.setItem(key, data[key]);
          }
          alert('Data imported successfully! Please refresh the page.');
          window.location.reload();
        } catch (error) {
          alert('Failed to import data. Invalid JSON file.');
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
      <div className="bg-card border border-border rounded-lg p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
            <SettingsIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-foreground tracking-tight">Hospital Settings</h1>
            <p className="text-sm text-muted-foreground">Manage hospital information, MR formatting, and identity.</p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="hospital">
        <TabsList className="flex flex-wrap gap-2 overflow-x-auto">
          <TabsTrigger value="hospital">Hospital</TabsTrigger>
        </TabsList>

        <TabsContent value="hospital" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Hospital className="h-5 w-5 text-primary" />
                <span>Hospital Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="hospitalName">Hospital Name</Label>
                  <Input
                    id="hospitalName"
                    value={hospitalName}
                    onChange={(e) => {
                      const v = e.target.value;
                      setHospitalName(v);
                      setSettings({ hospitalName: v || 'Hospital Name' });
                    }}
                    placeholder="Enter hospital name"
                  />
                </div>
                
                <div className="space-y-1.5">
                  <Label htmlFor="hospitalPhone" className="flex items-center gap-1.5">
                    <Phone className="h-4 w-4 text-primary" />
                    <span>Hospital Phone</span>
                  </Label>
                  <Input
                    id="hospitalPhone"
                    value={hospitalPhone}
                    onChange={(e) => setHospitalPhone(e.target.value)}
                    placeholder="Enter hospital phone number"
                  />
                </div>
                
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="hospitalAddress" className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>Hospital Address</span>
                  </Label>
                  <Input
                    id="hospitalAddress"
                    value={hospitalAddress}
                    onChange={(e) => setHospitalAddress(e.target.value)}
                    placeholder="Enter hospital address"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="hospitalLogo" className="flex items-center gap-1.5">
                  <Camera className="h-4 w-4 text-primary" />
                  <span>Hospital Logo</span>
                </Label>
                <div className="flex items-center gap-3">
                  <Input
                    type="file"
                    id="hospitalLogo"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <Label htmlFor="hospitalLogo" className="inline-flex items-center h-9 px-4 rounded-md border border-border bg-secondary text-secondary-foreground hover:bg-secondary/80 text-xs font-medium cursor-pointer transition-colors">
                    Upload Logo
                  </Label>
                  {hospitalLogo && (
                    <>
                      <img src={hospitalLogo} alt="Hospital Logo" className="max-h-12 max-w-24 rounded-md border border-border" />
                      <Button type="button" onClick={handleLogoRemove} variant="outline" size="sm">
                        Remove
                      </Button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="hospitalCode">Hospital Code</Label>
                  <Input
                    id="hospitalCode"
                    value={hospitalCode}
                    onChange={e => setHospitalCode(e.target.value.toUpperCase())}
                    placeholder="e.g. SAFH, DUF, ABC"
                    maxLength={8}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mrFormat">MR Number Format</Label>
                  <Input
                    id="mrFormat"
                    value={mrFormat}
                    onChange={e => setMrFormat(e.target.value)}
                    placeholder="e.g. DUF/{DEPT}/{YEAR}/{MONTH}/{SERIAL} or MR-{YEAR}-{SERIAL}"
                  />
                  <div className="text-xs text-muted-foreground tabular-nums">
                    Example: {mrFormat
                      .replace('{HOSP}', hospitalCode || 'SAFH')
                      .replace('{DEPT}', 'OPD')
                      .replace('{YEAR}', '2025')
                      .replace('{MONTH}', '06')
                      .replace('{SERIAL}', '001')}
                  </div>
                </div>
              </div>

              <Button type="button" onClick={saveSettings}>
                <Save className="h-4 w-4" />
                Save Information
              </Button>

              {showSavedModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
                  <div className="bg-card text-card-foreground rounded-lg shadow-md border border-border px-6 py-6 max-w-xs w-full text-center relative">
                    <div className="text-emerald-600 dark:text-emerald-400 text-3xl mb-2">&#10003;</div>
                    <div className="font-semibold text-base mb-4 text-foreground">Settings saved successfully!</div>
                    <Button type="button" className="w-full" onClick={() => setShowSavedModal(false)}>OK</Button>
                    <button
                      type="button"
                      className="absolute top-2.5 right-3 text-muted-foreground hover:text-foreground text-lg font-semibold"
                      onClick={() => setShowSavedModal(false)}
                      aria-label="Close"
                    >
                      &times;
                    </button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Settings;
