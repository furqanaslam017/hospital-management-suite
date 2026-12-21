import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import {
  Users,
  Coffee,
  Moon,
  Sun,
  RotateCcw,
  Search,
  UserCheck,
  UserX,
  Timer,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import type { UIStaff } from '@/lab utils/staffService';
import {
  getStaff as fetchStaff,
  clockIn as apiClockIn,
  clockOut as apiClockOut,
  addAttendance as apiAddAttendance,
  getDailyAttendance,
  addStaff as apiAddStaff,
  updateStaff as apiUpdateStaff,
} from '@/lab utils/staffService';
import StaffForm from './StaffForm';

interface EasyStaffAttendanceProps {
  isUrdu: boolean;
}

type ShiftType = 'morning' | 'evening' | 'night' | 'rotating';

const EasyStaffAttendance: React.FC<EasyStaffAttendanceProps> = ({ isUrdu }) => {
  const [staff, setStaff] = useState<UIStaff[]>([]);
  const [dailyAttendance, setDailyAttendance] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [editingStaff, setEditingStaff] = useState<UIStaff | null>(null);

  const shiftConfig: Record<
    ShiftType,
    { label: string; icon: React.ComponentType<any>; time: string; tint: string }
  > = {
    morning: {
      label: 'Morning',
      icon: Sun,
      time: '06:00-14:00',
      tint: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    },
    evening: {
      label: 'Evening',
      icon: Coffee,
      time: '14:00-22:00',
      tint: 'border-border bg-muted text-foreground',
    },
    night: {
      label: 'Night',
      icon: Moon,
      time: '22:00-06:00',
      tint: 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300',
    },
    rotating: {
      label: 'Rotating',
      icon: RotateCcw,
      time: 'Variable',
      tint: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    },
  };

  const t = (en: string, ur: string) => (isUrdu ? ur : en);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [staffData, attendanceData] = await Promise.all([
        fetchStaff(),
        getDailyAttendance(),
      ]);

      const staffWithShifts = staffData.map((s) => ({
        ...s,
        shift: s.shift || 'morning',
        shiftStartTime: s.shiftStartTime || '09:00',
        shiftEndTime: s.shiftEndTime || '17:00',
      }));

      setStaff(staffWithShifts);
      setDailyAttendance(attendanceData);
    } catch (error) {
      console.error('Failed to load data:', error);
      toast({ variant: 'destructive', title: 'Failed to load data' });
    } finally {
      setLoading(false);
    }
  };

  const filteredStaff = staff.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.position.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch && s.status === 'active';
  });

  const staffByShift = filteredStaff.reduce((acc, s) => {
    const shift = (s.shift || 'morning') as ShiftType;
    if (!acc[shift]) acc[shift] = [];
    acc[shift].push(s);
    return acc;
  }, {} as Record<ShiftType, UIStaff[]>);

  const handleQuickAction = async (staffId: string, action: 'present' | 'absent' | 'clockOut') => {
    try {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];

      if (action === 'clockOut') {
        await apiClockOut(staffId);
        toast({ title: 'Clocked out successfully' });
      } else {
        if (action === 'present') {
          await apiClockIn(staffId).catch(async () =>
            apiAddAttendance({
              staffId,
              date: today,
              status: 'present',
              checkInTime: new Date().toISOString(),
            })
          );
        } else {
          await apiAddAttendance({
            staffId,
            date: today,
            status: action,
            checkInTime: undefined,
          });
        }
        toast({ title: `Marked as ${action}` });
      }

      await loadData();
    } catch (error) {
      console.error('Action failed:', error);
      toast({ variant: 'destructive', title: 'Action failed' });
    } finally {
      setLoading(false);
    }
  };

  const getAttendanceStatus = (staffId: string) => {
    return dailyAttendance.find((a) => a.staffId === staffId);
  };

  const handleSaveStaff = async (staffData: Partial<UIStaff>) => {
    try {
      if (editingStaff) {
        await apiUpdateStaff(editingStaff._id, staffData);
        toast({ title: 'Staff updated successfully' });
      } else {
        await apiAddStaff(staffData);
        toast({ title: 'Staff added successfully' });
      }
      await loadData();
      setShowStaffForm(false);
      setEditingStaff(null);
    } catch (error) {
      console.error('Save failed:', error);
      toast({ variant: 'destructive', title: 'Save failed' });
    }
  };

  const StaffCard = ({ staff: s }: { staff: UIStaff }) => {
    const attendance = getAttendanceStatus(s._id);
    const shiftKey = (s.shift || 'morning') as ShiftType;
    const config = shiftConfig[shiftKey] || shiftConfig.morning;
    const ShiftIcon = config.icon;
    const isPresent = attendance?.status === 'present';
    const hasCheckedOut = attendance?.checkOutTime;

    return (
      <Card className="transition-colors hover:border-primary/40">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div className="flex items-center space-x-3 min-w-0">
              <div className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${config.tint}`}>
                <Users className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-foreground truncate">{s.name}</h3>
                <p className="text-sm text-muted-foreground truncate">{s.position}</p>
                <div className="flex items-center text-xs text-muted-foreground mt-1 tabular-nums">
                  <ShiftIcon className="h-3 w-3 mr-1" />
                  {config.time}
                </div>
              </div>
            </div>
            {attendance && (
              <Badge
                variant={isPresent ? 'success' : 'destructive'}
                className="text-xs capitalize shrink-0"
              >
                {attendance.status}
              </Badge>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-border">
            {!attendance ? (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  onClick={() => handleQuickAction(s._id, 'present')}
                  disabled={loading}
                >
                  <UserCheck className="h-4 w-4 mr-1" />
                  {t('Present', 'حاضر')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleQuickAction(s._id, 'absent')}
                  disabled={loading}
                  className="border-destructive/40 text-destructive hover:bg-destructive/10"
                >
                  <UserX className="h-4 w-4 mr-1" />
                  {t('Absent', 'غائب')}
                </Button>
              </div>
            ) : isPresent && !hasCheckedOut ? (
              <Button
                size="sm"
                variant="destructive"
                onClick={() => handleQuickAction(s._id, 'clockOut')}
                className="w-full"
                disabled={loading}
              >
                <Timer className="h-4 w-4 mr-1" />
                {t('Clock Out', 'چھٹی')}
              </Button>
            ) : (
              <div className="text-center text-xs text-muted-foreground py-1.5 tabular-nums space-y-0.5">
                {attendance.checkInTime && (
                  <div>
                    {t('In:', 'آمد:')} {new Date(attendance.checkInTime).toLocaleTimeString()}
                  </div>
                )}
                {attendance.checkOutTime && (
                  <div>
                    {t('Out:', 'رخصت:')} {new Date(attendance.checkOutTime).toLocaleTimeString()}
                  </div>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  const ShiftSection = ({ shift, staffList }: { shift: ShiftType; staffList: UIStaff[] }) => {
    const config = shiftConfig[shift];
    const ShiftIcon = config.icon;
    const presentCount = staffList.filter(
      (s) => getAttendanceStatus(s._id)?.status === 'present'
    ).length;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-lg border ${config.tint}`}>
              <ShiftIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {config.label} {t('Shift', 'شفٹ')}
              </h2>
              <p className="text-xs text-muted-foreground tabular-nums">{config.time}</p>
            </div>
          </div>
          <Badge variant="outline" className="text-sm tabular-nums">
            {presentCount}/{staffList.length} {t('Present', 'حاضر')}
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {staffList.map((s) => (
            <StaffCard key={s._id} staff={s} />
          ))}
        </div>

        {staffList.length === 0 && (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title={t('No staff in this shift', 'اس شفٹ میں کوئی عملہ نہیں')}
          />
        )}
      </div>
    );
  };

  return (
    <div className="p-6 space-y-6 bg-background text-foreground min-h-screen">
      <PageHeader
        title={t('Staff Attendance', 'عملے کی حاضری')}
        description={t('Quick and easy attendance management', 'آسان حاضری کا نظام')}
        icon={<Users className="h-5 w-5" />}
        actions={
          <>
            <Button variant="outline" onClick={loadData} disabled={loading}>
              <RefreshCw className="h-4 w-4 mr-2" />
              {t('Refresh', 'تازہ کریں')}
            </Button>
            <Button onClick={() => setShowStaffForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              {t('Add Staff', 'عملہ شامل کریں')}
            </Button>
          </>
        }
      />

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder={t('Search staff...', 'عملہ تلاش کریں...')}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="space-y-8">
        {Object.entries(staffByShift).map(([shift, staffList]) => (
          <ShiftSection key={shift} shift={shift as ShiftType} staffList={staffList} />
        ))}

        {Object.keys(staffByShift).length === 0 && !loading && (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title={t('No staff found', 'کوئی عملہ نہیں ملا')}
            description={t('Add staff members to get started', 'شروع کرنے کے لیے عملہ شامل کریں')}
            action={
              <Button onClick={() => setShowStaffForm(true)}>
                <Plus className="h-4 w-4 mr-2" />
                {t('Add First Staff Member', 'پہلا عملہ شامل کریں')}
              </Button>
            }
          />
        )}
      </div>

      {showStaffForm && (
        <StaffForm
          isUrdu={isUrdu}
          onClose={() => {
            setShowStaffForm(false);
            setEditingStaff(null);
          }}
          onSave={handleSaveStaff}
          staff={editingStaff}
        />
      )}
    </div>
  );
};

export default EasyStaffAttendance;
