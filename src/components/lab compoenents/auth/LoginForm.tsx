import { useState, useEffect } from "react";
import { UserRole } from "@/lab types/user";
import { Eye, EyeOff, User, Lock, FlaskConical } from "lucide-react";
import { AuthShell } from "@/components/shared/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface LoginFormProps {
  onLogin: (role: UserRole) => void;
  onShowSignup: () => void;
}

const LoginForm = ({ onLogin }: LoginFormProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState({
    username: "",
    password: ""
  });
  const [labName, setLabName] = useState("Diagnostic Lab");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/lab/settings");
        if (!res.ok) return;
        const json = await res.json();
        const name = json?.lab?.labName || json?.labName;
        if (name && typeof name === 'string' && !name.includes('MedSync')) {
          setLabName(name);
        }
      } catch {}
    })();
  }, []);

  const handleLogin = async () => {
    if (!credentials.username || !credentials.password) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/lab/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: credentials.username,
          password: credentials.password,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        const mappedRole = data.role === "labTech" ? "lab-technician" : data.role;
        onLogin(mappedRole as UserRole);
      } else {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || 'Invalid username or password');
      }
    } catch (err) {
      setError((err as Error).message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleLogin();
  };

  return (
    <AuthShell
      title={labName}
      subtitle="Pathology samples, test directory, and lab reporting console"
      badgeText="Pathology"
      icon={<FlaskConical className="h-6 w-6" />}
      error={error}
      companyName={labName}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="lab-username">Username</Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="lab-username"
              type="text"
              value={credentials.username}
              onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
              placeholder="Enter your username"
              required
              autoComplete="username"
              autoFocus
              className="pl-10 h-11"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="lab-password">Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="lab-password"
              type={showPassword ? 'text' : 'password'}
              value={credentials.password}
              onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
              className="pl-10 pr-10 h-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          className="w-full h-11 font-semibold"
          disabled={loading || !credentials.username || !credentials.password}
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>
    </AuthShell>
  );
};

export default LoginForm;
