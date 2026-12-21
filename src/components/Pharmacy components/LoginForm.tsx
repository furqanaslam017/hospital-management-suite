import React, { useState, useEffect } from 'react';
import { useSettings as usePharmacySettings } from '@/Pharmacy contexts/PharmacySettingsContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ShieldCheck, Pill, Eye, EyeOff, Lock, User } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { loginUser } from '@/Pharmacy services/userService';
import { useAuditLog } from '@/Pharmacy contexts/AuditLogContext';
import { AuthShell } from '@/components/shared/AuthShell';

interface LoginFormProps {
  onLogin: (user: any) => void;
  isUrdu: boolean;
  setIsUrdu: (value: boolean) => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onLogin }) => {
  const { settings: ctxSettings } = usePharmacySettings();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { logAction } = useAuditLog();
  const { toast } = useToast();
  const [companyName, setCompanyName] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('pharmacy_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        const name = parsed?.companyName || parsed?.company?.name || parsed?.name;
        if (name && name !== 'Demo Pharmacy') return String(name);
      }
    } catch {}
    return 'Pharmacy Management';
  });

  useEffect(() => {
    const name = ctxSettings?.companyName;
    if (name && name !== 'Demo Pharmacy') setCompanyName(String(name));
  }, [ctxSettings?.companyName]);

  useEffect(() => {
    (async () => {
      try {
        const resPh = await fetch(`/api/pharmacy/settings?ts=${Date.now()}`, { cache: 'no-store' as any });
        if (resPh.ok) {
          const json = await resPh.json();
          const name = json?.companyName || json?.company?.name || json?.name || json?.settings?.companyName;
          if (name && name !== 'Demo Pharmacy') { setCompanyName(String(name)); return; }
        }
        const res = await fetch(`/api/settings?ts=${Date.now()}`, { cache: 'no-store' as any });
        if (res.ok) {
          const json = await res.json();
          const name = json?.companyName || json?.hospitalName || json?.name || json?.settings?.companyName;
          if (name) { setCompanyName(String(name)); }
        }
      } catch {}
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await loginUser(username, password);
      const user = response.user || response;
      const userForContext = {
        id: user._id || user.id,
        name: user.name || user.username,
        role: user.role,
        ...user,
      };

      onLogin(userForContext);
      toast({ title: 'Login successful', description: 'Redirecting to pharmacy console...' });
      logAction('LOGIN', `${user.username} logged in`, 'user', user._id || user.id);
    } catch (err: any) {
      const message = err?.message || 'Invalid username or password';
      setError(message);
      toast({ title: message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={companyName}
      subtitle="Sign in to access Outdoor Pharmacy POS & Inventory"
      badgeText="Retail POS"
      icon={<Pill className="h-6 w-6" />}
      error={error}
      companyName={companyName}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="username">Username</Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              required
              autoComplete="username"
              autoFocus
              className="pl-10 h-11"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
              autoComplete="current-password"
              className="pl-10 pr-10 h-11"
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button type="submit" className="w-full h-11 font-semibold" disabled={loading}>
          <ShieldCheck className="mr-2 h-4 w-4" />
          {loading ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>
    </AuthShell>
  );
};

export default LoginForm;
