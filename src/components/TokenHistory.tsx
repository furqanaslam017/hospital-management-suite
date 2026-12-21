import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Search, History as HistoryIcon, BarChart3, Download, Undo2, Printer, Hash } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatCard } from '@/components/shared/StatCard';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataPagination } from '@/components/shared/DataPagination';
import { printTokenSlip } from '@/utils/printToken';
import { Input } from '@/components/ui/input';
import { useDoctors, useDepartments } from '@/hooks/useApi';
import { API_URL } from '@/lib/api';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Token {
  _id?: string;
  id?: string;
  tokenNumber: string;
  dateTime: Date | string;
  patientName: string;
  age: string | number;
  gender: string;
  phone?: string;
  address?: string;
  guardianRelation?: string; // 'S/O' | 'D/O'
  guardianName?: string;
  cnic?: string;
  doctor: string;
  department: string;
  finalFee: number;
  mrNumber: string;
}

const formatDateForQuery = (d: Date) => d.toLocaleDateString('en-CA'); // yyyy-mm-dd

const TokenHistory: React.FC = () => {
  const today = formatDateForQuery(new Date());
  const [fromDate, setFromDate] = useState<string>(today);
  const [toDate, setToDate] = useState<string>(today);
  const rangeActive = fromDate !== toDate;
  // Server-side pagination state
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState<number | null>(null);
  const [tokens, setTokens] = useState<any[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const refetch = React.useCallback(async () => {
    setIsFetching(true);
    try {
      const token = localStorage.getItem('token') || '';
      const params = new URLSearchParams();
      if (fromDate) params.set('dateFrom', fromDate);
      if (toDate) params.set('dateTo', toDate);
      params.set('page', String(page));
      params.set('limit', String(limit));
      const res = await fetch(`${API_URL}/api/tokens?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      const items = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
      setTokens(items);
      setTotal(!Array.isArray(data) ? (data?.total ?? null) : null);
    } catch {
      setTokens([]);
      setTotal(null);
    } finally { setIsFetching(false); }
  }, [fromDate, toDate, page, limit]);
  const [searchTerm, setSearchTerm] = useState('');
  const { data: doctors = [] } = useDoctors();
  const { data: departments = [] } = useDepartments();
  const [doctorFilter, setDoctorFilter] = useState<string>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');

  useEffect(() => {
    // Normalize dates: ensure from <= to
    if (new Date(fromDate) > new Date(toDate)) {
      setToDate(fromDate);
    }
  }, [fromDate]);

  useEffect(() => {
    if (new Date(fromDate) > new Date(toDate)) {
      setFromDate(toDate);
    }
  }, [toDate]);

  useEffect(() => {
    // Refetch on boundary/page/limit changes
    refetch();
  }, [fromDate, toDate, page, limit, refetch]);

  const filtered = useMemo(() => {
    if (!Array.isArray(tokens)) return [] as Token[];
    const byDate = tokens as Token[]; // already filtered by date on server
    if (!searchTerm) return byDate;
    const query = searchTerm.toLowerCase();
    return (byDate as Token[]).filter(token =>
      (token.patientName || '').toLowerCase().includes(query) ||
      (token.tokenNumber || '').toLowerCase().includes(query) ||
      (token.mrNumber || '').toLowerCase().includes(query) ||
      (token.phone?.includes(searchTerm) || false) ||
      ((token.guardianName || '').toLowerCase().includes(query)) ||
      ((token.guardianRelation || '').toLowerCase().includes(query)) ||
      ((token.cnic || '').includes(searchTerm)) ||
      (token.doctor || '').toLowerCase().includes(query) ||
      (token.department || '').toLowerCase().includes(query) ||
      (token.age ?? '').toString().includes(searchTerm) ||
      (token.gender || '').toLowerCase().includes(query) ||
      (token.address || '').toLowerCase().includes(query) ||
      (token.dateTime ? new Date(token.dateTime).toLocaleTimeString().includes(searchTerm) : false)
    );
  }, [tokens, searchTerm, fromDate, toDate]);

  // Apply dropdown filters
  const filteredByDropdowns = useMemo(() => {
    return (filtered as Token[]).filter((t) => {
      const doctorMatch = doctorFilter === 'all' || (t.doctor || '').toLowerCase().includes(doctorFilter.toLowerCase());
      const deptMatch = deptFilter === 'all' || (t.department || '').toLowerCase() === deptFilter.toLowerCase();
      return doctorMatch && deptMatch;
    });
  }, [filtered, doctorFilter, deptFilter]);

  const { totalRevenue, returnedCount } = useMemo(() => {
    if (!Array.isArray(filteredByDropdowns)) return { totalRevenue: 0, returnedCount: 0 };
    let revenue = 0;
    let returned = 0;
    for (const anyT of filteredByDropdowns as any[]) {
      const isReturned = String(anyT?.status || '').toLowerCase() === 'returned';
      const refundAmount = Number(anyT?.refundAmount || 0) || 0;
      const fee = Number(anyT?.finalFee || 0) || 0;
      if (isReturned) {
        returned += 1;
        continue; // exclude from revenue like Today's Tokens
      }
      revenue += Math.max(0, fee - refundAmount);
    }
    return { totalRevenue: revenue, returnedCount: returned };
  }, [filteredByDropdowns]);

  const handlePrint = (t: Token) => {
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
      guardianRelation: t.guardianRelation,
      guardianName: t.guardianName,
      cnic: t.cnic,
    });
  };

  const exportCsv = () => {
    const rows = (filteredByDropdowns as Token[]).map((t) => ({
      Date: t.dateTime ? new Date(t.dateTime).toLocaleDateString('en-CA') : '',
      Time: t.dateTime ? new Date(t.dateTime).toLocaleTimeString() : '',
      Token: t.tokenNumber,
      MR: t.mrNumber,
      Patient: t.patientName,
      Guardian: `${t.guardianRelation ? t.guardianRelation + ' ' : ''}${t.guardianName || ''}`.trim(),
      CNIC: t.cnic || '',
      Age: t.age,
      Gender: t.gender,
      Phone: t.phone || '',
      Address: t.address || '',
      Doctor: t.doctor,
      Department: t.department,
      Fee: t.finalFee,
    }));

    const header = Object.keys(rows[0] || {
      Date: '', Time: '', Token: '', MR: '', Patient: '', Guardian: '', CNIC: '', Age: '', Gender: '', Phone: '', Address: '', Doctor: '', Department: '', Fee: ''
    });
    const csv = [header.join(','), ...rows.map(r => header.map(h => String((r as any)[h] ?? '').replace(/,/g, ' ')).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = rangeActive ? `token-history-${fromDate}_to_${toDate}.csv` : `token-history-${fromDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <HistoryIcon className="h-5 w-5 text-primary" />
              <span>Token History</span>
              <Badge variant="outline" className="tabular-nums">
                {Array.isArray(filteredByDropdowns) ? filteredByDropdowns.length : 0}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <Input
                  aria-label="From date"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="h-9 w-auto"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  aria-label="To date"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="h-9 w-auto"
                />
              </div>
              <Select value={deptFilter} onValueChange={setDeptFilter}>
                <SelectTrigger className="w-40 h-9">
                  <SelectValue placeholder="Department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {Array.isArray(departments) && departments.map((d: any) => (
                    <SelectItem key={d._id || d.id || d.name} value={(d.name || '').toString()}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={doctorFilter} onValueChange={setDoctorFilter}>
                <SelectTrigger className="w-48 h-9">
                  <SelectValue placeholder="Doctor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Doctors</SelectItem>
                  {Array.isArray(doctors) && doctors.map((doc: any) => (
                    <SelectItem key={doc._id || doc.id || doc.name} value={(doc.name || '').toString()}>{doc.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" onClick={exportCsv} className="h-9">
                <Download className="h-4 w-4" />
                <span>Export CSV</span>
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, token#, MR#, phone, doctor, department, age, gender, address, or time..."
              className="pl-9"
            />
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label={rangeActive ? 'Date Range' : 'Date'}
              value={rangeActive ? `${fromDate} -> ${toDate}` : fromDate}
              icon={<Calendar className="h-5 w-5" />}
              tone="secondary"
            />
            <StatCard
              label="Total Tokens"
              value={filtered.length}
              icon={<Hash className="h-5 w-5" />}
              tone="primary"
            />
            <StatCard
              label="Revenue"
              value={`Rs. ${totalRevenue.toLocaleString()}`}
              icon={<BarChart3 className="h-5 w-5" />}
              tone="primary"
            />
            <StatCard
              label="Returned"
              value={returnedCount}
              icon={<Undo2 className="h-5 w-5" />}
              tone={returnedCount > 0 ? 'warning' : 'secondary'}
            />
          </div>

          {/* List (Table) */}
          {filteredByDropdowns.length === 0 ? (
            <EmptyState
              title={isFetching ? 'Loading...' : 'No tokens found for the selected date'}
              description="Adjust the date range, department, or doctor filter to view matching tokens."
            />
          ) : (
            <div className="max-h-[60vh] overflow-auto border border-border rounded-md">
              <Table>
                <TableHeader className="bg-muted/60 sticky top-0 z-10">
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Token #</TableHead>
                    <TableHead>MR #</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Guardian</TableHead>
                    <TableHead>CNIC</TableHead>
                    <TableHead>Age</TableHead>
                    <TableHead>Gender</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Doctor</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Fee</TableHead>
                    <TableHead>Print</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredByDropdowns.map((t, idx) => (
                    <TableRow key={(t as any)._id || t.id || idx}>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {t.dateTime ? new Date(t.dateTime).toLocaleDateString('en-CA') : '-'}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {t.dateTime ? new Date(t.dateTime).toLocaleTimeString() : '-'}
                      </TableCell>
                      <TableCell className="font-semibold text-primary tabular-nums">{t.tokenNumber}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">{t.mrNumber}</TableCell>
                      <TableCell className="font-medium">{t.patientName}</TableCell>
                      <TableCell>{`${t.guardianRelation ? t.guardianRelation + ' ' : ''}${t.guardianName || ''}`.trim()}</TableCell>
                      <TableCell className="tabular-nums">{t.cnic || ''}</TableCell>
                      <TableCell className="tabular-nums">{t.age}</TableCell>
                      <TableCell>{t.gender}</TableCell>
                      <TableCell className="tabular-nums">{t.phone || ''}</TableCell>
                      <TableCell>{(t.doctor || '').split(' - ')[0] || '-'}</TableCell>
                      <TableCell>{t.department}</TableCell>
                      <TableCell className="font-semibold tabular-nums whitespace-nowrap">Rs. {t.finalFee}</TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-primary hover:text-primary"
                          onClick={() => handlePrint(t)}
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>Print</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <DataPagination
            page={page}
            limit={limit}
            total={total}
            itemCount={tokens.length}
            disabled={isFetching}
            onPageChange={setPage}
            onLimitChange={(next) => {
              setPage(1);
              setLimit(next);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default TokenHistory;
