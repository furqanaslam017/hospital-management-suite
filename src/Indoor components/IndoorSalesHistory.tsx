import React from 'react';
import { indoorApi } from '@/Indoor lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import PageHeader from '@/components/shared/PageHeader';
import DataPagination from '@/components/shared/DataPagination';
import { Receipt } from 'lucide-react';

type Sale = {
  _id: string;
  billNo?: string;
  items: Array<{ _id: string; medicineName?: string; quantity: number; price: number }>;
  customerName?: string;
  totalAmount: number;
  paymentMethod?: string;
  date: string;
};

const IndoorSalesHistory: React.FC = () => {
  const [rows, setRows] = React.useState<Sale[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  const [billNo, setBillNo] = React.useState('');
  const [medicine, setMedicine] = React.useState('');
  const [payment, setPayment] = React.useState('');
  const [from, setFrom] = React.useState('');
  const [to, setTo] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(20);

  const load = async () => {
    setLoading(true);
    setErr(null);
    try {
      const params: any = { page, limit };
      if (billNo.trim()) params.billNo = billNo.trim();
      if (medicine.trim()) params.medicine = medicine.trim();
      if (payment.trim()) params.payment = payment.trim();
      if (from) params.from = from;
      if (to) params.to = to;
      const { data } = await indoorApi.get('/sales', { params });
      setRows(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setErr(e?.message || 'Failed to load sales');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit]);

  const resetFilters = () => {
    setBillNo('');
    setMedicine('');
    setPayment('');
    setFrom('');
    setTo('');
    setPage(1);
    load();
  };

  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Sales History"
        description="Search ward dispensing bills by bill number, medicine, payment mode, and date"
        icon={<Receipt className="h-5 w-5" />}
      />

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
            <Input
              placeholder="Bill No"
              value={billNo}
              onChange={(e) => setBillNo(e.target.value)}
            />
            <Input
              placeholder="Medicine"
              value={medicine}
              onChange={(e) => setMedicine(e.target.value)}
            />
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={payment}
              onChange={(e) => setPayment(e.target.value)}
            >
              <option value="">Any Payment</option>
              <option value="cash">Cash</option>
              <option value="credit">Credit</option>
            </select>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            <div className="flex gap-2">
              <Button
                className="flex-1"
                onClick={() => {
                  setPage(1);
                  load();
                }}
              >
                Filter
              </Button>
              <Button variant="outline" onClick={resetFilters}>
                Reset
              </Button>
            </div>
          </div>
          {loading && <div className="text-sm text-muted-foreground">Loading...</div>}
          {err && <div className="text-sm text-destructive">{err}</div>}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Bill No</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Payment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r._id}>
                  <TableCell className="tabular-nums">
                    {new Date(r.date).toLocaleString()}
                  </TableCell>
                  <TableCell className="tabular-nums">{r.billNo || '-'}</TableCell>
                  <TableCell>
                    {r.items.map((i) => `${i.medicineName || ''} x${i.quantity}`).join(', ')}
                  </TableCell>
                  <TableCell>{r.customerName || 'Walk-in'}</TableCell>
                  <TableCell className="text-right tabular-nums font-medium">
                    {r.totalAmount.toFixed(2)}
                  </TableCell>
                  <TableCell className="capitalize">{r.paymentMethod || '-'}</TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && !loading && (
                <TableRow>
                  <TableCell className="py-8 text-center text-muted-foreground" colSpan={6}>
                    No sales records found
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
        itemCount={rows.length}
        onPageChange={setPage}
        onLimitChange={(next) => {
          setLimit(next);
          setPage(1);
        }}
        pageSizeOptions={[10, 20, 50, 100]}
      />
    </div>
  );
};

export default IndoorSalesHistory;
