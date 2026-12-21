import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  UserPlus,
  CalendarCheck,
  BarChart2,
  RotateCcw,
  BookOpen,
  ClipboardList,
  Settings,
  Users,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  History,
  Calculator,
} from 'lucide-react';
import { useSettings } from '@/contexts/SettingsContext';
import { useAuth } from '@/contexts/AuthContext';

export type AdminSidebarProps = {
  collapsed?: boolean;
  onToggle?: () => void;
};

const navItems = [
  // Requested order first (IPD moved to custom dropdown below)
  // Removed Pharmacy and Lab from hospital sidebar
  // Remaining items
  { path: '/tokens', label: 'Generate Token', icon: <ClipboardList className="w-5 h-5" /> },
  { path: '/today-tokens', label: "Today's Tokens", icon: <CalendarCheck className="w-5 h-5" /> },
  { path: '/token-history', label: 'Token History', icon: <History className="w-5 h-5" /> },
  { path: '/departments', label: 'Departments', icon: <ClipboardList className="w-5 h-5" /> },
  { path: '/search', label: 'Search Patients', icon: <Search className="w-5 h-5" /> },
  { path: '/doctors', label: 'Doctors', icon: <UserPlus className="w-5 h-5" /> },
  { path: '/users', label: 'Users', icon: <Users className="w-5 h-5" /> },
  { path: '/audit', label: 'Audit', icon: <ClipboardList className="w-5 h-5" /> },
  { path: '/backup', label: 'Backup', icon: <RotateCcw className="w-5 h-5" /> },
  { path: '/settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
];

const AdminSidebar: React.FC<AdminSidebarProps> = ({ collapsed = false, onToggle }) => {
  const { settings } = useSettings();
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [openMenus, setOpenMenus] = useState<{ [key: string]: boolean }>({ staff: false, reports: false });

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + '/');

  // Role-based visibility: Receptionist sees only specified items
  const visibleItems = React.useMemo(() => {
    if (user?.role === 'receptionist') {
      return [
        { path: '/tokens', label: 'Generate Token', icon: <ClipboardList className="w-5 h-5" /> },
        { path: '/today-tokens', label: "Today's Tokens", icon: <CalendarCheck className="w-5 h-5" /> },
        { path: '/token-history', label: 'Token History', icon: <History className="w-5 h-5" /> },
        { path: '/search', label: 'Search Patients', icon: <Search className="w-5 h-5" /> },
      ];
    }
    return navItems;
  }, [user]);

  // Precompute IPD state for rendering (avoid IIFE in JSX)
  const staffActive = location.pathname === '/staff' || location.pathname.startsWith('/staff/');
  const reportsActive = location.pathname === '/reports' || location.pathname.startsWith('/reports/');
  const reportsOpen = !!openMenus['reports'];
  const staffOpen = !!openMenus['staff'];

  return (
    <aside
      className={`fixed top-0 left-0 h-screen bg-card border-r border-border flex flex-col transition-[width] duration-200 z-20 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Brand + toggle */}
      <div className="h-16 border-b border-border flex items-center px-3 gap-2">
        {!collapsed && (
          <div className="min-w-0">
            <div className="font-semibold text-sm text-foreground leading-tight truncate">
              {settings.hospitalName || 'Hospital Management Suite'}
            </div>
            <div className="text-xs text-primary font-medium truncate">
 HMS OS &bull; {(user?.role || 'admin').replace(/\b\w/g, c => c.toUpperCase())}
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={onToggle}
          className="ml-auto inline-flex items-center justify-center w-8 h-8 rounded-md hover:bg-accent text-foreground transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
        {/* Staff dropdown */}
        <div className="space-y-1" key="staff-group">
          <div
            className={`flex items-center rounded-md px-2.5 h-10 text-sm transition-colors ${
              collapsed ? 'justify-center' : 'gap-3'
            } ${staffActive ? 'bg-primary text-primary-foreground font-medium' : 'text-foreground hover:bg-accent'}`}
            title="Staff"
          >
            <span className={`${staffActive ? 'text-primary-foreground' : 'text-primary'} inline-flex shrink-0`}>
              <Users className="w-4 h-4" />
            </span>
            {!collapsed && (
              <>
                <Link to="/staff" className="flex-1 truncate">Staff</Link>
                <button
                  type="button"
                  aria-label={staffOpen ? 'Collapse Staff menu' : 'Expand Staff menu'}
                  onClick={() => setOpenMenus((p) => ({ ...p, staff: !p.staff }))}
                  className={`ml-auto inline-flex items-center justify-center w-6 h-6 rounded ${
                    staffActive ? 'hover:bg-primary-foreground/15' : 'hover:bg-muted'
                  }`}
                >
                  {staffOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              </>
            )}
          </div>
          {!collapsed && staffOpen && (
            <div className="ml-7 space-y-1 border-l border-border pl-2">
              {[
                { to: '/staff/daily', label: 'Daily View' },
                { to: '/staff/monthly', label: 'Monthly View' },
                { to: '/staff/management', label: 'Staff Management' },
                { to: '/staff/realtime', label: 'Realtime Attendance' },
                { to: '/staff/settings', label: 'Settings' },
              ].map((link) => {
                const subActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`flex items-center h-8 px-2.5 rounded-md text-xs transition-colors ${
                      subActive
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
        {/* Reports dropdown */}
        <div className="space-y-1" key="reports-group">
          <div
            className={`flex items-center rounded-md px-2.5 h-10 text-sm transition-colors ${
              collapsed ? 'justify-center' : 'gap-3'
            } ${reportsActive ? 'bg-primary text-primary-foreground font-medium' : 'text-foreground hover:bg-accent'}`}
            title="Reports"
          >
            <span className={`${reportsActive ? 'text-primary-foreground' : 'text-primary'} inline-flex shrink-0`}>
              <BookOpen className="w-4 h-4" />
            </span>
            {!collapsed && (
              <>
                <Link to="/reports/dashboard" className="flex-1 truncate">Reports</Link>
                <button
                  type="button"
                  aria-label={reportsOpen ? 'Collapse Reports menu' : 'Expand Reports menu'}
                  onClick={() => setOpenMenus((p) => ({ ...p, reports: !p.reports }))}
                  className={`ml-auto inline-flex items-center justify-center w-6 h-6 rounded ${
                    reportsActive ? 'hover:bg-primary-foreground/15' : 'hover:bg-muted'
                  }`}
                >
                  {reportsOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              </>
            )}
          </div>
          {!collapsed && reportsOpen && (
            <div className="ml-7 space-y-1 border-l border-border pl-2">
              {[
                { to: '/reports/dashboard', label: 'Dashboard' },
                { to: '/reports/expenses', label: 'Expenses' },
                { to: '/reports/expense-departments', label: 'Expense Departments' },
                { to: '/reports/trend', label: 'Trend' },
                { to: '/reports/doctors', label: 'Doctors' },
                { to: '/reports/transactions', label: 'Transactions' },
              ].map((link) => {
                const subActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`flex items-center h-8 px-2.5 rounded-md text-xs transition-colors ${
                      subActive
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
        {visibleItems.map((item) => {
          const active = isActive(item.path);
          if (item.path === '/staff-attendance' || item.path === '/reports') return null;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`group flex items-center rounded-md px-2.5 h-10 text-sm transition-colors ${
                collapsed ? 'justify-center' : 'gap-3'
              } ${
                active
                  ? 'bg-primary text-primary-foreground font-medium'
                  : 'text-foreground hover:bg-accent'
              }`}
              title={item.label}
              aria-current={active ? 'page' : undefined}
            >
              <span className={`${active ? 'text-primary-foreground' : 'text-primary'} inline-flex shrink-0`}>{item.icon}</span>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer: brand link + logout */}
      <div className="p-3 border-t border-border space-y-2">
        {!collapsed && (
          <div className="text-center text-xs text-muted-foreground pb-1">
            <a
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline font-medium"
            >
              Hospital Management Suite
            </a>{' '}
            &bull; v2.0
          </div>
        )}
        <button
          type="button"
          onClick={() => { logout(); navigate('/login'); }}
          className={`w-full inline-flex items-center justify-center rounded-md border border-destructive/30 h-9 ${
            collapsed ? 'px-0' : 'gap-2 px-3'
          } hover:bg-destructive/10 text-destructive text-xs font-medium transition-colors`}
        >
          <LogOut className="w-4 h-4" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
