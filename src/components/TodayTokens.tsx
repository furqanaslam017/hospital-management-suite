  const handlePrint = (t: Token, e?: React.MouseEvent) => {
  if (e) e.stopPropagation();
  printTokenSlip({
    tokenNumber: t.tokenNumber,
    dateTime: t.dateTime,
    patientName: t.patientName,
    age: t.age,
    gender: t.gender,
    bloodPressure: (t as any).bloodPressure,
    phone: t.phone,
    address: t.address,
    doctor: t.doctor,
    department: t.department,
    finalFee: t.finalFee,
    mrNumber: t.mrNumber,
  });
};

import React, { useState, useEffect } from 'react';
import { Calendar, Search, Trash2, Undo2, Edit, Printer } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataPagination } from '@/components/shared/DataPagination';
import { useAuth } from '@/contexts/AuthContext';
import { useDeleteToken, useUpdateTokenById } from '@/hooks/useApi';
import { API_URL } from '@/lib/api';
import { printTokenSlip } from '@/utils/printToken';
import DashboardStats from './DashboardStats';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

interface Token {
  _id?: string;
  id?: string;
  tokenNumber: string;
  dateTime: Date | string;
  patientName: string;
  age: string | number;
  gender: string;
  bloodPressure?: string;
  phone?: string;
  address?: string;
  doctor: string;
  department: string;
  finalFee: number;
  mrNumber: string;
}

