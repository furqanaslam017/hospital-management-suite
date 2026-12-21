import React from 'react';
import { indoorApi } from '../Indoor lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PageHeader from '@/components/shared/PageHeader';
import StatCard from '@/components/shared/StatCard';
import {
  Download,
  Printer,
  BarChart3,
  DollarSign,
  ShoppingCart,
  Receipt,
  TrendingUp,
  Package,
  AlertTriangle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const fmtPKR = (n: number) =>
  `PKR ${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 3 })}`;

const dateOnly = (d: Date | string) => {
  const x = new Date(d);
  if (isNaN(x.getTime())) return '';
  return x.toISOString().split('T')[0];
};

const IndoorReports: React.FC = () => {
  const today = new Date();
  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const [from, setFrom] = React.useState(dateOnly(first));
  const [to, setTo] = React.useState(dateOnly(today));
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [overview, setOverview] = React.useState<any | null>(null);
  const [cashTotal, setCashTotal] = React.useState(0);
  const [monthSales, setMonthSales] = React.useState(0);
  const [inventoryStats, setInventoryStats] = React.useState({
    totalInventory: 0,
    lowStock: 0,
    outOfStock: 0,
    stockValue: 0,
  });
  const [trend, setTrend] = React.useState<{ date: string; sales: number }[]>([]);

  const apply = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, cashRes, invRes, tr, sum, addRes] = await Promise.all([
        indoorApi.get('/analytics/overview', { params: { from, to } }),
        indoorApi.get('/sales', { params: { from, to, payment: 'cash', limit: 0 } }),
        indoorApi.get('/inventory'),
        indoorApi.get('/analytics/sales-trend', { params: { from, to } }),
        indoorApi.get('/sales/summary'),
        indoorApi.get('/add-stock', { params: { page: 1, limit: 200 } }),
      ]);

      setOverview(ov.data || {});
      const cash = Array.isArray(cashRes.data)
        ? cashRes.data.reduce((s: number, r: any) => s + Number(r.totalAmount || 0), 0)
        : 0;
      setCashTotal(cash);

      const inv = Array.isArray(invRes.data) ? invRes.data : [];
      const lowStock = inv.filter(
        (it: any) => Number(it.stock || 0) > 0 && Number(it.stock || 0) <= Number(it.minStock ?? 5)
      ).length;
      const outOfStock = inv.filter((it: any) => Number(it.stock || 0) <= 0).length;
      const addItems = Array.isArray(addRes?.data?.items)
        ? addRes.data.items
        : Array.isArray(addRes?.data)
          ? addRes.data
          : [];
      const totalInventory = addItems.reduce((sumVal: number, r: any) => {
        const units =
          r?.totalItems != null
            ? Number(r.totalItems)
            : Number(r.quantity || 0) * Number(r.packQuantity || 1);
        return sumVal + units;
      }, 0);
      const stockValue = addItems.reduce((sumVal: number, r: any) => {
        const units =
          r?.totalItems != null
            ? Number(r.totalItems)
            : Number(r.quantity || 0) * Number(r.packQuantity || 1);
        const unit =
          r?.unitSalePrice != null
            ? Number(r.unitSalePrice)
            : r?.salePricePerPack && r?.packQuantity
              ? Number(r.salePricePerPack) / Number(r.packQuantity)
              : Number(r?.unitBuyPrice || 0);
        return sumVal + units * unit;
      }, 0);
      setInventoryStats({ totalInventory, lowStock, outOfStock, stockValue });

      const daily = Array.isArray(tr.data)
        ? tr.data.map((d: any) => ({ date: d.date, sales: Number(d.sales || 0) }))
        : [];
      setTrend(daily);

      const monthAmt = Number(sum?.data?.month?.totalAmount || 0);
      setMonthSales(monthAmt);
    } catch (e: any) {
      setError(e?.message || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    apply();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const downloadCsv = () => {
    const lines: string[] = [];
    const o = overview || {};
    lines.push('Metric,Value');
    lines.push(`Total Sales,${o.totalRevenue || 0}`);
    lines.push(`Total Purchases,${o.totalPurchases || 0}`);
    lines.push(`Total Expenses,${o.totalExpenses || 0}`);
    lines.push(`Total Profit,${o.netProfit || 0}`);
    lines.push(`Monthly Profit (Sales Margin),${o.netProfit || 0}`);
    lines.push(`Cash Sales,${cashTotal}`);
    lines.push(`This Month's Sales,${monthSales}`);
    lines.push(`Total Inventory,${inventoryStats.totalInventory}`);
    lines.push(`Low Stock Items,${inventoryStats.lowStock}`);
    lines.push(`Out of Stock Items,${inventoryStats.outOfStock}`);
    lines.push(`Total Stock Value,${inventoryStats.stockValue}`);
    lines.push('');
    lines.push('Date,Sales');
    trend.forEach((d) => lines.push(`${d.date},${d.sales}`));
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report_${from}_to_${to}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 100);
  };

  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Daily Summary Report"
        description="Indoor pharmacy revenue, purchases, expenses, and inventory valuation"
        icon={<BarChart3 className="h-5 w-5" />}
        actions={
          <>
            <Button variant="outline" onClick={downloadCsv}>
              <Download className="h-4 w-4 mr-1.5" /> Download
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-1.5" /> Print
            </Button>
          </>
        }
      />

      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <Input
            type="date"
            className="w-40"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <span className="text-muted-foreground">—</span>
          <Input
            type="date"
            className="w-40"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          <Button onClick={apply} disabled={loading}>
            Apply
          </Button>
          {loading && <span className="text-sm text-muted-foreground">Loading...</span>}
          {error && <span className="text-sm text-destructive">{error}</span>}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Sales"
          value={fmtPKR(overview?.totalRevenue || 0)}
          icon={<DollarSign className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Total Purchases"
          value={fmtPKR(overview?.totalPurchases || 0)}
          icon={<ShoppingCart className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Total Expenses"
          value={fmtPKR(overview?.totalExpenses || 0)}
          icon={<Receipt className="h-5 w-5" />}
          tone="danger"
        />
        <StatCard
          label="Total Profit"
          value={fmtPKR(overview?.netProfit || 0)}
          icon={<TrendingUp className="h-5 w-5" />}
          tone={(overview?.netProfit || 0) >= 0 ? 'primary' : 'danger'}
        />
        <StatCard
          label="Monthly Profit (Margin)"
          value={fmtPKR(overview?.netProfit || 0)}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="secondary"
        />
        <StatCard
          label="Cash Sales"
          value={fmtPKR(cashTotal)}
          icon={<DollarSign className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="This Month's Sales"
          value={fmtPKR(monthSales)}
          icon={<BarChart3 className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Total Inventory"
          value={Number(inventoryStats.totalInventory).toLocaleString()}
          icon={<Package className="h-5 w-5" />}
          tone="secondary"
        />
        <StatCard
          label="Low Stock Items"
          value={inventoryStats.lowStock}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="warning"
        />
        <StatCard
          label="Out of Stock Items"
          value={inventoryStats.outOfStock}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="danger"
        />
        <StatCard
          label="Total Stock Value"
          value={fmtPKR(inventoryStats.stockValue)}
          icon={<Package className="h-5 w-5" />}
          tone="primary"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Monthly Sales</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      color: 'hsl(var(--foreground))',
                    }}
                  />
                  <Bar dataKey="sales" fill="#0369A1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">
              Comparison: Sales, Purchases, Expenses
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { name: 'Sales', value: Number(overview?.totalRevenue || 0) },
                    { name: 'Purchases', value: Number(overview?.totalPurchases || 0) },
                    { name: 'Expenses', value: Number(overview?.totalExpenses || 0) },
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      color: 'hsl(var(--foreground))',
                    }}
                  />
                  <Bar dataKey="value" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default IndoorReports;
