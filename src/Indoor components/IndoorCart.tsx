import React from 'react';
import { useCart } from '../Indoor contexts/CartContext';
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
import PageHeader from '@/components/shared/PageHeader';
import { ShoppingCart, Plus, Minus, Trash2 } from 'lucide-react';

const IndoorCart: React.FC = () => {
  const { items, updateQty, removeItem, clear, subtotal } = useCart();
  const [customerName, setCustomerName] = React.useState('Walk-in');
  const [paymentMethod] = React.useState<'cash'>('cash');
  const [saving, setSaving] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  const checkout = async () => {
    setMsg(null);
    setErr(null);
    if (items.length === 0) return;
    try {
      setSaving(true);
      const payload = {
        items: items.map((i) => ({ medicineId: i.id, quantity: i.quantity, price: i.price })),
        totalAmount: subtotal,
        paymentMethod,
        customerName,
      };
      await indoorApi.post('/sales', payload);
      setMsg('Sale completed');
      clear();
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Sale failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Ward Cart Checkout"
        description="Finalize indoor medication items and record ward billing"
        icon={<ShoppingCart className="h-5 w-5" />}
      />

      <Card>
        <CardContent className="p-4 flex flex-col gap-4 md:flex-row md:items-end">
          <div className="flex-1 space-y-1">
            <Label>Customer</Label>
            <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Payment</Label>
            <div className="h-10 flex items-center border border-border rounded-md px-3 bg-muted/40 text-sm">
              Cash
            </div>
          </div>
          <div className="text-right md:ml-auto">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Total</div>
            <div className="text-2xl font-bold text-foreground tabular-nums">
              PKR {subtotal.toFixed(2)}
            </div>
          </div>
          <Button onClick={checkout} disabled={items.length === 0 || saving}>
            {saving ? 'Processing...' : 'Process Payment'}
          </Button>
        </CardContent>
      </Card>

      {msg && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          {err}
        </div>
      )}

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Line Total</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="font-medium">{i.name}</TableCell>
                  <TableCell className="text-right tabular-nums">{i.price.toFixed(2)}</TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        onClick={() => updateQty(i.id, Math.max(1, i.quantity - 1))}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="px-2 tabular-nums text-sm font-medium">{i.quantity}</span>
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        onClick={() => updateQty(i.id, i.quantity + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-medium">
                    {(i.price * i.quantity).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive hover:text-destructive"
                      onClick={() => removeItem(i.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Remove
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {items.length === 0 && (
                <TableRow>
                  <TableCell className="py-8 text-center text-muted-foreground" colSpan={5}>
                    Cart is empty
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default IndoorCart;
