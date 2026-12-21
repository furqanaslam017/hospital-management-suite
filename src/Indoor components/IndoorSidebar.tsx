import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { LayoutDashboard, ShoppingCart, Warehouse, Users, Building, Receipt, FileText, ArrowLeftRight, LineChart, HelpCircle, Clock, Calculator, Settings, LogOut, Stethoscope, Menu } from 'lucide-react';

interface SidebarProps {
  activeModule: string;
  setActiveModule: (module: string) => void;
  currentUser: any;
  onLogout: () => void;
  collapsed?: boolean;
  onToggle?: () => void;
}

const IndoorSidebar: React.FC<SidebarProps> = ({ activeModule, setActiveModule, currentUser, onLogout, collapsed = false, onToggle }) => {
  const BRAND_NAME = 'Indoor Pharmacy';
  const navigate = useNavigate();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'pos', label: 'Point of Sale', icon: ShoppingCart },
    { id: 'inventory', label: 'Inventory', icon: Warehouse },
    { id: 'suppliers', label: 'Suppliers', icon: Building },
    { id: 'sales-history', label: 'Sales History', icon: Receipt },
    { id: 'purchase-history', label: 'Purchase History', icon: FileText },
    { id: 'return-history', label: 'Return History', icon: ArrowLeftRight },
    { id: 'reports', label: 'Reports', icon: LineChart },
    { id: 'guidelines', label: 'Guidelines', icon: HelpCircle },
    { id: 'returns', label: 'Returns', icon: ArrowLeftRight },
    { id: 'audit-logs', label: 'Audit Logs', icon: Clock },
    { id: 'expenses', label: 'Expenses', icon: Calculator },
    { id: 'staff-attendance', label: 'Staff Attendance', icon: Stethoscope },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'user-management', label: 'User Management', icon: Users },
  ];

  const handleLogoutClick = () => {
    onLogout();
    navigate('/indoor/login', { replace: true });
  };

  // keyboard shortcuts similar to pharmacy
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement as HTMLElement)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || (document.activeElement as HTMLElement)?.isContentEditable) return;
      if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 'n') { e.preventDefault(); setActiveModule('pos'); }
      else if (!e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'i') { e.preventDefault(); setActiveModule('inventory'); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setActiveModule]);

  return (
    <aside className={`${collapsed ? 'w-16' : 'w-64'} bg-card border-r border-border flex flex-col transition-[width] duration-200 min-h-screen shrink-0`}>
      <div className={`h-16 border-b border-border flex items-center ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
        {!collapsed && (
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-foreground truncate">{BRAND_NAME}</h2>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
              <span className="truncate">{currentUser?.username || 'Admin'}</span>
              <span>&bull;</span>
              <span className="capitalize text-primary font-medium truncate">{currentUser?.role || 'User'}</span>
            </div>
          </div>
        )}
        {onToggle && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="shrink-0"
          >
            <Menu className="h-4 w-4" />
          </Button>
        )}
      </div>

      <nav className={`flex-1 ${collapsed ? 'p-2' : 'p-3'} space-y-1 overflow-y-auto`}>
        {menuItems.map((item) => {
          const Icon = item.icon as React.ComponentType<{ className?: string }>;
          const isActive = activeModule === item.id;
          return (
            <Button
              key={item.id}
              variant={isActive ? 'default' : 'ghost'}
              className={`w-full h-9 ${collapsed ? 'justify-center px-0' : 'justify-start px-3'} ${
                isActive ? '' : 'text-foreground hover:bg-accent'
              }`}
              onClick={() => setActiveModule(item.id)}
              title={collapsed ? item.label : undefined}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className={`h-4 w-4 shrink-0 ${!collapsed ? 'mr-2.5' : ''}`} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Button>
          );
        })}
      </nav>

      <div className={`${collapsed ? 'p-2' : 'p-3'} border-t border-border`}>
        <Button
          variant="outline"
          className={`w-full h-9 ${collapsed ? 'justify-center px-0' : ''} border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive`}
          onClick={handleLogoutClick}
          title={collapsed ? 'Logout' : undefined}
        >
          <LogOut className={`h-4 w-4 shrink-0 ${!collapsed ? 'mr-2' : ''}`} />
          {!collapsed && 'Logout'}
        </Button>
      </div>
    </aside>
  );
};

export default IndoorSidebar;
