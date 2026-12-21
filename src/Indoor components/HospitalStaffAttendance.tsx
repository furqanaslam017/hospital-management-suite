import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import {
  Clock,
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
  Stethoscope,
  Building2,
  Heart,
  Activity,
} from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import type { HospitalStaff } from '@/Indoor utils/hospitalStaffService';
import {
  getHospitalStaff,
  hospitalClockIn,
  hospitalClockOut,
  addHospitalAttendance,
  getHospitalDailyAttendance,
  addHospitalStaff,
  updateHospitalStaff,
  getHospitalDepartments,
} from '@/Indoor utils/hospitalStaffService';
import HospitalStaffForm from './HospitalStaffForm';

interface HospitalStaffAttendanceProps {
  isUrdu: boolean;
}

type ShiftType = 'morning' | 'evening' | 'night' | 'rotating';

const HospitalStaffAttendance: React.FC<HospitalStaffAttendanceProps> = ({ isUrdu }) => {
  const [staff, setStaff] = useState<HospitalStaff[]>([]);
  const [dailyAttendance, setDailyAttendance] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [selectedShift, setSelectedShift] = useState<ShiftType | 'all'>('all');
  const [loading, setLoading] = useState(false);
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [editingStaff, setEditingStaff] = useState<HospitalStaff | null>(null);

  const shiftConfig: Record<
    ShiftType,
    { label: string; icon: React.ComponentType<any>; time: string; tint: string }
  > = {
    morning: {
      label: 'Morning',
      icon: Sun,
      time: '08:00-16:00',
      tint: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    },
    evening: {
      label: 'Evening',
      icon: Coffee,
      time: '16:00-00:00',
      tint: 'border-border bg-muted text-foreground',
    },
    night: {
      label: 'Night',
      icon: Moon,
      time: '00:00-08:00',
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
        getHospitalStaff(),
        getHospitalDailyAttendance(),
      ]);

      const staffWithShifts = staffData.map((s) => ({
        ...s,
        shift: s.shift || 'morning',
        shiftStartTime: s.shiftStartTime || '08:00',
        shiftEndTime: s.shiftEndTime || '16:00',
      }));

      setStaff(staffWithShifts);
      setDailyAttendance(attendanceData);
    } catch (error) {
      console.error('Failed to load data:', error);
      toast({ variant: 'destructive', title: 'Failed to load hospital data' });
    } finally {
      setLoading(false);
    }
  };

  const filteredStaff = staff.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment =
      selectedDepartment === 'all' || s.department === selectedDepartment;
    const matchesShift = selectedShift === 'all' || s.shift === selectedShift;
    return matchesSearch && matchesDepartment && matchesShift && s.status === 'active';
  });

  const staffByShift = filteredStaff.reduce((acc, s) => {
    const shift = (s.shift || 'morning') as ShiftType;
    if (!acc[shift]) acc[shift] = {};
    if (!acc[shift][s.department]) acc[shift][s.department] = [];
    acc[shift][s.department].push(s);
    return acc;
  }, {} as Record<ShiftType, Record<string, HospitalStaff[]>>);

  const handleQuickAction = async (
    staffId: string,
    action: 'present' | 'absent' | 'sick' | 'clockOut'
  ) => {
    try {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];

      if (action === 'clockOut') {
        await hospitalClockOut(staffId);
        toast({ title: 'Clocked out successfully' });
      } else {
        if (action === 'present') {
          await hospitalClockIn(staffId).catch(async () =>
            addHospitalAttendance({
              staffId,
              date: today,
              status: 'present',
              checkInTime: new Date().toISOString(),
            })
          );
        } else {
          await addHospitalAttendance({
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

  const handleSaveStaff = async (staffData: Partial<HospitalStaff>) => {
    try {
      if (editingStaff) {
        await updateHospitalStaff(editingStaff._id, staffData);
        toast({ title: 'Hospital staff updated successfully' });
      } else {
        await addHospitalStaff(staffData);
        toast({ title: 'Hospital staff added successfully' });
      }
      await loadData();
      setShowStaffForm(false);
      setEditingStaff(null);
    } catch (error) {
      console.error('Save failed:', error);
      toast({ variant: 'destructive', title: 'Save failed' });
    }
  };

  const StaffCard = ({ staff: s }: { staff: HospitalStaff }) => {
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
                <Stethoscope className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-foreground truncate">{s.name}</h3>
                <p className="text-sm text-muted-foreground truncate">{s.position}</p>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <Badge variant="outline" className="text-xs font-normal">
                    <Building2 className="h-3 w-3 mr-1" />
                    {s.department}
                  </Badge>
                  <span className="flex items-center text-xs text-muted-foreground tabular-nums">
                    <ShiftIcon className="h-3 w-3 mr-1" />
                    {config.time}
                  </span>
                </div>
              </div>
            </div>
            {attendance && (
              <Badge
                variant={
                  isPresent
                    ? 'success'
                    : attendance.status === 'sick'
                      ? 'warning'
                      : 'destructive'
                }
                className="text-xs capitalize shrink-0"
              >
                {attendance.status}
              </Badge>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-border">
            {!attendance ? (
              <div className="grid grid-cols-3 gap-1.5">
                <Button
                  size="sm"
                  onClick={() => handleQuickAction(s._id, 'present')}
                  className="text-xs px-2"
                  disabled={loading}
                >
                  <UserCheck className="h-3 w-3 mr-1" />
                  {t('Present', 'حاضر')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleQuickAction(s._id, 'absent')}
                  disabled={loading}
                  className="border-destructive/40 text-destructive hover:bg-destructive/10 text-xs px-2"
                >
                  <UserX className="h-3 w-3 mr-1" />
                  {t('Absent', 'غائب')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleQuickAction(s._id, 'sick')}
                  disabled={loading}
                  className="text-xs px-2"
                >
                  <Heart className="h-3 w-3 mr-1" />
                  {t('Sick', 'بیمار')}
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
              <div className="text-center text-xs text-muted-foreground py-1.5 tabular-nums space-y-1">
                {attendance.checkInTime && (
                  <div className="flex items-center justify-center gap-1">
                    <Activity className="h-3 w-3" />
                    <span>
                      {t('In:', 'آمد:')} {new Date(attendance.checkInTime).toLocaleTimeString()}
                    </span>
                  </div>
                )}
                {attendance.checkOutTime && (
                  <div className="flex items-center justify-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>
                      {t('Out:', 'رخصت:')} {new Date(attendance.checkOutTime).toLocaleTimeString()}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  const ShiftSection = ({
    shift,
    departmentStaff,
  }: {
    shift: ShiftType;
    departmentStaff: Record<string, HospitalStaff[]>;
  }) => {
    const config = shiftConfig[shift];
    const ShiftIcon = config.icon;
    const totalStaff = Object.values(departmentStaff).flat().length;
    const presentCount = Object.values(departmentStaff)
      .flat()
      .filter((s) => getAttendanceStatus(s._id)?.status === 'present').length;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className={`p-2.5 rounded-lg border ${config.tint}`}>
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
            {presentCount}/{totalStaff} {t('Present', 'حاضر')}
          </Badge>
        </div>

        {Object.entries(departmentStaff).map(([department, staffList]) => (
          <div key={department} className="space-y-3">
            <div className="flex items-center space-x-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-medium text-foreground">{department}</h3>
              <Badge variant="outline" className="text-xs tabular-nums">
                {staffList.filter((s) => getAttendanceStatus(s._id)?.status === 'present').length}/
                {staffList.length}
              </Badge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {staffList.map((s) => (
                <StaffCard key={s._id} staff={s} />
              ))}
            </div>
          </div>
        ))}

        {totalStaff === 0 && (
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
        title={t('Hospital Staff Attendance', 'ہسپتال کے عملے کی حاضری')}
        description={t(
          'Manage hospital staff attendance by shifts and departments',
          'شفٹ اور شعبوں کے ذریعے ہسپتال کے عملے کی حاضری کا انتظام'
        )}
        icon={<Stethoscope className="h-5 w-5" />}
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

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder={t(
              'Search staff, position, or department...',
              'عملہ، عہدہ، یا شعبہ تلاش کریں...'
            )}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder={t('All Departments', 'تمام شعبے')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('All Departments', 'تمام شعبے')}</SelectItem>
            {getHospitalDepartments().map((dept) => (
              <SelectItem key={dept} value={dept}>
                {dept}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={selectedShift}
          onValueChange={(value) => setSelectedShift(value as ShiftType | 'all')}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder={t('All Shifts', 'تمام شفٹس')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('All Shifts', 'تمام شفٹس')}</SelectItem>
            <SelectItem value="morning">{t('Morning Shift', 'صبح کی شفٹ')}</SelectItem>
            <SelectItem value="evening">{t('Evening Shift', 'شام کی شفٹ')}</SelectItem>
            <SelectItem value="night">{t('Night Shift', 'رات کی شفٹ')}</SelectItem>
            <SelectItem value="rotating">{t('Rotating Shift', 'گردشی شفٹ')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-8">
        {Object.entries(staffByShift).map(([shift, departmentStaff]) => (
          <ShiftSection
            key={shift}
            shift={shift as ShiftType}
            departmentStaff={departmentStaff}
          />
        ))}

        {Object.keys(staffByShift).length === 0 && !loading && (
          <EmptyState
            icon={<Stethoscope className="h-6 w-6" />}
            title={t('No hospital staff found', 'کوئی ہسپتال کا عملہ نہیں ملا')}
            description={t(
              'Add hospital staff members to get started',
              'شروع کرنے کے لیے ہسپتال کا عملہ شامل کریں'
            )}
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
        <HospitalStaffForm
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

export default HospitalStaffAttendance;
