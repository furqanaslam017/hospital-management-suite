import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useFinanceAuth } from '@/Finance contexts/AuthContext';
import ThemeToggle from '@/components/ThemeToggle';
import {
  FlaskConical,
  Pill,
  Building2,
  Users,
  Settings,
  LogOut,
  Home,
  Menu,
  X,
} from 'lucide-react';

export default function FinanceLayout() {
  const { user, logout } = useFinanceAuth();
  const location = useLocation();
  const isActive = (p: string) => location.pathname.startsWith(p);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const DEFAULT_BRAND = 'Finance & Accounts';
  const [orgName, setOrgName] = React.useState<string>(() => {
    try {
      const raw = localStorage.getItem('finance_settings');
      if (!raw) return DEFAULT_BRAND;
      const data = JSON.parse(raw);
      return (data?.orgName && String(data.orgName).trim()) || DEFAULT_BRAND;
    } catch {
      return DEFAULT_BRAND;
    }
  });

  React.useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'finance_settings') {
        try {
          const data = e.newValue ? JSON.parse(e.newValue) : null;
          setOrgName((data?.orgName && String(data.orgName).trim()) || DEFAULT_BRAND);
        } catch {
          setOrgName(DEFAULT_BRAND);
        }
      }
    };
    window.addEventListener('storage', onStorage);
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
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('finance_settings_updated', onCustom as EventListener);
    };
  }, []);

  const primaryLinks = [
    { to: '/finance/lab', label: 'Lab Finance', icon: FlaskConical },
    { to: '/finance/pharmacy', label: 'Pharmacy Finance', icon: Pill },
    { to: '/finance/hospital', label: 'Hospital Finance', icon: Building2 },
  ];

  const adminLinks = [
    { to: '/finance/users', label: 'Users', icon: Users },
    { to: '/finance/settings', label: 'Settings', icon: Settings },
  ];

  const renderLinks = (onSelect?: () => void) => (
    <>
      <div className="space-y-1">
        {primaryLinks.map(({ to, label, icon: Icon }) => {
          const active = isActive(to);
          return (
            <Link
              key={to}
              to={to}
              onClick={onSelect}
              aria-current={active ? 'page' : undefined}
              className={`flex items-center gap-2.5 px-3 h-9 rounded-md text-sm transition-colors ${
                active
                  ? 'bg-primary text-primary-foreground font-medium'
                  : 'text-foreground hover:bg-accent'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </div>
      <div className="h-px bg-border my-3" />
      <div className="space-y-1">
        {adminLinks.map(({ to, label, icon: Icon }) => {
          const active = isActive(to);
          return (
            <Link
              key={to}
              to={to}
              onClick={onSelect}
              aria-current={active ? 'page' : undefined}
              className={`flex items-center gap-2.5 px-3 h-9 rounded-md text-sm transition-colors ${
                active
                  ? 'bg-primary text-primary-foreground font-medium'
                  : 'text-foreground hover:bg-accent'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      <aside className="w-60 bg-card border-r border-border sticky top-0 h-screen hidden md:flex flex-col shrink-0">
        <div className="h-16 px-4 border-b border-border flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-md bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shrink-0">
            AM
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-sm text-foreground leading-tight truncate">{orgName}</div>
            <div className="text-xs text-muted-foreground truncate">
              {user ? `Signed in: ${user.username}` : 'Finance Portal'}
            </div>
          </div>
        </div>
        <nav className="p-3 flex-1 overflow-y-auto">
          {renderLinks()}
        </nav>
        <div className="p-3 border-t border-border">
          <button
            type="button"
            onClick={logout}
            className="w-full inline-flex items-center justify-center gap-2 h-9 px-3 rounded-md border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-medium transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-16 bg-card border-b border-border sticky top-0 z-30">
          <div className="h-full px-4 md:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-border text-foreground hover:bg-accent"
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              >
                {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
              <div className="min-w-0">
                <div className="text-sm md:text-base font-semibold text-foreground truncate">
                  {orgName}
                </div>
                <div className="text-xs text-muted-foreground hidden sm:block truncate">
                  Executive &amp; Department Financial Ledger
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium h-9 px-3 rounded-md border border-border text-foreground hover:bg-accent transition-colors"
                title="Go to Module Portal"
              >
                <Home className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Portal</span>
              </Link>
              <ThemeToggle />
              <button
                type="button"
                onClick={logout}
                className="md:hidden inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-medium"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </header>

        {/* Mobile navigation drawer */}
        {mobileOpen && (
          <nav className="md:hidden bg-card border-b border-border p-3 space-y-1">
            {renderLinks(() => setMobileOpen(false))}
          </nav>
        )}

        {/* Full-width main content */}
        <main className="p-4 md:p-6 w-full flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
