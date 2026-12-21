import React, { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataPagination } from '@/components/shared/DataPagination';
import { Plus, Download, Trash2, Settings, X, Receipt } from 'lucide-react';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const defaultExpenseCategories = [
  'Medical Supplies',
  'Equipment',
  'Utilities',
  'Staff Salary',
  'Maintenance',
  'Administrative',
  'Other',
];

const ReportsExpenses: React.FC = () => {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const years = useMemo(() => Array.from({ length: 5 }, (_, i) => now.getFullYear() - i), [now]);

  const [expenses, setExpenses] = useState<any[]>([]);
  const [pageExpenses, setPageExpenses] = useState<any[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<string[]>(defaultExpenseCategories);
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  useEffect(() => {
    const savedCategories = localStorage.getItem('labExpenseCategories');
    if (savedCategories) {
      try {
        const parsed = JSON.parse(savedCategories);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setExpenseCategories(parsed);
        }
      } catch {
        // Keep defaults
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('labExpenseCategories', JSON.stringify(expenseCategories));
  }, [expenseCategories]);

  const [expTotal, setExpTotal] = useState(0);
  const [expPage, setExpPage] = useState(1);
  const EXP_PAGE_SIZE = 10;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (expenseCategories.includes(trimmed)) {
      setError('Category already exists.');
      return;
    }
    setExpenseCategories((prev) => [...prev, trimmed]);
    setNewCategoryName('');
    setError(null);
  };

  const removeCategory = (categoryToRemove: string) => {
    if (expenseCategories.length <= 1) {
      setError('You must keep at least one category.');
      return;
    }
    setExpenseCategories((prev) => prev.filter((cat) => cat !== categoryToRemove));
  };

  const firstOfMonth = new Date();
  firstOfMonth.setDate(1);
  const pad = (n: number) => String(n).padStart(2, '0');
  const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const [range, setRange] = useState<{ from: string; to: string }>({
    from: isoDate(firstOfMonth),
    to: isoDate(now),
  });

  const [expenseForm, setExpenseForm] = useState({
    description: '',
    amount: 0,
    category: '',
    expenseDepartmentId: '',
    date: new Date().toISOString().split('T')[0],
  });

  const [expenseDepartments, setExpenseDepartments] = useState<any[]>([]);
  const [deptFilter, setDeptFilter] = useState<string>('all');

  const loadExpenses = async () => {
    try {
      setLoading(true);
      setError(null);
      try {
        const selectedDept = deptFilter && deptFilter !== 'all' ? deptFilter : '';
        const depQ = selectedDept ? `&expenseDepartmentId=${encodeURIComponent(selectedDept)}` : '';
        const resRange = await fetch(`/api/expenses?from=${range.from}&to=${range.to}${depQ}`);
        if (resRange.ok) {
          const rows = await resRange.json();
          const list = Array.isArray(rows) ? rows : [];
          setExpenses(list);
          const start = (expPage - 1) * EXP_PAGE_SIZE;
          setPageExpenses(list.slice(start, start + EXP_PAGE_SIZE));
          setExpTotal(list.length);
          return;
        }
      } catch {
        // fallback below
      }

      const month = (selectedMonth + 1).toString();
      const year = selectedYear.toString();
      const selectedDept2 = deptFilter && deptFilter !== 'all' ? deptFilter : '';
      const depQ2 = selectedDept2 ? `&expenseDepartmentId=${encodeURIComponent(selectedDept2)}` : '';
      const resPaged = await fetch(`/api/expenses?month=${month}&year=${year}&page=${expPage}&limit=${EXP_PAGE_SIZE}${depQ2}`);
      if (!resPaged.ok) throw new Error('Failed to load expenses (paged)');
      const jsonPaged = await resPaged.json();
      if (Array.isArray(jsonPaged?.data)) {
        setPageExpenses(jsonPaged.data);
        setExpTotal(Number(jsonPaged.total || 0));
      } else {
        setPageExpenses(Array.isArray(jsonPaged) ? jsonPaged : []);
        setExpTotal(Array.isArray(jsonPaged) ? jsonPaged.length : 0);
      }

      const resAll = await fetch(`/api/expenses?month=${month}&year=${year}${depQ2}`);
      if (!resAll.ok) throw new Error('Failed to load expenses (all)');
      const all = await resAll.json();
      setExpenses(Array.isArray(all) ? all : []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load expenses');
      setPageExpenses([]);
      setExpenses([]);
      setExpTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setExpPage(1);
  }, [selectedMonth, selectedYear, range.from, range.to, deptFilter]);

  useEffect(() => {
    loadExpenses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMonth, selectedYear, expPage, range.from, range.to, deptFilter]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/expense-departments');
        const list = await res.json();
        setExpenseDepartments(Array.isArray(list) ? list : []);
      } catch {
        setExpenseDepartments([]);
      }
    })();
  }, []);

  const filteredExpenses = useMemo(
    () =>
      (expenses || []).filter((e: any) => {
        const d = new Date(e.date || e.createdAt || e.expenseDate || '');
        return new Date(`${range.from}T00:00:00`) <= d && d <= new Date(`${range.to}T23:59:59`);
      }),
    [expenses, range.from, range.to]
  );

  const addExpense = async (payload?: any) => {
    const body = payload || {
      title: expenseForm.description || 'Expense',
      description: expenseForm.description,
      amount: parseFloat(String(expenseForm.amount || 0)),
      category: expenseForm.category,
      expenseDepartmentId: expenseForm.expenseDepartmentId || undefined,
      date: expenseForm.date,
    };
    try {
      setError(null);
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Failed to add expense');
      if (!payload) {
        setExpenseForm({
          description: '',
          amount: 0,
          category: '',
          expenseDepartmentId: '',
          date: new Date().toISOString().split('T')[0],
        });
      }
      await loadExpenses();
    } catch (e: any) {
      setError(e?.message || 'Failed to add expense');
    }
  };

  const deleteExpense = async (id: string) => {
    if (!confirm('Are you sure you want to delete this expense?')) return;
    try {
      setError(null);
      const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete expense');
      await loadExpenses();
    } catch (e: any) {
      setError(e?.message || 'Failed to delete expense');
    }
  };

  const exportExpensesToCSV = () => {
    if (filteredExpenses.length === 0) {
      setError('No expenses found for the selected period.');
      return;
    }
    const csv = [
      ['Date', 'Description', 'Category', 'Amount'],
      ...filteredExpenses.map((e: any) => [
        new Date(e.date).toLocaleDateString(),
        e.description,
        e.category || 'Uncategorized',
        e.amount,
      ]),
    ]
      .map((r) => r.join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expenses-${range.from}_to_${range.to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 md:p-6 space-y-6 bg-background text-foreground">
      <PageHeader
        title="Hospital Expenses"
        description="Log, categorize, and export operating expenses by cost center."
        icon={<Receipt className="h-5 w-5" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Dialog open={isCategoryManagerOpen} onOpenChange={setIsCategoryManagerOpen}>
              <DialogTrigger asChild>
                <Button type="button" variant="outline" size="sm">
                  <Settings className="w-4 h-4" />
                  <span>Manage Categories</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Manage Expense Categories</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      placeholder="New category name"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addCategory()}
                    />
                    <Button type="button" onClick={addCategory} size="sm">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {expenseCategories.map((category) => (
                      <div key={category} className="flex items-center justify-between p-2 border border-border rounded-md">
                        <span className="text-sm text-foreground">{category}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeCategory(category)}
                          disabled={expenseCategories.length <= 1}
                          aria-label={`Remove ${category}`}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" onClick={() => setIsCategoryManagerOpen(false)}>Done</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog>
              <DialogTrigger asChild>
                <Button type="button" id="reports-expenses-trigger" size="sm">
                  <Plus className="h-4 w-4" />
                  <span>Add Expense</span>
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Expense</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="description-exp">Description</Label>
                    <Input
                      id="description-exp"
                      value={expenseForm.description}
                      onChange={(e) => setExpenseForm((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Enter expense description"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="amount-exp">Amount (Rs.)</Label>
                    <Input
                      id="amount-exp"
                      type="number"
                      value={expenseForm.amount}
                      onChange={(e) => setExpenseForm((p) => ({ ...p, amount: parseFloat(e.target.value) || 0 }))}
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="category-exp">Category</Label>
                    <Select
                      value={expenseForm.category}
                      onValueChange={(v) => setExpenseForm((p) => ({ ...p, category: v }))}
                    >
                      <SelectTrigger id="category-exp">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {expenseCategories.map((cat) => (
                          <SelectItem key={`exp-cat-${cat}`} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="expense-department-exp">Expense Department</Label>
                    <Select
                      value={expenseForm.expenseDepartmentId}
                      onValueChange={(v) => setExpenseForm((p) => ({ ...p, expenseDepartmentId: v }))}
                    >
                      <SelectTrigger id="expense-department-exp">
                        <SelectValue placeholder="Select expense department" />
                      </SelectTrigger>
                      <SelectContent>
                        {expenseDepartments
                          .filter((d: any) => d && typeof d._id === 'string' && d._id.trim() !== '')
                          .map((d: any) => (
                            <SelectItem key={`expdep-${d._id}`} value={d._id}>
                              {d.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <Label htmlFor="date-exp">Date</Label>
                    <Input
                      id="date-exp"
                      type="date"
                      value={expenseForm.date}
                      onChange={(e) => setExpenseForm((p) => ({ ...p, date: e.target.value }))}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline">Cancel</Button>
                  </DialogClose>
                  <Button
                    type="button"
                    onClick={() => addExpense()}
                    disabled={!expenseForm.description || !expenseForm.amount}
                  >
                    Add Expense
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button type="button" variant="outline" size="sm" onClick={exportExpensesToCSV}>
              <Download className="h-4 w-4" />
              <span>Export CSV</span>
            </Button>
          </div>
        }
      />

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3 flex-wrap">
            <Select value={String(selectedMonth)} onValueChange={(v) => setSelectedMonth(parseInt(v, 10))}>
              <SelectTrigger className="w-36 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map((m, i) => (
                  <SelectItem key={m} value={String(i)}>{m}</SelectItem>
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
              <Button type="button" variant="outline" size="sm" onClick={loadExpenses} disabled={loading}>
                Apply
              </Button>
            </div>

            <Select value={deptFilter} onValueChange={(v) => setDeptFilter(v)}>
              <SelectTrigger className="h-9 w-56">
                <SelectValue placeholder="All expense departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All expense departments</SelectItem>
                {expenseDepartments
                  .filter((d: any) => d && typeof d._id === 'string' && d._id.trim() !== '')
                  .map((d: any) => (
                    <SelectItem key={`expdept-filter-${d._id}`} value={d._id}>
                      {d.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="p-3 rounded-md border border-destructive/30 bg-destructive/10 text-destructive text-sm">
          {error}
        </div>
      )}

      {expTotal === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={<Receipt className="h-6 w-6" />}
              title="No expenses recorded for this period"
              description="Add a new expense or widen the date filter above."
            />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-4 md:p-6 space-y-4">
            <div className="overflow-x-auto rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Expense Department</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageExpenses.map((expense: any, idx: number) => (
                    <TableRow key={`exp-${expense._id || expense.id || expense.date || idx}`}>
                      <TableCell className="tabular-nums whitespace-nowrap text-muted-foreground">
                        {new Date(expense.date).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">{expense.description}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{expense.category || 'Uncategorized'}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{expense.expenseDepartmentName || '—'}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        Rs. {Number(expense.amount).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          size="icon"
                          variant="destructive"
                          className="h-8 w-8"
                          aria-label="Delete expense"
                          onClick={() => deleteExpense(expense._id || expense.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <DataPagination
              page={expPage}
              limit={EXP_PAGE_SIZE}
              total={expTotal}
              disabled={loading}
              onPageChange={setExpPage}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ReportsExpenses;
