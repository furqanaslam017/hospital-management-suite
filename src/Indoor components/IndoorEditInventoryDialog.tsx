import React from 'react';
import { indoorApi } from '../Indoor lib/api';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Row = {
  _id: string;
  invoiceNumber?: string;
  medicine?: { _id: string; name: string; category?: string };
  supplier?: { _id: string; name: string } | string;
  quantity: number;
  packQuantity: number;
  unitSalePrice?: number;
  salePricePerPack?: number;
  totalItems?: number;
  minStock?: number;
  expiryDate?: string;
  category?: string;
  status?: string;
};

interface Props {
  open: boolean;
  row: Row;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}

const IndoorEditInventoryDialog: React.FC<Props> = ({ open, row, onOpenChange, onSaved }) => {
  const [quantity, setQuantity] = React.useState<string>('');
  const [packQuantity, setPackQuantity] = React.useState<string>('');
  const [salePricePerPack, setSalePricePerPack] = React.useState<string>('');
  const [minStock, setMinStock] = React.useState<string>('');
  const [expiryDate, setExpiryDate] = React.useState<string>('');
  const [invoiceNumber, setInvoiceNumber] = React.useState<string>('');
  const [category, setCategory] = React.useState<string>('');
  const [supplierId, setSupplierId] = React.useState<string>('');
  const [suppliers, setSuppliers] = React.useState<any[]>([]);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setQuantity(String(row.quantity ?? ''));
    setPackQuantity(String(row.packQuantity ?? ''));
    setSalePricePerPack(String(row.salePricePerPack ?? ''));
    setMinStock(String(row.minStock ?? ''));
    setExpiryDate(row.expiryDate ? row.expiryDate.substring(0, 10) : '');
    setInvoiceNumber(String(row.invoiceNumber || ''));
    setCategory(String(row.category || row.medicine?.category || ''));
    setSupplierId(typeof row.supplier === 'string' ? row.supplier : (row.supplier?._id || ''));
    (async () => {
      try {
        const { data } = await indoorApi.get('/suppliers');
        setSuppliers(Array.isArray(data) ? data : []);
      } catch {}
    })();
  }, [open, row]);

  const toNum = (s: string) => {
    const n = parseFloat(s);
    return isNaN(n) ? undefined : n;
  };

  const submit = async () => {
    setBusy(true);
    try {
      const payload: any = {
        quantity: toNum(quantity),
        packQuantity: toNum(packQuantity),
        salePricePerPack: toNum(salePricePerPack),
        minStock: toNum(minStock),
        expiryDate: expiryDate || undefined,
        invoiceNumber: invoiceNumber || undefined,
        category: category || undefined,
        supplier: supplierId || undefined,
      };
      Object.keys(payload).forEach((k) => payload[k] === undefined && delete payload[k]);
      await indoorApi.patch(`/add-stock/${row._id}`, payload);
      onOpenChange(false);
      onSaved && onSaved();
    } catch {
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-3xl max-h-[85vh] overflow-y-auto bg-card text-card-foreground border border-border">
        <DialogHeader>
          <DialogTitle>Edit Inventory</DialogTitle>
          {row.medicine?.name && <DialogDescription>{row.medicine.name}</DialogDescription>}
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-2">
          <div className="space-y-1.5">
            <Label>Packs</Label>
            <Input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Units/Pack</Label>
            <Input
              type="number"
              value={packQuantity}
              onChange={(e) => setPackQuantity(e.target.value)}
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
            <Label>Minimum Stock</Label>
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
            <Label>Invoice Number</Label>
            <Input
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
          <div className="md:col-span-2 space-y-1.5">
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

export default IndoorEditInventoryDialog;
