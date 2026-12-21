import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Plus, Edit, Trash2, Eye, User, RefreshCw } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import ConfirmStaffDeleteDialog from '@/components/staff attendance/ConfirmStaffDeleteDialog';
import StaffForm from '@/components/staff attendance/StaffForm';
import StaffReport from '@/components/staff attendance/StaffReport';
import {
  getStaff as fetchStaff,
  updateStaff as apiUpdateStaff,
  addStaff as apiAddStaff,
  deleteStaff as apiDeleteStaff,
  clockIn as apiClockIn,
  clockOut as apiClockOut,
  getUnmappedDeviceUsers,
  mapDeviceUserToEmployee,
  getRealtimeDailyStaffSummary,
  RealtimeDailyStaffSummary,
} from '@/utils/staffService';
import { useDepartments } from '@/hooks/useApi';

const t = {
  title: 'Staff & Attendance',
  staffManagement: 'Staff Management',
  searchPlaceholder: 'Search staff...',
  addStaff: 'Add Staff',
  active: 'Active',
  inactive: 'Inactive',
  phone: 'Phone',
  email: 'Email',
  salary: 'Salary',
  joinDate: 'Join Date',
};

function formatTime(iso?: string) {
  if (!iso) return '--:--';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const StaffManagementPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [staff, setStaff] = useState<any[]>([]);
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [showStaffReport, setShowStaffReport] = useState(false);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [loadingButton, setLoadingButton] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState<any>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [syncDialogOpen, setSyncDialogOpen] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [deviceUsers, setDeviceUsers] = useState<any[]>([]);
  const [deviceSearch, setDeviceSearch] = useState('');
  const [mappingDeviceUser, setMappingDeviceUser] = useState<any | null>(null);
  const [mappingForm, setMappingForm] = useState<{ employeeCode: string; name: string; department: string }>({
    employeeCode: '',
    name: '',
    department: '',
  });
  const [mappingSaving, setMappingSaving] = useState(false);
  const [todayRealtime, setTodayRealtime] = useState<RealtimeDailyStaffSummary[]>([]);

  const { data: departmentsData } = useDepartments();

  useEffect(() => {
    fetchStaff().then(setStaff).catch(console.error);
  }, []);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    getRealtimeDailyStaffSummary(today)
      .then(setTodayRealtime)
      .catch((err) => console.error('Failed to load realtime daily summary for StaffManagement', err));
  }, []);

  const filteredStaff = useMemo(() =>
    staff.filter((m:any) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        (m.name || '').toLowerCase().includes(term) ||
        (m.position || '').toLowerCase().includes(term);
      if (!matchesSearch) return false;
      if (departmentFilter === 'all') return true;
      const dept = (m.department || m.departmentName || '').toString().toLowerCase();
      return dept === departmentFilter.toLowerCase();
    })
  , [staff, searchTerm, departmentFilter]);

  const departments = useMemo(() => {
    const list = Array.isArray(departmentsData) ? departmentsData : [];
    return list
      .map((d: any) => (typeof d === 'string' ? d : d.name || d.department || d.label || ''))
      .filter((x: string) => !!x);
  }, [departmentsData]);

  const filteredDeviceUsers = useMemo(() => {
    if (!deviceSearch) return deviceUsers;
    const term = deviceSearch.toLowerCase();
    return deviceUsers.filter((du: any) => {
      const haystack = [du.deviceUserId, du.biometricId, du.deviceId]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [deviceUsers, deviceSearch]);

  const handleEditStaff = (member: any) => { setEditingStaff(member); setShowStaffForm(true); };

  const handleSaveStaff = async (formData: any) => {
    try {
      const payload: any = {
        name: formData.name?.trim(),
        position: formData.position,
        phone: formData.phone?.trim() || undefined,
        email: formData.email?.trim() || undefined,
        address: formData.address?.trim() || undefined,
        status: formData.status || 'active',
      };
      if (formData.salary) payload.salary = Number(formData.salary);
      if (formData.joinDate) payload.joinDate = new Date(formData.joinDate);
      if (editingStaff && editingStaff._id) await apiUpdateStaff(editingStaff._id, payload);
      else await apiAddStaff(payload);
      const refreshed = await fetchStaff();
      setStaff(refreshed);
    } catch (err) {
      console.error('Failed to save staff:', err);
    }
  };

  const handleRequestDeleteStaff = (member: any) => { setStaffToDelete(member); setDeleteDialogOpen(true); };

  const handleConfirmDelete = async () => {
    if (!staffToDelete) return;
    try {
      if (staffToDelete._id) await apiDeleteStaff(staffToDelete._id);
      setStaff((prev:any[]) => prev.filter(s => (s._id || s.id) !== (staffToDelete._id || staffToDelete.id)));
      toast({ title: 'Staff deleted' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Failed to delete staff' });
    } finally {
      setDeleteDialogOpen(false);
      setStaffToDelete(null);
    }
  };

  const handleViewProfile = (member: any) => {
    const attendance = member.attendance || [];
    const totalLeaves = attendance.filter((a:any)=> (a.status||'').toLowerCase()==='leave').length;
    const totalDeductions = member.totalDeductions ?? 0;
    const salary = member.salary ?? member.baseSalary ?? 0;
    const status = (member.status || 'inactive').toLowerCase();
    setSelectedEmployee({ ...member, attendance, totalLeaves, totalDeductions, salary, status });
    setShowProfile(true);
  };

  const handleSyncDevice = async () => {
    setSyncDialogOpen(true);
    setSyncLoading(true);
    try {
      const list = await getUnmappedDeviceUsers();
      setDeviceUsers(list);
      if (!list.length) {
        toast({ title: 'No unmapped device users', description: 'All device users are already mapped.' });
      } else {
        toast({ title: 'Device users synced', description: `${list.length} unmapped device users loaded from device.` });
      }
    } catch (err: any) {
      let message = 'Failed to sync device users';
      if (err?.message) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed?.error) message = parsed.error;
        } catch {}
      }
      toast({ variant: 'destructive', title: 'Sync failed', description: message });
    } finally {
      setSyncLoading(false);
    }
  };

  const handleStartMapping = (du: any) => {
    setMappingDeviceUser(du);
    const maybeStaff = staff.find((s:any) =>
      String(s.id || s.employeeCode || '').toLowerCase() === String(du.deviceUserId || '').toLowerCase()
    );
    setMappingForm({
      employeeCode: String(maybeStaff?.id || maybeStaff?.employeeCode || du.deviceUserId || ''),
      name: maybeStaff?.name || '',
      department: (maybeStaff?.department || '').toString(),
    });
  };

  const handleSubmitMapping = async () => {
    if (!mappingDeviceUser) return;
    const trimmedCode = mappingForm.employeeCode.trim();
    const trimmedName = mappingForm.name.trim();
    if (!trimmedCode || !trimmedName) {
      toast({ variant: 'destructive', title: 'Missing fields', description: 'Employee ID and full name are required.' });
      return;
    }
    setMappingSaving(true);
    try {
      await mapDeviceUserToEmployee({
        deviceUserId: String(mappingDeviceUser.deviceUserId || mappingDeviceUser.id),
        employeeCode: trimmedCode,
        name: trimmedName,
        department: mappingForm.department && mappingForm.department !== '__none' ? mappingForm.department : undefined,
      });
      toast({ title: 'User mapped', description: 'Device user has been registered and mapped successfully.' });
      setDeviceUsers((prev) => prev.filter((du:any) => du.deviceUserId !== mappingDeviceUser.deviceUserId));
      setMappingDeviceUser(null);
      const refreshed = await fetchStaff();
      setStaff(refreshed);
    } catch (err: any) {
      let message = 'Failed to map device user';
      if (err?.message) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed?.error) message = parsed.error;
        } catch {}
      }
      toast({ variant: 'destructive', title: 'Mapping failed', description: message });
    } finally {
      setMappingSaving(false);
    }
  };

  const handleClockInOut = async (member: any, action: 'in'|'out') => {
    if (!member._id) return;
    const todayStr = new Date().toISOString().split('T')[0];
    const btnId = member._id + '-' + (action==='in'?'in':'out');
    setLoadingButton(btnId);
    try {
      if (action==='in') {
        const updated = await apiClockIn(member._id);
        setStaff(prev => prev.map(s => s._id === member._id ? { ...s, attendance: [...(s.attendance || []).filter((a:any)=> a.date!==todayStr), updated] } : s));
        toast({ title: 'Clocked in', description: `${member.name} clocked in at ${updated.checkIn}` });
      } else {
        const updated = await apiClockOut(member._id);
        setStaff(prev => prev.map(s => s._id === member._id ? { ...s, attendance: [...(s.attendance || []).filter((a:any)=> a.date!==todayStr), updated] } : s));
        toast({ title: 'Clocked out', description: `${member.name} clocked out at ${updated.checkOut}` });
      }
    } catch (err:any) {
      toast({ variant: 'destructive', title: 'Action failed', description: err.response?.data?.message || err.message });
    } finally { setLoadingButton(null); }
  };

  return (
    <div className="p-4 md:p-6 space-y-6 bg-background text-foreground">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-foreground tracking-tight">{t.title}</h1>
        <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto items-stretch sm:items-center justify-end">
          <div className="flex-1 flex flex-col sm:flex-row gap-2">
            <div className="relative w-full sm:w-56">
              <Input placeholder={t.searchPlaceholder} value={searchTerm} onChange={(e)=>setSearchTerm(e.target.value)} />
            </div>
            <div className="w-full sm:w-48">
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 items-center justify-end">
            <div className="hidden sm:block text-xs text-muted-foreground mr-1 tabular-nums">
              Total: {filteredStaff.length} of {staff.length}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSyncDevice}
              disabled={syncLoading}
            >
              <RefreshCw className={`h-4 w-4 ${syncLoading ? 'animate-spin' : ''}`} /> Sync Device
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setShowStaffReport(true)}>
              <FileText className="h-4 w-4" /> Staff Report
            </Button>
            <Button type="button" size="sm" onClick={() => setShowStaffForm(true)}>
              <Plus className="h-4 w-4" /> {t.addStaff}
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredStaff.map((member:any) => {
          const todayStr = new Date().toISOString().split('T')[0];
          const rt = todayRealtime.find(
            (row) => row.employeeCode && member.employeeCode && row.employeeCode === member.employeeCode,
          );
          const attendanceToday = member.attendance?.find((a:any)=> a.date===todayStr);
          const checkIn = rt?.checkIn || attendanceToday?.checkIn;
          const checkOut = rt?.checkOut || attendanceToday?.checkOut;
          return (
            <Card key={member._id ?? member.id ?? member.email ?? member.phone} className="hover:border-primary/40 transition-colors">
              <CardContent className="p-5">
                {checkIn || checkOut ? (
                  <div className="mb-3 px-3 py-2 rounded-md bg-muted/40 border border-border flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                    <span>In: <strong className="text-foreground">{formatTime(checkIn)}</strong></span>
                    <span>Out: <strong className="text-foreground">{formatTime(checkOut)}</strong></span>
                  </div>
                ) : null}

                <div className="flex justify-between items-start mb-4 gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 bg-primary/10 text-primary border border-primary/20 rounded-full flex items-center justify-center shrink-0">
                      <User className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-base text-foreground truncate">{member.name}</h3>
                      <p className="text-xs text-muted-foreground capitalize truncate">{member.position}</p>
                    </div>
                  </div>
                  <Badge variant={member.status === 'active' ? 'success' : 'secondary'} className="shrink-0">
                    {member.status === 'active' ? t.active : t.inactive}
                  </Badge>
                </div>

                <div className="space-y-1.5 text-sm text-foreground tabular-nums">
                  <div><span className="text-muted-foreground">{t.phone}: </span><span>{member.phone}</span></div>
                  <div className="truncate"><span className="text-muted-foreground">{t.email}: </span><span>{member.email}</span></div>
                  <div><span className="text-muted-foreground">{t.salary}: </span><span className="font-medium">PKR {parseInt(member.salary).toLocaleString()}</span></div>
                  <div><span className="text-muted-foreground">{t.joinDate}: </span><span>{member.joinDate}</span></div>
                </div>

                <div className="flex justify-between items-center mt-4 pt-3 border-t border-border gap-2">
                  <span className="text-xs text-muted-foreground tabular-nums truncate">ID: {member.id}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {member._id && (!attendanceToday || !attendanceToday.checkIn) ? (
                      <Button type="button" size="sm" disabled={loadingButton===member._id+'-in'} onClick={() => handleClockInOut(member,'in')}>Clock In</Button>
                    ) : member._id && !attendanceToday?.checkOut ? (
                      <Button type="button" variant="outline" size="sm" disabled={loadingButton===member._id+'-out'} onClick={() => handleClockInOut(member,'out')}>Clock Out</Button>
                    ) : null}
                    <Button type="button" size="icon" variant="outline" className="h-8 w-8" aria-label="Edit staff" onClick={() => handleEditStaff(member)}><Edit className="h-3.5 w-3.5" /></Button>
                    <Button type="button" size="icon" variant="outline" className="h-8 w-8 text-destructive hover:text-destructive" aria-label="Delete staff" onClick={() => handleRequestDeleteStaff(member)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    <Button type="button" size="icon" variant="outline" className="h-8 w-8" aria-label="View profile" onClick={() => handleViewProfile(member)}><Eye className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {showStaffForm && (
        <StaffForm
          onClose={() => { setShowStaffForm(false); setEditingStaff(null); }}
          onSave={handleSaveStaff}
          staff={editingStaff}
        />
      )}

      {showStaffReport && (
        <StaffReport
          staffList={staff}
          attendanceRecords={[]}
          onClose={() => setShowStaffReport(false)}
          initialMonth={new Date().toISOString().slice(0,7)}
        />
      )}

      {deleteDialogOpen && staffToDelete && (
        <ConfirmStaffDeleteDialog
          isOpen={deleteDialogOpen}
          staffName={staffToDelete.name}
          onCancel={() => { setDeleteDialogOpen(false); setStaffToDelete(null); }}
          onConfirm={handleConfirmDelete}
        />
      )}

      {showProfile && selectedEmployee && (
        <Dialog open={showProfile} onOpenChange={setShowProfile}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selectedEmployee.name}'s Profile</DialogTitle>
              <DialogDescription>Staff salary, status and clock in/out history.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-medium">Base Salary</h3>
                  <p>{(selectedEmployee.salary || 0).toLocaleString()}</p>
                </div>
                <div>
                  <h3 className="font-medium">Status</h3>
                  <Badge variant={(selectedEmployee.status || '').toLowerCase() === 'active' ? 'default' : 'destructive'}>
                    {(selectedEmployee.status || 'inactive').toString().charAt(0).toUpperCase() + (selectedEmployee.status || 'inactive').toString().slice(1)}
                  </Badge>
                </div>
              </div>
              <div>
                <h3 className="font-medium">Clock In/Out History</h3>
                <div className="space-y-2 mt-2">
                  {(selectedEmployee.attendance && selectedEmployee.attendance.length > 0) ? (
                    selectedEmployee.attendance.map((entry: any) => (
                      <div key={entry._id || entry.date} className="flex justify-between">
                        <span>{new Date(entry.date).toLocaleDateString()}</span>
                        <span>
                          {entry.checkIn ? `In: ${formatTime(entry.checkIn)}` : ''}
                          {entry.checkOut ? `  Out: ${formatTime(entry.checkOut)}` : ''}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No attendance records</p>
                  )}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {syncDialogOpen && (
        <Dialog open={syncDialogOpen} onOpenChange={setSyncDialogOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Sync Device Users (K40)</DialogTitle>
              <DialogDescription>Unmapped users from the biometric device. Search and map them to staff records.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end justify-between">
                <div className="flex-1">
                  <Input
                    placeholder="Search by device user ID, biometric ID or device..."
                    value={deviceSearch}
                    onChange={(e) => setDeviceSearch(e.target.value)}
                  />
                </div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  {syncLoading ? 'Syncing from device...' : `${filteredDeviceUsers.length} unmapped users`}
                </div>
              </div>
              <div className="border border-border rounded-md max-h-80 overflow-auto">
                {filteredDeviceUsers.length === 0 ? (
                  <div className="p-4 text-sm text-muted-foreground">
                    {syncLoading ? 'Loading from device...' : 'No unmapped device users found.'}
                  </div>
                ) : (
                  <table className="min-w-full text-sm">
                    <thead className="bg-muted/60">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium text-muted-foreground">Device User</th>
                        <th className="px-3 py-2 text-left font-medium text-muted-foreground">Device</th>
                        <th className="px-3 py-2 text-left font-medium text-muted-foreground">Last Punch</th>
                        <th className="px-3 py-2 text-right font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDeviceUsers.map((du: any) => (
                        <tr key={du.deviceUserId || du.id} className="border-t border-border">
                          <td className="px-3 py-2">
                            <div className="font-medium text-foreground">{du.deviceUserId}</div>
                            {du.biometricId && (
                              <div className="text-xs text-muted-foreground tabular-nums">Biometric ID: {du.biometricId}</div>
                            )}
                          </td>
                          <td className="px-3 py-2 text-xs text-muted-foreground">{du.deviceId || 'K40'}</td>
                          <td className="px-3 py-2 text-xs text-muted-foreground tabular-nums">
                            {du.lastPunchAt ? new Date(du.lastPunchAt).toLocaleString() : '—'}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <Button type="button" size="sm" onClick={() => handleStartMapping(du)}>
                              Register &amp; Map
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {mappingDeviceUser && (
                <div className="border border-border rounded-md p-4 space-y-3 bg-muted/30">
                  <div className="text-sm font-medium text-foreground">
                    Register device user {mappingDeviceUser.deviceUserId || mappingDeviceUser.id}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Employee ID</label>
                      <Input
                        value={mappingForm.employeeCode}
                        onChange={(e) => setMappingForm((f) => ({ ...f, employeeCode: e.target.value }))}
                        placeholder="EMP-001"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Full Name</label>
                      <Input
                        value={mappingForm.name}
                        onChange={(e) => setMappingForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="Staff name"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Department</label>
                      <Select
                        value={mappingForm.department}
                        onValueChange={(value) => setMappingForm((f) => ({ ...f, department: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none">Not defined</SelectItem>
                          {departments.map((dept) => (
                            <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setMappingDeviceUser(null)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSubmitMapping}
                      disabled={mappingSaving}
                    >
                      {mappingSaving ? 'Saving...' : 'Save & Map'}
                    </Button>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    User is currently unmapped in realtime attendance. After registering, this staff member will start
                    receiving attendance events from the device.
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default StaffManagementPage;
