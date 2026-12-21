import React from 'react';
import { LogOut, ExternalLink, Home, Menu } from 'lucide-react';
import { useSettings } from '@/contexts/SettingsContext';
import { useAuth } from '@/contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import ThemeToggle from '@/components/ThemeToggle';

type HeaderProps = {
  onMenuToggle?: () => void;
};

const Header: React.FC<HeaderProps> = ({ onMenuToggle }) => {
  const { settings } = useSettings();
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="fixed top-0 left-0 right-0 h-16 z-30 bg-card border-b border-border transition-colors">
      <div className="h-full px-4 flex items-center justify-between gap-3">
        {/* Left: Hamburger & Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onMenuToggle}
            className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-border text-foreground hover:bg-accent transition-colors shrink-0"
            aria-label="Toggle sidebar"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground font-bold text-xs shrink-0">
 HMS
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-foreground leading-tight flex items-center gap-2 truncate">
                <span className="truncate">{settings.hospitalName || 'Hospital Management Suite'}</span>
                <span className="text-xs font-medium px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 hidden sm:inline-flex shrink-0">
 HMS
                </span>
              </div>
              <span className="text-xs text-muted-foreground hidden sm:inline">
                {(user?.role || 'admin').replace(/\b\w/g, c => c.toUpperCase())} Console
              </span>
            </div>
          </div>
        </div>

        {/* Right: Portal home, Theme & Actions */}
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
            className="hidden md:inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium px-2"
          >
 hospital-management-suite <ExternalLink className="w-3 h-3" />
          </a>

          <ThemeToggle />

          <button
            type="button"
            onClick={() => { logout(); navigate('/login'); }}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-medium transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
