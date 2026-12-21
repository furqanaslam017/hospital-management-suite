import React from 'react';
import { indoorApi } from '@/Indoor lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import { Eye, Plus, Building2, Trash2, CreditCard, RotateCcw } from 'lucide-react';

type Supplier = {
  _id: string;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  taxId?: string;
  totalPurchases?: number;
  totalPaid?: number;
  pendingPayments?: number;
  lastOrder?: string;
};

const emptyForm: Partial<Supplier> = {
  name: '',
  contactPerson: '',
  phone: '',
  email: '',
  address: '',
  taxId: '',
};

const IndoorSuppliers: React.FC = () => {
  const [rows, setRows] = React.useState<Supplier[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  const [form, setForm] = React.useState<Partial<Supplier>>(emptyForm);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);

  const [payOpenId, setPayOpenId] = React.useState<string | null>(null);
  const [payAmount, setPayAmount] = React.useState('');
  const [payMethod, setPayMethod] = React.useState('');
  const [payNote, setPayNote] = React.useState('');

  const [viewOpenId, setViewOpenId] = React.useState<string | null>(null);
  const [viewLoading, setViewLoading] = React.useState(false);
  const [viewData, setViewData] = React.useState<{
    purchases: any[];
    totalAmount: number;
    count: number;
  } | null>(null);

  const [retOpenId, setRetOpenId] = React.useState<string | null>(null);
  const [retLoading, setRetLoading] = React.useState(false);
  const [retRows, setRetRows] = React.useState<any[]>([]);

  const [deleteTargetId, setDeleteTargetId] = React.useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setErr(null);
    try {
      const { data } = await indoorApi.get('/suppliers');
      setRows(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setErr(e?.message || 'Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  };

  const openReturns = async (id: string) => {
    setRetOpenId(id);
    setRetLoading(true);
    setRetRows([]);
    try {
      const { data } = await indoorApi.get('/supplier-returns/history');
      const list = Array.isArray(data)
        ? data.filter((r: any) => String(r.supplierId) === String(id))
        : [];
      setRetRows(list);
    } catch {
      setRetRows([]);
    } finally {
      setRetLoading(false);
    }
  };

  React.useEffect(() => {
    load();
  }, []);

  const onSave = async () => {
    try {
      if (!form.name?.trim()) return;
      if (editingId) {
        await indoorApi.put(`/suppliers/${editingId}`, form);
      } else {
        await indoorApi.post('/suppliers', form);
      }
      setForm(emptyForm);
      setEditingId(null);
      setFormOpen(false);
      await load();
    } catch (e: any) {
      setErr(e?.message || 'Save failed');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await indoorApi.delete(`/suppliers/${deleteTargetId}`);
      setDeleteTargetId(null);
      await load();
    } catch (e: any) {
      setErr(e?.message || 'Delete failed');
    }
  };

  const openView = async (id: string) => {
    try {
      setViewOpenId(id);
      setViewLoading(true);
      setViewData(null);
      const { data } = await indoorApi.get(`/purchases/supplier/${id}`);
      const normalized = Array.isArray(data?.purchases)
        ? data
        : { purchases: [], totalAmount: 0, count: 0 };
      setViewData(normalized);
    } catch {
      setViewData({ purchases: [], totalAmount: 0, count: 0 });
    } finally {
      setViewLoading(false);
    }
  };

  const onAddPayment = async () => {
    if (!payOpenId) return;
    const amt = Number(payAmount);
    if (!amt || !isFinite(amt) || amt <= 0) return;
    try {
      await indoorApi.post(`/suppliers/${payOpenId}/payments`, {
        amount: amt,
        method: payMethod,
        note: payNote,
      });
      setPayAmount('');
      setPayMethod('');
      setPayNote('');
      setPayOpenId(null);
      await load();
    } catch (e: any) {
      setErr(e?.message || 'Payment failed');
    }
  };

  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Suppliers"
        description="Manage indoor pharmacy vendor profiles, payments, and return history"
        icon={<Building2 className="h-5 w-5" />}
        actions={
          <Button
            onClick={() => {
              setEditingId(null);
              setForm(emptyForm);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4 mr-1.5" /> Add Supplier
          </Button>
        }
      />

      {err && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {err}
        </div>
      )}

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="p-6 text-sm text-muted-foreground">Loading...</div>
          ) : rows.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Building2 className="h-6 w-6" />}
                title="No suppliers found"
                description="Add a supplier to start recording invoices and payments."
                action={
                  <Button
                    onClick={() => {
                      setEditingId(null);
                      setForm(emptyForm);
                      setFormOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-1.5" /> Add Supplier
                  </Button>
                }
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead className="text-right">Total Purchases</TableHead>
                  <TableHead className="text-right">Total Paid</TableHead>
                  <TableHead className="text-right">Pending</TableHead>
                  <TableHead>Last Order</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((s) => (
                  <TableRow key={s._id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="tabular-nums">{s.phone || '-'}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(s.totalPurchases || 0).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(s.totalPaid || 0).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-medium">
                      {Number(s.pendingPayments || 0).toFixed(2)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {s.lastOrder ? new Date(s.lastOrder).toLocaleDateString() : '-'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setPayOpenId(s._id)}
                        >
                          <CreditCard className="h-3.5 w-3.5 mr-1" />
                          Payment
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          title="View History"
                          onClick={() => openView(s._id)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openReturns(s._id)}
                        >
                          <RotateCcw className="h-3.5 w-3.5 mr-1" />
                          Returns
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteTargetId(s._id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(retOpenId)}
        onOpenChange={(open) => {
          if (!open) {
            setRetOpenId(null);
            setRetRows([]);
          }
        }}
      >
        <DialogContent className="max-w-3xl bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle>Supplier Returns</DialogTitle>
            <DialogDescription>
              {retLoading ? 'Loading...' : `${retRows.length} return(s)`}
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-auto border border-border rounded-lg max-h-80">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Medicine</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {retRows.map((r: any, idx: number) => (
                  <TableRow key={idx}>
                    <TableCell className="tabular-nums">
                      {r.date ? new Date(r.date).toLocaleString() : '-'}
                    </TableCell>
                    <TableCell>{r.invoiceNumber || '-'}</TableCell>
                    <TableCell>{r.medicineName || '-'}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(r.amount || 0).toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
                {retRows.length === 0 && !retLoading && (
                  <TableRow>
                    <TableCell className="text-center text-muted-foreground py-6" colSpan={4}>
                      No returns
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!open) {
            setFormOpen(false);
            setEditingId(null);
            setForm(emptyForm);
          }
        }}
      >
        <DialogContent className="max-w-2xl bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Update Supplier' : 'Add Supplier'}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 py-2">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input
                placeholder="Name"
                value={form.name || ''}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Contact Person</Label>
              <Input
                placeholder="Contact Person"
                value={form.contactPerson || ''}
                onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Phone</Label>
              <Input
                placeholder="Phone"
                value={form.phone || ''}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input
                placeholder="Email"
                value={form.email || ''}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Address</Label>
              <Input
                placeholder="Address"
                value={form.address || ''}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Tax ID</Label>
              <Input
                placeholder="Tax ID"
                value={form.taxId || ''}
                onChange={(e) => setForm((f) => ({ ...f, taxId: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
                setForm(emptyForm);
              }}
            >
              Cancel
            </Button>
            <Button onClick={onSave}>{editingId ? 'Update' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(payOpenId)}
        onOpenChange={(open) => {
          if (!open) {
            setPayOpenId(null);
            setPayAmount('');
            setPayMethod('');
            setPayNote('');
          }
        }}
      >
        <DialogContent className="max-w-lg bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle>Add Payment</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 py-2">
            <div className="space-y-1">
              <Label>Amount</Label>
              <Input
                type="number"
                placeholder="Amount"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Method</Label>
              <Input
                placeholder="Method"
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Note</Label>
              <Input
                placeholder="Note"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setPayOpenId(null);
                setPayAmount('');
                setPayMethod('');
                setPayNote('');
              }}
            >
              Cancel
            </Button>
            <Button onClick={onAddPayment}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(viewOpenId)}
        onOpenChange={(open) => {
          if (!open) {
            setViewOpenId(null);
            setViewData(null);
          }
        }}
      >
        <DialogContent className="max-w-3xl bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle>Supplier History</DialogTitle>
            <DialogDescription>
              {viewLoading
                ? 'Loading...'
                : viewData
                  ? `${viewData.count} purchases, Total ${Number(viewData.totalAmount || 0).toFixed(2)}`
                  : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-auto border border-border rounded-lg max-h-80">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Medicine</TableHead>
                  <TableHead className="text-right">Packs</TableHead>
                  <TableHead className="text-right">Units</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Invoice</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {viewData &&
                  viewData.purchases.map((p: any) => (
                    <TableRow key={p._id}>
                      <TableCell className="tabular-nums">
                        {p.purchaseDate ? new Date(p.purchaseDate).toLocaleDateString() : '-'}
                      </TableCell>
                      <TableCell>{p.medicineName || p.medicine?.name || '-'}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {Number(p.quantity || 0)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {Number(
                          p.totalItems || Number(p.quantity || 0) * Number(p.packQuantity || 1)
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {Number(p.totalPurchaseAmount || 0).toFixed(2)}
                      </TableCell>
                      <TableCell>{p.invoiceNumber || '-'}</TableCell>
                    </TableRow>
                  ))}
                {(!viewData || viewData.purchases.length === 0) && !viewLoading && (
                  <TableRow>
                    <TableCell className="text-center text-muted-foreground py-6" colSpan={6}>
                      No purchases
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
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
            <DialogTitle>Delete Supplier</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this supplier? This action cannot be undone.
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

export default IndoorSuppliers;
