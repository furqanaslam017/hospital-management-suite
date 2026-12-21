import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useIndoorAuth } from '@/Indoor contexts/AuthContext';
import { useIndoorSettings } from '@/Indoor contexts/SettingsContext';
import { Building2, Eye, EyeOff, ShieldCheck, Lock, User } from 'lucide-react';
import { AuthShell } from '@/components/shared/AuthShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const IndoorLogin: React.FC = () => {
  const { login } = useIndoorAuth();
  const { settings } = useIndoorSettings();
  const nav = useNavigate();
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [show, setShow] = React.useState(false);

  const brandName =
    settings.companyName && settings.companyName !== 'Demo Pharmacy'
      ? settings.companyName
      : 'Indoor Pharmacy';

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      await login(username, password);
      nav('/indoor-pharmacy', { replace: true });
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={brandName}
      subtitle="Sign in to Indoor Ward Dispensary & IPD Inventory"
      badgeText="IPD Stock"
      icon={<Building2 className="h-6 w-6" />}
      error={err}
      companyName={brandName}
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="indoor-username">Username</Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="indoor-username"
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
          <Label htmlFor="indoor-password">Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="indoor-password"
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
              autoComplete="current-password"
              className="pl-10 pr-10 h-11"
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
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

export default IndoorLogin;
