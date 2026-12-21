import React from 'react';
import { useTheme } from 'next-themes';
import { indoorApi } from '@/Indoor lib/api';
import { useIndoorAuth } from '@/Indoor contexts/AuthContext';
import {
  ShoppingCart,
  TrendingUp,
  DollarSign,
  Package,
  Boxes,
  AlertTriangle,
  Ban,
  LayoutDashboard,
} from 'lucide-react';
import IndoorPOS from '@/Indoor components/IndoorPOS';
import IndoorInventory from '@/Indoor components/IndoorInventory';
import IndoorSalesHistory from '@/Indoor components/IndoorSalesHistory';
import IndoorPurchaseHistory from '@/Indoor components/IndoorPurchaseHistory';
import IndoorSuppliers from '@/Indoor components/IndoorSuppliers';
import IndoorReturns from '@/Indoor components/IndoorReturns';
import IndoorSupplierReturnHistory from '@/Indoor components/IndoorSupplierReturnHistory';
import IndoorCart from '@/Indoor components/IndoorCart';
import IndoorSidebar from '@/Indoor components/IndoorSidebar';
import IndoorHeader from '@/Indoor components/IndoorHeader';
import IndoorSettings from '@/Indoor components/IndoorSettings';
import IndoorAuditLogs from '@/Indoor components/IndoorAuditLogs';
import IndoorUserManagement from '@/Indoor components/IndoorUserManagement';
import IndoorReports from '../Indoor components/IndoorReports';
import IndoorExpenses from '../Indoor components/IndoorExpenses';
import HospitalStaffAttendance from '../Indoor components/HospitalStaffAttendance';
import { IndoorSettingsProvider } from '@/Indoor contexts/SettingsContext';
import { Guidelines } from '@/components/Pharmacy components/Guidelines';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { EmptyState } from '@/components/shared/EmptyState';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

