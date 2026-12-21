import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataPagination } from '@/components/shared/DataPagination';
import { API_URL } from '@/lib/api';
import { ShieldAlert } from 'lucide-react';

const AuditPage: React.FC = () => {
  const [loading, setLoading] = React.useState(false);
  const [logs, setLogs] = React.useState<any[]>([]);
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(10);
  const [total, setTotal] = React.useState<number | null>(null);
  const [action, setAction] = React.useState('');
  const [module, setModule] = React.useState('');
  const [userId, setUserId] = React.useState('');
  const [dateFrom, setDateFrom] = React.useState('');
  const [dateTo, setDateTo] = React.useState('');

  const fetchLogs = React.useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token') || '';
      const qs = new URLSearchParams();
      qs.set('page', String(page));
      qs.set('limit', String(limit));
      if (action) qs.set('action', action);
      if (module) qs.set('module', module);
      if (userId) qs.set('userId', userId);
      if (dateFrom) qs.set('dateFrom', dateFrom);
      if (dateTo) qs.set('dateTo', dateTo);
      const res = await fetch(`${API_URL}/api/audit?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const items = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
      setLogs(items);
      setTotal(!Array.isArray(data) ? (data?.total ?? null) : null);
    } catch {
      setLogs([]);
      setTotal(null);
    } finally {
      setLoading(false);
    }
  }, [page, limit, action, module, userId, dateFrom, dateTo]);

  React.useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <div className="p-4 md:p-6 space-y-6 bg-background text-foreground">
      <PageHeader
        title="Audit Log"
        description="Track security-sensitive events, authentication activity, and clinical record changes."
        icon={<ShieldAlert className="h-5 w-5" />}
      />

      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <div className="space-y-1.5">
              <Label htmlFor="auditAction">Action</Label>
              <Input
                id="auditAction"
                value={action}
                onChange={(e) => {
                  setPage(1);
                  setAction(e.target.value);
                }}
                placeholder="e.g. login, token.create"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="auditModule">Module</Label>
              <Input
                id="auditModule"
                value={module}
                onChange={(e) => {
                  setPage(1);
                  setModule(e.target.value);
                }}
                placeholder="e.g. auth, tokens"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="auditUser">User ID</Label>
              <Input
                id="auditUser"
                value={userId}
                onChange={(e) => {
                  setPage(1);
                  setUserId(e.target.value);
                }}
                placeholder="optional"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="auditFrom">From</Label>
              <Input
                id="auditFrom"
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setPage(1);
                  setDateFrom(e.target.value);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="auditTo">To</Label>
              <Input
                id="auditTo"
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setPage(1);
                  setDateTo(e.target.value);
                }}
              />
            </div>
            <div className="flex gap-2">
              <Button type="button" onClick={fetchLogs} disabled={loading} className="flex-1">
                {loading ? 'Loading...' : 'Refresh'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setAction('');
                  setModule('');
                  setUserId('');
                  setDateFrom('');
                  setDateTo('');
                  setPage(1);
                }}
              >
                Clear
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto border border-border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date / Time</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Module</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((l: any, idx: number) => (
                  <TableRow key={l._id || idx}>
                    <TableCell className="whitespace-nowrap tabular-nums text-xs text-muted-foreground">
                      {l.timestamp ? new Date(l.timestamp).toLocaleString() : '-'}
                    </TableCell>
                    <TableCell className="font-medium">{l.user || l.username || '-'}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{l.action || '-'}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{l.module || '-'}</TableCell>
                    <TableCell className="max-w-md truncate">{l.details || l.description || '-'}</TableCell>
                  </TableRow>
                ))}
                {logs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <EmptyState
                        title="No audit logs found"
                        description="Adjust filters or refresh to inspect system activity."
                        className="py-8"
                      />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <DataPagination
            page={page}
            limit={limit}
            total={total}
            itemCount={logs.length}
            disabled={loading}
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

export default AuditPage;
