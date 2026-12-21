import React from 'react';
import { indoorApi } from '../Indoor lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
import DataPagination from '@/components/shared/DataPagination';
import { Download, Printer, Search as SearchIcon, Trash2, ShoppingBag } from 'lucide-react';
import IndoorPurchaseSlipModal from './IndoorPurchaseSlipModal';
import { useIndoorSettings } from '../Indoor contexts/SettingsContext';

type Purchase = {
  _id: string;
  medicineName: string;
  supplierName: string;
  quantity: number;
  packQuantity: number;
  totalItems: number;
  buyPricePerPack: number;
  buyPricePerUnit?: number;
  salePricePerPack?: number;
  salePricePerUnit?: number | null;
  totalPurchaseAmount: number;
  status: 'pending' | 'approved' | 'rejected';
  invoiceNumber?: string;
  purchaseDate?: string;
  expiryDate?: string;
};

const IndoorPurchaseHistory: React.FC = () => {
  const [rows, setRows] = React.useState<Purchase[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  const [status] = React.useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [from, setFrom] = React.useState('');
  const [to, setTo] = React.useState('');
  const [q, setQ] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(20);
  const [selected, setSelected] = React.useState<Purchase | null>(null);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const { settings } = useIndoorSettings();

  const load = async () => {
    setLoading(true);
    setErr(null);
    try {
      const params: any = {};
      params.status = status;
      if (from) params.startDate = from;
      if (to) params.endDate = to;
      const { data } = await indoorApi.get('/purchases', { params });
      setRows(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setErr(e?.message || 'Failed to load purchases');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await indoorApi.delete(`/purchases/${deleteId}`);
      setDeleteId(null);
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.message || 'Delete failed');
    }
  };

  React.useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, from, to]);

  const filtered = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = rows;
    if (term) {
      list = rows.filter(
        (r) =>
          (r.medicineName || '').toLowerCase().includes(term) ||
          (r.supplierName || '').toLowerCase().includes(term) ||
          (r.invoiceNumber || '').toLowerCase().includes(term)
      );
    }
    return list;
  }, [rows, q]);

  const pageItems = React.useMemo(() => {
    const start = (page - 1) * limit;
    return filtered.slice(start, start + limit);
  }, [filtered, page, limit]);

  React.useEffect(() => {
    setPage(1);
  }, [q, limit, status, from, to]);

  const unitBuy = (p: Purchase) => {
    if (p.buyPricePerUnit != null) return Number(p.buyPricePerUnit);
    const pq = Math.max(1, Number(p.packQuantity || 1));
    return Number(p.buyPricePerPack || 0) / pq;
  };
  const unitSale = (p: Purchase) => {
    if (p.salePricePerUnit != null) return Number(p.salePricePerUnit || 0);
    const pq = Math.max(1, Number(p.packQuantity || 1));
    return Number(p.salePricePerPack || 0) / pq;
  };

  const downloadCsv = () => {
    const headers = [
      'Date',
      'Medicine',
      'Supplier',
      'Packs',
      'Units/Pack',
      'Total Items',
      'Buy/Pack',
      'Buy/Unit',
      'Sale/Pack',
      'Sale/Unit',
      'Total Amount',
      'Invoice #',
      'Expiry',
      'Status',
    ];
    const lines = [headers.join(',')];
    filtered.forEach((p) => {
      lines.push(
        [
          p.purchaseDate ? new Date(p.purchaseDate).toLocaleDateString() : '',
          p.medicineName,
          p.supplierName,
          Number(p.quantity || 0),
          Number(p.packQuantity || 0),
          Number(p.totalItems || p.quantity * p.packQuantity),
          Number(p.buyPricePerPack || 0),
          unitBuy(p).toFixed(2),
          Number(p.salePricePerPack || 0),
          unitSale(p).toFixed(2),
          Number(p.totalPurchaseAmount || 0),
          p.invoiceNumber || '',
          p.expiryDate ? new Date(p.expiryDate).toLocaleDateString() : '',
          p.status,
        ].join(',')
      );
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'indoor_purchase_history.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Purchase History"
        description="Track supplier stock invoices, lot costs, and approval status"
        icon={<ShoppingBag className="h-5 w-5" />}
        actions={
          <Button variant="outline" onClick={downloadCsv}>
            <Download className="h-4 w-4 mr-1.5" /> Download CSV
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Label className="text-sm">From</Label>
              <Input
                type="date"
                className="w-40"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-sm">To</Label>
              <Input
                type="date"
                className="w-40"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
            <div className="relative min-w-[260px] flex-1 max-w-md">
              <SearchIcon className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search medicine, supplier, invoice..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <Button onClick={load}>Apply</Button>
            {loading && <span className="text-sm text-muted-foreground">Loading...</span>}
            {err && <span className="text-sm text-destructive">{err}</span>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Medicine</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead className="text-right">Packs</TableHead>
                <TableHead className="text-right">Units/Pack</TableHead>
                <TableHead className="text-right">Total Items</TableHead>
                <TableHead className="text-right">Buy/Pack</TableHead>
                <TableHead className="text-right">Buy/Unit</TableHead>
                <TableHead className="text-right">Total Amount</TableHead>
                <TableHead className="text-right">Sale/Pack</TableHead>
                <TableHead className="text-right">Sale/Unit</TableHead>
                <TableHead>Invoice #</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageItems.map((p) => (
                <TableRow key={p._id}>
                  <TableCell className="tabular-nums">
                    {p.purchaseDate ? new Date(p.purchaseDate).toLocaleDateString() : '-'}
                  </TableCell>
                  <TableCell className="font-medium">{p.medicineName}</TableCell>
                  <TableCell>{p.supplierName}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {Number(p.quantity || 0)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {Number(p.packQuantity || 0)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {Number(p.totalItems || p.quantity * p.packQuantity)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {Number(p.buyPricePerPack || 0).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{unitBuy(p).toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums font-medium">
                    {Number(p.totalPurchaseAmount || 0).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {Number(p.salePricePerPack || 0).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{unitSale(p).toFixed(2)}</TableCell>
                  <TableCell className="tabular-nums">{p.invoiceNumber || '-'}</TableCell>
                  <TableCell className="tabular-nums">
                    {p.expiryDate ? new Date(p.expiryDate).toLocaleDateString() : '-'}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        p.status === 'approved'
                          ? 'success'
                          : p.status === 'rejected'
                            ? 'destructive'
                            : 'warning'
                      }
                      className="capitalize"
                    >
                      {p.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => setSelected(p)}>
                        <Printer className="h-3.5 w-3.5 mr-1" /> Print
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteId(p._id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {pageItems.length === 0 && !loading && (
                <TableRow>
                  <TableCell className="py-8 text-center text-muted-foreground" colSpan={15}>
                    No purchases found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <DataPagination
        page={page}
        limit={limit}
        total={filtered.length}
        itemCount={pageItems.length}
        onPageChange={setPage}
        onLimitChange={(next) => {
          setLimit(next);
          setPage(1);
        }}
        pageSizeOptions={[10, 20, 50]}
      />

      {selected && (
        <IndoorPurchaseSlipModal
          open={!!selected}
          onClose={() => setSelected(null)}
          settings={settings as any}
          purchase={selected}
        />
      )}

      <Dialog
        open={Boolean(deleteId)}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
      >
        <DialogContent className="sm:max-w-md bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle>Delete Purchase</DialogTitle>
            <DialogDescription>
              Delete this purchase record? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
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

export default IndoorPurchaseHistory;
