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

const IndoorAddInventoryDialog: React.FC<Props> = ({ open, onOpenChange, onDone }) => {
  const [medicine, setMedicine] = React.useState('');
  const [category, setCategory] = React.useState('');
  const [quantity, setQuantity] = React.useState('');
  const [minStock, setMinStock] = React.useState('');
  const [expiryDate, setExpiryDate] = React.useState('');
  const [packQuantity, setPackQuantity] = React.useState('');
  const [buyPricePerPack, setBuyPricePerPack] = React.useState('');
  const [salePricePerPack, setSalePricePerPack] = React.useState('');
  const [invoiceNumber, setInvoiceNumber] = React.useState('');
  const [suppliers, setSuppliers] = React.useState<any[]>([]);
  const [supplierId, setSupplierId] = React.useState('');
  const [showNewSupplier, setShowNewSupplier] = React.useState(false);
  const [newSupplierName, setNewSupplierName] = React.useState('');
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

  const toNum = (s: string) => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };
  const q = toNum(quantity);
  const pq = toNum(packQuantity);
  const buy = toNum(buyPricePerPack);
  const sale = toNum(salePricePerPack);
  const totalPrice = q * buy;
  const totalQty = q * pq;
  const sellUnit = pq > 0 && sale ? sale / pq : 0;
  const unitBuy = pq > 0 && buy ? buy / pq : 0;

  const reset = () => {
    setMedicine('');
    setCategory('');
    setQuantity('');
    setMinStock('');
    setExpiryDate('');
    setPackQuantity('');
    setBuyPricePerPack('');
    setSalePricePerPack('');
    setInvoiceNumber('');
    setSupplierId('');
    setShowNewSupplier(false);
    setNewSupplierName('');
  };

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
    if (!medicine.trim() || !quantity || !packQuantity || !buyPricePerPack) return;
    setBusy(true);
    try {
      await indoorApi.post('/add-stock', {
        medicineName: medicine.trim(),
        quantity: toNum(quantity),
        packQuantity: toNum(packQuantity),
        buyPricePerPack: toNum(buyPricePerPack),
        salePricePerPack: salePricePerPack ? toNum(salePricePerPack) : undefined,
        supplier: supplierId || undefined,
        expiryDate: expiryDate || undefined,
        minStock: minStock ? toNum(minStock) : undefined,
        invoiceNumber: invoiceNumber || undefined,
        category: category || undefined,
        status: 'pending',
      });
      reset();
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
          <DialogTitle>Add Inventory</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-2">
          <div className="md:col-span-2 space-y-1.5">
            <Label>Medicine</Label>
            <Input
              placeholder="Type medicine name"
              value={medicine}
              onChange={(e) => setMedicine(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Input
              placeholder="Enter category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Quantity</Label>
            <Input
              placeholder="Number of packs"
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Minimum Stock</Label>
            <Input
              placeholder="Enter minimum stock"
              type="number"
              value={minStock}
              onChange={(e) => setMinStock(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Expiry Date</Label>
            <Input
              placeholder="dd/mm/yyyy"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Units / Pack</Label>
            <Input
              placeholder="Units per pack"
              type="number"
              value={packQuantity}
              onChange={(e) => setPackQuantity(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Buy Price</Label>
            <Input
              placeholder="Enter buy price"
              type="number"
              step="0.01"
              value={buyPricePerPack}
              onChange={(e) => setBuyPricePerPack(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Sale Price</Label>
            <Input
              placeholder="Enter sale price"
              type="number"
              step="0.01"
              value={salePricePerPack}
              onChange={(e) => setSalePricePerPack(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Total Price</Label>
            <Input
              className="bg-muted/50 tabular-nums"
              placeholder="Total price"
              value={totalPrice || ''}
              readOnly
            />
          </div>
          <div className="space-y-1.5">
            <Label>Total Quantity</Label>
            <Input
              className="bg-muted/50 tabular-nums"
              placeholder="Total items"
              value={totalQty || ''}
              readOnly
            />
          </div>
          <div className="space-y-1.5">
            <Label>Sell Unit Price</Label>
            <Input
              className="bg-muted/50 tabular-nums"
              placeholder="Unit price"
              value={sellUnit || ''}
              readOnly
            />
          </div>
          <div className="space-y-1.5">
            <Label>Unit Buy Price</Label>
            <Input
              className="bg-muted/50 tabular-nums"
              placeholder="Unit buy price"
              value={unitBuy || ''}
              readOnly
            />
          </div>
          <div className="space-y-1.5">
            <Label>Invoice Number</Label>
            <Input
              placeholder="Invoice number"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
            />
          </div>
          <div className="md:col-span-2 space-y-1.5">
            <Label>Supplier</Label>
            <div className="flex gap-2 items-center">
              <select
                className="flex h-10 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
            {busy ? 'Adding...' : 'Add Inventory'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default IndoorAddInventoryDialog;
