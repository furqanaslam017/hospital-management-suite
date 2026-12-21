import React from 'react';
import { useIndoorSettings } from '@/Indoor contexts/SettingsContext';
import { useIndoorAuth } from '@/Indoor contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Wifi, WifiOff, Sun, Moon, LogOut, Home, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

interface Props {
  isDarkMode?: boolean;
  setIsDarkMode?: (v: boolean) => void;
}

const IndoorHeader: React.FC<Props> = ({ isDarkMode = false, setIsDarkMode }) => {
  const { settings } = useIndoorSettings();
  const { logout, user } = useIndoorAuth();
  const nav = useNavigate();
  const [isOnline, setIsOnline] = React.useState(navigator.onLine);

  React.useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  return (
    <header className="h-16 flex items-center justify-between px-4 md:px-6 bg-card border-b border-border gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <h1 className="text-base md:text-lg font-semibold text-foreground truncate">
          {settings.companyName || 'Indoor Pharmacy'}
        </h1>
        <Badge variant={isOnline ? 'success' : 'destructive'} className="flex items-center gap-1 shrink-0">
          {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
          <span>{isOnline ? 'Online' : 'Offline'}</span>
        </Badge>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium h-9 px-3 rounded-md border border-border text-foreground hover:bg-accent transition-colors"
          title="Go to Module Portal"
        >
          <Home className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Portal</span>
        </Link>

        {setIsDarkMode && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsDarkMode(!isDarkMode)}
            aria-label="Toggle theme"
          >
            {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span className="hidden md:inline">{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
          </Button>
        )}

        <div className="hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-md border border-border bg-muted/50 text-xs font-medium text-foreground">
          <User className="h-3.5 w-3.5 text-primary" />
          <span>{user?.username || 'Staff'}</span>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => {
            logout();
            nav('/indoor/login', { replace: true });
          }}
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden md:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
};

export default IndoorHeader;
