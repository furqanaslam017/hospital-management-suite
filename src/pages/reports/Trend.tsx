import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { FileText, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { useTokens } from '@/hooks/useApi';

type MonthlyDetail = {
  date: string;
  description: string;
  amount: number;
  type: 'revenue' | 'expense';
};

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const ReportsTrend: React.FC = () => {
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const years = useMemo(() => Array.from({ length: 5 }, (_, i) => now.getFullYear() - i), [now]);

  const { data: tokensData = [] } = useTokens();
  const [yearExpensesByMonth, setYearExpensesByMonth] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(false);

  const [selectedMonthDetails, setSelectedMonthDetails] = useState<string | null>(null);
  const [monthlyDetails, setMonthlyDetails] = useState<MonthlyDetail[]>([]);

  useEffect(() => {
    const loadYearExpenses = async () => {
      setLoading(true);
      try {
        const fetches = Array.from({ length: 12 }, (_, i) => i + 1).map(async (m) => {
          const res = await fetch(`/api/expenses?month=${m}&year=${selectedYear}`);
          if (!res.ok) return { m: m - 1, total: 0 };
          const list = await res.json();
          const total = (Array.isArray(list) ? list : []).reduce(
            (s: number, e: any) => s + (Number(e.amount) || 0),
            0
          );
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
    loadYearExpenses();
  }, [selectedYear]);

  const monthlyData = useMemo(() => {
    const tokens = Array.isArray(tokensData) ? tokensData : [];
    return months.map((label, idx) => {
      const monthRevenue = tokens.reduce((sum: number, t: any) => {
        const d = new Date(t.dateTime);
        if (d.getFullYear() !== selectedYear || d.getMonth() !== idx) return sum;
        const isReturned = String(t?.status || '').toLowerCase() === 'returned';
        if (isReturned) return sum;
        const refundAmount = Number(t?.refundAmount || 0) || 0;
        const base = Number(t?.finalFee || 0) || 0;
        return sum + Math.max(0, base - refundAmount);
      }, 0);
      const monthExpenses = yearExpensesByMonth[idx] || 0;
      return { month: label, revenue: monthRevenue, expenses: monthExpenses };
    });
  }, [tokensData, selectedYear, yearExpensesByMonth]);

  const openMonthDetails = async (monthIndex: number) => {
    try {
      const res = await fetch(`/api/expenses?month=${monthIndex + 1}&year=${selectedYear}`);
      const monthExpenses = res.ok ? await res.json() : [];
      const tokens = Array.isArray(tokensData) ? tokensData : [];
      const monthTokens = tokens.filter((token: any) => {
        const d = new Date(token.dateTime);
        return d.getMonth() === monthIndex && d.getFullYear() === selectedYear;
      });
      const details: MonthlyDetail[] = [
        ...monthTokens
          .filter((t: any) => String(t?.status || '').toLowerCase() !== 'returned')
          .map((token: any) => ({
            date: new Date(token.dateTime).toLocaleDateString(),
            description: `Token #${token.tokenNumber} - ${token.patientName}`,
            amount: (Number(token.finalFee || 0) || 0) - (Number(token.refundAmount || 0) || 0),
            type: 'revenue' as const,
          })),
        ...(Array.isArray(monthExpenses) ? monthExpenses : []).map((e: any) => ({
          date: new Date(e.date).toLocaleDateString(),
          description: e.description || 'Expense',
          amount: Number(e.amount) || 0,
          type: 'expense' as const,
        })),
      ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      setMonthlyDetails(details);
      setSelectedMonthDetails(months[monthIndex]);
    } catch {
      setMonthlyDetails([]);
      setSelectedMonthDetails(months[monthIndex]);
    }
  };

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6 bg-background text-foreground">
      <PageHeader
        title={`Monthly Financial Trend (${selectedYear})`}
        description="Click any month card to drill into individual revenue and expense entries."
        icon={<TrendingUp className="h-5 w-5" />}
        actions={
          <div className="flex items-center gap-3">
            {loading && <span className="text-xs text-muted-foreground">Loading…</span>}
            <Select
              value={String(selectedYear)}
              onValueChange={(v) => setSelectedYear(parseInt(v, 10))}
            >
              <SelectTrigger className="w-28 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      />

      <Card>
        <CardHeader className="border-b border-border bg-muted/30">
          <CardTitle className="text-base">Monthly Trend Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="p-4 md:p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {monthlyData.map((month, index) => {
              const net = month.revenue - month.expenses;
              const peak = Math.max(month.revenue, month.expenses);
              const pct = peak > 0 ? (month.revenue / peak) * 100 : 0;
              return (
                <button
                  type="button"
                  key={`month-card-${month.month}-${index}`}
                  onClick={() => openMonthDetails(index)}
                  className="text-left p-4 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors space-y-3"
                >
                  <div className="flex items-baseline justify-between">
                    <p className="font-semibold text-base text-foreground">{month.month}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">{selectedYear}</p>
                  </div>
                  <div className="space-y-1.5 text-sm tabular-nums">
                    <div className="flex justify-between items-center gap-3">
                      <span className="text-muted-foreground">Revenue</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        Rs. {month.revenue.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center gap-3">
                      <span className="text-muted-foreground">Expenses</span>
                      <span className="text-destructive font-semibold">
                        Rs. {month.expenses.toLocaleString()}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-primary h-2 rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-border">
                      <span className="font-medium text-foreground">Net</span>
                      <span
                        className={`font-bold ${
                          net >= 0 ? 'text-primary' : 'text-destructive'
                        }`}
                      >
                        Rs. {net.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedMonthDetails && (
            <Card className="mt-6">
              <CardHeader className="border-b border-border bg-muted/30">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>Details for {selectedMonthDetails} {selectedYear}</span>
                  <Button type="button" onClick={() => setSelectedMonthDetails(null)} variant="outline" size="sm">
                    Close
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 md:p-6">
                <div className="max-h-96 overflow-y-auto space-y-2.5">
                  {monthlyDetails.length === 0 ? (
                    <EmptyState
                      icon={<FileText className="h-6 w-6" />}
                      title="No transactions found for this month"
                      description="Select another month card above to view line items."
                    />
                  ) : (
                    monthlyDetails.map((detail, index) => (
                      <div
                        key={`detail-${detail.type}-${detail.date}-${detail.description}-${index}`}
                        className={`flex items-center justify-between gap-4 p-3.5 rounded-lg border border-border border-l-4 ${
                          detail.type === 'revenue'
                            ? 'bg-emerald-500/10 border-l-emerald-500'
                            : 'bg-destructive/10 border-l-destructive'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-foreground truncate">{detail.description}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">{detail.date}</p>
                        </div>
                        <span
                          className={`font-semibold text-sm tabular-nums shrink-0 ${
                            detail.type === 'revenue'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-destructive'
                          }`}
                        >
                          {detail.type === 'revenue' ? '+' : '-'}Rs. {detail.amount.toLocaleString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ReportsTrend;
