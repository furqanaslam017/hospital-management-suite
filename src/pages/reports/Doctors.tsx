import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { TrendingUp, Users, ArrowUp, ArrowDown } from 'lucide-react';
import { useDoctors, useTokens, useCreateDoctorLedger } from '@/hooks/useApi';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';

const DoctorsReportPage: React.FC = () => {
  const [useRange, setUseRange] = useState(false);
  const [rangeFromDate, setRangeFromDate] = useState<string>('');
  const [rangeFromTime, setRangeFromTime] = useState<string>('');
  const [rangeToDate, setRangeToDate] = useState<string>('');
  const [rangeToTime, setRangeToTime] = useState<string>('');

  const [selectedMonth] = useState(new Date().getMonth().toString());
  const [selectedYear] = useState(new Date().getFullYear().toString());
  const [dateView] = useState<'day' | 'week' | 'month' | 'year'>('month');
  const [selectedDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const { data: doctorsData = [], refetch: refetchDoctors } = useDoctors();
  const { data: tokensData = [] } = useTokens();

  const createLedgerMutation = useCreateDoctorLedger();
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [ledgerType, setLedgerType] = useState<'credit' | 'debit'>('credit');
  const [ledgerDoctor, setLedgerDoctor] = useState<{ id: string; name: string } | null>(null);
  const [ledgerAmount, setLedgerAmount] = useState<number>(0);
  const [ledgerDate, setLedgerDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [ledgerDesc, setLedgerDesc] = useState<string>('');

  const filteredTokens = useMemo(() => {
    const tokens: any[] = Array.isArray(tokensData) ? tokensData : [];
    const withinRange = (d: Date) => {
      let ok = true;
      if (rangeFromDate) ok = ok && d >= new Date(`${rangeFromDate}T${rangeFromTime || '00:00'}:00`);
      if (rangeToDate) ok = ok && d <= new Date(`${rangeToDate}T${rangeToTime || '23:59'}:59`);
      return ok;
    };
    if (useRange && (rangeFromDate || rangeToDate)) {
      return tokens.filter((t: any) => withinRange(new Date(t.dateTime)));
    }
    if (dateView === 'day') {
      const target = new Date(selectedDate);
      return tokens.filter((t: any) => new Date(t.dateTime).toDateString() === target.toDateString());
    }
    if (dateView === 'week') {
      const target = new Date(selectedDate);
      const startOfWeek = new Date(target);
      startOfWeek.setDate(target.getDate() - target.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      return tokens.filter((t: any) => {
        const d = new Date(t.dateTime);
        return d >= startOfWeek && d <= endOfWeek;
      });
    }
    if (dateView === 'month') {
      return tokens.filter((t: any) => {
        const d = new Date(t.dateTime);
        return d.getMonth() === parseInt(selectedMonth) && d.getFullYear() === parseInt(selectedYear);
      });
    }
    if (dateView === 'year') {
      return tokens.filter((t: any) => new Date(t.dateTime).getFullYear() === parseInt(selectedYear));
    }
    return tokens;
  }, [tokensData, useRange, rangeFromDate, rangeFromTime, rangeToDate, rangeToTime, dateView, selectedDate, selectedMonth, selectedYear]);

  const activeDoctors: any[] = Array.isArray(doctorsData) ? doctorsData : [];
  const activeDoctorIds = useMemo(
    () => new Set<string>(activeDoctors.map((d: any) => String(d?.id || d?._id || '')).filter(Boolean)),
    [activeDoctors]
  );
  const activeDoctorNames = useMemo(
    () => new Set<string>(activeDoctors.map((d: any) => (d?.name || '').toString().trim().toLowerCase()).filter(Boolean)),
    [activeDoctors]
  );

  const [doctorSearch, setDoctorSearch] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'revenue' | 'patients'>('revenue');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const handleSort = (field: 'name' | 'revenue' | 'patients') => {
    if (sortBy === field) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const doctorRevenueArr = useMemo(() => {
    const map: { [doctorId: string]: { name: string; revenue: number; patients: number } } = {};
    activeDoctors.forEach((d: any) => {
      const id = String(d?.id || d?._id);
      const name = d?.name || 'Unknown';
      if (id && !map[id]) map[id] = { name, revenue: 0, patients: 0 };
    });
    filteredTokens.forEach((token: any) => {
      const isReturned = String(token?.status || '').toLowerCase() === 'returned';
      if (isReturned) return;
      const allDocs = activeDoctors;
      let doctorKey: string | undefined = token.doctorId || token.doctorId?._id;
      let doctorName: string | undefined;
      if (doctorKey && !activeDoctorIds.has(String(doctorKey))) doctorKey = undefined;
      if (!doctorKey) {
        const rawName: string = typeof token.doctor === 'string' ? token.doctor : '';
        const cleanName = rawName.replace(/^Dr\.?\s*/i, '').split(' - ')[0].trim().toLowerCase();
        if (!cleanName || !activeDoctorNames.has(cleanName)) return;
        const matched = allDocs.find((d: any) => (d.name || '').toString().trim().toLowerCase() === cleanName);
        if (matched) {
          doctorKey = String(matched.id || matched._id);
          doctorName = matched.name;
        } else {
          return;
        }
      } else {
        const byId = allDocs.find((d: any) => String(d.id || d._id) === String(doctorKey));
        doctorName = byId?.name;
      }
      if (!doctorKey) return;
      if (!map[doctorKey]) map[doctorKey] = { name: doctorName || 'Unknown', revenue: 0, patients: 0 };
      else if (!map[doctorKey].name && doctorName) map[doctorKey].name = doctorName;
      const consultationFee =
        parseFloat(token.fee) || parseFloat(token.consultationFee) || parseFloat(token.finalFee) || 0;
      map[doctorKey].revenue += isNaN(consultationFee) ? 0 : consultationFee;
      map[doctorKey].patients += 1;
    });
    let arr = Object.values(map);
    if (doctorSearch.trim()) arr = arr.filter((d) => d.name.toLowerCase().includes(doctorSearch.toLowerCase()));
    arr.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortBy === 'revenue') cmp = a.revenue - b.revenue;
      else cmp = a.patients - b.patients;
      return sortOrder === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [activeDoctors, filteredTokens, doctorSearch, sortBy, sortOrder, activeDoctorIds, activeDoctorNames]);

  return (
    <div className="flex flex-col gap-6 w-full p-4 md:p-6 bg-background text-foreground overflow-x-hidden">
      <PageHeader
        title="Doctor-wise Revenue & Ledger"
        description="Track consultation counts, doctor commission share, and cash handovers."
        icon={<TrendingUp className="h-5 w-5" />}
      />

      {/* Date/Time Range Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={useRange}
                onChange={(e) => setUseRange(e.target.checked)}
                className="rounded border-input accent-primary"
              />
              <span>Use custom date/time range</span>
            </label>
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={rangeFromDate}
                onChange={(e) => setRangeFromDate(e.target.value)}
                className="h-9 w-40"
              />
              <Input
                type="time"
                value={rangeFromTime}
                onChange={(e) => setRangeFromTime(e.target.value)}
                className="h-9 w-28"
              />
            </div>
            <span className="text-xs text-muted-foreground">to</span>
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={rangeToDate}
                onChange={(e) => setRangeToDate(e.target.value)}
                className="h-9 w-40"
              />
              <Input
                type="time"
                value={rangeToTime}
                onChange={(e) => setRangeToTime(e.target.value)}
                className="h-9 w-28"
              />
            </div>
          </div>
          {useRange && (rangeFromDate || rangeToDate) && (
            <div className="mt-2 text-xs text-muted-foreground tabular-nums">
              Active range: {rangeFromDate || '—'} {rangeFromTime || ''} -&gt; {rangeToDate || '—'} {rangeToTime || ''}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="w-full overflow-hidden">
        <CardHeader className="border-b border-border bg-muted/30">
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-5 w-5 text-primary" />
            <span>Doctor-wise Revenue &amp; Patient Count</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 md:p-6 overflow-x-hidden space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <Input
              type="text"
              placeholder="Search doctor name..."
              className="w-full md:w-64"
              value={doctorSearch}
              onChange={(e) => setDoctorSearch(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={sortBy === 'name' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleSort('name')}
              >
                Doctor {sortBy === 'name' && (sortOrder === 'asc' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />)}
              </Button>
              <Button
                type="button"
                variant={sortBy === 'revenue' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleSort('revenue')}
              >
                Revenue {sortBy === 'revenue' && (sortOrder === 'asc' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />)}
              </Button>
              <Button
                type="button"
                variant={sortBy === 'patients' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleSort('patients')}
              >
                Patients {sortBy === 'patients' && (sortOrder === 'asc' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />)}
              </Button>
            </div>
          </div>

          {doctorRevenueArr.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No doctor revenue data for this period"
              description="Try expanding the date range or clearing the search filter."
            />
          ) : (
            (() => {
              const metaByName = new Map(
                (Array.isArray(doctorsData) ? doctorsData : []).map((d: any) => [
                  (d?.name || '').toString().trim().toLowerCase(),
                  d,
                ])
              );
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              const profiles = doctorRevenueArr.map((doc) => {
                const meta = metaByName.get(doc.name.toLowerCase());
                const commissionRate = typeof meta?.commissionRate === 'number' ? meta.commissionRate : 0;
                const consultationFee = typeof meta?.consultationFee === 'number' ? meta.consultationFee : 0;
                const todayCount = (Array.isArray(tokensData) ? tokensData : []).filter((t: any) => {
                  const tDate = new Date(t.dateTime);
                  const sameDay =
                    tDate.getFullYear() === today.getFullYear() &&
                    tDate.getMonth() === today.getMonth() &&
                    tDate.getDate() === today.getDate();
                  const tName = (typeof t.doctor === 'string' ? t.doctor : '')
                    .replace(/^Dr\.?\s*/i, '')
                    .split(' - ')[0]
                    .trim()
                    .toLowerCase();
                  return sameDay && tName === doc.name.toLowerCase();
                }).length;
                return {
                  id: String(meta?.id || meta?._id || ''),
                  name: doc.name,
                  specialization: meta?.specialization || '',
                  revenue: doc.revenue,
                  patients: doc.patients,
                  commissionRate,
                  commission: Math.round((doc.revenue || 0) * (commissionRate / 100)),
                  consultationFee,
                  phone: meta?.phone || '-',
                  today: todayCount,
                  outstanding: typeof meta?.ledgerBalance === 'number' ? meta.ledgerBalance : undefined,
                };
              });
              const hasLedger = (Array.isArray(doctorsData) ? doctorsData : []).some(
                (d: any) => typeof d?.ledgerBalance === 'number'
              );
              return (
                <div className="overflow-x-auto rounded-md border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Doctor</TableHead>
                        <TableHead>Specialization</TableHead>
                        <TableHead>Share</TableHead>
                        <TableHead>Patients</TableHead>
                        <TableHead>Fee</TableHead>
                        <TableHead>Share %</TableHead>
                        {hasLedger && <TableHead>Outstanding</TableHead>}
                        <TableHead>Phone</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {profiles.map((p) => (
                        <TableRow key={p.name}>
                          <TableCell className="font-medium text-foreground">Dr. {p.name}</TableCell>
                          <TableCell className="text-muted-foreground">{p.specialization || '-'}</TableCell>
                          <TableCell className="tabular-nums font-medium">Rs. {Number(p.commission || 0).toLocaleString()}</TableCell>
                          <TableCell className="tabular-nums">{p.patients}</TableCell>
                          <TableCell className="tabular-nums">Rs. {Number(p.consultationFee || 0).toLocaleString()}</TableCell>
                          <TableCell className="tabular-nums">{p.commissionRate}%</TableCell>
                          {hasLedger && (
                            <TableCell className="tabular-nums font-semibold">
                              Rs. {Number(p.outstanding || 0).toLocaleString()}
                            </TableCell>
                          )}
                          <TableCell className="tabular-nums">{p.phone}</TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setLedgerDoctor({ id: p.id, name: p.name });
                                  setLedgerType('credit');
                                  setLedgerAmount(0);
                                  setLedgerDate(new Date().toISOString().split('T')[0]);
                                  setLedgerDesc('');
                                  setLedgerOpen(true);
                                }}
                                disabled={!p.id}
                              >
                                Add Revenue
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => {
                                  setLedgerDoctor({ id: p.id, name: p.name });
                                  setLedgerType('debit');
                                  setLedgerAmount(0);
                                  setLedgerDate(new Date().toISOString().split('T')[0]);
                                  setLedgerDesc('');
                                  setLedgerOpen(true);
                                }}
                                disabled={!p.id}
                              >
                                Handover
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              );
            })()
          )}
        </CardContent>
      </Card>

      {/* Ledger Dialog */}
      <Dialog open={ledgerOpen} onOpenChange={setLedgerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {ledgerType === 'credit' ? 'Add Revenue' : 'Record Handover'}{' '}
              {ledgerDoctor ? `- Dr. ${ledgerDoctor.name}` : ''}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="ledgerAmount">Amount (Rs.)</Label>
              <Input
                id="ledgerAmount"
                type="number"
                value={ledgerAmount}
                onChange={(e) => setLedgerAmount(parseFloat(e.target.value) || 0)}
                placeholder="0"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ledgerDate">Date</Label>
              <Input
                id="ledgerDate"
                type="date"
                value={ledgerDate}
                onChange={(e) => setLedgerDate(e.target.value)}
              />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <Label htmlFor="ledgerDesc">Description</Label>
              <Input
                id="ledgerDesc"
                value={ledgerDesc}
                onChange={(e) => setLedgerDesc(e.target.value)}
                placeholder={ledgerType === 'credit' ? 'e.g., Procedure revenue' : 'e.g., Cash handover'}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLedgerOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={async () => {
                if (!ledgerDoctor) return;
                if (!(Number(ledgerAmount) > 0)) return;
                try {
                  await createLedgerMutation.mutateAsync({
                    doctorId: ledgerDoctor.id,
                    type: ledgerType,
                    amount: Number(ledgerAmount),
                    description: ledgerDesc,
                    date: ledgerDate,
                    source: 'manual',
                  });
                  if (ledgerType === 'debit') {
                    await fetch('/api/expenses', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        title: 'Doctor Handover',
                        amount: Number(ledgerAmount),
                        category: 'Doctor Share',
                        date: ledgerDate,
                        description: `Handover to Dr. ${ledgerDoctor.name}${ledgerDesc ? ` - ${ledgerDesc}` : ''}`,
                      }),
                    });
                  }
                  setLedgerOpen(false);
                  setLedgerDoctor(null);
                  await refetchDoctors();
                } catch {
                  setLedgerOpen(false);
                }
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DoctorsReportPage;
