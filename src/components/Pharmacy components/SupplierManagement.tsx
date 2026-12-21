import React, { useEffect, useState } from 'react';
import {
  getSuppliers,
  addSupplier,
  updateSupplier,
  deleteSupplier,
  UISupplier,
  addSupplierPayment,
} from '@/pharmacy utilites/supplierService';
import { useAuditLog } from '@/Pharmacy contexts/AuditLogContext';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';
import SupplierForm from './SupplierForm';
import SupplierProfileDialog from './suppliers/SupplierProfileDialog';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import DataPagination from '@/components/shared/DataPagination';
import { useToast } from '@/components/ui/use-toast';
import {
  Search,
  Plus,
  Building,
  Phone,
  Calendar,
  Edit,
  Trash2,
  Eye,
  AlertCircle,
} from 'lucide-react';

interface SupplierManagementProps {
  isUrdu: boolean;
}

const SupplierManagement: React.FC<SupplierManagementProps> = ({ isUrdu }) => {
  const { logAction } = useAuditLog();
  const { toast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSupplier, setSelectedSupplier] = useState<UISupplier | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<UISupplier | null>(null);
  const [suppliers, setSuppliers] = useState<UISupplier[]>([]);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UISupplier | null>(null);

  const [payForId, setPayForId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('cash');
  const [payNote, setPayNote] = useState('');
  const [payDate, setPayDate] = useState('');

  const t = {
    title: 'Supplier Management',
    searchPlaceholder: 'Search suppliers...',
    addSupplier: 'Add Supplier',
    lastOrder: 'Last Order',
    totalPurchases: 'Total Purchases',
    pendingPayments: 'Pending Payments',
    active: 'Active',
    inactive: 'Inactive',
    recordPayment: 'Record Payment',
    paid: 'Paid',
    remaining: 'Remaining',
    amount: 'Amount',
    method: 'Method',
    note: 'Note',
    date: 'Date',
    save: 'Save',
    cancel: 'Cancel',
    view: 'View',
    edit: 'Edit',
    delete: 'Delete',
  } as const;

  useEffect(() => {
    (async () => {
      try {
        setSuppliers(await getSuppliers());
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  useEffect(() => {
    if (suppliers.length)
      localStorage.setItem('pharmacy_suppliers', JSON.stringify(suppliers));
  }, [suppliers]);

  const filteredSuppliers = suppliers.filter((s) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.companyName || '').toLowerCase().includes(q) ||
      (s.contactPerson || '').toLowerCase().includes(q) ||
      (s.phone || '').includes(q)
    );
  });

  useEffect(() => {
    setPage(1);
  }, [searchTerm, suppliers.length]);

  const total = filteredSuppliers.length;
  const paginatedSuppliers = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredSuppliers.slice(start, start + pageSize);
  }, [filteredSuppliers, page, pageSize]);

  const handleSaveSupplier = async (supplierData: any) => {
    if (editingSupplier) {
      try {
        await updateSupplier(editingSupplier.id, supplierData);
        setSuppliers(await getSuppliers());
        toast({ title: 'Supplier updated' });
      } catch (err) {
        console.error(err);
        toast({ title: 'Error', description: 'Error updating supplier.', variant: 'destructive' });
      }
      logAction(
        'EDIT_SUPPLIER',
        `Updated supplier: ${supplierData.companyName}`,
        'supplier',
        editingSupplier.id
      );
    } else {
      try {
        await addSupplier(supplierData);
        setSuppliers(await getSuppliers());
        toast({ title: 'Supplier added' });
      } catch (err) {
        console.error(err);
        toast({ title: 'Error', description: 'Error adding supplier.', variant: 'destructive' });
      }
      logAction('ADD_SUPPLIER', `Added new supplier: ${supplierData.companyName}`, 'supplier');
    }
    setEditingSupplier(null);
    setShowForm(false);
  };

  const handleDeleteSupplier = (supplier: UISupplier) => {
    setDeleteTarget(supplier);
    setShowDeleteDialog(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    try {
      await deleteSupplier(id);
      setSuppliers(await getSuppliers());
      logAction('DELETE_SUPPLIER', `Deleted supplier: ${deleteTarget.companyName}`, 'supplier', id);
      if (selectedSupplier?.id === id) setSelectedSupplier(null);
      toast({ title: 'Supplier deleted' });
    } catch (err) {
      console.error('Failed to delete supplier:', err);
      toast({ title: 'Error', description: 'Error deleting supplier.', variant: 'destructive' });
    }
    setShowDeleteDialog(false);
    setDeleteTarget(null);
  };

  return (
    <div className="p-6 space-y-6 text-foreground">
      <PageHeader
        title={t.title}
        description="Manage vendor accounts, purchase balances, and supplier payments"
        icon={<Building className="h-5 w-5" />}
        actions={
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 mr-2" /> {t.addSupplier}
          </Button>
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

      {paginatedSuppliers.length === 0 ? (
        <EmptyState
          icon={<Building className="h-6 w-6" />}
          title="No suppliers found"
          description={
            searchTerm
              ? 'No suppliers match your search filter.'
              : 'Add a pharmaceutical supplier to track invoices and payments.'
          }
          action={
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-2" /> {t.addSupplier}
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {paginatedSuppliers.map((supplier) => (
            <Card key={supplier.id} className="transition-colors hover:border-primary/40">
              <CardContent className="p-5">
                <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center shrink-0">
                        <Building className="h-5 w-5 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-base text-foreground truncate">
                          {supplier.companyName}
                        </h3>
                        <p className="text-sm text-muted-foreground truncate">
                          {supplier.contactPerson || '—'}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm text-foreground">
                      <div className="flex items-center space-x-2">
                        <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="tabular-nums">{supplier.phone || '—'}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="truncate text-muted-foreground">
                          {supplier.address || '—'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="tabular-nums">
                          {t.lastOrder}: {supplier.lastOrder || '—'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-4 flex-wrap">
                      <Badge variant="secondary" className="tabular-nums">
                        {t.totalPurchases}: PKR {(supplier.totalPurchases ?? 0).toLocaleString()}
                      </Badge>
                      <Badge variant="outline" className="tabular-nums">
                        {t.paid}: PKR {(supplier.totalPaid ?? 0).toLocaleString()}
                      </Badge>
                      {Number(supplier.pendingPayments ?? 0) > 0 ? (
                        <Badge variant="destructive" className="tabular-nums">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          {t.remaining}: PKR {(supplier.pendingPayments ?? 0).toLocaleString()}
                        </Badge>
                      ) : (
                        <Badge variant="success">{t.paid}</Badge>
                      )}
                      <Badge variant={supplier.status === 'active' ? 'default' : 'secondary'}>
                        {supplier.status === 'active' ? t.active : t.inactive}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedSupplier(supplier);
                        setProfileOpen(true);
                      }}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPayForId((prev) => (prev === supplier.id ? null : supplier.id));
                        setPayAmount('');
                        setPayMethod('cash');
                        setPayNote('');
                        setPayDate('');
                      }}
                    >
                      {t.recordPayment}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingSupplier(supplier);
                        setShowForm(true);
                      }}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleDeleteSupplier(supplier)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {payForId === supplier.id && (
                  <div className="mt-4 pt-4 border-t border-border grid grid-cols-1 sm:grid-cols-5 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">{t.amount}</Label>
                      <Input
                        type="number"
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t.method}</Label>
                      <Input
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value)}
                        placeholder="cash/bank/online"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t.note}</Label>
                      <Input value={payNote} onChange={(e) => setPayNote(e.target.value)} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t.date}</Label>
                      <Input
                        type="date"
                        value={payDate}
                        onChange={(e) => setPayDate(e.target.value)}
                      />
                    </div>
                    <div className="flex items-end gap-2">
                      <Button
                        size="sm"
                        onClick={async () => {
                          const amt = Number(payAmount);
                          if (!amt || amt <= 0) {
                            toast({
                              title: 'Validation Error',
                              description: 'Enter valid amount',
                              variant: 'destructive',
                            });
                            return;
                          }
                          try {
                            await addSupplierPayment(supplier.id, {
                              amount: amt,
                              method: payMethod,
                              note: payNote,
                              date: payDate || undefined,
                            });
                            setSuppliers(await getSuppliers());
                            setPayForId(null);
                            toast({ title: 'Payment recorded' });
                          } catch (err) {
                            console.error(err);
                            toast({
                              title: 'Error',
                              description: 'Failed to add payment',
                              variant: 'destructive',
                            });
                          }
                        }}
                      >
                        {t.save}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setPayForId(null)}>
                        {t.cancel}
                      </Button>
                    </div>
                  </div>
                )}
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
          itemCount={paginatedSuppliers.length}
          onPageChange={setPage}
          onLimitChange={(next) => {
            setPageSize(next);
            setPage(1);
          }}
          pageSizeOptions={[6, 9, 10, 12, 24]}
        />
      )}

      {showDeleteDialog && deleteTarget && (
        <ConfirmDeleteDialog
          isOpen={showDeleteDialog}
          supplierName={deleteTarget.companyName}
          isUrdu={isUrdu}
          onCancel={() => {
            setShowDeleteDialog(false);
            setDeleteTarget(null);
          }}
          onConfirm={confirmDelete}
        />
      )}

      {showForm && (
        <SupplierForm
          isUrdu={isUrdu}
          onClose={() => {
            setShowForm(false);
            setEditingSupplier(null);
          }}
          onSave={handleSaveSupplier}
          supplier={editingSupplier as any}
        />
      )}

      <SupplierProfileDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        supplier={selectedSupplier as any}
      />
    </div>
  );
};

export default SupplierManagement;
