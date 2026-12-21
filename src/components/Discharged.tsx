import { useEffect, useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { FileCheck } from 'lucide-react';
import { api } from '../lib/api';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

type AdmissionLite = {
  _id: string;
  patientId: { _id: string; name?: string; mrNumber?: string; mrn?: string; phone?: string } | string;
  admitDateTime: string;
  dischargeDateTime?: string;
  status: 'Admitted'|'Discharged'|'Transferred'|'Expired';
  admittingDiagnosis?: string;
  billingType?: 'cash' | 'credit';
  corporateId?: string;
  corporateName?: string;
};

export default function Discharged(){
  const [q, setQ] = useState('');
  const [admissions, setAdmissions] = useState<AdmissionLite[]>([]);
  const [loading, setLoading] = useState(false);

  // Load discharged IPD admissions (read-only) - only credit/corporate patients
  useEffect(()=>{ setLoading(true); (async()=>{
    try {
      const res = await api.get<AdmissionLite[]>(`/ipd/admissions`, { params: { status: 'Discharged', light: 1, billingType: 'credit' } });
      const arr = Array.isArray(res.data) ? res.data : (res.data as any);
      const only = (arr || [])
        .filter(a => a.status === 'Discharged' && !!a.dischargeDateTime && a.billingType === 'credit')
        .sort((a,b)=> new Date(b.dischargeDateTime || 0).getTime() - new Date(a.dischargeDateTime || 0).getTime());
      setAdmissions(only);
    } finally { setLoading(false); }
  })(); },[]);

  // Read-only view; no actions here.

  const filtered = useMemo(()=> admissions.filter(a=>{
    const p: any = a.patientId;
    const name = (typeof p === 'object' ? (p?.name||'') : '') as string;
    const mr = (typeof p === 'object' ? (p?.mrNumber || p?.mrn || '') : '') as string;
    const query = q.toLowerCase();
    return name.toLowerCase().includes(query) || mr.toLowerCase().includes(query);
  }), [q, admissions]);
  // KPIs
  const kpis = useMemo(()=>{
    const total = admissions.length;
    const discharged = admissions.length;
    const active = 0;
    return { total, active, discharged };
  }, [admissions]);

  // Helper: initials from full name
  const getInitials = (n?: string) => {
    const s = (n || '').trim();
    if (!s) return '??';
    const parts = s.split(/\s+/).slice(0, 2);
    return parts.map(p => p[0]?.toUpperCase()).join('');
  };

  // Discharge and billing actions have been removed from this panel view.

  // confirmDischarge removed

  // Save a Short Stay record using fields available in this discharge form
  // saveShortStay removed

  return (
    <div className="p-4 md:p-6 space-y-6 bg-background text-foreground">
      <PageHeader
        title="Discharged Corporate Patients"
        description="View discharged IPD patients with credit or corporate panel billing."
        icon={<FileCheck className="w-5 h-5" />}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="tabular-nums">Total: {kpis.total}</Badge>
            <Badge variant="success" className="tabular-nums">Discharged: {kpis.discharged}</Badge>
          </div>
        }
      />

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Input
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search by patient name or MRN..."
              className="w-full sm:max-w-xs"
            />
            {loading && <span className="text-xs text-muted-foreground">Loading...</span>}
          </div>

          <div className="overflow-x-auto border border-border rounded-md">
            <Table className="min-w-[800px]">
              <TableHeader>
                <TableRow>
                  <TableHead>MRN</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Treatment</TableHead>
                  <TableHead>Corporate Panel</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(a => {
                  const p: any = a.patientId;
                  const pid = typeof p === 'object' ? p._id : p;
                  const mr = typeof p === 'object' ? (p?.mrNumber || p?.mrn || '—') : '—';
                  const phone = typeof p === 'object' ? (p?.phone || '—') : '—';
                  const name = typeof p === 'object' ? (p?.name || 'Unknown') : 'Unknown';
                  return (
                    <TableRow key={a._id}>
                      <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">{mr}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <div className="shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary border border-primary/20 grid place-items-center text-xs font-semibold">
                            {getInitials(name)}
                          </div>
                          <span className="font-medium text-foreground">{name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums">{phone}</TableCell>
                      <TableCell>{a.admittingDiagnosis || '—'}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{a.corporateName || 'Corporate'}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="success">{a.status}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <NavLink
                          to={`/ipd/patients/${pid}`}
                          className="inline-flex items-center h-8 px-3 rounded-md text-xs font-medium border border-border text-foreground hover:bg-accent transition-colors"
                        >
                          View Profile
                        </NavLink>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!loading && filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7}>
                      <EmptyState
                        title="No discharged records found"
                        description={q ? 'Try clearing the search query.' : 'No corporate discharged admissions recorded.'}
                        className="py-8"
                      />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
