import React from 'react';
import { indoorApi } from '../Indoor lib/api';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}

const IndoorUpdateStockDialog: React.FC<Props> = ({ open, onOpenChange, onDone }) => {
  const [medInput, setMedInput] = React.useState('');
  const [category, setCategory] = React.useState('');
  const [packsToAdd, setPacksToAdd] = React.useState('');
  const [minStock, setMinStock] = React.useState('');
  const [expiryDate, setExpiryDate] = React.useState('');
  const [packQuantity, setPackQuantity] = React.useState('');
  const [invoiceNumber, setInvoiceNumber] = React.useState('');
  const [buyPricePerPack, setBuyPricePerPack] = React.useState('');
  const [salePricePerPack, setSalePricePerPack] = React.useState('');
  const [purchaseDate, setPurchaseDate] = React.useState('');
  const [supplierId, setSupplierId] = React.useState('');
  const [suppliers, setSuppliers] = React.useState<any[]>([]);
  const [showNewSupplier, setShowNewSupplier] = React.useState(false);
  const [newSupplierName, setNewSupplierName] = React.useState('');
  const [suggestions, setSuggestions] = React.useState<string[]>([]);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const { data } = await indoorApi.get('/suppliers');
        setSuppliers(Array.isArray(data) ? data : []);
      } catch {}
    })();
  }, [open]);

  React.useEffect(() => {
    const q = medInput.trim();
    if (!q) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const { data } = await indoorApi.get('/inventory/search', {
          params: { q, limit: 20 },
        });
        const names = Array.from(
          new Set((Array.isArray(data) ? data : []).map((x: any) => x.name).filter(Boolean))
        );
        setSuggestions(names);
      } catch {}
    }, 250);
    return () => clearTimeout(t);
  }, [medInput]);

  const toNum = (s: string) => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };
  const packs = toNum(packsToAdd);
  const pq = toNum(packQuantity);
  const buy = toNum(buyPricePerPack);
  const sale = toNum(salePricePerPack);
  const totalUnits = packs && pq ? packs * pq : 0;
  const unitPurchase = pq > 0 && buy ? buy / pq : 0;
  const unitSale = pq > 0 && sale ? sale / pq : 0;

  const addSupplier = async () => {
    if (!newSupplierName.trim()) return;
    try {
      const { data } = await indoorApi.post('/suppliers', {
        name: newSupplierName.trim(),
      });
      setSuppliers((p) => [...p, data]);
      setSupplierId(data._id || data.id);
      setShowNewSupplier(false);
      setNewSupplierName('');
    } catch {}
  };

  const submit = async () => {
    if (!medInput.trim() || !packsToAdd || !packQuantity || !buyPricePerPack) return;
    setBusy(true);
    try {
      await indoorApi.post('/add-stock', {
        medicineName: medInput.trim(),
        quantity: packs,
        packQuantity: pq,
        buyPricePerPack: buy,
        salePricePerPack: sale || undefined,
        supplier: supplierId || undefined,
        expiryDate: expiryDate || undefined,
        minStock: minStock ? toNum(minStock) : undefined,
        invoiceNumber: invoiceNumber || undefined,
        category: category || undefined,
        purchaseDate: purchaseDate || undefined,
        status: 'pending',
      });
      onOpenChange(false);
      onDone && onDone();
    } catch {
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-3xl max-h-[85vh] overflow-y-auto bg-card text-card-foreground border border-border">
        <DialogHeader>
          <DialogTitle>Update Stock</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-2">
          <div className="md:col-span-3 space-y-1.5">
            <Label>Medicine</Label>
            <div className="relative">
              <Input
                placeholder="Select medicine..."
                value={medInput}
                onChange={(e) => setMedInput(e.target.value)}
              />
              {suggestions.length > 0 && (
                <div className="absolute z-10 bg-popover text-popover-foreground border border-border rounded-md mt-1 w-full max-h-48 overflow-auto">
                  {suggestions.map((n) => (
                    <div
                      key={n}
                      className="px-3 py-2 text-sm hover:bg-muted cursor-pointer"
                      onMouseDown={() => setMedInput(n)}
                    >
                      {n}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <Label>Category</Label>
            <Input
              placeholder="Enter category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <Label>Packs to Add</Label>
            <Input
              value={packsToAdd}
              onChange={(e) => setPacksToAdd(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Min Stock</Label>
            <Input
              type="number"
              value={minStock}
              onChange={(e) => setMinStock(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Expiry Date</Label>
            <Input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Units in One Pack</Label>
            <Input
              type="number"
              value={packQuantity}
              onChange={(e) => setPackQuantity(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Invoice Number</Label>
            <Input
              placeholder="e.g. INV-000001"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Purchase Price / Pack</Label>
            <Input
              type="number"
              step="0.01"
              value={buyPricePerPack}
              onChange={(e) => setBuyPricePerPack(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Sale Price / Pack</Label>
            <Input
              type="number"
              step="0.01"
              value={salePricePerPack}
              onChange={(e) => setSalePricePerPack(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Purchase Date</Label>
            <Input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Total Units (auto)</Label>
            <Input
              className="bg-muted/50 tabular-nums"
              value={totalUnits || ''}
              readOnly
            />
          </div>

          <div className="space-y-1.5">
            <Label>Unit Purchase Price (auto)</Label>
            <Input
              className="bg-muted/50 tabular-nums"
              value={unitPurchase || ''}
              readOnly
            />
          </div>

          <div className="space-y-1.5">
            <Label>Unit Sale Price (auto)</Label>
            <Input
              className="bg-muted/50 tabular-nums"
              value={unitSale || ''}
              readOnly
            />
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <Label>Supplier</Label>
            <div className="flex gap-2 items-center">
              <select
                className="flex h-10 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
              >
                <option value="">Select supplier...</option>
                {suppliers.map((s) => (
                  <option key={s._id || s.id} value={s._id || s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowNewSupplier((v) => !v)}
              >
                + New
              </Button>
            </div>
            {showNewSupplier && (
              <div className="mt-2 flex gap-2">
                <Input
                  className="flex-1"
                  placeholder="Supplier name"
                  value={newSupplierName}
                  onChange={(e) => setNewSupplierName(e.target.value)}
                />
                <Button type="button" onClick={addSupplier}>
                  Save
                </Button>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="border-t border-border pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? 'Saving...' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default IndoorUpdateStockDialog;
