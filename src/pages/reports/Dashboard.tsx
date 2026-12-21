import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';
import { useTokens } from '@/hooks/useApi';
import { BarChart3, TrendingUp, DollarSign, Users, Activity } from 'lucide-react';

type MonthDatum = { month: string; revenue: number; expenses: number };

const months = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const ReportsDashboard: React.FC = () => {
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const years = useMemo(() => Array.from({ length: 5 }, (_, i) => now.getFullYear() - i), [now]);
  const firstOfMonth = new Date();
  firstOfMonth.setDate(1);
  const pad = (n: number) => String(n).padStart(2, '0');
  const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const [range, setRange] = useState<{ from: string; to: string }>({
    from: isoDate(firstOfMonth),
    to: isoDate(now),
  });

  const { data: tokensData = [] } = useTokens();
  const [yearExpensesByMonth, setYearExpensesByMonth] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadExpenses = async () => {
      setLoading(true);
      try {
        const resRange = await fetch(`/api/expenses?from=${range.from}&to=${range.to}`);
        if (resRange.ok) {
          const list = await resRange.json();
          const map: Record<number, number> = {};
          (Array.isArray(list) ? list : []).forEach((e: any) => {
            const d = new Date(e.date || e.createdAt);
            const m = d.getMonth();
            map[m] = (map[m] || 0) + (Number(e.amount) || 0);
          });
          setYearExpensesByMonth(map);
          return;
        }
      } catch {
        // fall through to yearly
      }
      try {
        const fetches = Array.from({ length: 12 }, (_, i) => i + 1).map(async (m) => {
          const res = await fetch(`/api/expenses?month=${m}&year=${selectedYear}`);
          if (!res.ok) return { m: m - 1, total: 0 };
          const list = await res.json();
          const inRange = (d: Date) =>
            new Date(`${range.from}T00:00:00`) <= d && d <= new Date(`${range.to}T23:59:59`);
          const total = (Array.isArray(list) ? list : [])
            .filter((e: any) => inRange(new Date(e.date || e.createdAt || e.expenseDate || '')))
            .reduce((s: number, e: any) => s + (Number(e.amount) || 0), 0);
          return { m: m - 1, total };
        });
        const out = await Promise.all(fetches);
        const map: Record<number, number> = {};
        out.forEach(({ m, total }) => {
          map[m] = total;
        });
        setYearExpensesByMonth(map);
      } catch {
        setYearExpensesByMonth({});
      } finally {
        setLoading(false);
      }
    };
    loadExpenses();
  }, [selectedYear, range.from, range.to]);

  const monthlyData: MonthDatum[] = useMemo(() => {
    const tokens = Array.isArray(tokensData) ? tokensData : [];
    const inRange = (d: Date) =>
      new Date(`${range.from}T00:00:00`) <= d && d <= new Date(`${range.to}T23:59:59`);
    return months.map((label, idx) => {
      const monthRevenue = tokens.reduce((sum: number, t: any) => {
        const d = new Date(t.dateTime);
        if (!(inRange(d) && d.getMonth() === idx)) return sum;
        const isReturned = String(t?.status || '').toLowerCase() === 'returned';
        if (isReturned) return sum;
        const refundAmount = Number(t?.refundAmount || 0) || 0;
        const base = Number(t?.finalFee || 0) || 0;
        return sum + Math.max(0, base - refundAmount);
      }, 0);
      const monthExpenses = yearExpensesByMonth[idx] || 0;
      return { month: label, revenue: monthRevenue, expenses: monthExpenses };
    });
  }, [tokensData, range.from, range.to, yearExpensesByMonth]);

  const totals = useMemo(() => {
    const totalRevenue = monthlyData.reduce((s, m) => s + m.revenue, 0);
    const totalExpenses = monthlyData.reduce((s, m) => s + m.expenses, 0);
    const totalTokens = (Array.isArray(tokensData) ? tokensData : []).filter((t: any) => {
      const d = new Date(t.dateTime);
      return new Date(`${range.from}T00:00:00`) <= d && d <= new Date(`${range.to}T23:59:59`);
    }).length;
    const avgFee = totalTokens > 0 ? totalRevenue / totalTokens : 0;
    const departmentBreakdown: Record<string, number> = {};
    const departmentLabels: Record<string, string> = {};
    (Array.isArray(tokensData) ? tokensData : []).forEach((t: any) => {
      const d = new Date(t.dateTime);
      if (d.getFullYear() !== selectedYear) return;
      const isReturned = String(t?.status || '').toLowerCase() === 'returned';
      if (isReturned) return;
      const refundAmount = Number(t?.refundAmount || 0) || 0;
      const base = Number(t?.finalFee || 0) || 0;
      const rawDept = (t.department || 'Unknown').toString();
      const key = rawDept.trim().toLowerCase() || 'unknown';
      if (!departmentLabels[key]) {
        departmentLabels[key] =
          key === 'ipd' || key === 'opd'
            ? key.toUpperCase()
            : key
                .split(' ')
                .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                .join(' ');
      }
      departmentBreakdown[key] = (departmentBreakdown[key] || 0) + Math.max(0, base - refundAmount);
    });
    return {
      totalRevenue,
      totalExpenses,
      netIncome: totalRevenue - totalExpenses,
      totalTokens,
      averageFee: avgFee,
      departmentBreakdown,
      departmentLabels,
    };
  }, [monthlyData, tokensData, range.from, range.to, selectedYear]);

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6 bg-background text-foreground">
      <PageHeader
        title="Financial & Revenue Analytics"
        description="Analyze clinical revenue streams, departmental contribution, and expenses."
        icon={<BarChart3 className="h-5 w-5" />}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Select
              value={String(selectedYear)}
              onValueChange={(v) => setSelectedYear(parseInt(v, 10))}
            >
              <SelectTrigger className="w-28 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="date"
              className="h-9 w-40"
              value={range.from}
              onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="date"
              className="h-9 w-40"
              value={range.to}
              onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
            />
            <Button type="button" variant="outline" size="sm" onClick={() => setRange((r) => ({ ...r }))}>
              Apply
            </Button>
          </div>
        }
      />

      {loading && <div className="text-xs text-muted-foreground">Loading expenses…</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Revenue"
          value={`Rs. ${totals.totalRevenue.toLocaleString()}`}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Total Expenses"
          value={`Rs. ${totals.totalExpenses.toLocaleString()}`}
          icon={<DollarSign className="h-5 w-5" />}
          tone="danger"
        />
        <StatCard
          label="Net Income"
          value={`Rs. ${totals.netIncome.toLocaleString()}`}
          icon={<Activity className="h-5 w-5" />}
          tone={totals.netIncome >= 0 ? 'primary' : 'danger'}
        />
        <StatCard
          label="Total Patients"
          value={totals.totalTokens}
          icon={<Users className="h-5 w-5" />}
          tone="secondary"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        {Object.entries(totals.departmentBreakdown).map(([deptKey, revenue]) => {
          const dept = (totals as any).departmentLabels?.[deptKey] || deptKey;
          const pct = totals.totalRevenue > 0 ? (Number(revenue) / totals.totalRevenue) * 100 : 0;
          return (
            <Card key={deptKey} className="min-h-24 flex flex-col justify-between">
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground text-sm truncate">{dept}</span>
                  <span className="font-bold text-foreground text-base tabular-nums shrink-0">
                    Rs. {Number(revenue).toLocaleString()}
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                  <div className="bg-primary h-2 rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-muted-foreground text-xs font-medium tabular-nums">
                  {pct.toFixed(1)}% of total revenue
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Revenue vs Expenses with Net Income (Yearly)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={monthlyData.map((md) => ({
                  month: md.month,
                  revenue: md.revenue,
                  expenses: md.expenses,
                  net: md.revenue - md.expenses,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    borderColor: 'hsl(var(--border))',
                    color: 'hsl(var(--foreground))',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Bar dataKey="revenue" name="Revenue" fill="#0369A1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#64748B" radius={[4, 4, 0, 0]} />
                <Line
                  type="monotone"
                  dataKey="net"
                  name="Net Income"
                  stroke="#0EA5E9"
                  strokeWidth={2.5}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ReportsDashboard;
