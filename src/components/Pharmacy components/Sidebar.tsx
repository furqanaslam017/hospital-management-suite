
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { 
  LayoutDashboard,
  Package,
  ShoppingCart,
  Warehouse,
  Users,
  Building,
  ShieldCheck,
  Settings,
  LogOut,
  Clock,
  Calculator,
  UserCheck,
  Building2,
  Receipt,
  FileText,
  BarChart3,
  Database,
  ArrowLeftRight,
  LineChart,
  CreditCard,
  HelpCircle,
  Menu
} from 'lucide-react';


interface SidebarProps {
  activeModule: string;
  setActiveModule: (module: string) => void;
  currentUser: any;
  onLogout: () => void;
  isUrdu: boolean;
  collapsed?: boolean;
  onToggle?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  activeModule, 
  setActiveModule, 
  currentUser, 
  onLogout, 
  isUrdu,
  collapsed = false,
  onToggle
}) => {

  const BRAND_NAME = 'Pharmacy Management';
  const navigate = useNavigate();
  const text = {
    en: {
      dashboard: 'Dashboard',
      medicines: 'Medicines',
      medicineDatabase: '50K Database',
      pos: 'Point of Sale',
      inventory: 'Inventory',
      customers: 'Customers',
      suppliers: 'Suppliers',
      salesHistory: 'Sales History',
      purchaseHistory: 'Purchase History',
      returnHistory: 'Return History',
      
      staffAttendance: 'Staff Attendance',
      reports: 'Reports',
      guidelines: 'Guidelines',
      auditLogs: 'Audit Logs',
      expenses: 'Expenses',
      licenseManagement: 'Licenses',
      settings: 'Settings',
      logout: 'Logout',
      welcome: 'Welcome',
      enhancedReports: 'Analytics',
      creditOverview: 'Credit Overview',
      returns: 'Returns',
      prescriptions: 'Prescriptions',

    },
    ur: {
      dashboard: 'ڈیش بورڈ',
      medicines: 'ادویات',
      medicineDatabase: '50 ہزار ڈیٹابیس',
      pos: 'پوائنٹ آف سیل',
      inventory: 'انوینٹری',
      customers: 'کسٹمرز',
      suppliers: 'سپلائرز',
      salesHistory: 'سیلز ہسٹری',
      purchaseHistory: 'خریداری ہسٹری',
      returnHistory: 'ریٹرن ہسٹری',
      
      staffAttendance: 'عملے کی حاضری',
      reports: 'رپورٹس',
      guidelines: 'ہدایات',
      auditLogs: 'آڈٹ لاگز',
      expenses: 'اخراجات',
      licenseManagement: 'لائسنس',
      settings: 'سیٹنگز',
      logout: 'لاگ آؤٹ',
      welcome: 'خوش آمدید',
      enhancedReports: 'تجزیات',
      creditOverview: 'کریڈٹ اوورویو',
      returns: 'واپسی',
      prescriptions: 'پرچیان',

    }
  };

  const t = text.en;

  // Define all possible menu items
  const allMenuItems = [
    { id: 'dashboard', label: t.dashboard, icon: LayoutDashboard },
    { id: 'pos', label: t.pos, icon: ShoppingCart },
    { id: 'inventory', label: t.inventory, icon: Warehouse },
    { id: 'customers', label: t.customers, icon: Users },
    { id: 'suppliers', label: t.suppliers, icon: Building },
    { id: 'sales-history', label: t.salesHistory, icon: Receipt },
    { id: 'purchase-history', label: t.purchaseHistory, icon: FileText },
    { id: 'return-history', label: t.returnHistory, icon: ArrowLeftRight },
    { id: 'staff-attendance', label: t.staffAttendance, icon: UserCheck },
    { id: 'reports', label: t.reports, icon: LineChart },
    { id: 'guidelines', label: t.guidelines, icon: HelpCircle },
    { id: 'credit-overview', label: t.creditOverview, icon: CreditCard },
    { id: 'returns', label: t.returns, icon: ArrowLeftRight },
    
    { id: 'audit-logs', label: t.auditLogs, icon: Clock },
    { id: 'expenses', label: t.expenses, icon: Calculator },
    { id: 'settings', label: t.settings, icon: Settings }
  ];

  // Normalize role for safer checks (handles "Salesman", "sales man", etc.)
  const usernameNorm = (currentUser?.username || (currentUser as any)?.name || '')
    ?.toString?.()
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
  let roleNorm = (currentUser?.role || (currentUser as any)?.position || '')
    ?.toString?.()
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
  if (usernameNorm === 'salesman') roleNorm = 'salesman';

  // Map backend roles to pharmacy app roles
  const mapRole = (r?: string) => {
    switch (r) {
      case 'admin':
        return 'admin';
      case 'receptionist':
      case 'ipd':
        return 'staff';
      case 'doctor':
        return 'pharmacist';
      case 'salesman':
        return 'salesman';
      default:
        return r || 'staff';
    }
  };
  roleNorm = mapRole(roleNorm);

  // Filter menu items based on role
  const getMenuItemsForRole = (role?: string) => {
    switch (role) {
      case 'salesman':
      case 'staff':
        return allMenuItems.filter((m) =>
          ['dashboard', 'pos', 'inventory', 'customers', 'suppliers', 'sales-history', 'purchase-history', 'return-history', 'staff-attendance', 'returns', 'credit-overview'].includes(m.id)
        );
      case 'manager':
      case 'pharmacist':
        return allMenuItems.filter((m) =>
          ['dashboard', 'pos', 'inventory', 'customers', 'suppliers', 'sales-history', 'purchase-history', 'return-history', 'staff-attendance', 'returns', 'credit-overview'].includes(m.id)
        );
      case 'admin':
      default:
        return [
          ...allMenuItems,
          { id: 'user-management', label: 'User Management', icon: Users }
        ];
    }
  };

  const menuItems = getMenuItemsForRole(roleNorm);

  // Helper to handle logout and redirect (no full app reload)
  const handleLogoutClick = () => {
    onLogout();
    // Use router navigation to go to pharmacy login
    navigate('/pharmacy/login', { replace: true });
  };

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle shortcuts when not in input fields
      const activeTag = (document.activeElement as HTMLElement)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || (document.activeElement as HTMLElement)?.isContentEditable) return;

      // Ctrl + N - New Sale (Open POS)
      if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setActiveModule('pos');
      }
      // Shift + I - Inventory
      else if (!e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'i') {
        if (roleNorm === 'salesman' || roleNorm === 'staff') return; // block for salesman & staff
        e.preventDefault();
        setActiveModule('inventory');
      }
      // Ctrl + Shift + C - Customers
      else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'c') {
        if (roleNorm === 'salesman' || roleNorm === 'staff') return; // block for salesman & staff
        e.preventDefault();
        setActiveModule('customers');
      }
      // Ctrl + Shift + S - Suppliers
      else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 's') {
        if (roleNorm === 'salesman' || roleNorm === 'staff') return; // block for salesman & staff
        e.preventDefault();
        setActiveModule('suppliers');
      }
      // Shift + R - Reports
      else if (!e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'r') {
        if (roleNorm === 'salesman' || roleNorm === 'staff') return; // block for salesman & staff
        e.preventDefault();
        setActiveModule('reports');
      }
      // Shift + F - Focus Inventory search
      else if (!e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        try {
          // Ensure inventory module is active, then focus
          setActiveModule('inventory');
          setTimeout(() => {
            const input = document.getElementById('inventory-search-input') as HTMLInputElement | null;
            input?.focus();
          }, 50);
        } catch {}
      }
      // Ctrl + D - Focus POS search
      else if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        try {
          setActiveModule('pos');
          setTimeout(() => {
            const input = document.getElementById('pos-search-input') as HTMLInputElement | null;
            input?.focus();
          }, 50);
        } catch {}
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActiveModule, roleNorm]);

  return (
    <aside className={`${collapsed ? 'w-16' : 'w-64'} bg-card border-r border-border flex flex-col transition-[width] duration-200 min-h-screen shrink-0`}>
      {/* Header */}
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

      {/* Navigation Menu */}
      <nav className={`flex-1 ${collapsed ? 'p-2' : 'p-3'} space-y-1 overflow-y-auto`}>
        {menuItems.map((item) => {
          const Icon = item.icon;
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

      {/* Logout Button */}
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

export default Sidebar;