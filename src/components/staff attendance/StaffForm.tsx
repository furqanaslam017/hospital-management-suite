import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sun, Coffee, Moon, RotateCcw } from "lucide-react";
import type { UIStaff } from "../../utils/staffService";
import { getAttendanceSettings } from "../../utils/staffService";

interface StaffFormProps {
  onClose: () => void;
  onSave: (staff: Partial<UIStaff>) => void;
  staff?: UIStaff | null; // edit mode
}

const StaffForm: React.FC<StaffFormProps> = ({ onClose, onSave, staff }) => {
  const [name, setName] = useState(staff?.name || "");
  const [position, setPosition] = useState(staff?.position || "");
  const [phone, setPhone] = useState(staff?.phone || "");
  const [address, setAddress] = useState(staff?.address || "");
  const [salary, setSalary] = useState(staff?.salary?.toString() || "");
  const initialJoinDate = (() => {
    const jd = staff?.joinDate as unknown as (string | Date | undefined);
    if (!jd) return "";
    if (typeof jd === 'string') return jd.substring(0, 10);
    try { return new Date(jd).toISOString().substring(0, 10); } catch { return ""; }
  })();
  const [joinDate, setJoinDate] = useState(initialJoinDate);
  const [status, setStatus] = useState<"active" | "inactive">(staff?.status || "active");
  const [shift, setShift] = useState<"morning" | "evening" | "night" | "rotating">(staff?.shift || "morning");
  const [shiftStartTime, setShiftStartTime] = useState(staff?.shiftStartTime || "09:00");
  const [shiftEndTime, setShiftEndTime] = useState(staff?.shiftEndTime || "17:00");
  const [shiftSettings, setShiftSettings] = useState<any>({
    morningShiftStart: '09:00',
    morningShiftEnd: '17:00',
    eveningShiftStart: '17:00',
    eveningShiftEnd: '01:00',
    nightShiftStart: '01:00',
    nightShiftEnd: '09:00',
  });

  const handleSubmit = () => {
    onSave({
      _id: staff?._id,
      name,
      position,
      phone,
      // email removed per request
      address,
      salary: salary ? Number(salary) : undefined,
      joinDate: joinDate ? new Date(joinDate).toISOString() : undefined,
      status,
      shift,
      shiftStartTime,
      shiftEndTime,
    });
    onClose();
  };

  // Load shift settings from server/localStorage
  useEffect(() => {
    const loadShiftSettings = async () => {
      try {
        const settings = await getAttendanceSettings();
        if (settings && settings.value) {
          setShiftSettings(settings.value);
        } else {
          // Fallback to localStorage
          const saved = localStorage.getItem('pharmacy_attendance_settings');
          if (saved) {
            const parsedSettings = JSON.parse(saved);
            setShiftSettings(parsedSettings);
          }
        }
      } catch (error) {
        console.log('Using default shift settings');
      }
    };
    loadShiftSettings();
  }, []);

  // Update shift times when shift type changes (only for new staff)
  useEffect(() => {
    if (!staff) { // Only for new staff, not when editing
      switch (shift) {
        case 'morning':
          setShiftStartTime(shiftSettings.morningShiftStart || '09:00');
          setShiftEndTime(shiftSettings.morningShiftEnd || '17:00');
          break;
        case 'evening':
          setShiftStartTime(shiftSettings.eveningShiftStart || '17:00');
          setShiftEndTime(shiftSettings.eveningShiftEnd || '01:00');
          break;
        case 'night':
          setShiftStartTime(shiftSettings.nightShiftStart || '01:00');
          setShiftEndTime(shiftSettings.nightShiftEnd || '09:00');
          break;
        case 'rotating':
          // Keep current times for rotating shift
          break;
      }
    }
  }, [shift, shiftSettings, staff]);

  const shiftOptions = [
    { 
      value: 'morning', 
      label: 'Morning Shift', 
      icon: Sun, 
      time: `${shiftSettings.morningShiftStart || '09:00'} - ${shiftSettings.morningShiftEnd || '17:00'}` 
    },
    { 
      value: 'evening', 
      label: 'Evening Shift', 
      icon: Coffee, 
      time: `${shiftSettings.eveningShiftStart || '17:00'} - ${shiftSettings.eveningShiftEnd || '01:00'}` 
    },
    { 
      value: 'night', 
      label: 'Night Shift', 
      icon: Moon, 
      time: `${shiftSettings.nightShiftStart || '01:00'} - ${shiftSettings.nightShiftEnd || '09:00'}` 
    },
    { 
      value: 'rotating', 
      label: 'Rotating Shift', 
      icon: RotateCcw, 
      time: 'Variable' 
    }
  ];

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="space-y-4">
        <DialogHeader>
          <DialogTitle>{staff ? "Edit Staff" : "Add Staff"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left column */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">Staff Name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />

            <label className="block text-sm font-medium">Phone Number</label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />

            <label className="block text-sm font-medium">Address</label>
            <Textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={3} />

            <label className="block text-sm font-medium">Salary</label>
            <Input type="number" value={salary} onChange={(e) => setSalary(e.target.value)} />
          </div>

          {/* Right column */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">Position</label>
            <Input value={position} onChange={(e) => setPosition(e.target.value)} />

            {/* Email field removed per request */}

            <label className="block text-sm font-medium">Join Date</label>
            <Input type="date" value={joinDate} onChange={(e) => setJoinDate(e.target.value)} />

            <label className="block text-sm font-medium">Status</label>
            <select
              className="border rounded p-2 w-full"
              value={status}
              onChange={(e) => setStatus(e.target.value as "active" | "inactive")}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Shift Information Section */}
        <div className="border-t pt-4">
          <h3 className="text-lg font-medium mb-4 flex items-center space-x-2">
            <Sun className="h-5 w-5" />
            <span>Shift Information</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="block text-sm font-medium">Shift Type</label>
              <Select value={shift} onValueChange={(value) => setShift(value as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select shift" />
                </SelectTrigger>
                <SelectContent>
                  {shiftOptions.map((option) => {
                    const IconComponent = option.icon;
                    return (
                      <SelectItem key={option.value} value={option.value}>
                        <div className="flex items-center space-x-2">
                          <IconComponent className="h-4 w-4" />
                          <span>{option.label}</span>
                          <span className="text-xs text-gray-500">({option.time})</span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">Start Time</label>
              <Input 
                type="time" 
                value={shiftStartTime} 
                onChange={(e) => setShiftStartTime(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">End Time</label>
              <Input 
                type="time" 
                value={shiftEndTime} 
                onChange={(e) => setShiftEndTime(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!name.trim() || !position.trim()}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
;

export default StaffForm;
