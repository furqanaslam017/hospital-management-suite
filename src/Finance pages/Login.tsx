import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinanceAuth } from '@/Finance contexts/AuthContext';
import { Wallet, Eye, EyeOff, Lock, User } from 'lucide-react';
import { AuthShell } from '@/components/shared/AuthShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function FinanceLogin() {
  const { loginWithDetails, loading } = useFinanceAuth();
  const [username, setUsername] = useState('finance');
  const [password, setPassword] = useState('finance123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const DEFAULT_BRAND = 'Finance & Accounts';
  const [orgName, setOrgName] = useState<string>(() => {
    try {
      const raw = localStorage.getItem('finance_settings');
      if (!raw) return DEFAULT_BRAND;
      const data = JSON.parse(raw);
      return (data?.orgName && String(data.orgName).trim()) || DEFAULT_BRAND;
    } catch {
      return DEFAULT_BRAND;
    }
  });

  useEffect(() => {
    const onCustom = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail || {};
        if (detail && typeof detail.orgName === 'string') {
          setOrgName(detail.orgName.trim() || DEFAULT_BRAND);
        } else {
          const raw = localStorage.getItem('finance_settings');
          const data = raw ? JSON.parse(raw) : null;
          setOrgName((data?.orgName && String(data.orgName).trim()) || DEFAULT_BRAND);
        }
      } catch {
        setOrgName(DEFAULT_BRAND);
      }
    };
    window.addEventListener('finance_settings_updated', onCustom as EventListener);
    return () => window.removeEventListener('finance_settings_updated', onCustom as EventListener);
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = await loginWithDetails(username, password);
    if (!result.ok) setError(result.error || 'Invalid credentials. Please check your username and password.');
    else navigate('/finance', { replace: true });
  };

  return (
    <AuthShell
      title={orgName}
      subtitle="General ledger, department revenue, and consolidated reports"
      badgeText="Accounts"
      icon={<Wallet className="h-6 w-6" />}
      error={error}
      companyName={orgName}
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="finance-username">Username</Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="finance-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              required
              autoComplete="username"
              autoFocus
              className="pl-10 h-11"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="finance-password">Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="finance-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              required
              autoComplete="current-password"
              className="pl-10 pr-10 h-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button type="submit" disabled={loading} className="w-full h-11 font-semibold">
          {loading ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>
    </AuthShell>
  );
}
