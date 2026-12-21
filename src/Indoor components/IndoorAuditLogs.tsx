import React from 'react';
import { indoorApi } from '@/Indoor lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import PageHeader from '@/components/shared/PageHeader';
import { Activity } from 'lucide-react';

const IndoorAuditLogs: React.FC = () => {
  const [logs, setLogs] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState('');
  const [action, setAction] = React.useState('all');
  const [startDate, setStartDate] = React.useState('');
  const [endDate, setEndDate] = React.useState('');
  const [auto, setAuto] = React.useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    setErr(null);
    try {
      const params: any = { search, action };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const { data } = await indoorApi.get('/audit-logs', { params });
      setLogs(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setErr(e?.message || 'Failed to load logs');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (!auto) return;
    const t = setInterval(fetchLogs, 5000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, search, action, startDate, endDate]);

  return (
    <div className="space-y-6 text-foreground">
      <PageHeader
        title="Audit Logs"
        description="Inspect indoor pharmacy user actions, stock changes, and return logs"
        icon={<Activity className="h-5 w-5" />}
      />

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div className="md:col-span-2 space-y-1">
              <Label>Search</Label>
              <Input
                placeholder="Search user/action/details"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Start</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>End</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Action</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={action}
                onChange={(e) => setAction(e.target.value)}
              >
                <option value="all">All Actions</option>
                <option value="CREATE">CREATE</option>
                <option value="UPDATE">UPDATE</option>
                <option value="DELETE">DELETE</option>
                <option value="LOGIN">LOGIN</option>
                <option value="LOGOUT">LOGOUT</option>
                <option value="SALE_CREATE">SALE_CREATE</option>
                <option value="ADD_STOCK_CREATE">ADD_STOCK_CREATE</option>
                <option value="ADD_STOCK_APPROVE">ADD_STOCK_APPROVE</option>
                <option value="ADD_STOCK_UPDATE">ADD_STOCK_UPDATE</option>
                <option value="ADD_STOCK_DELETE">ADD_STOCK_DELETE</option>
                <option value="RETURN_CUSTOMER">RETURN_CUSTOMER</option>
                <option value="RETURN_SUPPLIER">RETURN_SUPPLIER</option>
                <option value="EXPENSE_CREATE">EXPENSE_CREATE</option>
                <option value="EXPENSE_UPDATE">EXPENSE_UPDATE</option>
                <option value="EXPENSE_DELETE">EXPENSE_DELETE</option>
              </select>
            </div>
            <div className="flex items-center gap-3">
              <Button onClick={fetchLogs} disabled={loading}>
                {loading ? 'Loading...' : 'Filter'}
              </Button>
              <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={auto}
                  onChange={(e) => setAuto(e.target.checked)}
                />
                Auto
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {err && <div className="text-sm text-destructive">{err}</div>}

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Details</TableHead>
                <TableHead>IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((l) => (
                <TableRow key={l._id}>
                  <TableCell className="tabular-nums">
                    {l.timestamp ? new Date(l.timestamp).toLocaleString() : ''}
                  </TableCell>
                  <TableCell>
                    {l.userName}{' '}
                    <span className="text-xs text-muted-foreground">({l.userRole})</span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        l.action?.includes('DELETE')
                          ? 'destructive'
                          : l.action?.includes('CREATE')
                            ? 'success'
                            : l.action?.includes('RETURN')
                              ? 'default'
                              : 'secondary'
                      }
                    >
                      {l.action}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {l.entityType}{' '}
                    <span className="text-xs text-muted-foreground">{l.entityId}</span>
                  </TableCell>
                  <TableCell>{l.details}</TableCell>
                  <TableCell className="tabular-nums">{l.ipAddress}</TableCell>
                </TableRow>
              ))}
              {logs.length === 0 && (
                <TableRow>
                  <TableCell className="py-8 text-center text-muted-foreground" colSpan={6}>
                    No audit logs found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default IndoorAuditLogs;