const TodayTokens = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [todayTokens, setTodayTokens] = useState<Token[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredTokens, setFilteredTokens] = useState<Token[]>([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTokenId, setDeleteTokenId] = useState<string | null>(null);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnToken, setReturnToken] = useState<Token | null>(null);

  // Fetch today's tokens from backend (server-side pagination)
  const todayStr = new Date().toLocaleDateString('en-CA');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState<number | null>(null);
  const refetch = React.useCallback(async () => {
    try {
      const token = localStorage.getItem('token') || '';
      const qs = new URLSearchParams({ date: todayStr, page: String(page), limit: String(limit) }).toString();
      const res = await fetch(`${API_URL}/api/tokens?${qs}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      const items = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
      setTodayTokens(items as any);
      setTotal(!Array.isArray(data) ? (data?.total ?? null) : null);
    } catch {
      setTodayTokens([]);
      setTotal(null);
    }
  }, [todayStr, page, limit]);
  const deleteTokenMutation = useDeleteToken();
  const updateTokenMutation = useUpdateTokenById();

  useEffect(() => {
    // initial + on page/limit change
    refetch();
    // Refresh every 30 seconds to show new tokens
    const interval = setInterval(() => refetch(), 30000);
    const onGenerated = () => refetch();
    window.addEventListener('tokenGenerated', onGenerated);
    return () => {
      clearInterval(interval);
      window.removeEventListener('tokenGenerated', onGenerated);
    };
  }, [refetch]);

  useEffect(() => {
    // Filter tokens based on search term - hardened to avoid undefined errors
    if (searchTerm) {
      const query = searchTerm.toLowerCase();
      const filtered = todayTokens.filter(token =>
        (token.patientName || '').toLowerCase().includes(query) ||
        (token.tokenNumber || '').toLowerCase().includes(query) ||
        (token.mrNumber || '').toLowerCase().includes(query) ||
        (token.phone?.includes(searchTerm) || false) ||
        (token.doctor || '').toLowerCase().includes(query) ||
        (token.department || '').toLowerCase().includes(query) ||
        (token.age ?? '').toString().includes(searchTerm) ||
        (token.gender || '').toLowerCase().includes(query) ||
        (token.address || '').toLowerCase().includes(query) ||
        (token.dateTime ? new Date(token.dateTime).toLocaleTimeString().includes(searchTerm) : false)
      );
      setFilteredTokens(filtered);
    } else {
      setFilteredTokens(todayTokens);
    }
  }, [searchTerm, todayTokens]);

  // Deletion handlers now call backend API

  const openAnalytics = () => {
    // Dispatch custom event to switch to analytics tab
    window.dispatchEvent(new CustomEvent('openAnalytics'));
  };

  const handleDeleteClick = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setDeleteTokenId(id);
    setShowDeleteModal(true);
  };

  const handleReturnClick = (token: Token, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setReturnToken(token);
    setShowReturnModal(true);
  };

  const handleEditClick = (token: Token, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const withId: any = { ...token, _id: (token as any)._id || (token as any).id };
    try { localStorage.setItem('pendingEditToken', JSON.stringify(withId)); } catch {}
    // Navigate to the Token Generator route so listeners are mounted
    navigate('/tokens');
    // Defer dispatch slightly to ensure component mounts
    setTimeout(() => {
      try { window.dispatchEvent(new CustomEvent('openTokenWithData', { detail: withId })); } catch {}
      try { window.dispatchEvent(new CustomEvent('editToken', { detail: withId })); } catch {}
    }, 50);
  };

  const confirmDeleteToken = async () => {
    if (!deleteTokenId) return;
    try {
      await deleteTokenMutation.mutateAsync(deleteTokenId);
      await refetch();
    } finally {
      setShowDeleteModal(false);
      setDeleteTokenId(null);
    }
  };

  const cancelDelete = () => {
    setShowDeleteModal(false);
    setDeleteTokenId(null);
  };

  const confirmReturnToken = async () => {
    if (!returnToken) return;
    try {
      await updateTokenMutation.mutateAsync({
        _id: (returnToken as any)._id || (returnToken as any).id,
        status: 'returned',
        refundAmount: (returnToken as any).finalFee,
        returnedAt: new Date().toISOString(),
      });
      await refetch();
      try { window.dispatchEvent(new Event('revenueChanged')); } catch {}
      try { qc.invalidateQueries({ queryKey: ['monthlyOverview'] }); } catch {}
      try { qc.invalidateQueries({ queryKey: ['tokens'] }); } catch {}
    } finally {
      setShowReturnModal(false);
      setReturnToken(null);
    }
  };

  const cancelReturn = () => {
    setShowReturnModal(false);
    setReturnToken(null);
  };

  const openPrescription = (_token: Token) => {
    // Prescription page removed
    return;
  };

  // CSV export for today's tokens
  const exportCsv = () => {
    const rows = (filteredTokens as Token[]).map((t) => ({
      Date: t.dateTime ? new Date(t.dateTime).toLocaleDateString('en-CA') : '',
      Time: t.dateTime ? new Date(t.dateTime).toLocaleTimeString() : '',
      Token: t.tokenNumber,
      MR: t.mrNumber,
      Patient: t.patientName,
      Age: t.age,
      Gender: t.gender,
      BP: (t as any).bloodPressure || '',
      Phone: t.phone || '',
      Address: t.address || '',
      Doctor: t.doctor,
      Department: t.department,
      Fee: t.finalFee,
    }));
    const header = Object.keys(rows[0] || { Date: '', Time: '', Token: '', MR: '', Patient: '', Age: '', Gender: '', BP: '', Phone: '', Address: '', Doctor: '', Department: '', Fee: '' });
    const csv = [header.join(','), ...rows.map(r => header.map(h => String((r as any)[h] ?? '').replace(/,/g, ' ')).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `today-tokens-${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              <span>Today&apos;s Tokens</span>
              <Badge variant="outline" className="tabular-nums">
                {todayTokens.length}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={exportCsv}>
                Export CSV
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, token#, MR#, phone, doctor, department, age, gender, address, or time..."
              className="pl-9"
            />
          </div>

          <DashboardStats />

          {searchTerm && (
            <div className="text-xs text-muted-foreground font-medium tabular-nums">
              Showing {filteredTokens.length} of {todayTokens.length} patients
            </div>
          )}

          {/* Tokens Table */}
          {filteredTokens.length === 0 ? (
            <EmptyState
              title={todayTokens.length === 0 ? 'No tokens generated today' : 'No patients match your search'}
              description="Tokens generated for today will appear in this live register."
            />
          ) : (
            <div className="max-h-[60vh] overflow-auto border border-border rounded-md">
              <Table>
                <TableHeader className="bg-muted/60 sticky top-0 z-10">
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Token #</TableHead>
                    <TableHead>MR #</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Age</TableHead>
                    <TableHead>Gender</TableHead>
                    <TableHead>BP</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Doctor</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Fee</TableHead>
                    <TableHead>Print</TableHead>
                    {isAdmin && <TableHead className="text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTokens.map((t, idx) => {
                    const isReturned = String((t as any).status || '').toLowerCase() === 'returned';
                    return (
                      <TableRow
                        key={(t as any)._id || t.id || idx}
                        className={`cursor-pointer ${isReturned ? 'bg-destructive/10 hover:bg-destructive/15' : ''}`}
                        onClick={() => openPrescription(t)}
                      >
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {t.dateTime ? new Date(t.dateTime).toLocaleTimeString() : '-'}
                        </TableCell>
                        <TableCell className="font-semibold text-primary tabular-nums">{t.tokenNumber}</TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">{t.mrNumber}</TableCell>
                        <TableCell className="font-medium">{t.patientName}</TableCell>
                        <TableCell className="tabular-nums">{t.age}</TableCell>
                        <TableCell>{t.gender}</TableCell>
                        <TableCell className="tabular-nums">{(t as any).bloodPressure || ''}</TableCell>
                        <TableCell className="tabular-nums">{t.phone || ''}</TableCell>
                        <TableCell>{(t.doctor || '').split(' - ')[0] || '-'}</TableCell>
                        <TableCell>{t.department}</TableCell>
                        <TableCell className={`font-semibold tabular-nums whitespace-nowrap ${isReturned ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'}`}>
                          {isReturned ? `- Rs. ${t.finalFee}` : `Rs. ${t.finalFee}`}
                        </TableCell>
                        <TableCell>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-primary hover:text-primary"
                            onClick={(e) => handlePrint(t, e)}
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>Print</span>
                          </Button>
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-primary"
                                title="Edit"
                                aria-label="Edit token"
                                onClick={(e) => handleEditClick(t, e)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              {!isReturned && (
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                  title="Mark as Returned"
                                  aria-label="Mark token as returned"
                                  onClick={(e) => handleReturnClick(t, e)}
                                >
                                  <Undo2 className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                title="Delete"
                                aria-label="Delete token"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteClick(((t as any)._id || t.id) as string, e as any);
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          <DataPagination
            page={page}
            limit={limit}
            total={total}
            itemCount={todayTokens.length}
            onPageChange={setPage}
            onLimitChange={(next) => {
              setPage(1);
              setLimit(next);
            }}
          />
        </CardContent>
      </Card>

      {/* Delete Confirmation Modal */}
      {isAdmin && showDeleteModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-slate-950/60 z-50 p-4">
          <div className="bg-card text-card-foreground p-6 rounded-lg shadow-md border border-border max-w-sm w-full">
            <h2 className="text-lg font-semibold mb-2 text-destructive">Confirm Delete Token</h2>
            <p className="mb-4 text-sm text-muted-foreground">Are you sure you want to delete this token?</p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={cancelDelete}>No</Button>
              <Button type="button" variant="destructive" onClick={confirmDeleteToken}>Yes, Delete</Button>
            </div>
          </div>
        </div>
      )}

      {/* Return Confirmation Modal */}
      {isAdmin && showReturnModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-slate-950/60 z-50 p-4">
          <div className="bg-card text-card-foreground p-6 rounded-lg shadow-md border border-border max-w-sm w-full">
            <h2 className="text-lg font-semibold mb-2 text-foreground">Mark Token as Returned</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Are you sure you want to mark this token as returned and reverse its revenue?
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={cancelReturn}>No</Button>
              <Button type="button" onClick={confirmReturnToken}>Confirm Return</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TodayTokens;
