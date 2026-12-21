import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataPagination } from '@/components/shared/DataPagination';
import { useTokens } from '@/hooks/useApi';
import { DollarSign, FileText, Download, RefreshCw } from 'lucide-react';

type Txn = {
  date: string;
  type: 'revenue' | 'expense';
  description: string;
  amount: number;
};

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const TransactionsPage: React.FC = () => {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = React.useState<number>(now.getMonth());
  const [selectedYear, setSelectedYear] = React.useState<number>(now.getFullYear());
  const firstOfMonth = new Date();
  firstOfMonth.setDate(1);
  const pad = (n: number) => String(n).padStart(2, '0');
  const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const [range, setRange] = React.useState<{ from: string; to: string }>({
    from: isoDate(firstOfMonth),
    to: isoDate(now),
  });
  const years = React.useMemo(() => {
    const y = now.getFullYear();
    return Array.from({ length: 5 }, (_, i) => y - i);
  }, [now]);

  const [expenses, setExpenses] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const { data: tokensData = [] } = useTokens();
  const [typeFilter, setTypeFilter] = React.useState<'all' | 'revenue' | 'expense'>('all');
  const [query, setQuery] = React.useState('');
  const [minAmount, setMinAmount] = React.useState('');
  const [maxAmount, setMaxAmount] = React.useState('');
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('asc');
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 10;

  const loadExpenses = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      try {
        const resRange = await fetch(`/api/expenses?from=${range.from}&to=${range.to}`);
        if (resRange.ok) {
          const list = await resRange.json();
          setExpenses(Array.isArray(list) ? list : []);
          return;
        }
      } catch {
        // fall back
      }
      const month = (selectedMonth + 1).toString();
      const year = selectedYear.toString();
      const res = await fetch(`/api/expenses?month=${month}&year=${year}`);
      if (!res.ok) throw new Error('Failed to load expenses');
      const list = await res.json();
      setExpenses(Array.isArray(list) ? list : []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load expenses');
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear, range.from, range.to]);

  React.useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  React.useEffect(() => {
    setPage(1);
  }, [selectedMonth, selectedYear, typeFilter, query, minAmount, maxAmount, sortOrder]);

  const txns: Txn[] = React.useMemo(() => {
    const inRange = (d: Date) =>
      new Date(`${range.from}T00:00:00`) <= d && d <= new Date(`${range.to}T23:59:59`);

    const tokenTxns: Txn[] = (Array.isArray(tokensData) ? tokensData : [])
      .filter((t: any) => {
        const d = new Date(t.dateTime);
        return inRange(d);
      })
      .filter((t: any) => String(t?.status || '').toLowerCase() !== 'returned')
      .map((t: any) => ({
        date: new Date(t.dateTime).toLocaleDateString(),
        type: 'revenue' as const,
        description: `Token #${t.tokenNumber} - ${t.patientName || 'Patient'}`,
        amount: Math.max(0, (Number(t.finalFee || 0) || 0) - (Number(t.refundAmount || 0) || 0)),
      }));

    const expenseTxns: Txn[] = (Array.isArray(expenses) ? expenses : []).map((e: any) => ({
      date: new Date(e.date).toLocaleDateString(),
      type: 'expense' as const,
      description: e.description || e.title || 'Expense',
      amount: Number(e.amount) || 0,
    }));

    return [...tokenTxns, ...expenseTxns]
      .filter((it) => !!it.date)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [tokensData, expenses, range.from, range.to]);

  const filteredTxns = React.useMemo(() => {
    let list = txns;
    if (typeFilter !== 'all') list = list.filter((t) => t.type === typeFilter);
    if (query.trim()) list = list.filter((t) => (t.description || '').toLowerCase().includes(query.toLowerCase()));
    const minVal = minAmount !== '' ? parseFloat(minAmount) : null;
    const maxVal = maxAmount !== '' ? parseFloat(maxAmount) : null;
    if (minVal !== null && !Number.isNaN(minVal)) list = list.filter((t) => t.amount >= minVal);
    if (maxVal !== null && !Number.isNaN(maxVal)) list = list.filter((t) => t.amount <= maxVal);
    return [...list].sort((a, b) => {
      const da = new Date(a.date).getTime();
      const db = new Date(b.date).getTime();
      return sortOrder === 'asc' ? da - db : db - da;
    });
  }, [txns, typeFilter, query, minAmount, maxAmount, sortOrder]);

  const total = filteredTxns.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filteredTxns.slice(start, Math.min(start + PAGE_SIZE, total));

  const exportCsv = () => {
    if (filteredTxns.length === 0) return;
    const csv = [
      ['Date', 'Type', 'Description', 'Amount'],
      ...filteredTxns.map((t) => [t.date, t.type, t.description, String(t.amount)]),
    ]
      .map((r) => r.join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions-${months[selectedMonth]}-${selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6 bg-background text-foreground">
      <PageHeader
        title="Financial Transactions Ledger"
        description="Unified chronological register of consultation revenues and operating expenses."
        icon={<FileText className="h-5 w-5" />}
        actions={
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" onClick={loadExpenses} disabled={loading}>
              <RefreshCw className="h-4 w-4" />
              <span>Refresh</span>
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={exportCsv}>
              <Download className="h-4 w-4" />
              <span>Export CSV</span>
            </Button>
          </div>
        }
      />

      {/* Period & Filter Controls */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Select value={String(selectedMonth)} onValueChange={(v) => setSelectedMonth(parseInt(v, 10))}>
              <SelectTrigger className="w-36 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map((m, idx) => (
                  <SelectItem key={m} value={String(idx)}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={String(selectedYear)} onValueChange={(v) => setSelectedYear(parseInt(v, 10))}>
              <SelectTrigger className="w-28 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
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
              <Button type="button" variant="outline" size="sm" onClick={loadExpenses}>
                Apply
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border">
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as any)}>
              <SelectTrigger className="w-36 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="revenue">Revenue</SelectItem>
                <SelectItem value="expense">Expenses</SelectItem>
              </SelectContent>
            </Select>
            <Input
              className="h-9 w-56"
              placeholder="Search description..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Input
              className="h-9 w-32"
              type="number"
              placeholder="Min amount"
              value={minAmount}
              onChange={(e) => setMinAmount(e.target.value)}
            />
            <Input
              className="h-9 w-32"
              type="number"
              placeholder="Max amount"
              value={maxAmount}
              onChange={(e) => setMaxAmount(e.target.value)}
            />
            <Select value={sortOrder} onValueChange={(v) => setSortOrder(v as any)}>
              <SelectTrigger className="w-32 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="asc">Date Asc</SelectItem>
                <SelectItem value="desc">Date Desc</SelectItem>
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setTypeFilter('all');
                setQuery('');
                setMinAmount('');
                setMaxAmount('');
                setSortOrder('asc');
              }}
            >
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base tabular-nums">
            <FileText className="h-5 w-5 text-primary" />
            <span>Transactions &mdash; {range.from} to {range.to}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="text-sm text-muted-foreground">Loading…</div>
          ) : error ? (
            <div className="text-sm text-destructive">{error}</div>
          ) : filteredTxns.length === 0 ? (
            <EmptyState
              icon={<DollarSign className="h-6 w-6" />}
              title="No transactions found"
              description="No revenue or expense entries match the active period and filters."
            />
          ) : (
            <div className="space-y-3">
              {pageItems.map((t, i) => (
                <div
                  key={`${t.type}-${t.date}-${i}`}
                  className={`flex items-center justify-between gap-4 p-4 rounded-lg border border-border border-l-4 ${
                    t.type === 'revenue'
                      ? 'bg-emerald-500/10 border-l-emerald-500'
                      : 'bg-destructive/10 border-l-destructive'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-medium text-foreground truncate">{t.description}</div>
                    <div className="text-xs text-muted-foreground tabular-nums mt-0.5">{t.date}</div>
                  </div>
                  <div
                    className={`font-semibold tabular-nums shrink-0 ${
                      t.type === 'revenue'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-destructive'
                    }`}
                  >
                    {t.type === 'revenue' ? '+' : '-'}Rs. {t.amount.toLocaleString()}
                  </div>
                </div>
              ))}

              <DataPagination
                page={currentPage}
                limit={PAGE_SIZE}
                total={total}
                disabled={loading}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TransactionsPage;
