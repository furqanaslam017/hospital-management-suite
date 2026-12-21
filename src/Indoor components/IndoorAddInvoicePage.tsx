import React from 'react';
import { indoorApi } from '../Indoor lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Row = {
  id: string;
  medicine: string;
  expiry?: string;
  unitsPerPack: string;
  category: string;
  qtyPacks: string;
  minStock: string;
  buyPerPack: string;
  salePerPack: string;
  salesTaxPct: string;
};

interface Props {
  onClose?: () => void;
  onSubmitted?: () => void;
}

const IndoorAddInvoicePage: React.FC<Props> = ({ onClose, onSubmitted }) => {
  const [suppliers, setSuppliers] = React.useState<any[]>([]);
  const [supplierId, setSupplierId] = React.useState('');
  const [invoiceNo, setInvoiceNo] = React.useState('');
  const [invoiceDate, setInvoiceDate] = React.useState('');
  const [rows, setRows] = React.useState<Row[]>([
    {
      id: crypto.randomUUID(),
      medicine: '',
      expiry: '',
      unitsPerPack: '1',
      category: '',
      qtyPacks: '1',
      minStock: '',
      buyPerPack: '',
      salePerPack: '',
      salesTaxPct: '',
    },
  ]);
  const [busy, setBusy] = React.useState(false);
  const [addTaxes, setAddTaxes] = React.useState<
    { id: string; name: string; percent: string; applyOn: string }[]
  >([]);

  React.useEffect(() => {
    (async () => {
      try {
        const { data } = await indoorApi.get('/suppliers');
        setSuppliers(Array.isArray(data) ? data : []);
      } catch {}
    })();
  }, []);

  const totals = React.useMemo(() => {
    const gross = rows.reduce(
      (s, r) => s + (parseFloat(r.qtyPacks) || 0) * (parseFloat(r.buyPerPack) || 0),
      0
    );
    const lineTaxes = rows.reduce(
      (s, r) =>
        s +
        ((parseFloat(r.salesTaxPct) || 0) / 100) *
          ((parseFloat(r.qtyPacks) || 0) * (parseFloat(r.buyPerPack) || 0)),
      0
    );
    const taxable = gross;
    const addTaxAmt = addTaxes.reduce(
      (s, t) => s + ((parseFloat(t.percent) || 0) / 100) * taxable,
      0
    );
    return {
      gross,
      discount: 0,
      taxable,
      lineTaxes,
      addTaxAmt,
      net: gross + lineTaxes + addTaxAmt,
    };
  }, [rows, addTaxes]);

  const addRow = () =>
    setRows((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        medicine: '',
        expiry: '',
        unitsPerPack: '1',
        category: '',
        qtyPacks: '1',
        minStock: '',
        buyPerPack: '',
        salePerPack: '',
        salesTaxPct: '',
      },
    ]);
  const removeRow = (id: string) => setRows((prev) => prev.filter((r) => r.id !== id));
  const update = (id: string, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const addTaxRow = () =>
    setAddTaxes((prev) => [
      ...prev,
      { id: crypto.randomUUID(), name: '', percent: '', applyOn: 'Gross - Discount' },
    ]);
  const updateTax = (
    id: string,
    patch: Partial<{ name: string; percent: string; applyOn: string }>
  ) => setAddTaxes((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  const removeTax = (id: string) => setAddTaxes((prev) => prev.filter((t) => t.id !== id));

  const submitAll = async () => {
    const payloads = rows
      .filter((r) => r.medicine && r.qtyPacks && r.unitsPerPack && r.buyPerPack)
      .map((r) => ({
        medicineName: r.medicine.trim(),
        quantity: parseFloat(r.qtyPacks),
        packQuantity: parseFloat(r.unitsPerPack),
        buyPricePerPack: parseFloat(r.buyPerPack),
        salePricePerPack: r.salePerPack ? parseFloat(r.salePerPack) : undefined,
        supplier: supplierId || undefined,
        expiryDate: r.expiry || undefined,
        minStock: r.minStock ? parseFloat(r.minStock) : undefined,
        invoiceNumber: invoiceNo || undefined,
        category: r.category || undefined,
        purchaseDate: invoiceDate || undefined,
        status: 'pending',
      }));
    if (!payloads.length) return;
    setBusy(true);
    try {
      await Promise.all(payloads.map((p) => indoorApi.post('/add-stock', p)));
      onSubmitted && onSubmitted();
      onClose && onClose();
    } catch {
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 text-foreground">
      <div className="flex items-center justify-between">
        <div className="text-lg font-semibold">Items</div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={submitAll} disabled={busy}>
            {busy ? 'Submitting...' : 'Submit'}
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label>Supplier</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
              >
                <option value="">Select supplier</option>
                {suppliers.map((s) => (
                  <option key={s._id || s.id} value={s._id || s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Invoice No</Label>
              <Input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Invoice Date</Label>
              <Input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
              />
            </div>
          </div>

          <div className="border border-border rounded-lg overflow-hidden">
            <div className="p-3 grid grid-cols-12 gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground bg-muted/50">
              <div className="col-span-3">Medicine</div>
              <div className="col-span-1 text-center">Units/Pack</div>
              <div className="col-span-1 text-center">Qty</div>
              <div className="col-span-2">Category</div>
              <div className="col-span-1">Min</div>
              <div className="col-span-1">Buy/Pack</div>
              <div className="col-span-1">Sale/Pack</div>
              <div className="col-span-1">Tax %</div>
            </div>
            {rows.map((r) => (
              <div
                key={r.id}
                className="p-3 grid grid-cols-12 gap-2 border-t border-border items-center"
              >
                <Input
                  className="col-span-3 h-8"
                  placeholder="Medicine"
                  value={r.medicine}
                  onChange={(e) => update(r.id, { medicine: e.target.value })}
                />
                <Input
                  className="col-span-1 h-8 text-center"
                  type="number"
                  value={r.unitsPerPack}
                  onChange={(e) => update(r.id, { unitsPerPack: e.target.value })}
                />
                <Input
                  className="col-span-1 h-8 text-center"
                  type="number"
                  value={r.qtyPacks}
                  onChange={(e) => update(r.id, { qtyPacks: e.target.value })}
                />
                <Input
                  className="col-span-2 h-8"
                  placeholder="Category"
                  value={r.category}
                  onChange={(e) => update(r.id, { category: e.target.value })}
                />
                <Input
                  className="col-span-1 h-8 text-center"
                  type="number"
                  placeholder="Min"
                  value={r.minStock}
                  onChange={(e) => update(r.id, { minStock: e.target.value })}
                />
                <Input
                  className="col-span-1 h-8 text-center"
                  type="number"
                  step="0.01"
                  value={r.buyPerPack}
                  onChange={(e) => update(r.id, { buyPerPack: e.target.value })}
                />
                <Input
                  className="col-span-1 h-8 text-center"
                  type="number"
                  step="0.01"
                  value={r.salePerPack}
                  onChange={(e) => update(r.id, { salePerPack: e.target.value })}
                />
                <Input
                  className="col-span-1 h-8 text-center"
                  type="number"
                  step="0.01"
                  value={r.salesTaxPct}
                  onChange={(e) => update(r.id, { salesTaxPct: e.target.value })}
                />
                <div className="col-span-12 flex justify-end">
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive hover:text-destructive"
                    onClick={() => removeRow(r.id)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
            <div className="p-3 border-t border-border">
              <Button variant="outline" size="sm" onClick={addRow}>
                + Add Row
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Additional Taxes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {addTaxes.map((t) => (
            <div key={t.id} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div className="space-y-1">
                <Label>Tax name (e.g., Advance WHT)</Label>
                <Input
                  value={t.name}
                  onChange={(e) => updateTax(t.id, { name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Percent %</Label>
                <Input
                  type="number"
                  value={t.percent}
                  onChange={(e) => updateTax(t.id, { percent: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Apply on</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={t.applyOn}
                  onChange={(e) => updateTax(t.id, { applyOn: e.target.value })}
                >
                  <option>Gross - Discount</option>
                </select>
              </div>
              <div>
                <Button
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => removeTax(t.id)}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={addTaxRow}>
            + Add More Tax
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Totals</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm tabular-nums">
            <div className="p-3 rounded-lg border border-border bg-muted/40 flex justify-between">
              <span className="text-muted-foreground">Gross</span>
              <span className="font-semibold">{totals.gross.toFixed(2)}</span>
            </div>
            <div className="p-3 rounded-lg border border-border bg-muted/40 flex justify-between">
              <span className="text-muted-foreground">Discount</span>
              <span className="font-semibold">0.00</span>
            </div>
            <div className="p-3 rounded-lg border border-border bg-muted/40 flex justify-between">
              <span className="text-muted-foreground">Taxable</span>
              <span className="font-semibold">{totals.taxable.toFixed(2)}</span>
            </div>
            <div className="p-3 rounded-lg border border-border bg-muted/40 flex justify-between">
              <span className="text-muted-foreground">Line Taxes (Rs)</span>
              <span className="font-semibold">{totals.lineTaxes.toFixed(2)}</span>
            </div>
            <div className="p-3 rounded-lg border border-border bg-muted/40 flex justify-between">
              <span className="text-muted-foreground">Additional Taxes (Rs)</span>
              <span className="font-semibold">{totals.addTaxAmt.toFixed(2)}</span>
            </div>
            <div className="p-3 rounded-lg border border-primary/30 bg-primary/5 flex justify-between">
              <span className="font-medium">Net Total</span>
              <span className="font-bold text-primary">{totals.net.toFixed(2)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default IndoorAddInvoicePage;