const IndoorDashboard: React.FC = () => {
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [overview, setOverview] = React.useState<any | null>(null);
  const [summary, setSummary] = React.useState<any | null>(null);
  const [recent, setRecent] = React.useState<any[]>([]);
  const [inventoryStats, setInventoryStats] = React.useState({
    totalInventory: 0,
    lowStock: 0,
    outOfStock: 0,
    stockValue: 0,
  });
  const [expiringSoon, setExpiringSoon] = React.useState<any[]>([]);

  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [overviewRes, summaryRes, recentRes, invRes, addStockRes] = await Promise.all([
          indoorApi.get('/analytics/overview'),
          indoorApi.get('/sales/summary'),
          indoorApi.get('/sales/recent'),
          indoorApi.get('/inventory'),
          indoorApi.get('/add-stock', { params: { page: 1, limit: 200 } }),
        ]);
        if (!alive) return;
        setOverview(overviewRes.data);
        setSummary(summaryRes.data);
        setRecent(Array.isArray(recentRes.data) ? recentRes.data : []);

        const inv = Array.isArray(invRes.data) ? invRes.data : [];
        const lowStock = inv.filter((it: any) => Number(it.stock || 0) > 0 && Number(it.stock || 0) <= Number((it.minStock ?? 5))).length;
        const outOfStock = inv.filter((it: any) => Number(it.stock || 0) <= 0).length;
        const lots = Array.isArray(addStockRes.data?.items)
          ? addStockRes.data.items
          : (Array.isArray(addStockRes.data) ? addStockRes.data : []);
        const totalInventory = lots.reduce((sum: number, r: any) => {
          const units = (r?.totalItems != null)
            ? Number(r.totalItems)
            : (Number(r.quantity || 0) * Number(r.packQuantity || 1));
          return sum + units;
        }, 0);
        const stockValue = lots.reduce((sum: number, r: any) => {
          const units = (r?.totalItems != null)
            ? Number(r.totalItems)
            : (Number(r.quantity || 0) * Number(r.packQuantity || 1));
          const unit = (r?.unitSalePrice != null)
            ? Number(r.unitSalePrice)
            : (r?.salePricePerPack && r?.packQuantity
              ? Number(r.salePricePerPack) / Number(r.packQuantity)
              : Number(r?.unitBuyPrice || 0));
          return sum + units * unit;
        }, 0);
        setInventoryStats({ totalInventory, lowStock, outOfStock, stockValue });

        const now = new Date();
        const soon = new Date();
        soon.setDate(soon.getDate() + 30);
        const exp = lots
          .filter((r: any) => r.expiryDate)
          .filter((r: any) => {
            const d = new Date(r.expiryDate);
            return d >= now && d <= soon;
          })
          .slice(0, 10);
        setExpiringSoon(
          exp.map((r: any) => ({
            name: r.medicineName || r.name || 'Unknown',
            expiryDate: r.expiryDate,
            remaining: r.totalItems ?? (Number(r.quantity || 0) * Number(r.packQuantity || 1)),
          }))
        );

        setErr(null);
      } catch (e: any) {
        setErr(e?.message || 'Failed to load');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (loading) return <div className="p-6 text-sm text-muted-foreground">Loading dashboard…</div>;
  if (err) return <div className="p-6 text-sm text-destructive">{String(err)}</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Indoor Pharmacy Overview"
        description="Real-time inpatient dispensing sales, stock valuation, and expiry monitoring."
        icon={<LayoutDashboard className="w-5 h-5" />}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Today's Sales"
          value={`Rs. ${(Number(summary?.today?.totalAmount || 0)).toLocaleString()}`}
          icon={<ShoppingCart className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="This Month's Sales"
          value={`Rs. ${(Number(summary?.month?.totalAmount || 0)).toLocaleString()}`}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Cash Sales"
          value={`Rs. ${(Number(summary?.cashToday || 0)).toLocaleString()}`}
          icon={<DollarSign className="h-5 w-5" />}
          tone="secondary"
        />
        <StatCard
          label="Total Purchases"
          value={`Rs. ${(Number(overview?.totalPurchases || 0)).toLocaleString()}`}
          icon={<Package className="h-5 w-5" />}
          tone="secondary"
        />
        <StatCard
          label="Total Inventory"
          value={`${Number(inventoryStats.totalInventory).toLocaleString()}`}
          icon={<Boxes className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Low Stock Items"
          value={`${inventoryStats.lowStock}`}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone={inventoryStats.lowStock > 0 ? 'warning' : 'secondary'}
        />
        <StatCard
          label="Out of Stock"
          value={`${inventoryStats.outOfStock}`}
          icon={<Ban className="h-5 w-5" />}
          tone={inventoryStats.outOfStock > 0 ? 'danger' : 'secondary'}
        />
        <StatCard
          label="Total Stock Value"
          value={`Rs. ${inventoryStats.stockValue.toLocaleString()}`}
          icon={<DollarSign className="h-5 w-5" />}
          tone="success"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Recent Sales</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[60vh] overflow-auto">
            {recent.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between border border-border rounded-md px-3 py-2 bg-muted/20"
              >
                <div className="min-w-0 pr-3">
                  <div className="font-medium text-sm text-foreground truncate">{r.medicine}</div>
                  <div className="text-xs text-muted-foreground">
                    Customer: {r.customer} &bull; {r.date} {r.time}
                  </div>
                </div>
                <div className="text-primary font-semibold text-sm tabular-nums shrink-0">
                  PKR {Number(r.amount || 0).toFixed(2)}
                </div>
              </div>
            ))}
            {recent.length === 0 && (
              <EmptyState
                title="No recent sales"
                description="New indoor dispensing transactions will appear here."
                className="py-8"
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Expiring Soon</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[60vh] overflow-auto">
            {expiringSoon.map((e, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between border border-border rounded-md px-3 py-2 bg-muted/20"
              >
                <div className="min-w-0 pr-3">
                  <div className="font-medium text-sm text-foreground truncate">{e.name}</div>
                  <div className="text-xs text-muted-foreground">
                    Expiry: {new Date(e.expiryDate).toLocaleDateString()}
                  </div>
                </div>
                <div className="text-xs font-medium text-muted-foreground tabular-nums shrink-0">
                  Units: {Number(e.remaining || 0)}
                </div>
              </div>
            ))}
            {expiringSoon.length === 0 && (
              <EmptyState
                title="No expiring medicines found"
                description="Items nearing expiry threshold will be listed here."
                className="py-8"
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const IndoorApp: React.FC = () => {
  const { logout, user } = useIndoorAuth();
  const [activeModule, setActiveModule] = React.useState<string>('dashboard');
  const { resolvedTheme, setTheme } = useTheme();
  const isDarkMode = resolvedTheme === 'dark';
  const setIsDarkMode = (v: boolean) => setTheme(v ? 'dark' : 'light');
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const toggleSidebar = () => setSidebarCollapsed((s) => !s);

  const hasAccess = (_module: string) => true;

  const renderActiveModule = () => {
    if (!hasAccess(activeModule)) {
      return <div className="p-8 text-destructive font-semibold">Access Denied</div>;
    }
    switch (activeModule) {
      case 'dashboard':
        return <IndoorDashboard />;
      case 'pos':
        return <IndoorPOS />;
      case 'inventory':
        return <IndoorInventory />;
      case 'suppliers':
        return <IndoorSuppliers />;
      case 'sales-history':
        return <IndoorSalesHistory />;
      case 'purchase-history':
        return <IndoorPurchaseHistory />;
      case 'return-history':
        return <IndoorSupplierReturnHistory />;
      case 'returns':
        return <IndoorReturns />;
      case 'reports':
        return <IndoorReports />;
      case 'cart':
        return <IndoorCart />;
      case 'guidelines':
        return <Guidelines isUrdu={false} />;
      case 'user-management':
        return <IndoorUserManagement />;
      case 'settings':
        return <IndoorSettings />;
      case 'audit-logs':
        return <IndoorAuditLogs />;
      case 'expenses':
        return <IndoorExpenses />;
      case 'staff-attendance':
        try {
          return <HospitalStaffAttendance isUrdu={false} />;
        } catch (error) {
          console.error('Hospital Staff Attendance Error:', error);
          return (
            <div className="p-6 bg-destructive/10 border border-destructive/30 rounded-lg">
              <h2 className="text-destructive font-semibold mb-1">Staff Attendance Component Error</h2>
              <p className="text-sm text-destructive/90">
                There was an error loading the Hospital Staff Attendance component.
              </p>
            </div>
          );
        }
      default:
        return <IndoorDashboard />;
    }
  };

  return (
    <IndoorSettingsProvider>
      <div className="min-h-screen bg-background text-foreground ltr">
        <div className="flex">
          <IndoorSidebar
            activeModule={activeModule}
            setActiveModule={setActiveModule}
            currentUser={user}
            onLogout={logout}
            collapsed={sidebarCollapsed}
            onToggle={toggleSidebar}
          />
          <div className="flex-1 min-w-0 flex flex-col overflow-x-hidden">
            {activeModule !== 'pos' && (
              <IndoorHeader isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />
            )}
            <main className="flex-1 p-4 md:p-6">
              {renderActiveModule()}
            </main>
          </div>
        </div>
      </div>
    </IndoorSettingsProvider>
  );
};

export default IndoorApp;
