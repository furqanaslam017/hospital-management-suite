import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/shared/PageHeader';
import { toast } from '@/components/ui/use-toast';
import { Sun, Coffee, Moon, Clock, DollarSign, Settings as SettingsIcon } from 'lucide-react';
import { getAttendanceSettings, saveAttendanceSettings } from '@/utils/staffService';

const StaffSettingsPage: React.FC = () => {
  const [attendanceSettings, setAttendanceSettings] = useState(() => {
    const saved = localStorage.getItem('pharmacy_attendance_settings');
    return saved
      ? JSON.parse(saved)
      : {
          leaveDeduction: 0,
          lateDeduction: 0,
          earlyOutDeduction: 0,
          clockInTime: '09:00',
          clockOutTime: '18:00',
          morningShiftStart: '09:00',
          morningShiftEnd: '17:00',
          eveningShiftStart: '17:00',
          eveningShiftEnd: '01:00',
          nightShiftStart: '01:00',
          nightShiftEnd: '09:00',
          shiftChangeBuffer: 15,
          overtimeThreshold: 8,
          shiftDifferential: 0,
        };
  });

  useEffect(() => {
    getAttendanceSettings()
      .then((s) => {
        if (s && s.value) {
          setAttendanceSettings((prev: any) => ({
            leaveDeduction: s.value.leaveDeduction ?? prev.leaveDeduction ?? 0,
            lateDeduction: s.value.lateDeduction ?? prev.lateDeduction ?? 0,
            earlyOutDeduction: s.value.earlyOutDeduction ?? prev.earlyOutDeduction ?? 0,
            clockInTime: s.value.clockInTime ?? prev.clockInTime ?? '09:00',
            clockOutTime: s.value.clockOutTime ?? prev.clockOutTime ?? '18:00',
            morningShiftStart: s.value.morningShiftStart ?? prev.morningShiftStart ?? '09:00',
            morningShiftEnd: s.value.morningShiftEnd ?? prev.morningShiftEnd ?? '17:00',
            eveningShiftStart: s.value.eveningShiftStart ?? prev.eveningShiftStart ?? '17:00',
            eveningShiftEnd: s.value.eveningShiftEnd ?? prev.eveningShiftEnd ?? '01:00',
            nightShiftStart: s.value.nightShiftStart ?? prev.nightShiftStart ?? '01:00',
            nightShiftEnd: s.value.nightShiftEnd ?? prev.nightShiftEnd ?? '09:00',
            shiftChangeBuffer: s.value.shiftChangeBuffer ?? prev.shiftChangeBuffer ?? 15,
            overtimeThreshold: s.value.overtimeThreshold ?? prev.overtimeThreshold ?? 8,
            shiftDifferential: s.value.shiftDifferential ?? prev.shiftDifferential ?? 0,
          }));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    localStorage.setItem('pharmacy_attendance_settings', JSON.stringify(attendanceSettings));
  }, [attendanceSettings]);

  return (
    <div className="p-4 md:p-6 space-y-6 bg-background text-foreground">
      <PageHeader
        title="Staff &amp; Attendance Settings"
        description="Configure attendance deductions, official clock hours, and shift policies."
        icon={<SettingsIcon className="h-5 w-5" />}
      />

      <Card>
        <CardHeader>
          <CardTitle>Deductions &amp; Clock Times</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Leave Deduction (Rs)</Label>
                <Input
                  type="number"
                  value={attendanceSettings.leaveDeduction || 0}
                  onChange={(e) =>
                    setAttendanceSettings({
                      ...attendanceSettings,
                      leaveDeduction: parseInt(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Late Deduction (Rs)</Label>
                <Input
                  type="number"
                  value={attendanceSettings.lateDeduction || 0}
                  onChange={(e) =>
                    setAttendanceSettings({
                      ...attendanceSettings,
                      lateDeduction: parseInt(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Early Out Deduction (Rs)</Label>
                <Input
                  type="number"
                  value={attendanceSettings.earlyOutDeduction || 0}
                  onChange={(e) =>
                    setAttendanceSettings({
                      ...attendanceSettings,
                      earlyOutDeduction: parseInt(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Official Clock-in Time</Label>
                <Input
                  type="time"
                  value={attendanceSettings.clockInTime || '09:00'}
                  onChange={(e) =>
                    setAttendanceSettings({ ...attendanceSettings, clockInTime: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Official Clock-out Time</Label>
                <Input
                  type="time"
                  value={attendanceSettings.clockOutTime || '18:00'}
                  onChange={(e) =>
                    setAttendanceSettings({ ...attendanceSettings, clockOutTime: e.target.value })
                  }
                />
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Shift Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <span>Shift Settings</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-6">
            <div>
              <h3 className="text-base font-medium mb-4 flex items-center gap-2 text-foreground">
                <Sun className="h-4 w-4 text-primary" />
                <span>Default Shift Times</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Morning Shift */}
                <div className="space-y-3 p-4 border border-border rounded-lg bg-muted/30">
                  <div className="flex items-center gap-2">
                    <Sun className="h-4 w-4 text-primary" />
                    <Label className="font-semibold">Morning Shift</Label>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Start Time</Label>
                    <Input
                      type="time"
                      value={attendanceSettings.morningShiftStart || '09:00'}
                      onChange={(e) =>
                        setAttendanceSettings({ ...attendanceSettings, morningShiftStart: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">End Time</Label>
                    <Input
                      type="time"
                      value={attendanceSettings.morningShiftEnd || '17:00'}
                      onChange={(e) =>
                        setAttendanceSettings({ ...attendanceSettings, morningShiftEnd: e.target.value })
                      }
                    />
                  </div>
                </div>

                {/* Evening Shift */}
                <div className="space-y-3 p-4 border border-border rounded-lg bg-muted/30">
                  <div className="flex items-center gap-2">
                    <Coffee className="h-4 w-4 text-primary" />
                    <Label className="font-semibold">Evening Shift</Label>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Start Time</Label>
                    <Input
                      type="time"
                      value={attendanceSettings.eveningShiftStart || '17:00'}
                      onChange={(e) =>
                        setAttendanceSettings({ ...attendanceSettings, eveningShiftStart: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">End Time</Label>
                    <Input
                      type="time"
                      value={attendanceSettings.eveningShiftEnd || '01:00'}
                      onChange={(e) =>
                        setAttendanceSettings({ ...attendanceSettings, eveningShiftEnd: e.target.value })
                      }
                    />
                  </div>
                </div>

                {/* Night Shift */}
                <div className="space-y-3 p-4 border border-border rounded-lg bg-muted/30">
                  <div className="flex items-center gap-2">
                    <Moon className="h-4 w-4 text-primary" />
                    <Label className="font-semibold">Night Shift</Label>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Start Time</Label>
                    <Input
                      type="time"
                      value={attendanceSettings.nightShiftStart || '01:00'}
                      onChange={(e) =>
                        setAttendanceSettings({ ...attendanceSettings, nightShiftStart: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">End Time</Label>
                    <Input
                      type="time"
                      value={attendanceSettings.nightShiftEnd || '09:00'}
                      onChange={(e) =>
                        setAttendanceSettings({ ...attendanceSettings, nightShiftEnd: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-base font-medium mb-4 flex items-center gap-2 text-foreground">
                <DollarSign className="h-4 w-4 text-primary" />
                <span>Shift Policies</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label>Shift Change Buffer (minutes)</Label>
                  <Input
                    type="number"
                    value={attendanceSettings.shiftChangeBuffer || 15}
                    onChange={(e) =>
                      setAttendanceSettings({
                        ...attendanceSettings,
                        shiftChangeBuffer: parseInt(e.target.value) || 15,
                      })
                    }
                    placeholder="15"
                  />
                  <p className="text-xs text-muted-foreground">Grace period for shift transitions</p>
                </div>
                <div className="space-y-1.5">
                  <Label>Overtime Threshold (hours)</Label>
                  <Input
                    type="number"
                    value={attendanceSettings.overtimeThreshold || 8}
                    onChange={(e) =>
                      setAttendanceSettings({
                        ...attendanceSettings,
                        overtimeThreshold: parseInt(e.target.value) || 8,
                      })
                    }
                    placeholder="8"
                  />
                  <p className="text-xs text-muted-foreground">Hours before overtime applies</p>
                </div>
                <div className="space-y-1.5">
                  <Label>Night Shift Differential (%)</Label>
                  <Input
                    type="number"
                    value={attendanceSettings.shiftDifferential || 0}
                    onChange={(e) =>
                      setAttendanceSettings({
                        ...attendanceSettings,
                        shiftDifferential: parseInt(e.target.value) || 0,
                      })
                    }
                    placeholder="0"
                  />
                  <p className="text-xs text-muted-foreground">Extra pay for night shifts</p>
                </div>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          type="button"
          onClick={async () => {
            try {
              await saveAttendanceSettings(attendanceSettings);
              toast({ title: 'All settings saved successfully' });
            } catch (err: any) {
              toast({
                variant: 'destructive',
                title: 'Failed to save',
                description: err.message || 'Server error',
              });
            }
          }}
          className="px-8"
        >
          Save All Settings
        </Button>
      </div>
    </div>
  );
};

export default StaffSettingsPage;
