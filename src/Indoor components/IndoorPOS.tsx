import React from 'react';
import { indoorApi } from '../Indoor lib/api';
import { useCart } from '../Indoor contexts/CartContext';
import { Grid2x2, List, Eye, EyeOff, Trash2, Plus, Minus, Search as SearchIcon } from 'lucide-react';
import { useIndoorSettings } from '../Indoor contexts/SettingsContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { DataPagination } from '@/components/shared/DataPagination';
import { EmptyState } from '@/components/shared/EmptyState';
import ReceiptModal from './IndoorReceiptModal';

type InventoryItem = {
  _id: string;
  name: string;
  price: number;
  stock: number;
  barcode?: string;
};

const IndoorPOS: React.FC = () => {
  const { items: cart, addItem, updateQty, removeItem, clear, subtotal } = useCart();
  const { settings } = useIndoorSettings();
  const [q, setQ] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [items, setItems] = React.useState<InventoryItem[]>([]);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const [page, setPage] = React.useState(1);
  const [view, setView] = React.useState<'grid' | 'list'>('grid');
  const [hideInv, setHideInv] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  const [stockMap, setStockMap] = React.useState<Record<string, number>>({});
  const [packMap, setPackMap] = React.useState<Record<string, { salePricePerPack?: number; packQuantity?: number }>>({});

  const searchInputRef = React.useRef<HTMLInputElement | null>(null);
  const search = async () => {
    setLoading(true);
    try {
      const { data } = await indoorApi.get('/add-stock', { params: { page: 1, limit: 200, q } });
      const rows: any[] = Array.isArray(data?.items) ? data.items : (Array.isArray(data) ? data : []);
      const list: InventoryItem[] = rows.map((r: any) => ({
        _id: r._id,
        name: r?.medicine?.name || r?.name || 'Unknown',
        price: Number(r?.unitSalePrice ?? r?.unitBuyPrice ?? r?.price ?? 0),
        stock: Number(r?.totalItems ?? (Number(r?.quantity || 0) * Number(r?.packQuantity || 1))),
      }));
      setItems(list);
      const sMap: Record<string, number> = {};
      list.forEach((it) => { sMap[it._id] = Number(it.stock || 0); });
      setStockMap(sMap);
      const pmap: Record<string, { salePricePerPack?: number; packQuantity?: number }> = {};
      for (const r of rows) {
        pmap[r._id] = { salePricePerPack: r?.salePricePerPack, packQuantity: r?.packQuantity };
      }
      setPackMap(pmap);
      setPage(1);
    } catch {
      setItems([]);
      setStockMap({});
      setPackMap({});
    } finally {
      setLoading(false);
    }
  };

  const loadDefault = async () => {
    setLoading(true);
    try {
      const asRes = await indoorApi.get('/add-stock', { params: { page: 1, limit: 200 } });
      const rows: any[] = Array.isArray(asRes.data?.items) ? asRes.data.items : (Array.isArray(asRes.data) ? asRes.data : []);
      const list: InventoryItem[] = rows.map((r: any) => ({
        _id: r._id,
        name: r?.medicine?.name || r?.name || 'Unknown',
        price: Number(r?.unitSalePrice ?? r?.unitBuyPrice ?? r?.price ?? 0),
        stock: Number(r?.totalItems ?? (Number(r?.quantity || 0) * Number(r?.packQuantity || 1))),
      }));
      setItems(list);
      const sMap: Record<string, number> = {};
      list.forEach((it) => { sMap[it._id] = Number(it.stock || 0); });
      setStockMap(sMap);
      const pmap: Record<string, { salePricePerPack?: number; packQuantity?: number }> = {};
      for (const r of rows) {
        pmap[r._id] = { salePricePerPack: r?.salePricePerPack, packQuantity: r?.packQuantity };
      }
      setPackMap(pmap);
      setPage(1);
    } catch {
      setItems([]);
      setStockMap({});
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    const t = setTimeout(() => {
      if (q.trim().length >= 1) search();
      else loadDefault();
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  React.useEffect(() => {
    loadDefault();
  }, []);

  const [selectedCartIndex, setSelectedCartIndex] = React.useState<number>(-1);

  const getUnitPrice = (it: InventoryItem) => {
    const p = packMap[it._id];
    if (p && p.packQuantity && p.salePricePerPack != null) {
      const up = Number(p.salePricePerPack) / Number(p.packQuantity);
      if (Number.isFinite(up)) return up;
    }
    return Number((it as any).unitSalePrice ?? it.price ?? 0);
  };

  const addToCart = (it: InventoryItem) => {
    const unitPrice = getUnitPrice(it);
    addItem({ id: it._id, name: it.name, price: Number(unitPrice) || 0 }, 1, it.stock);
    setSelectedCartIndex(Math.max(0, cart.length));
  };

  const changeQty = (id: string, delta: number) => {
    const curr = cart.find((c) => c.id === id);
    if (!curr) return;
    const max = stockMap[id] ?? Number.POSITIVE_INFINITY;
    const next = Math.max(1, Math.min(curr.quantity + delta, max));
    updateQty(id, next);
  };

  const clearCart = () => { clear(); };

  const currency = settings?.currency || 'PKR';
  const taxRate = (settings?.taxEnabled ? (parseFloat(String(settings?.taxRate || '0')) || 0) : 0) / 100;
  const discountRate = (parseFloat(String(settings?.discountRate || '0')) || 0) / 100;
  const discount = React.useMemo(() => subtotal * discountRate, [subtotal, discountRate]);
  const tax = React.useMemo(() => Math.max(0, (subtotal - discount) * taxRate), [subtotal, discount, taxRate]);
  const total = React.useMemo(() => Math.max(0, subtotal - discount + tax), [subtotal, discount, tax]);

  const [showReceipt, setShowReceipt] = React.useState(false);
  const [receipt, setReceipt] = React.useState<{
    billNo: string;
    lines: { name: string; qty: number; amt: number }[];
    when: Date;
    payment: string;
    customer: string;
    subtotal: number;
    discount: number;
  } | null>(null);

  const checkout = async () => {
    if (cart.length === 0) return;
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const snapshot = cart.map((i) => ({ ...i }));
      const baseSub = snapshot.reduce((s, i) => s + i.price * i.quantity, 0);
      const discountAtSale = baseSub * discountRate;
      const payload = {
        items: snapshot.map((i) => ({
          medicineId: i.id,
          quantity: i.quantity,
          price: i.price,
          medicineName: i.name,
        })),
        totalAmount: total,
        paymentMethod: 'cash',
        customerName: 'Walk-in',
      };
      const res = await indoorApi.post('/sales', payload);
      const billNo = res?.data?.billNo || '';
      setMsg('Sale completed');
      setReceipt({
        billNo,
        when: new Date(),
        payment: 'cash',
        customer: 'Walk-in',
        subtotal: baseSub,
        discount: discountAtSale,
        lines: snapshot.map((i) => ({ name: i.name, qty: i.quantity, amt: i.price * i.quantity })),
      });
      setShowReceipt(true);
      clear();
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.message || 'Sale failed');
    } finally {
      setSaving(false);
    }
  };

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || (e.target as HTMLElement)?.isContentEditable;
      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === '/' && !isTyping) {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (!saving) checkout();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        clearCart();
        setSelectedCartIndex(-1);
        return;
      }
      if (cart.length) {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSelectedCartIndex((i) => Math.max(0, i < 0 ? 0 : i - 1));
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setSelectedCartIndex((i) => Math.min(cart.length - 1, Math.max(0, i) + 1));
          return;
        }
        const sel = (idx: number) => (idx >= 0 && idx < cart.length ? cart[idx] : null);
        if (['+', '=', 'Add'].includes(e.key)) {
          const c = sel(selectedCartIndex);
          if (c) {
            e.preventDefault();
            changeQty(c.id, +1);
          }
          return;
        }
        if (e.key === '-' || e.key === 'Subtract') {
          const c = sel(selectedCartIndex);
          if (c) {
            e.preventDefault();
            changeQty(c.id, -1);
          }
          return;
        }
        if (e.key === 'Delete') {
          const c = sel(selectedCartIndex);
          if (c) {
            e.preventDefault();
            removeItem(c.id);
            setSelectedCartIndex((i) => Math.max(0, i - 1));
          }
          return;
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, saving, selectedCartIndex]);

  const startIdx = (page - 1) * rowsPerPage;
  const paged = items.slice(startIdx, startIdx + rowsPerPage);

  return (
    <>
      <div className="space-y-4 bg-background text-foreground">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold text-foreground tracking-tight">Indoor Point of Sale (POS)</h1>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant={view === 'grid' ? 'default' : 'outline'} onClick={() => setView('grid')}>
              <Grid2x2 className="h-4 w-4" />
              <span>Grid View</span>
            </Button>
            <Button type="button" size="sm" variant={view === 'list' ? 'default' : 'outline'} onClick={() => setView('list')}>
              <List className="h-4 w-4" />
              <span>List View</span>
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setHideInv((v) => !v)}>
              {hideInv ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              <span>{hideInv ? 'Show Inventory' : 'Hide Inventory'}</span>
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={clearCart}>
              <Trash2 className="h-4 w-4" />
              <span>Clear Cart</span>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {!hideInv && (
            <div className="space-y-4 xl:col-span-2">
              <Card>
                <CardContent className="p-4 space-y-3">
                  <div className="relative">
                    <SearchIcon className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      ref={searchInputRef}
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      placeholder="Search medicine name..."
                      className="pl-9"
                    />
                  </div>
                  <DataPagination
                    page={page}
                    limit={rowsPerPage}
                    total={items.length}
                    pageSizeOptions={[10, 20, 50]}
                    onPageChange={setPage}
                    onLimitChange={(next) => {
                      setRowsPerPage(next);
                      setPage(1);
                    }}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  {loading ? (
                    <div className="text-sm text-muted-foreground py-6 text-center">Searching…</div>
                  ) : paged.length === 0 ? (
                    <EmptyState
                      title="No inventory items found"
                      description="Try clearing or changing your medicine search query."
                      className="py-8"
                    />
                  ) : (
                    <div
                      className={`${
                        view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-3' : 'space-y-2'
                      } max-h-[60vh] overflow-auto`}
                    >
                      {paged.map((it) => (
                        <div
                          key={it._id}
                          className={`border border-border rounded-lg bg-card hover:border-primary/40 transition-colors ${
                            view === 'grid' ? 'p-3.5 flex flex-col justify-between' : 'p-2.5 flex items-center justify-between gap-3'
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <div className="font-semibold text-foreground capitalize truncate">{it.name}</div>
                              <Badge variant={it.stock > 10 ? 'success' : 'secondary'} className="tabular-nums shrink-0">
                                Stock: {it.stock}
                              </Badge>
                            </div>
                            <div className="text-xs text-muted-foreground mt-1 tabular-nums">
                              Sale/Pack: PKR {packMap[it._id]?.salePricePerPack != null ? Number(packMap[it._id]?.salePricePerPack).toFixed(2) : '—'} &bull; Units/Pack: {packMap[it._id]?.packQuantity != null ? Number(packMap[it._id]?.packQuantity) : '—'}
                            </div>
                            <div className="mt-2 font-bold text-primary tabular-nums">
                              PKR {getUnitPrice(it).toFixed(2)}
                            </div>
                          </div>
                          <div className={view === 'grid' ? 'mt-3 pt-2 border-t border-border' : 'shrink-0'}>
                            <Button
                              type="button"
                              size="sm"
                              className={view === 'grid' ? 'w-full' : ''}
                              onClick={() => addToCart(it)}
                              disabled={it.stock <= 0}
                            >
                              <Plus className="h-4 w-4" />
                              <span>Add to Cart</span>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          <div className={`space-y-4 ${hideInv ? 'xl:col-span-3 max-w-2xl mx-auto w-full' : ''}`}>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base tabular-nums">Shopping Cart ({cart.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[42vh] overflow-auto">
                {cart.map((ci, idx) => (
                  <div
                    key={ci.id}
                    className={`flex items-center justify-between border rounded-md px-3 py-2 cursor-pointer transition-colors ${
                      idx === selectedCartIndex
                        ? 'ring-2 ring-primary/30 border-primary bg-primary/5'
                        : 'border-border bg-card'
                    }`}
                    onClick={() => setSelectedCartIndex(idx)}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-medium text-sm text-foreground truncate">{ci.name}</div>
                      <div className="text-xs text-muted-foreground tabular-nums">
                        PKR {ci.price.toFixed(2)} each
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        aria-label="Decrease quantity"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCartIndex(idx);
                          changeQty(ci.id, -1);
                        }}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <div className="min-w-8 text-center font-semibold text-sm tabular-nums text-foreground">
                        {ci.quantity}
                      </div>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        aria-label="Increase quantity"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCartIndex(idx);
                          changeQty(ci.id, 1);
                        }}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                        aria-label="Remove item"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeItem(ci.id);
                          setSelectedCartIndex((i) => Math.max(0, i - 1));
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
                {cart.length === 0 && (
                  <div className="text-sm text-muted-foreground py-4 text-center">Cart is empty</div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Bill Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5 text-sm tabular-nums">
                  <div className="flex items-center justify-between text-foreground">
                    <span className="text-muted-foreground">Subtotal:</span>
                    <span className="font-semibold">{currency} {subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-foreground">
                    <span className="text-muted-foreground">Discount:</span>
                    <span className="font-semibold">{currency} {discount.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Sales Tax ({Math.round(taxRate * 100)}%):</span>
                    <span className="font-semibold text-foreground">{currency} {tax.toFixed(2)}</span>
                  </div>
                </div>
                <div className="p-3 rounded-md bg-muted border border-border flex items-center justify-between font-bold text-base tabular-nums text-foreground">
                  <span>Total Amount:</span>
                  <span className="text-primary">{currency} {total.toFixed(2)}</span>
                </div>
                <Button
                  type="button"
                  className="w-full"
                  onClick={checkout}
                  disabled={cart.length === 0 || saving}
                >
                  {saving ? 'Processing…' : 'Process Payment'}
                </Button>
                {msg && <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{msg}</div>}
                {err && <div className="text-xs text-destructive font-medium">{err}</div>}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {showReceipt && receipt && (
        <ReceiptModal
          open={showReceipt}
          onClose={() => setShowReceipt(false)}
          settings={settings}
          billNo={receipt.billNo}
          date={receipt.when}
          customer={receipt.customer}
          payment={receipt.payment}
          lines={receipt.lines}
          subtotal={receipt.subtotal}
          discount={receipt.discount}
          taxRate={taxRate}
          currency={currency}
        />
      )}
    </>
  );
};

export default IndoorPOS;
