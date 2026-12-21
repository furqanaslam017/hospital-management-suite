import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataPagination } from '@/components/shared/DataPagination';
import {
  Download,
  RefreshCw,
  Calendar as CalendarIcon,
  Plus,
  Clock,
  User,
  AlertCircle,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { MonthYearPicker } from '@/components/ui/month-year-picker';
import {
  getStaff as fetchStaff,
  addAttendance as apiAddAttendance,
  getRealtimeEmployeeMonthlySummary,
} from '@/utils/staffService';
import AttendanceForm from '@/components/staff attendance/AttendanceForm';

const t = {
  title: 'Monthly Attendance',
  monthlyView: 'Monthly View',
  staffName: 'Select Staff Member',
  checkIn: 'Check In',
  checkOut: 'Check Out',
  status: 'Status',
  noRecords: 'No attendance records',
  noRecordsDesc: 'Select a staff member or change the month to view attendance records.',
  addAttendance: 'Add Attendance',
  exportReport: 'Export Report',
};

function formatTime(iso?: string) {
  if (!iso) return '--:--';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const MonthlyViewPage: React.FC = () => {
  const [staff, setStaff] = useState<any[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [monthlyRows, setMonthlyRows] = useState<any[]>([]);
  const [allMonthlyRows, setAllMonthlyRows] = useState<any[]>([]);
  const [showAttendanceForm, setShowAttendanceForm] = useState(false);
  const [attendanceDefaults, setAttendanceDefaults] = useState<{ staffId?: string; date?: string }>({});
  const [loadingButton, setLoadingButton] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetchStaff().then(setStaff).catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedEmployeeId) {
      setAllMonthlyRows([]);
      setMonthlyRows([]);
      setTotal(0);
      return;
    }

    (async () => {
      try {
        const member = staff.find((s) => String(s._id || s.id) === String(selectedEmployeeId));
        const employeeCode = member?.employeeCode;
        const staffName = member?.name || '';
        if (!employeeCode) {
          setAllMonthlyRows([]);
          setMonthlyRows([]);
          setTotal(0);
          return;
        }

        const summary = await getRealtimeEmployeeMonthlySummary(employeeCode, selectedMonth);
        const rows = (summary.days || []).map((d) => ({
          staffId: selectedEmployeeId,
          staffName,
          date: d.date,
          checkIn: d.checkIn,
          checkOut: d.checkOut,
          status: d.status,
        }));
        setAllMonthlyRows(rows);
        setTotal(rows.length);
        setPage(1);
      } catch {
        setAllMonthlyRows([]);
        setMonthlyRows([]);
        setTotal(0);
      }
    })();
  }, [selectedEmployeeId, selectedMonth, staff]);

  useEffect(() => {
    const start = (page - 1) * limit;
    setMonthlyRows(allMonthlyRows.slice(start, start + limit));
  }, [allMonthlyRows, page, limit]);

  const exportAttendanceReport = () => {
    const header = 'Staff Name,Date,Check In,Check Out,Status\n';
    const source = allMonthlyRows.length ? allMonthlyRows : monthlyRows;
    const rows = source.map((r: any) => {
      const name = r.staffName || (staff.find((s) => String(s._id || s.id) === String(r.staffId))?.name || '');
      return `${name},${r.date},${formatTime(r.checkIn)},${formatTime(r.checkOut)},${r.status || ''}`;
    });
    const csv = header + rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance_report_${selectedMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const refresh = async () => {
    try {
      if (!selectedEmployeeId) return;
      const member = staff.find((s) => String(s._id || s.id) === String(selectedEmployeeId));
      const employeeCode = member?.employeeCode;
      const staffName = member?.name || '';
      if (!employeeCode) return;

      const summary = await getRealtimeEmployeeMonthlySummary(employeeCode, selectedMonth);
      const rows = (summary.days || []).map((d) => ({
        staffId: selectedEmployeeId,
        staffName,
        date: d.date,
        checkIn: d.checkIn,
        checkOut: d.checkOut,
        status: d.status,
      }));
      setAllMonthlyRows(rows);
      setTotal(rows.length);
      setPage(1);
    } catch {}
    setLastRefreshed(new Date().toLocaleTimeString());
  };

  const handleTimeAction = async (record: any, action: 'checkIn' | 'checkOut') => {
    const buttonId = `${record.staffId}-${record.date}-${action}`;
    setLoadingButton(buttonId);
    await new Promise((r) => setTimeout(r, 400));
    const timeString = new Date().toISOString();
    setMonthlyRows((prev) =>
      prev.map((r) => (r.staffId === record.staffId && r.date === record.date ? { ...r, [action]: timeString } : r))
    );
    setLoadingButton(null);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'present':
        return <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
      case 'absent':
        return <XCircle className="h-4 w-4 text-destructive" />;
      case 'late':
        return <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
      default:
        return null;
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6 bg-background text-foreground">
      <PageHeader
        title={t.title}
        description="Inspect individual staff check-in/out logs across an entire month."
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

      <div className="flex flex-col sm:flex-row gap-3">
        <Select value={selectedEmployeeId} onValueChange={setSelectedEmployeeId}>
          <SelectTrigger className="w-full sm:w-64">
            <SelectValue placeholder={t.staffName} />
          </SelectTrigger>
          <SelectContent>
            {staff.map((s) => (
              <SelectItem key={s._id || s.id} value={s._id || s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <MonthYearPicker value={selectedMonth} onChange={setSelectedMonth} className="w-full sm:w-48" />
          <Button
            type="button"
            onClick={() => {
              if (selectedEmployeeId) {
                setAttendanceDefaults({ staffId: String(selectedEmployeeId), date: selectedMonth + '-01' });
              }
              setShowAttendanceForm(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>{t.addAttendance}</span>
          </Button>
        </div>
      </div>

      {monthlyRows.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={<CalendarIcon className="h-6 w-6" />}
              title={t.noRecords}
              description={t.noRecordsDesc}
            />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base tabular-nums">
              <CalendarIcon className="h-5 w-5 text-primary" />
              <span>
                {t.monthlyView} &mdash; {selectedMonth}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {monthlyRows.map((record) => (
                <div
                  key={`${record.staffId}-${record.date}`}
                  className="flex flex-wrap items-center justify-between gap-4 p-4 bg-card border border-border rounded-lg"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 bg-primary/10 text-primary border border-primary/20 rounded-full flex items-center justify-center shrink-0">
                      <User className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-medium text-foreground truncate">{record.staffName}</h4>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {new Date(record.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          weekday: 'short',
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="text-center">
                      <div className="text-muted-foreground text-xs mb-1">{t.checkIn}</div>
                      <div className="font-medium text-sm text-foreground tabular-nums">
                        {formatTime(record.checkIn)}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-1 text-xs h-7 min-w-24"
                        onClick={() => handleTimeAction(record, 'checkIn')}
                        disabled={!!loadingButton}
                      >
                        {loadingButton === `${record.staffId}-${record.date}-checkIn` ? (
                          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        <span>
                          {loadingButton === `${record.staffId}-${record.date}-checkIn` ? 'Saving...' : t.checkIn}
                        </span>
                      </Button>
                    </div>
                    <div className="text-center">
                      <div className="text-muted-foreground text-xs mb-1">{t.checkOut}</div>
                      <div className="font-medium text-sm text-foreground tabular-nums">
                        {formatTime(record.checkOut)}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-1 text-xs h-7 min-w-24"
                        onClick={() => handleTimeAction(record, 'checkOut')}
                        disabled={!!loadingButton}
                      >
                        {loadingButton === `${record.staffId}-${record.date}-checkOut` ? (
                          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        <span>
                          {loadingButton === `${record.staffId}-${record.date}-checkOut` ? 'Saving...' : t.checkOut}
                        </span>
                      </Button>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="text-xs text-muted-foreground">{t.status}</div>
                      <div className="flex items-center gap-1">
                        {getStatusIcon(record.status)}
                        <Badge
                          variant={record.status === 'present' ? 'success' : 'destructive'}
                          className="capitalize"
                        >
                          {record.status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <DataPagination
              page={page}
              limit={limit}
              total={total}
              pageSizeOptions={[5, 10, 20, 50]}
              onPageChange={setPage}
              onLimitChange={(next) => {
                setPage(1);
                setLimit(next);
              }}
            />
          </CardContent>
        </Card>
      )}

      {showAttendanceForm && (
        <AttendanceForm
          isUrdu={false}
          staffList={staff}
          defaultStaffId={attendanceDefaults.staffId}
          defaultDate={`${selectedMonth}-01`}
          onClose={() => setShowAttendanceForm(false)}
          onSave={async (data) => {
            await apiAddAttendance(data);
            setShowAttendanceForm(false);
            refresh();
          }}
        />
      )}
    </div>
  );
};

export default MonthlyViewPage;
