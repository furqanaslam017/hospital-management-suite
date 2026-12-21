import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sun, Coffee, Moon, RotateCcw } from "lucide-react";
import type { UIStaff } from "@/lab utils/staffService";

interface StaffFormProps {
  isUrdu: boolean;
  onClose: () => void;
  onSave: (staff: Partial<UIStaff>) => void;
  staff?: UIStaff | null; // edit mode
}

const StaffForm: React.FC<StaffFormProps> = ({ isUrdu, onClose, onSave, staff }) => {
  const [name, setName] = useState(staff?.name || "");
  const [position, setPosition] = useState(staff?.position || "");
  const [phone, setPhone] = useState(staff?.phone || "");
  const [address, setAddress] = useState(staff?.address || "");
  const [salary, setSalary] = useState(staff?.salary?.toString() || "");
  const [joinDate, setJoinDate] = useState(staff?.joinDate ? staff.joinDate.substring(0,10) : "");
  const [status, setStatus] = useState<"active" | "inactive">(staff?.status || "active");
  const [shift, setShift] = useState<"morning" | "evening" | "night" | "rotating">(staff?.shift || "morning");
  const [shiftStartTime, setShiftStartTime] = useState(staff?.shiftStartTime || "09:00");
  const [shiftEndTime, setShiftEndTime] = useState(staff?.shiftEndTime || "17:00");

  const handleSubmit = () => {
    onSave({
      _id: staff?._id,
      name,
      position,
      phone,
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

  const shiftOptions = [
    { value: 'morning', label: 'Morning Shift', icon: Sun, time: '06:00 - 14:00' },
    { value: 'evening', label: 'Evening Shift', icon: Coffee, time: '14:00 - 22:00' },
    { value: 'night', label: 'Night Shift', icon: Moon, time: '22:00 - 06:00' },
    { value: 'rotating', label: 'Rotating Shift', icon: RotateCcw, time: 'Variable' }
  ];

  const t = (en: string, ur: string) => (isUrdu ? ur : en);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="space-y-4">
        <DialogHeader>
          <DialogTitle>{staff ? t("Edit Staff", "عملہ میں ترمیم کریں") : t("Add Staff", "عملہ شامل کریں")}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left column */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">{t("Staff Name", "نام")}</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />

            <label className="block text-sm font-medium">{t("Phone Number", "فون نمبر")}</label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />

            <label className="block text-sm font-medium">{t("Address", "پتہ")}</label>
            <Textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={3} />

            <label className="block text-sm font-medium">{t("Salary", "تنخواہ")}</label>
            <Input type="number" value={salary} onChange={(e) => setSalary(e.target.value)} />
          </div>

          {/* Right column */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">{t("Position", "عہدہ")}</label>
            <Input value={position} onChange={(e) => setPosition(e.target.value)} placeholder={t("Enter position", "عہدہ درج کریں")} />

            <label className="block text-sm font-medium">{t("Join Date", "شمولیت کی تاریخ")}</label>
            <Input type="date" value={joinDate} onChange={(e) => setJoinDate(e.target.value)} />

            <label className="block text-sm font-medium">{t("Status", "حیثیت")}</label>
            <select
              className="border rounded p-2 w-full"
              value={status}
              onChange={(e) => setStatus(e.target.value as "active" | "inactive")}
            >
              <option value="active">{t("Active", "فعال")}</option>
              <option value="inactive">{t("Inactive", "غیرفعال")}</option>
            </select>
          </div>
        </div>

        {/* Shift Information Section */}
        <div className="border-t pt-4">
          <h3 className="text-lg font-medium mb-4">{t("Shift Information", "شفٹ کی معلومات")}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="block text-sm font-medium">{t("Shift Type", "شفٹ کی قسم")}</label>
              <Select value={shift} onValueChange={(value) => setShift(value as any)}>
                <SelectTrigger>
                  <SelectValue placeholder={t("Select shift", "شفٹ منتخب کریں")} />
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
              <label className="block text-sm font-medium">{t("Start Time", "شروع کا وقت")}</label>
              <Input 
                type="time" 
                value={shiftStartTime} 
                onChange={(e) => setShiftStartTime(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">{t("End Time", "اختتام کا وقت")}</label>
              <Input 
                type="time" 
                value={shiftEndTime} 
                onChange={(e) => setShiftEndTime(e.target.value)}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t("Cancel", "منسوخ")}</Button>
          <Button onClick={handleSubmit} disabled={!name.trim() || !position.trim()}>{t("Save", "محفوظ کریں")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default StaffForm;
