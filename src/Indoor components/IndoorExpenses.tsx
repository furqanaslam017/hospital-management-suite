import React from 'react';
import { indoorApi } from '../Indoor lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { Plus, Search as SearchIcon, Trash2, Pencil, DollarSign } from 'lucide-react';

type Expense = { id: string; date: string; type: string; amount: number; notes: string };

const fmtPKR = (n: number) =>
  `PKR ${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const IndoorExpenses: React.FC = () => {
  const today = new Date();
  const iso = (d: Date) => d.toISOString().split('T')[0];

  const [rows, setRows] = React.useState<Expense[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [from, setFrom] = React.useState('');
  const [to, setTo] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState('All Types');
  const [minAmount, setMinAmount] = React.useState<number>(0);
  const [q, setQ] = React.useState('');

  const [showDialog, setShowDialog] = React.useState(false);
  const [editId, setEditId] = React.useState<string | null>(null);
  const [formType, setFormType] = React.useState('Other');
  const [formDate, setFormDate] = React.useState(iso(today));
  const [formAmount, setFormAmount] = React.useState<number>(0);
  const [formNotes, setFormNotes] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const [deleteTargetId, setDeleteTargetId] = React.useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await indoorApi.get('/expenses');
      setRows(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e?.response?.data?.error || e?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  };
  React.useEffect(() => {
    load();
  }, []);

  const allTypes = React.useMemo(() => {
    const s = new Set<string>();
    rows.forEach((r) => r.type && s.add(r.type));
    return ['All Types', ...Array.from(s).sort((a, b) => a.localeCompare(b))];
  }, [rows]);

  const filtered = React.useMemo(() => {
    const fromD = from ? new Date(from) : null;
    const toD = to ? new Date(to) : null;
    const lowerQ = q.trim().toLowerCase();
    return rows.filter((r) => {
      const d = new Date(r.date);
      if (fromD && d < fromD) return false;
      if (toD) {
        const t = new Date(toD);
        t.setHours(23, 59, 59, 999);
        if (d > t) return false;
      }
      if (typeFilter !== 'All Types' && r.type !== typeFilter) return false;
      if (minAmount && Number(r.amount || 0) < minAmount) return false;
      if (lowerQ && !(r.notes || '').toLowerCase().includes(lowerQ)) return false;
      return true;
    });
  }, [rows, from, to, typeFilter, minAmount, q]);

  const openAdd = () => {
    setEditId(null);
    setFormType('Other');
    setFormAmount(0);
    setFormDate(iso(today));
    setFormNotes('');
    setShowDialog(true);
  };
  const openEdit = (r: Expense) => {
    setEditId(r.id);
    setFormType(r.type || 'Other');
    setFormAmount(r.amount || 0);
    setFormDate(r.date || iso(today));
    setFormNotes(r.notes || '');
    setShowDialog(true);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const payload = {
        type: formType || 'Other',
        amount: Number(formAmount) || 0,
        date: formDate,
        notes: formNotes,
      } as any;
      if (editId) await indoorApi.put(`/expenses/${editId}`, payload);
      else await indoorApi.post('/expenses', payload);
      setShowDialog(false);
      await load();
    } catch (e: any) {
      setError(e?.response?.data?.error || e?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await indoorApi.delete(`/expenses/${deleteTargetId}`);
      setDeleteTargetId(null);
      await load();
    } catch (e: any) {
      setError(e?.response?.data?.error || e?.message || 'Failed to delete');
    }
  };

  const totalAmount = React.useMemo(
    () => filtered.reduce((s, r) => s + Number(r.amount || 0), 0),
    [filtered]
  );

  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Expense Tracker"
        description="Log and filter indoor pharmacy operational expenses"
        icon={<DollarSign className="h-5 w-5" />}
        actions={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4 mr-1.5" /> Add New Expense
          </Button>
        }
      />

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div className="md:col-span-2 space-y-1">
              <Label>Date Range</Label>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
                <Input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Expense Type</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                {allTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Minimum Amount</Label>
              <Input
                type="number"
                value={minAmount}
                onChange={(e) => setMinAmount(parseFloat(e.target.value) || 0)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 space-y-0">
          <CardTitle className="text-base">Expenses</CardTitle>
          <div className="relative w-full sm:w-64">
            <SearchIcon className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search expenses..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="text-sm text-muted-foreground py-4">Loading...</div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<DollarSign className="h-6 w-6" />}
              title="No expenses found"
              description="No expenses match the selected criteria."
              action={
                <Button size="sm" onClick={openAdd}>
                  <Plus className="h-4 w-4 mr-1.5" /> Add Expense
                </Button>
              }
            />
          ) : (
            <div className="space-y-2">
              {filtered.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 border border-border bg-muted/30 rounded-lg px-4 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                      <DollarSign className="h-4 w-4" />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge variant="outline">{r.type || 'Other'}</Badge>
                      <span className="text-muted-foreground tabular-nums">{r.date}</span>
                      {r.notes && (
                        <span className="text-foreground text-sm truncate max-w-md">
                          {r.notes}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className={`${
                        r.type === 'Customer Refund'
                          ? 'text-destructive'
                          : 'text-foreground'
                      } font-semibold tabular-nums mr-1`}
                    >
                      {fmtPKR(r.amount)}
                    </div>
                    <Button size="sm" variant="outline" onClick={() => openEdit(r)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleteTargetId(r.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-border text-sm text-muted-foreground tabular-nums">
            Total (filtered): <b className="text-foreground">{fmtPKR(totalAmount)}</b>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-md bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle>{editId ? 'Edit Expense' : 'Add Expense'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Type</Label>
              <Input value={formType} onChange={(e) => setFormType(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Date</Label>
              <Input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Amount</Label>
              <Input
                type="number"
                value={formAmount}
                onChange={(e) => setFormAmount(parseFloat(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <Input value={formNotes} onChange={(e) => setFormNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deleteTargetId)}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null);
        }}
      >
        <DialogContent className="sm:max-w-md bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle>Delete Expense</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this expense record?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTargetId(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default IndoorExpenses;
