import React, { useEffect, useState, useRef } from 'react';
import { printHtmlOverlay } from '@/utils/printOverlay';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import StatCard from '@/components/shared/StatCard';
import {
  Printer,
  Filter,
  Download,
  DollarSign,
  ShoppingCart,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import { useSettings } from '@/Pharmacy contexts/PharmacySettingsContext';
import { reportExporter } from '@/pharmacy utilites/reportExporter';

const API_BASE = (import.meta as any).env?.VITE_API_URL || '';

interface SummaryReportProps {
  isUrdu: boolean;
}

interface KPIValues {
  totalSales: number;
  totalPurchases: number;
  totalExpenses: number;
  totalProfit: number;
}

const SummaryReport: React.FC<SummaryReportProps> = ({ isUrdu }) => {
  const printSection = (ref: React.RefObject<HTMLDivElement>) => {
    if (!ref.current) return;
    const content = ref.current.innerHTML;
    const htmlDoc = `<!doctype html><html><head><meta charset="utf-8"/>
      <style>@media print { body { margin:0 } }</style>
      <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet">
    </head><body>${content}</body></html>`;
    printHtmlOverlay(htmlDoc, { title: 'Section', width: 900, height: 600 });
  };

  const salesRef = useRef<HTMLDivElement>(null);
  const purchaseRef = useRef<HTMLDivElement>(null);
  const expenseRef = useRef<HTMLDivElement>(null);

  const [details, setDetails] = useState<{ sales: any[]; purchases: any[]; expenses: any[] }>({
    sales: [],
    purchases: [],
    expenses: [],
  });
  const reportRef = useRef<HTMLDivElement>(null);
  const { settings } = useSettings();

  const todayStr = new Date().toISOString().split('T')[0];
  const [dateRange, setDateRange] = useState({ from: todayStr, to: todayStr });
  const [kpi, setKpi] = useState<KPIValues>({
    totalSales: 0,
    totalPurchases: 0,
    totalExpenses: 0,
    totalProfit: 0,
  });

  const text = {
    en: {
      title: 'Daily Summary Report',
      totalSales: 'Total Sales',
      totalPurchases: 'Total Purchases',
      totalExpenses: 'Total Expenses',
      totalProfit: 'Total Profit',
      download: 'Download',
      print: 'Print',
      from: 'From',
      to: 'To',
      apply: 'Apply',
      salesDetails: 'Sales Details',
      customer: 'Customer',
      medicines: 'Medicines',
      quantity: 'Quantity',
      printSection: 'Print',
      purchaseDetails: 'Purchase Details',
      expenseDetails: 'Expense Details',
      date: 'Date',
      amount: 'Amount',
      reference: 'Reference',
    },
    ur: {
      title: 'یومیہ خلاصہ رپورٹ',
      totalSales: 'کل فروخت',
      totalPurchases: 'کل خریداری',
      totalExpenses: 'کل اخراجات',
      totalProfit: 'کل منافع',
      download: 'ڈاؤن لوڈ',
      print: 'پرنٹ',
      from: 'سے',
      to: 'تک',
      apply: 'لاگو کریں',
      salesDetails: 'فروخت کی تفصیل',
      customer: 'گاہک',
      medicines: 'دوائیں',
      quantity: 'مقدار',
      purchaseDetails: 'خریداری کی تفصیل',
      expenseDetails: 'اخراجات کی تفصیل',
      printSection: 'پرنٹ',
      date: 'تاریخ',
      amount: 'رقم',
      reference: 'حوالہ',
    },
  }[isUrdu ? 'ur' : 'en'];

  const isWithinRange = (dateISO: string) => {
    if (!dateISO) return false;
    return dateISO >= dateRange.from && dateISO <= dateRange.to;
  };

  const recalculate = async () => {
    try {
      const fetchOrFallback = async (url: string, localKey: string) => {
        try {
          const res = await fetch(url);
          if (!res.ok) throw new Error('Network');
          return await res.json();
        } catch {
          return JSON.parse(localStorage.getItem(localKey) || '[]');
        }
      };
      const sales: any[] = await fetchOrFallback(`${API_BASE}/api/sales`, 'pharmacy_sales');
      const filteredSales = sales.filter((s) =>
        isWithinRange((s.date || s.createdAt || s.saleDate || '').slice(0, 10))
      );
      const totalSales = filteredSales.reduce((sum, s) => sum + (s.total || s.totalAmount || 0), 0);
      const purchaseOrders: any[] = await fetchOrFallback(
        `${API_BASE}/api/purchases`,
        'pharmacy_purchase_orders'
      );
      const filteredPO = purchaseOrders.filter((po) =>
        isWithinRange((po.purchaseDate || po.date || po.createdAt || po.orderDate || '').slice(0, 10))
      );
      const totalPurchases = filteredPO.reduce(
        (sum, po) => sum + (po.totalPurchaseAmount || po.total || po.amount || 0),
        0
      );
      const expenses: any[] = await fetchOrFallback(
        `${API_BASE}/api/pharmacy/expenses`,
        'pharmacy_expenses'
      );
      const filteredExpenses = expenses.filter((e) =>
        isWithinRange((e.date || e.createdAt || '').slice(0, 10))
      );
      const totalExpenses = filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
      const totalProfit = totalSales - totalExpenses - totalPurchases;
      setKpi({ totalSales, totalPurchases, totalExpenses, totalProfit });
      setDetails({ sales: filteredSales, purchases: filteredPO, expenses: filteredExpenses });
    } catch (err) {
      console.error('Failed to calculate KPIs', err);
    }
  };

  useEffect(() => {
    recalculate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange]);

  useEffect(() => {
    const handleRealtimeUpdate = () => recalculate();
    window.addEventListener('saleCompleted', handleRealtimeUpdate);
    window.addEventListener('storage', handleRealtimeUpdate);
    return () => {
      window.removeEventListener('saleCompleted', handleRealtimeUpdate);
      window.removeEventListener('storage', handleRealtimeUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDownload = async () => {
    const exportData = {
      title: `Summary_Report_${dateRange.from}_${dateRange.to}`,
      headers: ['Metric', 'Amount'],
      data: [
        [text.totalSales, `PKR ${kpi.totalSales.toLocaleString()}`],
        [text.totalPurchases, `PKR ${kpi.totalPurchases.toLocaleString()}`],
        [text.totalExpenses, `PKR ${kpi.totalExpenses.toLocaleString()}`],
        [text.totalProfit, `PKR ${kpi.totalProfit.toLocaleString()}`],
      ],
      metadata: {
        Pharmacy: settings.companyName,
        Period: `${dateRange.from} → ${dateRange.to}`,
        GeneratedAt: new Date().toLocaleString(),
      },
    };
    reportExporter.exportToPDF(exportData);
  };

  const handlePrint = () => {
    const bodyHtml = reportRef.current ? reportRef.current.innerHTML : '<div />';
    const htmlDoc = `<!doctype html><html><head><meta charset="utf-8"/>
      <style>@media print { body { margin:0 } } body{ font-family: Arial, sans-serif; padding:20px; }</style>
    </head><body>${bodyHtml}</body></html>`;
    printHtmlOverlay(htmlDoc, { title: text.title, width: 900, height: 640 });
  };

  return (
    <div className="p-6 space-y-6 text-foreground" ref={reportRef}>
      <PageHeader
        title={settings.companyName}
        description={text.title}
        icon={
          settings.logo ? (
            <img src={settings.logo} alt="logo" className="h-6 w-6 object-contain" />
          ) : (
            <Receipt className="h-5 w-5" />
          )
        }
        actions={
          <>
            <Button variant="outline" onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" /> {text.download}
            </Button>
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" /> {text.print}
            </Button>
          </>
        }
      />

      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-4">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <div className="flex items-center gap-2">
            <Label htmlFor="from-date" className="text-sm">
              {text.from}
            </Label>
            <Input
              id="from-date"
              type="date"
              value={dateRange.from}
              onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
              className="w-40"
            />
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="to-date" className="text-sm">
              {text.to}
            </Label>
            <Input
              id="to-date"
              type="date"
              value={dateRange.to}
              onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
              className="w-40"
            />
          </div>
          <Button variant="outline" onClick={recalculate}>
            {text.apply}
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:grid-cols-2">
        <StatCard
          label={text.totalSales}
          value={`PKR ${kpi.totalSales.toLocaleString()}`}
          icon={<DollarSign className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label={text.totalPurchases}
          value={`PKR ${kpi.totalPurchases.toLocaleString()}`}
          icon={<ShoppingCart className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label={text.totalExpenses}
          value={`PKR ${kpi.totalExpenses.toLocaleString()}`}
          icon={<Receipt className="h-5 w-5" />}
          tone="danger"
        />
        <StatCard
          label={text.totalProfit}
          value={`PKR ${kpi.totalProfit.toLocaleString()}`}
          icon={<TrendingUp className="h-5 w-5" />}
          tone={kpi.totalProfit >= 0 ? 'primary' : 'danger'}
        />
      </div>

      <div className="space-y-6 print:space-y-6">
        <Card ref={salesRef}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base">{text.salesDetails}</CardTitle>
            <Button size="sm" variant="outline" onClick={() => printSection(salesRef)}>
              <Printer className="h-4 w-4 mr-1" />
              {text.printSection}
            </Button>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{text.date}</TableHead>
                  <TableHead>{text.customer}</TableHead>
                  <TableHead>{text.medicines}</TableHead>
                  <TableHead className="text-center">{text.quantity}</TableHead>
                  <TableHead>{text.reference}</TableHead>
                  <TableHead className="text-right">{text.amount}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {details.sales.length === 0 ? (
                  <TableRow>
                    <TableCell className="text-center text-muted-foreground py-6" colSpan={6}>
                      No sales recorded in selected period
                    </TableCell>
                  </TableRow>
                ) : (
                  details.sales.map((s, idx) => {
                    const meds = (s.items || []).map(
                      (it: any) => it.medicineName || it.medicineId?.name || 'Unknown'
                    );
                    const qty = (s.items || []).reduce(
                      (sum: number, it: any) => sum + (it.quantity || 0),
                      0
                    );
                    const payment = s.paymentMethod || 'cash';
                    const price = s.total || s.totalAmount || 0;

                    return (
                      <TableRow key={idx}>
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {new Date(s.date || s.createdAt || s.saleDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {s.customerName || s.customer?.name || 'Walk-in'}
                        </TableCell>
                        <TableCell className="max-w-xs truncate" title={meds.join(', ')}>
                          {meds.join(', ')}
                        </TableCell>
                        <TableCell className="text-center tabular-nums">{qty}</TableCell>
                        <TableCell className="capitalize">{payment}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          PKR {price.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card ref={purchaseRef}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base">{text.purchaseDetails}</CardTitle>
            <Button size="sm" variant="outline" onClick={() => printSection(purchaseRef)}>
              <Printer className="h-4 w-4 mr-1" />
              {text.printSection}
            </Button>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {details.purchases.length > 0 ? (
                    Object.keys(details.purchases[0]).map((key) => (
                      <TableHead key={key}>{key}</TableHead>
                    ))
                  ) : (
                    <TableHead>Records</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {details.purchases.length === 0 ? (
                  <TableRow>
                    <TableCell className="text-center text-muted-foreground py-6" colSpan={1}>
                      No purchases recorded in selected period
                    </TableCell>
                  </TableRow>
                ) : (
                  details.purchases.map((p, idx) => (
                    <TableRow key={idx}>
                      {Object.keys(details.purchases[0]).map((key) => (
                        <TableCell key={key} className="whitespace-nowrap">
                          {typeof p[key] === 'object' ? JSON.stringify(p[key]) : String(p[key])}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card ref={expenseRef}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base">{text.expenseDetails}</CardTitle>
            <Button size="sm" variant="outline" onClick={() => printSection(expenseRef)}>
              <Printer className="h-4 w-4 mr-1" />
              {text.printSection}
            </Button>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{text.date}</TableHead>
                  <TableHead>{text.reference}</TableHead>
                  <TableHead className="text-right">{text.amount}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {details.expenses.length === 0 ? (
                  <TableRow>
                    <TableCell className="text-center text-muted-foreground py-6" colSpan={3}>
                      No expenses recorded in selected period
                    </TableCell>
                  </TableRow>
                ) : (
                  details.expenses.map((e, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {new Date(e.date).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {e.description || e.category || '—'}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        PKR {(e.amount || 0).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SummaryReport;
