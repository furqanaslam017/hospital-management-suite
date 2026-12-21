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

const IndoorAddLooseItemsDialog: React.FC<Props> = ({ open, onOpenChange, onDone }) => {
  const [medicine, setMedicine] = React.useState('');
  const [units, setUnits] = React.useState('');
  const [buyUnit, setBuyUnit] = React.useState('');
  const [saleUnit, setSaleUnit] = React.useState('');
  const [options, setOptions] = React.useState<string[]>([]);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const { data } = await indoorApi.get('/inventory');
        const names = Array.from(
          new Set((Array.isArray(data) ? data : []).map((x: any) => x.name).filter(Boolean))
        );
        setOptions(names);
      } catch {}
    })();
  }, [open]);

  const submit = async () => {
    if (!medicine.trim() || !units || !buyUnit) return;
    setBusy(true);
    try {
      await indoorApi.post('/add-stock', {
        medicineName: medicine.trim(),
        quantity: parseFloat(units),
        packQuantity: 1,
        buyPricePerPack: parseFloat(buyUnit),
        salePricePerPack: saleUnit ? parseFloat(saleUnit) : undefined,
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
      <DialogContent className="sm:max-w-md bg-card text-card-foreground border border-border">
        <DialogHeader>
          <DialogTitle>Add Loose Items</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Select Medicine</Label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={medicine}
              onChange={(e) => setMedicine(e.target.value)}
            >
              <option value="">-- choose --</option>
              {options.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Units (loose)</Label>
              <Input
                placeholder="e.g. 12"
                type="number"
                value={units}
                onChange={(e) => setUnits(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Buy Price / Unit</Label>
              <Input
                placeholder="e.g. 5.50"
                type="number"
                step="0.01"
                value={buyUnit}
                onChange={(e) => setBuyUnit(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Sale Price / Unit (optional)</Label>
            <Input
              placeholder="e.g. 10.00"
              type="number"
              step="0.01"
              value={saleUnit}
              onChange={(e) => setSaleUnit(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter className="border-t border-border pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? 'Adding...' : 'Add'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default IndoorAddLooseItemsDialog;
