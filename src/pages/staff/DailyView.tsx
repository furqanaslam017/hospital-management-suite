import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataPagination } from '@/components/shared/DataPagination';
import { Download, RefreshCw, Calendar as CalendarIcon } from 'lucide-react';
import { getRealtimeDailyStaffSummary, RealtimeDailyStaffSummary } from '@/utils/staffService';

const t = {
  title: 'Daily Attendance',
  dailyView: 'Daily View',
  employee: 'Employee',
  status: 'Status',
  time: 'Time',
  notes: 'Notes',
  noRecords: 'No attendance records',
  noRecordsDesc: 'No attendance records found for the selected period',
  exportReport: 'Export Report',
};

function formatTime(iso?: string) {
  if (!iso) return '--:--';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const DailyViewPage: React.FC = () => {
  const [dailyRows, setDailyRows] = useState<RealtimeDailyStaffSummary[]>([]);
  const [lastRefreshed, setLastRefreshed] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    getRealtimeDailyStaffSummary(today)
      .then((data) => {
        setDailyRows(data);
        setTotal(data.length);
      })
      .catch(console.error);
  }, []);

  const refresh = async () => {
    const today = new Date().toISOString().split('T')[0];
    try {
      const data = await getRealtimeDailyStaffSummary(today);
      setDailyRows(data);
      setTotal(data.length);
    } catch {}
    setLastRefreshed(new Date().toLocaleTimeString());
  };

  const exportAttendanceReport = () => {
    const header = 'Staff Name,Date,Check In,Check Out,Status\n';
    const dateStr = new Date().toISOString().split('T')[0];
    const rows = dailyRows.map(
      (r) => `${r.name},${dateStr},${formatTime(r.checkIn)},${formatTime(r.checkOut)},${r.status || ''}`
    );
    const csv = header + rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance_report_${dateStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 md:p-6 space-y-6 bg-background text-foreground">
      <PageHeader
        title={t.title}
        description={`Staff presence roster for ${new Date().toLocaleDateString()}.`}
        icon={<CalendarIcon className="h-5 w-5" />}
        actions={
          <div className="flex flex-wrap gap-2 items-center">
            {lastRefreshed && (
              <span className="text-xs text-muted-foreground tabular-nums">
                Refreshed: {lastRefreshed}
              </span>
            )}
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              <RefreshCw className="h-4 w-4" />
              <span>Refresh</span>
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={exportAttendanceReport}>
              <Download className="h-4 w-4" />
              <span>{t.exportReport}</span>
            </Button>
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base tabular-nums">
            <CalendarIcon className="h-5 w-5 text-primary" />
            <span>
              {t.dailyView} &mdash; {new Date().toLocaleDateString()}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {dailyRows.length > 0 ? (
            <>
              <div className="overflow-x-auto border border-border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t.employee}</TableHead>
                      <TableHead>{t.status}</TableHead>
                      <TableHead>{t.time}</TableHead>
                      <TableHead>{t.notes}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dailyRows
                      .slice((page - 1) * limit, (page - 1) * limit + limit)
                      .map((record) => (
                        <TableRow key={record.staffId}>
                          <TableCell className="font-medium text-foreground">{record.name}</TableCell>
                          <TableCell>
                            <Badge
                              variant={record.status === 'present' ? 'success' : 'destructive'}
                              className="capitalize"
                            >
                              {record.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="tabular-nums text-muted-foreground">
                            {formatTime(record.checkIn)} &ndash; {formatTime(record.checkOut)}
                          </TableCell>
                          <TableCell className="text-muted-foreground">{record.notes || '—'}</TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
              <DataPagination
                page={page}
                limit={limit}
                total={total}
                onPageChange={setPage}
                onLimitChange={(next) => {
                  setPage(1);
                  setLimit(next);
                }}
              />
            </>
          ) : (
            <EmptyState
              icon={<CalendarIcon className="h-6 w-6" />}
              title={t.noRecords}
              description={t.noRecordsDesc}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DailyViewPage;
