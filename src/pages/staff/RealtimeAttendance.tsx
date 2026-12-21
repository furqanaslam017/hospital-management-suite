import React, { useEffect, useState } from 'react';
import { useRealtimeAttendance } from '@/hooks/useRealtimeAttendance';
import AttendanceLiveBoard from '@/components/attendance/AttendanceLiveBoard';
import AttendanceMiniWidget from '@/components/attendance/AttendanceMiniWidget';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { toast } from '@/components/ui/use-toast';
import { Activity, Download } from 'lucide-react';
import {
  getRealtimeDailyStaffSummary,
  getRealtimeEmployeeMonthlySummary,
  RealtimeDailyStaffSummary,
  RealtimeEmployeeMonthlySummary,
} from '@/utils/staffService';
import { authFetch } from '@/utils/authFetch';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const RealtimeAttendancePage: React.FC = () => {
  const { attendances, lastEvent, connected, acknowledgeAttendance } = useRealtimeAttendance();
  const [dailySummary, setDailySummary] = useState<RealtimeDailyStaffSummary[]>([]);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [exportMonth, setExportMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileData, setProfileData] = useState<RealtimeEmployeeMonthlySummary | null>(null);

  const exportYear = selectedDate.slice(0, 4) || String(new Date().getFullYear());

  const handleExportMonth = async () => {
    try {
      const res = await authFetch(
        `/api/realtime-attendance/export-monthly?month=${encodeURIComponent(exportMonth)}`,
        { method: 'GET' }
      );
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Export failed');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `realtime-attendance-${exportMonth}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export by month failed', err);
      toast({
        variant: 'destructive',
        title: 'Export failed',
        description: 'Failed to export monthly attendance.',
      });
    }
  };

  useEffect(() => {
    const load = async () => {
      setLoadingSummary(true);
      try {
        const data = await getRealtimeDailyStaffSummary(selectedDate);
        setDailySummary(data);
      } catch (err) {
        console.error('Failed to load realtime daily staff summary', err);
      } finally {
        setLoadingSummary(false);
      }
    };
    load();
  }, [lastEvent, selectedDate]);

  const formatTime = (iso?: string | null) => {
    if (!iso) return '--:--';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '--:--';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const departmentOptions = Array.from(
    new Set(
      dailySummary
        .map((r) => r.department)
        .filter((d): d is string => !!d && d.trim().length > 0)
    )
  );

  const filteredSummary = dailySummary.filter((row) => {
    if (departmentFilter === 'all') return true;
    const dept = (row.department || '').toLowerCase();
    return dept === departmentFilter.toLowerCase();
  });

  const handleOpenProfile = async (row: RealtimeDailyStaffSummary) => {
    if (!row.employeeCode) return;
    setProfileOpen(true);
    setProfileLoading(true);
    try {
      const month = selectedDate.slice(0, 7);
      const data = await getRealtimeEmployeeMonthlySummary(row.employeeCode, month);
      setProfileData(data);
    } catch (err) {
      console.error('Failed to load employee monthly summary', err);
    } finally {
      setProfileLoading(false);
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString();
  };

  const realAttendances = (attendances || []).filter(
    (r) => typeof r.employeeCode === 'string' && r.employeeCode.trim().length > 0
  );
  const lastRealEvent = realAttendances.length > 0 ? realAttendances[0] : null;

  return (
    <div className="p-4 md:p-6 space-y-6 bg-background text-foreground min-h-screen">
      <PageHeader
        title="Realtime Attendance"
        description="Staff biometric check-in and check-out events on the local clinic network."
        icon={<Activity className="h-5 w-5" />}
        actions={
          <Badge variant={connected ? 'success' : 'destructive'} className="gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                connected ? 'bg-emerald-500' : 'bg-destructive-foreground'
              }`}
            />
            {connected ? 'Device link active' : 'Waiting for device/bridge'}
          </Badge>
        }
      />

      {/* Filters and actions */}
      <Card>
        <CardContent className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Label htmlFor="rt-date" className="text-xs font-medium">
                Date
              </Label>
              <Input
                id="rt-date"
                type="date"
                className="h-9 w-40"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="rt-dept" className="text-xs font-medium">
                Department
              </Label>
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger id="rt-dept" className="h-9 w-44">
                  <SelectValue placeholder="All Departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departmentOptions.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Select value={exportMonth} onValueChange={setExportMonth}>
              <SelectTrigger className="h-9 w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTH_NAMES.map((name, idx) => {
                  const val = `${exportYear}-${String(idx + 1).padStart(2, '0')}`;
                  return (
                    <SelectItem key={val} value={val}>
                      {name} {exportYear}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            <Button type="button" variant="outline" size="sm" onClick={handleExportMonth}>
              <Download className="h-4 w-4" />
              <span>Export by Month</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Today staff biometric summary */}
      <Card>
        <CardHeader className="border-b border-border bg-muted/30">
          <CardTitle className="flex items-center justify-between text-base">
            <span>Today Staff Biometric Summary</span>
            <span className="text-xs font-normal text-muted-foreground tabular-nums">
              {new Date(selectedDate).toLocaleDateString()}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {loadingSummary ? (
            <div className="py-8 text-center text-sm text-muted-foreground">Loading staff summary...</div>
          ) : filteredSummary.length === 0 ? (
            <EmptyState
              title="No biometric records"
              description="No registered staff or no biometric punches found for this date."
              className="py-8"
            />
          ) : (
            <div className="overflow-auto max-h-[420px] border border-border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Check-in</TableHead>
                    <TableHead>Check-out</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSummary.map((row) => (
                    <TableRow key={row.staffId}>
                      <TableCell>
                        <button
                          type="button"
                          className="text-primary hover:underline font-medium text-sm text-left"
                          onClick={() => handleOpenProfile(row)}
                        >
                          {row.name}
                        </button>
                      </TableCell>
                      <TableCell className="tabular-nums">{row.employeeCode || '-'}</TableCell>
                      <TableCell className="text-muted-foreground">{row.department || '-'}</TableCell>
                      <TableCell className="tabular-nums">{formatTime(row.checkIn)}</TableCell>
                      <TableCell className="tabular-nums">{formatTime(row.checkOut)}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            (row.status || '').toLowerCase() === 'present' ? 'success' : 'secondary'
                          }
                          className="capitalize"
                        >
                          {(row.status || 'absent').toString()}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Live board and snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 min-h-[320px]">
          <AttendanceLiveBoard attendances={realAttendances} onAcknowledge={acknowledgeAttendance} />
        </div>
        <div className="min-h-[220px]">
          <AttendanceMiniWidget attendances={realAttendances} lastEvent={lastRealEvent} />
        </div>
      </div>

      <p className="text-xs text-muted-foreground max-w-3xl">
        Note: Repeated finger scans within 30 minutes for the same staff and punch type update the previous record rather than creating duplicates.
      </p>

      {/* Employee biometric profile dialog */}
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Employee Profile</DialogTitle>
            <DialogDescription>
              Monthly biometric attendance overview with per-day check-in / check-out.
            </DialogDescription>
          </DialogHeader>
          {profileLoading || !profileData ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              {profileLoading ? 'Loading employee profile...' : 'No data available.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-2">
              <div className="md:col-span-1 space-y-4">
                <Card>
                  <CardContent className="p-4 space-y-1">
                    <div className="font-semibold text-base text-foreground">
                      {profileData.employee.name || 'Unknown'}
                    </div>
                    <div className="text-xs text-muted-foreground tabular-nums">
                      Code: {profileData.employee.employeeCode}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Department: {profileData.employee.department || '-'}
                    </div>
                    <div className="text-xs text-muted-foreground tabular-nums">
                      Joined: {formatDate(profileData.employee.joinDate)}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                    <div className="rounded-md bg-emerald-500/10 border border-emerald-500/20 py-2">
                      <div className="text-xs uppercase text-emerald-700 dark:text-emerald-400 font-semibold">
                        Present
                      </div>
                      <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                        {profileData.stats.present}
                      </div>
                    </div>
                    <div className="rounded-md bg-destructive/10 border border-destructive/20 py-2">
                      <div className="text-xs uppercase text-destructive font-semibold">
                        Absent
                      </div>
                      <div className="text-lg font-bold text-destructive">
                        {profileData.stats.absent}
                      </div>
                    </div>
                    <div className="rounded-md bg-amber-500/10 border border-amber-500/20 py-2">
                      <div className="text-xs uppercase text-amber-700 dark:text-amber-400 font-semibold">
                        Leave
                      </div>
                      <div className="text-lg font-bold text-amber-700 dark:text-amber-300">
                        {profileData.stats.leave}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="max-h-56 overflow-auto">
                  <CardHeader className="p-3 pb-1">
                    <CardTitle className="text-sm">Recent Biometric Activity</CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 pt-0 text-xs space-y-1.5 tabular-nums">
                    {profileData.recent.length === 0 ? (
                      <div className="text-muted-foreground">No recent punches.</div>
                    ) : (
                      profileData.recent.map((r, idx) => (
                        <div key={idx} className="flex justify-between text-foreground">
                          <span className="text-muted-foreground">{formatDate(r.timestamp)}</span>
                          <span>
                            {formatTime(r.timestamp || '')} &mdash; {(r.punchType || 'UNKNOWN').toString()}
                          </span>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-2 text-sm font-semibold text-foreground">
                  <span>
                    {new Date(profileData.month + '-01').toLocaleString(undefined, {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1 text-xs text-center mb-1 text-muted-foreground font-medium">
                  <div>Sun</div>
                  <div>Mon</div>
                  <div>Tue</div>
                  <div>Wed</div>
                  <div>Thu</div>
                  <div>Fri</div>
                  <div>Sat</div>
                </div>
                <div className="grid grid-cols-7 gap-1 text-xs">
                  {(() => {
                    const days = profileData.days;
                    if (!days.length) return null;
                    const firstDate = new Date(days[0].date + 'T00:00:00');
                    const startWeekday = firstDate.getDay();
                    const blanks = Array.from({ length: startWeekday });
                    const cells: JSX.Element[] = [];
                    blanks.forEach((_, idx) => {
                      cells.push(<div key={`blank-${idx}`} />);
                    });
                    days.forEach((d) => {
                      const dateObj = new Date(d.date + 'T00:00:00');
                      const dayNum = dateObj.getDate();
                      const status = (d.status || '').toLowerCase();
                      let bg = 'bg-muted/40 border border-border';
                      if (status === 'present') bg = 'bg-emerald-500/10 border border-emerald-500/30';
                      else if (status === 'absent') bg = 'bg-destructive/10 border border-destructive/30';
                      else if (status === 'leave') bg = 'bg-amber-500/10 border border-amber-500/30';
                      cells.push(
                        <div key={d.date} className={`rounded-md p-1.5 min-h-14 flex flex-col tabular-nums ${bg}`}>
                          <span className="text-xs font-semibold text-foreground mb-0.5">{dayNum}</span>
                          {d.checkIn && (
                            <span className="text-xs text-muted-foreground leading-tight">In: {formatTime(d.checkIn)}</span>
                          )}
                          {d.checkOut && (
                            <span className="text-xs text-muted-foreground leading-tight">Out: {formatTime(d.checkOut)}</span>
                          )}
                        </div>
                      );
                    });
                    return cells;
                  })()}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RealtimeAttendancePage;
