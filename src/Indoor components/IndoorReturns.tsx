import React from 'react';
import { indoorApi } from '../Indoor lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { Search, RotateCcw } from 'lucide-react';

type SaleItem = {
  _id: string;
  medicineId: string;
  medicineName?: string;
  quantity: number;
  price: number;
};

type Sale = {
  _id: string;
  billNo?: string;
  items: SaleItem[];
  totalAmount: number;
  paymentMethod?: string;
  customerName?: string;
  date: string;
};

type ReturnLine = { saleItemId: string; quantity: number; reason?: string };

const IndoorReturns: React.FC = () => {
  const today = new Date();
  const dateOnly = (d: Date | string) => {
    const x = new Date(d);
    if (isNaN(x.getTime())) return '';
    return x.toISOString().split('T')[0];
  };

  const [tab, setTab] = React.useState<'customer' | 'supplier'>('customer');

  const [invoiceId, setInvoiceId] = React.useState('');
  const [customerQ, setCustomerQ] = React.useState('');
  const [from, setFrom] = React.useState(dateOnly(today));
  const [to, setTo] = React.useState(dateOnly(today));
  const [rows, setRows] = React.useState(20);
  const [page, setPage] = React.useState(1);
  const [sales, setSales] = React.useState<Sale[]>([]);
  const [salesLoading, setSalesLoading] = React.useState(false);
  const [salesErr, setSalesErr] = React.useState<string | null>(null);
  const [selectedSale, setSelectedSale] = React.useState<Sale | null>(null);
  const [lines, setLines] = React.useState<Record<string, ReturnLine>>({});
  const [msg, setMsg] = React.useState<string | null>(null);

  const loadSales = async () => {
    setSalesLoading(true);
    setSalesErr(null);
    setSelectedSale(null);
    setMsg(null);
    try {
      const params: any = { limit: rows, page };
      if (invoiceId.trim()) params.billNo = invoiceId.trim();
      if (from) params.from = from;
      if (to) params.to = to;
      const { data } = await indoorApi.get('/sales', { params });
      let list: Sale[] = Array.isArray(data) ? data : [];
      if (customerQ.trim()) {
        const q = customerQ.trim().toLowerCase();
        list = list.filter((s) => (s.customerName || 'walk-in').toLowerCase().includes(q));
      }
      setSales(list);
    } catch (e: any) {
      setSalesErr(e?.response?.data?.error || e?.message || 'Failed to load sales');
    } finally {
      setSalesLoading(false);
    }
  };

  const onSelectSale = (s: Sale) => {
    setSelectedSale(s);
    const base: Record<string, ReturnLine> = {};
    (s?.items || []).forEach((it: SaleItem) => {
      base[it._id] = { saleItemId: it._id, quantity: 0 };
    });
    setLines(base);
  };

  const setQty = (id: string, qty: number, max: number) => {
    setLines((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] || { saleItemId: id, quantity: 0 }),
        quantity: Math.max(0, Math.min(qty, max)),
      },
    }));
  };
  const setReason = (id: string, reason: string) => {
    setLines((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || { saleItemId: id, quantity: 0 }), reason },
    }));
  };

  const submitReturn = async () => {
    if (!selectedSale) return;
    const items = Object.values(lines).filter((l) => Number(l.quantity) > 0);
    if (items.length === 0) {
      setMsg('Please enter return quantity');
      return;
    }
    setSalesLoading(true);
    setSalesErr(null);
    setMsg(null);
    try {
      const payload = { saleId: selectedSale._id, items };
      const { data } = await indoorApi.post('/returns', payload);
      setMsg(`Returned PKR ${Number(data?.refunded || 0).toFixed(2)}`);
      try {
        window.dispatchEvent(new Event('returnProcessed'));
        window.dispatchEvent(new Event('inventoryUpdated'));
      } catch {}
      await loadSales();
      setSelectedSale(null);
      setLines({});
    } catch (e: any) {
      setSalesErr(e?.response?.data?.error || e?.message || 'Return failed');
    } finally {
      setSalesLoading(false);
    }
  };

  type Supplier = { _id: string; name: string };
  type Purchase = {
    _id: string;
    invoiceNumber?: string;
    supplier?: string;
    supplierName?: string;
    medicine?: string;
    medicineName?: string;
    quantity?: number;
    packQuantity?: number;
    totalItems?: number;
    totalPurchaseAmount?: number;
    purchaseDate?: string;
  };

  const [suppliers, setSuppliers] = React.useState<Supplier[]>([]);
  const [supplierId, setSupplierId] = React.useState('');
  const [invQ, setInvQ] = React.useState('');
  const [sf, setSf] = React.useState('');
  const [st, setSt] = React.useState('');
  const [sRows, setSRows] = React.useState(20);
  const [sPage, setSPage] = React.useState(1);
  const [purchases, setPurchases] = React.useState<Purchase[]>([]);
  const [pLoading, setPLoading] = React.useState(false);
  const [pErr, setPErr] = React.useState<string | null>(null);
  const [selectedPurchase, setSelectedPurchase] = React.useState<Purchase | null>(null);
  const [supQty, setSupQty] = React.useState<number>(0);
  const [supMsg, setSupMsg] = React.useState<string | null>(null);

  const loadSuppliers = async () => {
    try {
      const { data } = await indoorApi.get('/suppliers');
      setSuppliers(Array.isArray(data) ? data : []);
    } catch {}
  };
  React.useEffect(() => {
    loadSuppliers();
  }, []);

  const loadPurchases = async () => {
    setPLoading(true);
    setPErr(null);
    setSupMsg(null);
    setSelectedPurchase(null);
    try {
      const params: any = { status: 'approved' };
      if (supplierId) params.supplier = supplierId;
      if (sf) params.startDate = sf;
      if (st) params.endDate = st;
      const { data } = await indoorApi.get('/purchases', { params });
      let list: Purchase[] = Array.isArray(data) ? data : [];
      if (invQ.trim()) {
        const q = invQ.trim().toLowerCase();
        list = list.filter(
          (p) =>
            (p.invoiceNumber || '').toLowerCase().includes(q) ||
            (p.medicineName || '').toLowerCase().includes(q) ||
            (p.supplierName || '').toLowerCase().includes(q)
        );
      }
      list.sort(
        (a, b) =>
          new Date(b.purchaseDate || '').getTime() - new Date(a.purchaseDate || '').getTime()
      );
      setPurchases(list);
    } catch (e: any) {
      setPErr(e?.response?.data?.error || e?.message || 'Failed to load purchases');
    } finally {
      setPLoading(false);
    }
  };

  React.useEffect(() => {
    if (tab === 'supplier') {
      loadPurchases();
    }
  }, [tab]);

  const processSupplierReturn = async () => {
    if (!selectedPurchase) return;
    const available =
      selectedPurchase.totalItems != null
        ? Number(selectedPurchase.totalItems)
        : Number(selectedPurchase.quantity || 0) * Number(selectedPurchase.packQuantity || 0);
    const qty = Math.max(0, Math.min(Number(supQty || 0), available));
    if (!qty) {
      setSupMsg('Enter a quantity > 0 and <= available units');
      return;
    }
    setPLoading(true);
    setPErr(null);
    setSupMsg(null);
    try {
      await indoorApi.post('/supplier-returns', {
        purchaseId: selectedPurchase._id,
        items: [{ quantity: qty }],
      });
      setSupMsg('Supplier return processed');
      try {
        window.dispatchEvent(new Event('returnProcessed'));
        window.dispatchEvent(new Event('inventoryUpdated'));
      } catch {}
      setSelectedPurchase(null);
      setSupQty(0);
      await loadPurchases();
    } catch (e: any) {
      setPErr(e?.response?.data?.error || e?.message || 'Failed to process supplier return');
    } finally {
      setPLoading(false);
    }
  };

  const custResults = (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Search Sales</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div className="space-y-1">
              <Label>Invoice ID</Label>
              <Input
                placeholder="Exact bill/invoice"
                value={invoiceId}
                onChange={(e) => setInvoiceId(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Customer</Label>
              <Input value={customerQ} onChange={(e) => setCustomerQ(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>From</Label>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>To</Label>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Rows</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={rows}
                onChange={(e) => setRows(parseInt(e.target.value, 10))}
              >
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setPage(1);
                  loadSales();
                }}
              >
                <Search className="h-4 w-4 mr-1.5" /> Search
              </Button>
              <Button variant="outline" size="icon" onClick={loadSales} title="Refresh">
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {salesLoading && <div className="text-sm text-muted-foreground">Loading...</div>}
          {salesErr && <div className="text-sm text-destructive">{salesErr}</div>}
          {msg && <div className="text-sm text-emerald-600 dark:text-emerald-400">{msg}</div>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Results</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {sales.length === 0 ? (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="No matching sales found"
              description="Search by invoice ID, customer name, or date range to begin a return."
            />
          ) : (
            <div className="overflow-auto border border-border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date/Time</TableHead>
                    <TableHead>Bill No</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Medicines</TableHead>
                    <TableHead>Qty (each)</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sales.map((s) => {
                    const meds = (s.items || [])
                      .map((i) => i.medicineName || '')
                      .filter(Boolean)
                      .join(', ');
                    const qtyEach = (s.items || []).map((i) => String(i.quantity)).join(',');
                    const qtyTotal = (s.items || []).reduce(
                      (a, b) => a + Number(b.quantity || 0),
                      0
                    );
                    return (
                      <TableRow key={s._id}>
                        <TableCell className="tabular-nums">
                          {new Date(s.date).toLocaleString()}
                        </TableCell>
                        <TableCell className="tabular-nums">{s.billNo || '-'}</TableCell>
                        <TableCell>{s.customerName || 'Walk-in'}</TableCell>
                        <TableCell className="max-w-xs truncate">{meds || '-'}</TableCell>
                        <TableCell className="tabular-nums">{qtyEach}</TableCell>
                        <TableCell className="tabular-nums">{qtyTotal}</TableCell>
                        <TableCell className="tabular-nums">
                          Rs {Number(s.totalAmount || 0).toLocaleString()}
                        </TableCell>
                        <TableCell className="capitalize">{s.paymentMethod || '-'}</TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" onClick={() => onSelectSale(s)}>
                            Select
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                loadSales();
              }}
            >
              Prev
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={sales.length < rows}
              onClick={() => {
                setPage((p) => p + 1);
                loadSales();
              }}
            >
              Next
            </Button>
          </div>
        </CardContent>
      </Card>

      {selectedSale && (
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-sm font-medium">
              Customer: <b>{selectedSale.customerName || 'Walk-in'}</b> • Date:{' '}
              {new Date(selectedSale.date).toLocaleString()}
            </CardTitle>
            <div className="text-sm tabular-nums">
              Bill: <b>{selectedSale.billNo || '-'}</b>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="overflow-auto border border-border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Sold Qty</TableHead>
                    <TableHead className="text-right">Return Qty</TableHead>
                    <TableHead>Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedSale.items.map((it) => {
                    const l = lines[it._id] || { saleItemId: it._id, quantity: 0 };
                    return (
                      <TableRow key={it._id}>
                        <TableCell>{it.medicineName || it.medicineId}</TableCell>
                        <TableCell className="text-right tabular-nums">{it.quantity}</TableCell>
                        <TableCell className="text-right">
                          <Input
                            type="number"
                            min={0}
                            max={it.quantity}
                            value={l.quantity}
                            onChange={(e) =>
                              setQty(it._id, parseInt(e.target.value, 10) || 0, it.quantity)
                            }
                            className="w-24 text-right ml-auto h-8"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            value={l.reason || ''}
                            onChange={(e) => setReason(it._id, e.target.value)}
                            placeholder="Optional"
                            className="h-8"
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <div className="flex justify-end">
              <Button
                variant="destructive"
                onClick={submitReturn}
                disabled={salesLoading || Object.values(lines).every((l) => !Number(l.quantity))}
              >
                Process Return
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );

  const suppResults = (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Select Supplier</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div className="md:col-span-2 space-y-1">
              <Label>Supplier</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
              >
                <option value="">Select</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Invoice</Label>
              <Input
                placeholder="Search invoice/bill"
                value={invQ}
                onChange={(e) => setInvQ(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>From</Label>
              <Input type="date" value={sf} onChange={(e) => setSf(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>To</Label>
              <Input type="date" value={st} onChange={(e) => setSt(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Rows</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={sRows}
                onChange={(e) => setSRows(parseInt(e.target.value, 10))}
              >
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
            <div>
              <Button
                variant="outline"
                onClick={() => {
                  setSPage(1);
                  loadPurchases();
                }}
              >
                <Search className="h-4 w-4 mr-1.5" /> Search
              </Button>
            </div>
          </div>
          {pLoading && <div className="text-sm text-muted-foreground">Loading...</div>}
          {pErr && <div className="text-sm text-destructive">{pErr}</div>}
          {supMsg && <div className="text-sm text-emerald-600 dark:text-emerald-400">{supMsg}</div>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Purchases</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="overflow-auto border border-border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date/Time</TableHead>
                  <TableHead>Invoice/Bill</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Medicines</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>BUY Amount</TableHead>
                  <TableHead className="text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {purchases.slice((sPage - 1) * sRows, (sPage - 1) * sRows + sRows).map((p) => {
                  const units =
                    p.totalItems != null
                      ? Number(p.totalItems)
                      : Number(p.quantity || 0) * Number(p.packQuantity || 0);
                  return (
                    <TableRow key={p._id}>
                      <TableCell className="tabular-nums">
                        {p.purchaseDate ? new Date(p.purchaseDate).toLocaleString() : '-'}
                      </TableCell>
                      <TableCell className="tabular-nums">{p.invoiceNumber || '-'}</TableCell>
                      <TableCell>{p.supplierName || '-'}</TableCell>
                      <TableCell>{p.medicineName || '-'}</TableCell>
                      <TableCell className="tabular-nums">{units || 0}</TableCell>
                      <TableCell className="tabular-nums">
                        Rs {Number(p.totalPurchaseAmount || 0).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedPurchase(p);
                            setSupQty(0);
                          }}
                        >
                          Select
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {purchases.length === 0 && !pLoading && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-6">
                      No approved purchases found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={sPage <= 1}
              onClick={() => setSPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={purchases.length <= sPage * sRows}
              onClick={() => setSPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </CardContent>
      </Card>

      {selectedPurchase && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">
              Invoice <b>{selectedPurchase.invoiceNumber || '-'}</b> • Supplier{' '}
              <b>{selectedPurchase.supplierName || '-'}</b>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div className="space-y-1">
              <Label>Quantity to Return (units)</Label>
              <Input
                type="number"
                min={0}
                value={supQty}
                onChange={(e) => setSupQty(parseInt(e.target.value, 10) || 0)}
              />
              <div className="text-xs text-muted-foreground tabular-nums">
                Available:{' '}
                {(selectedPurchase.totalItems != null
                  ? selectedPurchase.totalItems
                  : Number(selectedPurchase.quantity || 0) *
                    Number(selectedPurchase.packQuantity || 0)) || 0}
              </div>
            </div>
            <div className="md:col-span-2 flex justify-end">
              <Button
                variant="destructive"
                onClick={processSupplierReturn}
                disabled={pLoading || !supQty}
              >
                Process Return
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );

  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Indoor Returns"
        description="Process customer medication refunds and vendor purchase returns"
        icon={<RotateCcw className="h-5 w-5" />}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant={tab === 'customer' ? 'default' : 'outline'}
              onClick={() => setTab('customer')}
            >
              Customer Return
            </Button>
            <Button
              variant={tab === 'supplier' ? 'default' : 'outline'}
              onClick={() => setTab('supplier')}
            >
              Supplier Return
            </Button>
          </div>
        }
      />

      {tab === 'customer' ? custResults : suppResults}
    </div>
  );
};

export default IndoorReturns;
