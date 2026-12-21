import React from 'react';
import { useSettings } from '@/Pharmacy contexts/PharmacySettingsContext';
import { useAuth } from '@/Pharmacy contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Wifi,
  WifiOff,
  Moon,
  Sun,
  User,
  Home,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

interface EnhancedHeaderProps {
  isUrdu: boolean; // ignored; Urdu removed
  setIsUrdu: (value: boolean) => void; // ignored; Urdu removed
  isDarkMode?: boolean;
  setIsDarkMode?: (value: boolean) => void;
  currentUser?: any;
  onProfileClick?: () => void;
  onSettingsClick?: () => void;
}

const EnhancedHeader: React.FC<EnhancedHeaderProps> = ({
  isDarkMode = false,
  setIsDarkMode,
  currentUser,
  onProfileClick,
}) => {
  const { settings } = useSettings();
  const auth = useAuth();
  const navigate = useNavigate();
  const [isOnline, setIsOnline] = React.useState(navigator.onLine);

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const t = {
    online: 'Online',
    offline: 'Offline',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    profile: 'Profile',
  };

  return (
    <header className="h-16 flex items-center justify-between px-4 md:px-6 bg-card border-b border-border gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <h1 className="text-base md:text-lg font-semibold text-foreground truncate">
          {settings.companyName || 'Pharmacy Management'}
        </h1>
        <Badge variant={isOnline ? 'success' : 'destructive'} className="flex items-center gap-1 shrink-0">
          {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
          <span>{isOnline ? t.online : t.offline}</span>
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

        {/* Dark Mode Toggle */}
        {setIsDarkMode && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsDarkMode(!isDarkMode)}
            aria-label="Toggle theme"
          >
            {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span className="hidden md:inline">
              {isDarkMode ? t.lightMode : t.darkMode}
            </span>
          </Button>
        )}

        {/* User Dropdown */}
        {currentUser && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <User className="h-4 w-4" />
                <span className="hidden md:inline">{currentUser.name}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="truncate">
                {settings.companyName || 'Pharmacy Management'}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {onProfileClick && (
                <DropdownMenuItem onClick={onProfileClick}>{t.profile}</DropdownMenuItem>
              )}
              <DropdownMenuItem
                onClick={() => {
                  try { auth?.logout(); } catch {}
                  try { navigate('/pharmacy/login', { replace: true }); } catch {}
                }}
                className="text-destructive focus:text-destructive"
              >
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
};

export default EnhancedHeader;
