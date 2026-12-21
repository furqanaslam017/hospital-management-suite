import React from 'react';
import { Hospital, User, LogOut, ExternalLink, Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '../contexts/AuthContext';
import ThemeToggle from '@/components/ThemeToggle';

const HospitalHeader = () => {
  const { user, logout } = useAuth();
  const DEFAULT_NAME = 'Hospital Management Suite';
  const [hospitalName, setHospitalName] = React.useState(DEFAULT_NAME);

  React.useEffect(() => {
    const storedName = localStorage.getItem('hospitalName') || DEFAULT_NAME;
    setHospitalName(storedName);
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'hospitalName') {
        setHospitalName(e.newValue || DEFAULT_NAME);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-card border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 gap-3">
          {/* Left Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-md bg-primary flex items-center justify-center text-primary-foreground shrink-0">
              <Hospital className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold tracking-tight text-foreground truncate">
                  {hospitalName}
                </h1>
                <span className="text-xs font-medium px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 hidden sm:inline-flex shrink-0">
 HMS
                </span>
              </div>
              <p className="text-xs text-muted-foreground hidden sm:block">Clinical &amp; Patient Operations OS</p>
            </div>
          </div>

          {/* Right User & Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium h-9 px-3 rounded-md border border-border text-foreground hover:bg-accent transition-colors"
              title="Go to Module Portal"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Portal</span>
            </Link>

            <a
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden lg:inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium px-2"
            >
 hospital-management-suite <ExternalLink className="w-3 h-3" />
            </a>

            <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground bg-muted px-3 py-1.5 rounded-md border border-border">
              <User className="h-4 w-4 text-primary" />
              <div className="text-right">
                <div className="font-semibold text-xs text-foreground">{user?.name}</div>
                <div className="text-xs capitalize text-primary font-medium">{user?.role}</div>
              </div>
            </div>

            <ThemeToggle />

            <Button
              onClick={logout}
              variant="outline"
              size="sm"
              className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default HospitalHeader;
