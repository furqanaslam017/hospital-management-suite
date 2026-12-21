import React from 'react';
import { indoorApi } from '../Indoor lib/api';
import IndoorInventoryTable, { type InventoryFilter } from './IndoorInventoryTable';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import PageHeader from '@/components/shared/PageHeader';
import StatCard from '@/components/shared/StatCard';
import {
  Package,
  TrendingDown,
  Calendar,
  AlertTriangle,
  RotateCcw,
  Plus,
  FilePlus2,
  RefreshCw,
  Download,
  Filter,
  Search,
} from 'lucide-react';
import IndoorAddInventoryDialog from './IndoorAddInventoryDialog';
import IndoorUpdateStockDialog from './IndoorUpdateStockDialog';
import IndoorAddLooseItemsDialog from './IndoorAddLooseItemsDialog';
import IndoorAddInvoicePage from './IndoorAddInvoicePage';

const FILTER_OPTIONS: { id: InventoryFilter; label: string }[] = [
  { id: 'all', label: 'All Items' },
  { id: 'pending', label: 'Pending Review' },
  { id: 'low', label: 'Low Stock' },
  { id: 'expiring', label: 'Expiring Soon' },
  { id: 'out', label: 'Out of Stock' },
];

const IndoorInventory: React.FC = () => {
  const [search, setSearch] = React.useState('');
  const searchInputRef = React.useRef<HTMLInputElement | null>(null);
  const [filter, setFilter] = React.useState<InventoryFilter>('all');
  const [stockValue, setStockValue] = React.useState(0);
  const [lowCount, setLowCount] = React.useState(0);
  const [expiringCount, setExpiringCount] = React.useState(0);
  const [outCount, setOutCount] = React.useState(0);
  const [busy, setBusy] = React.useState(false);

  const [showAddStock, setShowAddStock] = React.useState(false);
  const [showUpdateStock, setShowUpdateStock] = React.useState(false);
  const [showAddInvoice, setShowAddInvoice] = React.useState(false);
  const [showAddLoose, setShowAddLoose] = React.useState(false);
  const [refreshKey, setRefreshKey] = React.useState(0);

  const refreshStats = async () => {
    setBusy(true);
    try {
      const [, outRes, addRes] = await Promise.all([
        indoorApi.get('/inventory'),
        indoorApi.get('/inventory/outofstock'),
        indoorApi.get('/add-stock', { params: { page: 1, limit: 200 } }),
      ]);
      const items = Array.isArray(addRes?.data?.items)
        ? addRes.data.items
        : Array.isArray(addRes?.data)
          ? addRes.data
          : [];
      const unitPrice = (r: any) => {
        if (r?.unitSalePrice != null) return Number(r.unitSalePrice);
        if (r?.salePricePerPack != null && r?.packQuantity)
          return Number(r.salePricePerPack) / Number(r.packQuantity);
        return Number(r?.unitBuyPrice || 0);
      };
      const units = (r: any) =>
        r?.totalItems != null
          ? Number(r.totalItems)
          : Number(r.quantity || 0) * Number(r.packQuantity || 1);
      const value = items.reduce((sum: number, r: any) => sum + units(r) * unitPrice(r), 0);
      setStockValue(value);
      setOutCount(Number(outRes?.data?.count || 0));
      const now = new Date();
      const soon = new Date();
      soon.setDate(soon.getDate() + 30);
      const totalItems = (r: any) =>
        r.totalItems != null
          ? Number(r.totalItems)
          : Number(r.quantity || 0) * Number(r.packQuantity || 1);
      setLowCount(
        items.filter(
          (r: any) =>
            totalItems(r) > 0 &&
            Number(r.minStock || 0) > 0 &&
            totalItems(r) <= Number(r.minStock || 0)
        ).length
      );
      setExpiringCount(
        items.filter(
          (r: any) =>
            r.expiryDate && new Date(r.expiryDate) >= now && new Date(r.expiryDate) <= soon
        ).length
      );
    } catch {
    } finally {
      setBusy(false);
    }
  };

  React.useEffect(() => {
    refreshStats();
  }, []);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      const isTyping =
        tag === 'input' ||
        tag === 'textarea' ||
        (e.target as HTMLElement)?.isContentEditable;
      if (!isTyping && (e.key === '/' || (e.shiftKey && e.key.toLowerCase() === 'f'))) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const exportCsv = async () => {
    try {
      const { data } = await indoorApi.get('/add-stock', {
        params: { page: 1, limit: 1000, q: search },
      });
      const items = Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data)
          ? data
          : [];
      const headers = [
        'Invoice',
        'Medicine',
        'Category',
        'Packs',
        'Units/Pack',
        'UnitSale',
        'TotalItems',
        'MinStock',
        'Expiry',
        'Supplier',
        'Status',
      ];
      const lines = [headers.join(',')];
      items.forEach((r: any) => {
        const unit =
          r.unitSalePrice ??
          (r.salePricePerPack && r.packQuantity ? r.salePricePerPack / r.packQuantity : 0);
        const tot =
          r.totalItems != null
            ? r.totalItems
            : Number(r.quantity || 0) * Number(r.packQuantity || 1);
        const sup = typeof r.supplier === 'string' ? r.supplier : r.supplier?.name || '';
        lines.push(
          [
            r.invoiceNumber || '',
            r.medicine?.name || '',
            r.category || r.medicine?.category || '',
            r.quantity || 0,
            r.packQuantity || 0,
            unit,
            tot,
            r.minStock || 0,
            r.expiryDate ? new Date(r.expiryDate).toLocaleDateString() : '',
            sup,
            r.status || '',
          ].join(',')
        );
      });
      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'indoor_inventory.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {}
  };

  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Inventory Control"
        description={
          busy
            ? 'Updating indoor pharmacy stock valuation...'
            : 'Manage ward medicines, lot batches, and pending stock reviews'
        }
        icon={<Package className="h-5 w-5" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => setShowUpdateStock(true)}>
              <RotateCcw className="h-4 w-4 mr-1.5" /> Update Stock
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowAddStock(true)}>
              <Plus className="h-4 w-4 mr-1.5" /> Add Inventory
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowAddLoose(true)}>
              <Plus className="h-4 w-4 mr-1.5" /> Add Loose Items
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowAddInvoice(true)}>
              <FilePlus2 className="h-4 w-4 mr-1.5" /> Add Invoice
            </Button>
            <Button size="sm" variant="outline" onClick={refreshStats} disabled={busy}>
              <RefreshCw className="h-4 w-4 mr-1.5" /> Refresh
            </Button>
            <Button size="sm" variant="outline" onClick={exportCsv}>
              <Download className="h-4 w-4 mr-1.5" /> Export
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Stock Value"
          value={`PKR ${stockValue.toLocaleString()}`}
          icon={<Package className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Low Stock Items"
          value={lowCount}
          icon={<TrendingDown className="h-5 w-5" />}
          tone="warning"
        />
        <StatCard
          label="Expiring Items"
          value={expiringCount}
          icon={<Calendar className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Out of Stock Items"
          value={outCount}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="danger"
        />
      </div>

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={searchInputRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search medicines or scan barcode..."
                className="pl-9"
              />
            </div>
            <Button type="button" variant="outline" onClick={() => searchInputRef.current?.focus()}>
              <Filter className="h-4 w-4 mr-1.5" /> Filter
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {FILTER_OPTIONS.map((opt) => (
              <Button
                key={opt.id}
                size="sm"
                variant={filter === opt.id ? 'default' : 'outline'}
                onClick={() => setFilter(opt.id)}
              >
                {opt.label}
              </Button>
            ))}
          </div>

          <IndoorInventoryTable filter={filter} search={search} refreshKey={refreshKey} />
        </CardContent>
      </Card>

      {showAddStock && (
        <IndoorAddInventoryDialog
          open={showAddStock}
          onOpenChange={(o) => {
            setShowAddStock(o);
            if (!o) {
              setRefreshKey((k) => k + 1);
              refreshStats();
            }
          }}
          onDone={() => {
            setRefreshKey((k) => k + 1);
            refreshStats();
          }}
        />
      )}

      {showUpdateStock && (
        <IndoorUpdateStockDialog
          open={showUpdateStock}
          onOpenChange={(o) => {
            setShowUpdateStock(o);
            if (!o) {
              setRefreshKey((k) => k + 1);
              refreshStats();
            }
          }}
          onDone={() => {
            setRefreshKey((k) => k + 1);
            refreshStats();
          }}
        />
      )}

      <Dialog open={showAddInvoice} onOpenChange={setShowAddInvoice}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle>Add Invoice</DialogTitle>
          </DialogHeader>
          <IndoorAddInvoicePage
            onClose={() => setShowAddInvoice(false)}
            onSubmitted={() => {
              setRefreshKey((k) => k + 1);
              refreshStats();
            }}
          />
        </DialogContent>
      </Dialog>

      {showAddLoose && (
        <IndoorAddLooseItemsDialog
          open={showAddLoose}
          onOpenChange={(o) => {
            setShowAddLoose(o);
            if (!o) {
              setRefreshKey((k) => k + 1);
              refreshStats();
            }
          }}
          onDone={() => {
            setRefreshKey((k) => k + 1);
            refreshStats();
          }}
        />
      )}
    </div>
  );
};

export default IndoorInventory;
