import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import DataPagination from '@/components/shared/DataPagination';
import {
  Search,
  Plus,
  User,
  Users,
  Phone,
  MapPin,
  Edit,
  Trash2,
  Eye,
  Download,
  Building,
  CreditCard,
} from 'lucide-react';
import CustomerForm from './CustomerForm';
import { useToast } from '@/components/ui/use-toast';
import { customerApi } from '@/Pharmacy api/customerApi';
import { reportExporter } from '@/pharmacy utilites/reportExporter';

interface CustomerManagementProps {
  isUrdu: boolean;
}

const CustomerManagement: React.FC<CustomerManagementProps> = ({ isUrdu }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [customers, setCustomers] = useState<any[]>([]);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [payingCustomer, setPayingCustomer] = useState<any>(null);
  const [showPayModal, setShowPayModal] = useState(false);
  const [payAmount, setPayAmount] = useState<string>('');
  const [creditSales, setCreditSales] = useState<any[]>([]);
  const [allocations, setAllocations] = useState<Record<string, string>>({});
  const [paymentNotes, setPaymentNotes] = useState<string>('');
  const [loadingSales, setLoadingSales] = useState<boolean>(false);
  const { toast } = useToast();

  const text = {
    en: {
      title: 'Customer Management',
      searchPlaceholder: 'Search customers...',
      addCustomer: 'Add Customer',
      exportReport: 'Export Report',
      name: 'Name',
      phone: 'Phone',
      email: 'Email',
      address: 'Address',
      cnic: 'CNIC',
      notes: 'Notes',
      edit: 'Edit',
      delete: 'Delete',
      view: 'View',
      customerSince: 'Customer Since',
      loyaltyPoints: 'Loyalty Points',
      totalPurchases: 'Total Purchases',
      viewLoyalty: 'View Loyalty',
      mrNumber: 'MR Number',
      payBill: 'Pay Bill',
      amount: 'Amount',
      recordPayment: 'Record Payment',
      receipts: 'Receipts',
      billNo: 'Bill No',
      date: 'Date',
      total: 'Total',
      paid: 'Paid',
      remaining: 'Remaining',
      payThis: 'Pay this',
      notesPlaceholder: 'Add notes (optional)',
    },
    ur: {
      title: 'کسٹمر منیجمنٹ',
      searchPlaceholder: 'کسٹمر تلاش کریں...',
      addCustomer: 'کسٹمر شامل کریں',
      exportReport: 'رپورٹ ایکسپورٹ',
      name: 'نام',
      phone: 'فون',
      email: 'ای میل',
      address: 'پتہ',
      cnic: 'شناختی کارڈ',
      notes: 'نوٹس',
      edit: 'تبدیل کریں',
      delete: 'حذف کریں',
      view: 'دیکھیں',
      customerSince: 'کسٹمر بننے کی تاریخ',
      loyaltyPoints: 'لائلٹی پوائنٹس',
      totalPurchases: 'کل خریداریاں',
      viewLoyalty: 'لائلٹی دیکھیں',
      mrNumber: 'ایم آر نمبر',
      payBill: 'بل ادا کریں',
      amount: 'رقم',
      recordPayment: 'ادائیگی محفوظ کریں',
      receipts: 'رسیدیں',
      billNo: 'بل نمبر',
      date: 'تاریخ',
      total: 'کل',
      paid: 'ادا',
      remaining: 'بقیہ',
      payThis: 'ادائیگی',
      notesPlaceholder: 'نوٹس شامل کریں (اختیاری)',
    },
  };

  const t = isUrdu ? text.ur : text.en;

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const data = await customerApi.getAll();
        setCustomers(data.map((c: any) => ({ ...c, id: c._id })));
      } catch (err) {
        console.error('Error fetching customers', err);
      }
    };

    fetchCustomers();

    const handler = () => fetchCustomers();
    window.addEventListener('customerUpdated', handler);
    window.addEventListener('returnProcessed', handler);

    return () => {
      window.removeEventListener('customerUpdated', handler);
      window.removeEventListener('returnProcessed', handler);
    };
  }, []);

  const format2 = (n: number) => Number(n ?? 0).toFixed(2);

  const filteredCustomers = customers.filter(
    (customer) =>
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (customer.phone || '').includes(searchTerm) ||
      (customer.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    setPage(1);
  }, [searchTerm, customers.length]);

  const total = filteredCustomers.length;
  const paginatedCustomers = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredCustomers.slice(start, start + pageSize);
  }, [filteredCustomers, page, pageSize]);

  const handleSaveCustomer = async (customerData: any) => {
    try {
      if (editingCustomer) {
        await customerApi.update(editingCustomer._id || editingCustomer.id, customerData);
        toast({ title: 'Customer updated' });
      } else {
        await customerApi.create(customerData);
        toast({ title: 'Customer added' });
      }
      const data = await customerApi.getAll();
      setCustomers(data.map((c: any) => ({ ...c, id: c._id })));
      setEditingCustomer(null);
      setShowForm(false);
    } catch (err: any) {
      console.error('Error saving customer', err);
      toast({
        title: 'Error',
        description: err?.response?.data?.message || 'Failed to save customer',
        variant: 'destructive',
      });
    }
  };

  const handleEditCustomer = (customer: any) => {
    setEditingCustomer(customer);
    setShowForm(true);
  };

  const handleDeleteCustomer = async (customerId: string) => {
    try {
      await customerApi.remove(customerId);
      setCustomers(customers.filter((c) => c.id !== customerId));
    } catch (err) {
      console.error('Error deleting customer', err);
    }
    if (selectedCustomer?.id === customerId) {
      setSelectedCustomer(null);
    }
  };

  const handleOpenPay = async (customer: any) => {
    setPayingCustomer(customer);
    setPayAmount('');
    setPaymentNotes('');
    setAllocations({});
    setCreditSales([]);
    setShowPayModal(true);
    try {
      setLoadingSales(true);
      const sales = await customerApi.getCreditSales(customer._id || customer.id);
      setCreditSales(sales);
      const initial: Record<string, string> = {};
      sales.forEach((s: any) => {
        initial[s._id] = '';
      });
      setAllocations(initial);
    } catch (e) {
      console.error('Failed to load credit sales', e);
      toast({ title: 'Error', description: 'Failed to load credit receipts', variant: 'destructive' });
    } finally {
      setLoadingSales(false);
    }
  };

  const handleRecordPayment = async () => {
    if (!payingCustomer) return;
    const entries = Object.entries(allocations)
      .map(([saleId, amt]) => ({ saleId, amount: Number(amt) }))
      .filter((x) => x.amount && isFinite(x.amount) && x.amount > 0);

    if (entries.length === 0) {
      const amountNum = Number(payAmount);
      if (!amountNum || !isFinite(amountNum) || amountNum <= 0) {
        toast({ title: 'Error', description: 'Enter a valid amount', variant: 'destructive' });
        return;
      }
      try {
        await customerApi.payCredit(payingCustomer._id || payingCustomer.id, {
          amount: amountNum,
          date: new Date().toISOString(),
        });
        toast({ title: 'Payment recorded' });
        window.dispatchEvent(new Event('credit-settled'));
      } catch (err: any) {
        console.error('Failed to record payment', err);
        toast({
          title: 'Error',
          description: err?.response?.data?.message || 'Failed to record payment',
          variant: 'destructive',
        });
        return;
      }
    } else {
      try {
        await customerApi.settleCredit(payingCustomer._id || payingCustomer.id, {
          allocations: entries,
          notes: paymentNotes,
        });
        toast({ title: 'Payments settled' });
        window.dispatchEvent(new Event('credit-settled'));
      } catch (err: any) {
        console.error('Failed to settle payments', err);
        toast({
          title: 'Error',
          description: err?.response?.data?.message || 'Failed to settle payments',
          variant: 'destructive',
        });
        return;
      }
    }

    try {
      const data = await customerApi.getAll();
      setCustomers(data.map((c: any) => ({ ...c, id: c._id })));
    } catch {}
    setShowPayModal(false);
    setPayingCustomer(null);
    setPayAmount('');
    setPaymentNotes('');
    setCreditSales([]);
    setAllocations({});
  };

  const handleExportReport = () => {
    const exportData = reportExporter.exportCustomerReport(customers);
    reportExporter.exportToExcel(exportData);
  };

  return (
    <div className="p-6 space-y-6 text-foreground">
      <PageHeader
        title={t.title}
        description="Manage customer accounts, credit receipts, and purchase history"
        icon={<Users className="h-5 w-5" />}
        actions={
          <>
            <Button onClick={handleExportReport} variant="outline">
              <Download className="h-4 w-4 mr-2" />
              {t.exportReport}
            </Button>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              {t.addCustomer}
            </Button>
          </>
        }
      />

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder={t.searchPlaceholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {paginatedCustomers.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No customers found"
          description={
            searchTerm
              ? 'No customers match your current search filter.'
              : 'Add your first customer to start tracking credit bills and purchases.'
          }
          action={
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              {t.addCustomer}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedCustomers.map((customer) => (
            <Card key={customer.id} className="transition-colors hover:border-primary/40">
              <CardContent className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center shrink-0">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-base text-foreground truncate">{customer.name}</h3>
                      <p className="text-xs text-muted-foreground tabular-nums">{customer.cnic || '—'}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-sm text-foreground">
                  <div className="flex items-center space-x-2">
                    <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="tabular-nums">{customer.phone || '—'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Building className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="truncate">{customer.companyName || '—'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="truncate">{customer.address || '—'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-muted-foreground">{t.mrNumber}:</span>
                    <span className="font-medium tabular-nums">{customer.mrNumber || '—'}</span>
                  </div>
                </div>

                <div className="mt-4 p-3 bg-muted/40 border border-border rounded-lg">
                  <span className="text-xs font-medium text-muted-foreground">{t.totalPurchases}</span>
                  <p className="text-lg font-bold text-foreground tabular-nums mt-0.5">
                    PKR {format2(customer.totalPurchases)}
                  </p>
                </div>

                {customer.notes && (
                  <div className="mt-3 p-2.5 bg-muted/40 border border-border rounded-lg text-sm text-muted-foreground">
                    <strong className="text-foreground">{t.notes}:</strong> {customer.notes}
                  </div>
                )}

                <div className="flex justify-between items-center mt-4 pt-4 border-t border-border">
                  <span className="text-xs text-muted-foreground truncate max-w-28" title={customer.id}>
                    ID: {customer.id}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button size="sm" onClick={() => handleOpenPay(customer)}>
                      <CreditCard className="h-3.5 w-3.5 mr-1" />
                      {t.payBill}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedCustomer(customer)}
                      title={t.view}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEditCustomer(customer)}
                      title={t.edit}
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleDeleteCustomer(customer.id)}
                      title={t.delete}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {total > 0 && (
        <DataPagination
          page={page}
          limit={pageSize}
          total={total}
          itemCount={paginatedCustomers.length}
          onPageChange={setPage}
          onLimitChange={(next) => {
            setPageSize(next);
            setPage(1);
          }}
          pageSizeOptions={[6, 9, 10, 12, 24]}
        />
      )}

      {selectedCustomer && (
        <Card className="border-border">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="font-semibold text-foreground">{selectedCustomer.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">{t.mrNumber}:</span>
              <span className="tabular-nums">{selectedCustomer.mrNumber || '—'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span className="tabular-nums">{selectedCustomer.phone || '—'}</span>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setSelectedCustomer(null)}>
              Close
            </Button>
          </CardContent>
        </Card>
      )}

      {showForm && (
        <CustomerForm
          isUrdu={isUrdu}
          onClose={() => {
            setShowForm(false);
            setEditingCustomer(null);
          }}
          onSave={handleSaveCustomer}
          customer={editingCustomer}
        />
      )}

      <Dialog
        open={showPayModal && Boolean(payingCustomer)}
        onOpenChange={(open) => {
          if (!open) {
            setShowPayModal(false);
            setPayingCustomer(null);
          }
        }}
      >
        <DialogContent className="max-w-2xl bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              {t.payBill} {payingCustomer?.name ? `— ${payingCustomer.name}` : ''}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium mb-2 block">{t.receipts}</Label>
              <div className="max-h-72 overflow-auto border border-border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t.billNo}</TableHead>
                      <TableHead>{t.date}</TableHead>
                      <TableHead className="text-right">{t.total}</TableHead>
                      <TableHead className="text-right">{t.paid}</TableHead>
                      <TableHead className="text-right">{t.remaining}</TableHead>
                      <TableHead className="text-right">{t.payThis}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadingSales ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-6">
                          Loading...
                        </TableCell>
                      </TableRow>
                    ) : creditSales.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-6">
                          No credit receipts
                        </TableCell>
                      </TableRow>
                    ) : (
                      creditSales.map((s) => {
                        const paid = s.paidAmount || 0;
                        const remaining = Math.max(0, (s.totalAmount || 0) - paid);
                        return (
                          <TableRow key={s._id}>
                            <TableCell className="tabular-nums">{s.billNo || '-'}</TableCell>
                            <TableCell className="tabular-nums">
                              {s.date ? new Date(s.date).toLocaleDateString() : '-'}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">{format2(s.totalAmount)}</TableCell>
                            <TableCell className="text-right tabular-nums">{format2(paid)}</TableCell>
                            <TableCell className="text-right tabular-nums">{format2(remaining)}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex gap-2 justify-end">
                                <Input
                                  type="number"
                                  placeholder={t.amount}
                                  className="w-28 h-8"
                                  value={allocations[s._id] ?? ''}
                                  onChange={(e) =>
                                    setAllocations((prev) => ({ ...prev, [s._id]: e.target.value }))
                                  }
                                  min={0}
                                  step="0.01"
                                />
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    setAllocations((prev) => ({
                                      ...prev,
                                      [s._id]: String(format2(remaining)),
                                    }))
                                  }
                                >
                                  Full
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t.notes}</Label>
              <Textarea
                placeholder={t.notesPlaceholder}
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t.amount} (General payment)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder="Enter amount"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button onClick={handleRecordPayment} className="flex-1">
                {t.recordPayment}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowPayModal(false);
                  setPayingCustomer(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomerManagement;
