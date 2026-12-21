import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Clock, 
  Users,
  CheckCircle,
  XCircle,
  Coffee,
  Moon,
  Sun,
  RotateCcw,
  Plus,
  Search,
  Calendar,
  UserCheck,
  UserX,
  Timer
} from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import type { UIStaff } from '@/lab utils/staffService';
import { 
  getStaff as fetchStaff, 
  clockIn as apiClockIn, 
  clockOut as apiClockOut,
  addAttendance as apiAddAttendance,
  getDailyAttendance
} from '@/lab utils/staffService';

interface ImprovedStaffAttendanceProps {
  isUrdu: boolean;
}

type ShiftType = 'morning' | 'evening' | 'night' | 'rotating';

interface QuickAttendanceAction {
  staffId: string;
  action: 'clockIn' | 'clockOut' | 'markPresent' | 'markAbsent';
}

const ImprovedStaffAttendance: React.FC<ImprovedStaffAttendanceProps> = ({ isUrdu }) => {
  const [staff, setStaff] = useState<UIStaff[]>([]);
  const [dailyAttendance, setDailyAttendance] = useState<any[]>([]);
  const [selectedShift, setSelectedShift] = useState<ShiftType | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('quick-attendance');

  // Shift configurations
  const shiftConfig = {
    morning: { 
      label: 'Morning Shift', 
      icon: Sun, 
      time: '06:00 - 14:00',
      color: 'bg-yellow-100 text-yellow-800'
    },
    evening: { 
      label: 'Evening Shift', 
      icon: Coffee, 
      time: '14:00 - 22:00',
      color: 'bg-slate-100 text-slate-800'
    },
    night: { 
      label: 'Night Shift', 
      icon: Moon, 
      time: '22:00 - 06:00',
      color: 'bg-blue-100 text-blue-800'
    },
    rotating: { 
      label: 'Rotating Shift', 
      icon: RotateCcw, 
      time: 'Variable',
      color: 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
    }
  };

  // Load staff data
  useEffect(() => {
    loadStaffData();
    loadDailyAttendance();
  }, []);

  const loadStaffData = async () => {
    try {
      setLoading(true);
      const staffData = await fetchStaff();
      // Add default shift if not present
      const staffWithShifts = staffData.map(s => ({
        ...s,
        shift: s.shift || 'morning',
        shiftStartTime: s.shiftStartTime || '09:00',
        shiftEndTime: s.shiftEndTime || '17:00'
      }));
      setStaff(staffWithShifts);
    } catch (error) {
      console.error('Failed to load staff:', error);
      toast({ variant: 'destructive', title: 'Failed to load staff data' });
    } finally {
      setLoading(false);
    }
  };

  const loadDailyAttendance = async () => {
    try {
      const attendance = await getDailyAttendance();
      setDailyAttendance(attendance);
    } catch (error) {
      console.error('Failed to load attendance:', error);
    }
  };

  // Filter staff by shift and search
  const filteredStaff = staff.filter(s => {
    const matchesShift = selectedShift === 'all' || s.shift === selectedShift;
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         s.position.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesShift && matchesSearch && s.status === 'active';
  });

  // Group staff by shift
  const staffByShift = filteredStaff.reduce((acc, s) => {
    const shift = s.shift || 'morning';
    if (!acc[shift]) acc[shift] = [];
    acc[shift].push(s);
    return acc;
  }, {} as Record<ShiftType, UIStaff[]>);

  // Quick attendance actions
  const handleQuickAction = async (staffId: string, action: QuickAttendanceAction['action']) => {
    try {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];
      
      switch (action) {
        case 'clockIn':
          await apiClockIn(staffId);
          toast({ title: 'Clock in successful' });
          break;
        case 'clockOut':
          await apiClockOut(staffId);
          toast({ title: 'Clock out successful' });
          break;
        case 'markPresent':
          await apiAddAttendance({
            staffId,
            date: today,
            status: 'present',
            checkInTime: new Date().toISOString()
          });
          toast({ title: 'Marked as present' });
          break;
        case 'markAbsent':
          await apiAddAttendance({
            staffId,
            date: today,
            status: 'absent'
          });
          toast({ title: 'Marked as absent' });
          break;
      }
      
      await loadDailyAttendance();
    } catch (error) {
      console.error('Action failed:', error);
      toast({ variant: 'destructive', title: 'Action failed' });
    } finally {
      setLoading(false);
    }
  };

  // Get attendance status for staff member
  const getAttendanceStatus = (staffId: string) => {
    return dailyAttendance.find(a => a.staffId === staffId);
  };

  // Bulk actions
  const handleBulkAction = async (action: 'markAllPresent' | 'markAllAbsent', shift?: ShiftType) => {
    try {
      setLoading(true);
      const targetStaff = shift ? staffByShift[shift] : filteredStaff;
      const today = new Date().toISOString().split('T')[0];
      
      const promises = targetStaff.map(s => 
        apiAddAttendance({
          staffId: s._id,
          date: today,
          status: action === 'markAllPresent' ? 'present' : 'absent',
          checkInTime: action === 'markAllPresent' ? new Date().toISOString() : undefined
        })
      );
      
      await Promise.all(promises);
      toast({ title: `All staff marked as ${action === 'markAllPresent' ? 'present' : 'absent'}` });
      await loadDailyAttendance();
    } catch (error) {
      console.error('Bulk action failed:', error);
      toast({ variant: 'destructive', title: 'Bulk action failed' });
    } finally {
      setLoading(false);
    }
  };

  const StaffCard = ({ staff: s }: { staff: UIStaff }) => {
    const attendance = getAttendanceStatus(s._id);
    const ShiftIcon = shiftConfig[s.shift || 'morning'].icon;
    
    return (
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">{s.name}</h3>
                <p className="text-sm text-gray-500">{s.position}</p>
              </div>
            </div>
            <Badge className={shiftConfig[s.shift || 'morning'].color}>
              <ShiftIcon className="h-3 w-3 mr-1" />
              {s.shift}
            </Badge>
          </div>
          
          <div className="flex items-center justify-between mb-3">
            <div className="text-xs text-gray-500">
              <Clock className="h-3 w-3 inline mr-1" />
              {s.shiftStartTime} - {s.shiftEndTime}
            </div>
            {attendance && (
              <Badge variant={attendance.status === 'present' ? 'default' : 'destructive'}>
                {attendance.status}
              </Badge>
            )}
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            {!attendance ? (
              <>
                <Button 
                  size="sm" 
                  onClick={() => handleQuickAction(s._id, 'markPresent')}
                  className="bg-green-600 hover:bg-green-700"
                  disabled={loading}
                >
                  <UserCheck className="h-3 w-3 mr-1" />
                  Present
                </Button>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => handleQuickAction(s._id, 'markAbsent')}
                  disabled={loading}
                >
                  <UserX className="h-3 w-3 mr-1" />
                  Absent
                </Button>
              </>
            ) : attendance.status === 'present' && !attendance.checkOutTime ? (
              <Button 
                size="sm" 
                onClick={() => handleQuickAction(s._id, 'clockOut')}
                className="col-span-2 bg-red-600 hover:bg-red-700"
                disabled={loading}
              >
                <Timer className="h-3 w-3 mr-1" />
                Clock Out
              </Button>
            ) : (
              <div className="col-span-2 text-center text-sm text-gray-500">
                {attendance.checkInTime && (
                  <div>In: {new Date(attendance.checkInTime).toLocaleTimeString()}</div>
                )}
                {attendance.checkOutTime && (
                  <div>Out: {new Date(attendance.checkOutTime).toLocaleTimeString()}</div>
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
    const presentCount = staffList.filter(s => getAttendanceStatus(s._id)?.status === 'present').length;
    
    return (
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <ShiftIcon className="h-5 w-5" />
              <span>{config.label}</span>
              <Badge variant="outline">{config.time}</Badge>
            </CardTitle>
            <div className="flex items-center space-x-2">
              <Badge variant="outline">
                {presentCount}/{staffList.length} Present
              </Badge>
              <Button 
                size="sm" 
                onClick={() => handleBulkAction('markAllPresent', shift)}
                disabled={loading}
              >
                Mark All Present
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {staffList.map(s => (
              <StaffCard key={s._id} staff={s} />
            ))}
          </div>
          {staffList.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No staff assigned to this shift
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Staff Attendance</h1>
          <p className="text-gray-600 mt-1">Quick and easy attendance management</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={loadDailyAttendance} disabled={loading}>
            <Clock className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search staff by name or position..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedShift} onValueChange={(value) => setSelectedShift(value as ShiftType | 'all')}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by shift" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Shifts</SelectItem>
            <SelectItem value="morning">Morning Shift</SelectItem>
            <SelectItem value="evening">Evening Shift</SelectItem>
            <SelectItem value="night">Night Shift</SelectItem>
            <SelectItem value="rotating">Rotating Shift</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="quick-attendance">Quick Attendance</TabsTrigger>
          <TabsTrigger value="shift-view">Shift View</TabsTrigger>
          <TabsTrigger value="summary">Daily Summary</TabsTrigger>
        </TabsList>

        <TabsContent value="quick-attendance" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStaff.map(s => (
              <StaffCard key={s._id} staff={s} />
            ))}
          </div>
          {filteredStaff.length === 0 && (
            <Card>
              <CardContent className="text-center py-8">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No staff found</h3>
                <p className="text-gray-500">Try adjusting your search or shift filter</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="shift-view" className="space-y-6">
          {Object.entries(staffByShift).map(([shift, staffList]) => (
            <ShiftSection key={shift} shift={shift as ShiftType} staffList={staffList} />
          ))}
          {Object.keys(staffByShift).length === 0 && (
            <Card>
              <CardContent className="text-center py-8">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No shifts found</h3>
                <p className="text-gray-500">No staff match the current filters</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="summary" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {Object.entries(shiftConfig).map(([shift, config]) => {
              const shiftStaff = staff.filter(s => s.shift === shift);
              const presentCount = shiftStaff.filter(s => 
                getAttendanceStatus(s._id)?.status === 'present'
              ).length;
              const ShiftIcon = config.icon;
              
              return (
                <Card key={shift}>
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${config.color}`}>
                        <ShiftIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-medium">{config.label}</h3>
                        <p className="text-2xl font-bold">{presentCount}/{shiftStaff.length}</p>
                        <p className="text-xs text-gray-500">{config.time}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Today's Attendance Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {dailyAttendance.map(attendance => {
                  const staffMember = staff.find(s => s._id === attendance.staffId);
                  return (
                    <div key={attendance.staffId} className="flex items-center justify-between p-2 border rounded">
                      <div className="flex items-center space-x-3">
                        <Badge className={shiftConfig[staffMember?.shift || 'morning'].color}>
                          {staffMember?.shift}
                        </Badge>
                        <span className="font-medium">{staffMember?.name}</span>
                        <span className="text-sm text-gray-500">{staffMember?.position}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={attendance.status === 'present' ? 'default' : 'destructive'}>
                          {attendance.status}
                        </Badge>
                        {attendance.checkInTime && (
                          <span className="text-sm text-gray-500">
                            {new Date(attendance.checkInTime).toLocaleTimeString()}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ImprovedStaffAttendance;
