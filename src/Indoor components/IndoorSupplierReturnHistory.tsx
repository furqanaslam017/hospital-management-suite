import React from 'react';
import { indoorApi } from '@/Indoor lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { RotateCcw } from 'lucide-react';

type SupplierRow = {
  type: 'supplier';
  date: string;
  amount: number;
  supplierId: string;
  supplierName: string;
  purchaseId?: string;
  invoiceNumber?: string;
  medicineName?: string;
  totalItems?: number | null;
};

type CustomerRow = {
  type: 'customer';
  date: string;
  amount: number;
  billNo?: string;
  customerName?: string;
  saleId?: string | null;
};

const IndoorSupplierReturnHistory: React.FC = () => {
  const [from, setFrom] = React.useState('');
  const [to, setTo] = React.useState('');
  const [q, setQ] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  const [supplierRows, setSupplierRows] = React.useState<SupplierRow[]>([]);
  const [customerRows, setCustomerRows] = React.useState<CustomerRow[]>([]);

  const load = async () => {
    setLoading(true);
    setErr(null);
    try {
      const params: any = {};
      if (from) params.from = from;
      if (to) params.to = to;
      if (q.trim()) params.q = q.trim();
      const [supRes, custRes] = await Promise.all([
        indoorApi.get('/supplier-returns/history', { params }),
        indoorApi.get('/returns/history', { params }),
      ]);
      const sup: SupplierRow[] = Array.isArray(supRes?.data) ? supRes.data : [];
      const cust: CustomerRow[] = Array.isArray(custRes?.data) ? custRes.data : [];
      setSupplierRows(sup);
      setCustomerRows(cust);
    } catch (e: any) {
      setErr(e?.message || 'Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const supplierTotal = React.useMemo(
    () => supplierRows.reduce((s, r) => s + Number(r.amount || 0), 0),
    [supplierRows]
  );
  const customerTotal = React.useMemo(
    () => customerRows.reduce((s, r) => s + Number(r.amount || 0), 0),
    [customerRows]
  );

  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Return History"
        description="Audit completed supplier and customer return records"
        icon={<RotateCcw className="h-5 w-5" />}
      />

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-2 items-center">
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            <Input
              className="md:col-span-2"
              placeholder="Search supplier/invoice/medicine/bill"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <Button onClick={load} disabled={loading}>
              Filter
            </Button>
            {loading && <span className="text-sm text-muted-foreground">Loading...</span>}
            {err && <span className="text-sm text-destructive">{err}</span>}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base tabular-nums">
              Supplier Returns • Total: PKR {Number(supplierTotal || 0).toLocaleString()}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Medicine</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {supplierRows.map((r, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="tabular-nums">
                      {r.date ? new Date(r.date).toLocaleString() : '-'}
                    </TableCell>
                    <TableCell>{r.supplierName}</TableCell>
                    <TableCell className="tabular-nums">{r.invoiceNumber || '-'}</TableCell>
                    <TableCell>{r.medicineName || '-'}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(r.amount || 0).toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
                {supplierRows.length === 0 && !loading && (
                  <TableRow>
                    <TableCell className="py-6 text-center text-muted-foreground" colSpan={5}>
                      No supplier returns
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base tabular-nums">
              Customer Returns • Total: PKR {Number(customerTotal || 0).toLocaleString()}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Bill</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customerRows.map((r, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="tabular-nums">
                      {r.date ? new Date(r.date).toLocaleString() : '-'}
                    </TableCell>
                    <TableCell>{r.customerName || '-'}</TableCell>
                    <TableCell className="tabular-nums">{r.billNo || '-'}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(r.amount || 0).toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
                {customerRows.length === 0 && !loading && (
                  <TableRow>
                    <TableCell className="py-6 text-center text-muted-foreground" colSpan={4}>
                      No customer returns
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default IndoorSupplierReturnHistory;
