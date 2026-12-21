import React from 'react';
import { indoorApi } from '../Indoor lib/api';
import { Button } from '@/components/ui/button';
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
import DataPagination from '@/components/shared/DataPagination';
import { Pencil, Trash2, Printer, Filter as FilterIcon, List, Check } from 'lucide-react';
import IndoorEditInventoryDialog from './IndoorEditInventoryDialog';

export type InventoryFilter = 'all' | 'pending' | 'low' | 'expiring' | 'out';

type AddStockRow = {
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
  currentStock?: number;
};

interface Props {
  filter: InventoryFilter;
  search: string;
  refreshKey?: number;
}

const IndoorInventoryTable: React.FC<Props> = ({ filter, search, refreshKey }) => {
  const [rows, setRows] = React.useState<AddStockRow[]>([]);
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(10);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [editRow, setEditRow] = React.useState<AddStockRow | null>(null);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);

  const computeUnitSale = (r: AddStockRow) => {
    if (typeof r.unitSalePrice === 'number') return r.unitSalePrice;
    if (typeof r.salePricePerPack === 'number' && r.packQuantity)
      return r.salePricePerPack / r.packQuantity;
    return 0;
  };

  const computeSalePerPack = (r: AddStockRow) => {
    if (typeof r.salePricePerPack === 'number') return r.salePricePerPack;
    const unit = computeUnitSale(r);
    if (unit && r.packQuantity) return unit * r.packQuantity;
    return 0;
  };

  const getTotalItems = (r: AddStockRow) => {
    let val: number | undefined;
    if (typeof r.currentStock === 'number') val = Number(r.currentStock);
    else if (typeof r.totalItems === 'number') val = Number(r.totalItems);
    else val = Number(r.quantity || 0) * Number(r.packQuantity || 1) || 0;
    return Math.max(0, Number.isFinite(val as number) ? (val as number) : 0);
  };

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      if (filter === 'pending') {
        const { data } = await indoorApi.get('/add-stock/pending');
        const list = Array.isArray(data) ? data : [];
        const filtered = list.filter((r: any) =>
          !search
            ? true
            : (r.medicine?.name || '').toLowerCase().includes(search.toLowerCase()) ||
              (r.invoiceNumber || '').toLowerCase().includes(search.toLowerCase())
        );
        setRows(filtered);
        setTotal(filtered.length);
      } else {
        const [addRes, invRes] = await Promise.all([
          indoorApi.get('/add-stock', { params: { page, limit, q: search || '' } }),
          indoorApi.get('/inventory'),
        ]);
        const items = Array.isArray(addRes?.data?.items)
          ? addRes.data.items
          : Array.isArray(addRes?.data)
            ? addRes.data
            : [];
        const invItems = Array.isArray(invRes?.data) ? invRes.data : [];

        const byInvoice = new Map<string, any>();
        const byName = new Map<string, any>();
        for (const it of invItems) {
          const invNo = it?.invoiceNumber ? String(it.invoiceNumber) : '';
          if (invNo) byInvoice.set(invNo, it);
          const nm = it?.name ? String(it.name).toLowerCase() : '';
          if (nm) byName.set(nm, it);
        }

        const nameCounts = new Map<string, number>();
        for (const r of items as any[]) {
          const nm = r?.medicine?.name ? String(r.medicine.name).toLowerCase() : '';
          if (!nm) continue;
          nameCounts.set(nm, (nameCounts.get(nm) || 0) + 1);
        }

        let list = (items as AddStockRow[]).map((r: any) => {
          const nm = r?.medicine?.name ? String(r.medicine.name).toLowerCase() : '';
          const invByInv = r.invoiceNumber ? byInvoice.get(String(r.invoiceNumber)) : undefined;
          const invByNm = nm ? byName.get(nm) : undefined;
          let currentStock: number | undefined;
          if (invByInv && typeof invByInv.stock === 'number') {
            currentStock = Number(invByInv.stock);
          } else if (invByNm && nameCounts.get(nm) === 1 && typeof invByNm.stock === 'number') {
            currentStock = Number(invByNm.stock);
          }
          return { ...r, currentStock } as AddStockRow;
        });

        const now = new Date();
        const soon = new Date();
        soon.setDate(soon.getDate() + 30);
        if (filter === 'low')
          list = list.filter(
            (r) => getTotalItems(r) <= Number(r.minStock || 0) && Number(r.minStock || 0) > 0
          );
        if (filter === 'expiring')
          list = list.filter(
            (r) =>
              r.expiryDate && new Date(r.expiryDate) >= now && new Date(r.expiryDate) <= soon
          );
        if (filter === 'out') list = list.filter((r) => getTotalItems(r) <= 0);

        setRows(list);
        setTotal(Number(addRes?.data?.total || list.length));
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    setPage(1);
  }, [filter, search, limit, refreshKey]);
  React.useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, search, page, limit, refreshKey]);

  const approve = async (id: string) => {
    try {
      await indoorApi.patch(`/add-stock/${id}/approve`, {});
      await load();
    } catch {}
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await indoorApi.delete(`/add-stock/${deleteId}`);
      setDeleteId(null);
      await load();
    } catch {}
  };

  return (
    <div className="space-y-3 text-foreground">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Rows per page</span>
          <select
            value={limit}
            onChange={(e) => setLimit(parseInt(e.target.value, 10))}
            className="h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" title="List">
            <List className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-1.5" /> Print
          </Button>
          <Button size="sm" variant="outline">
            <FilterIcon className="h-4 w-4 mr-1.5" /> Filter
          </Button>
        </div>
      </div>

      <div className="overflow-auto border border-border rounded-lg bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice #</TableHead>
              <TableHead>Medicine</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Packs</TableHead>
              <TableHead className="text-right">Units/Pack</TableHead>
              <TableHead className="text-right">Sale/Pack</TableHead>
              <TableHead className="text-right">Unit Sale</TableHead>
              <TableHead className="text-right">Total Items</TableHead>
              <TableHead className="text-right">Min Stock</TableHead>
              <TableHead>Expiry</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r._id}>
                <TableCell className="tabular-nums">{r.invoiceNumber || '-'}</TableCell>
                <TableCell className="font-medium">{r.medicine?.name || '-'}</TableCell>
                <TableCell>{r.category || r.medicine?.category || '-'}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {Number(r.quantity || 0)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {Number(r.packQuantity || 0)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {computeSalePerPack(r).toFixed(2)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {computeUnitSale(r).toFixed(2)}
                </TableCell>
                <TableCell className="text-right tabular-nums font-medium">
                  {getTotalItems(r)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {Number(r.minStock || 0)}
                </TableCell>
                <TableCell className="tabular-nums">
                  {r.expiryDate ? new Date(r.expiryDate).toLocaleDateString() : '-'}
                </TableCell>
                <TableCell>
                  {typeof r.supplier === 'string' ? r.supplier : r.supplier?.name || '-'}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      r.status === 'approved'
                        ? 'success'
                        : r.status === 'rejected'
                          ? 'destructive'
                          : 'warning'
                    }
                    className="capitalize"
                  >
                    {r.status || '-'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    {r.status === 'pending' && (
                      <Button size="sm" onClick={() => approve(r._id)}>
                        <Check className="h-3.5 w-3.5 mr-1" />
                        Approve
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => setEditRow(r)}>
                      <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleteId(r._id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && !loading && (
              <TableRow>
                <TableCell className="py-8 text-center text-muted-foreground" colSpan={13}>
                  No inventory items match the selected filter
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {error && <div className="text-sm text-destructive">{error}</div>}
      {loading && <div className="text-sm text-muted-foreground">Loading...</div>}

      <DataPagination
        page={page}
        limit={limit}
        total={total}
        itemCount={rows.length}
        onPageChange={setPage}
      />

      {editRow && (
        <IndoorEditInventoryDialog
          open={!!editRow}
          row={editRow}
          onOpenChange={(o) => {
            if (!o) setEditRow(null);
          }}
          onSaved={async () => {
            setEditRow(null);
            await load();
          }}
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
            <DialogTitle>Delete Stock Record</DialogTitle>
            <DialogDescription>
              Delete this record? This will adjust stock if it is approved.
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

export default IndoorInventoryTable;
