import React, { useState } from 'react';
import { Eye, EyeOff, Stethoscope, Lock, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '../contexts/AuthContext';
import { API_URL } from '@/lib/api';
import { useNavigate } from 'react-router-dom';
import { AuthShell } from '@/components/shared/AuthShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const LoginForm = () => {
  const DEFAULT_BRAND = 'Hospital Management System';
  const [hospitalName, setHospitalName] = React.useState<string>(
    localStorage.getItem('hospitalName') || DEFAULT_BRAND
  );

  React.useEffect(() => {
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const API_BASE = API_URL ? `${API_URL}/api` : '/api';

    const loadSettings = async (attempt = 0) => {
      try {
        const res = await fetch(`${API_BASE}/settings`);
        if (res.status === 503 && attempt < 2 && !cancelled) {
          retryTimer = setTimeout(() => loadSettings(attempt + 1), 1500);
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        const name = (data?.hospitalName || '').trim();
        const logo = (data?.hospitalLogo || '').trim();
        if (!cancelled) {
          if (name) {
            setHospitalName(name);
            try { localStorage.setItem('hospitalName', name); } catch {}
          } else {
            setHospitalName(DEFAULT_BRAND);
            try { localStorage.setItem('hospitalName', DEFAULT_BRAND); } catch {}
          }
          if (logo) {
            try { localStorage.setItem('hospitalLogo', logo); } catch {}
          }
        }
      } catch {}
    };

    loadSettings();
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, []);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { loginWithDetails } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const result = await loginWithDetails(username, password);

    if (result.ok) {
      toast({
        title: 'Login Successful',
        description: `Welcome to ${hospitalName}`,
      });
      setTimeout(() => {
        const storedUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        if (storedUser.role === 'receptionist') {
          navigate('/reception');
        } else {
          navigate('/tokens');
        }
      }, 300);
    } else {
      const msg = result.error || 'Invalid username or password. Please verify your credentials.';
      setError(msg);
      toast({
        title: 'Login Failed',
        description: msg,
        variant: 'destructive',
      });
    }

    setIsLoading(false);
  };

  return (
    <AuthShell
      title={hospitalName}
      subtitle="Enter clinical or administrative credentials to sign in"
      badgeText="OPD Core"
      icon={<Stethoscope className="h-6 w-6" />}
      error={error}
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
              placeholder="e.g. admin or reception"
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
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button type="submit" className="w-full h-11 font-semibold" disabled={isLoading}>
          {isLoading ? 'Authenticating...' : 'Sign In to Workspace'}
        </Button>
      </form>
    </AuthShell>
  );
};

export default LoginForm;
