import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sun, Coffee, Moon, RotateCcw, Stethoscope, UserPlus } from "lucide-react";
import type { HospitalStaff } from "@/Indoor utils/hospitalStaffService";
import { getHospitalDepartments, getHospitalPositions } from "@/Indoor utils/hospitalStaffService";

interface HospitalStaffFormProps {
  isUrdu: boolean;
  onClose: () => void;
  onSave: (staff: Partial<HospitalStaff>) => void;
  staff?: HospitalStaff | null; // edit mode
}

const HospitalStaffForm: React.FC<HospitalStaffFormProps> = ({ isUrdu, onClose, onSave, staff }) => {
  const [name, setName] = useState(staff?.name || "");
  const [position, setPosition] = useState(staff?.position || "");
  const [department, setDepartment] = useState(staff?.department || "");
  const [phone, setPhone] = useState(staff?.phone || "");
  const [email, setEmail] = useState(staff?.email || "");
  const [address, setAddress] = useState(staff?.address || "");
  const [salary, setSalary] = useState(staff?.salary?.toString() || "");
  const [joinDate, setJoinDate] = useState(staff?.joinDate ? staff.joinDate.substring(0,10) : "");
  const [status, setStatus] = useState<"active" | "inactive">(staff?.status || "active");
  const [shift, setShift] = useState<"morning" | "evening" | "night" | "rotating">(staff?.shift || "morning");
  const [shiftStartTime, setShiftStartTime] = useState(staff?.shiftStartTime || "08:00");
  const [shiftEndTime, setShiftEndTime] = useState(staff?.shiftEndTime || "16:00");
  const [specialization, setSpecialization] = useState(staff?.specialization || "");
  const [licenseNumber, setLicenseNumber] = useState(staff?.licenseNumber || "");

  const handleSubmit = () => {
    onSave({
      _id: staff?._id,
      name,
      position,
      department,
      phone,
      email,
      address,
      salary: salary ? Number(salary) : undefined,
      joinDate: joinDate ? new Date(joinDate).toISOString() : undefined,
      status,
      shift,
      shiftStartTime,
      shiftEndTime,
      specialization,
      licenseNumber,
    });
    onClose();
  };

  const shiftOptions = [
    { value: 'morning', label: 'Morning Shift', icon: Sun, time: '08:00 - 16:00' },
    { value: 'evening', label: 'Evening Shift', icon: Coffee, time: '16:00 - 00:00' },
    { value: 'night', label: 'Night Shift', icon: Moon, time: '00:00 - 08:00' },
    { value: 'rotating', label: 'Rotating Shift', icon: RotateCcw, time: 'Variable' }
  ];

  const departments = getHospitalDepartments();
  const positions = getHospitalPositions();

  const t = (en: string, ur: string) => (isUrdu ? ur : en);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Stethoscope className="h-5 w-5 text-blue-600" />
            <span>{staff ? t("Edit Hospital Staff", "ہسپتال کے عملے میں ترمیم") : t("Add Hospital Staff", "ہسپتال کا عملہ شامل کریں")}</span>
          </DialogTitle>
          <DialogDescription>
            {t("Manage hospital staff information and shift assignments", "ہسپتال کے عملے کی معلومات اور شفٹ کا انتظام")}
          </DialogDescription>
          <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-sm text-blue-800">
            ✅ This is the HOSPITAL STAFF form with shift options (not User Management)
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="border rounded-lg p-4">
            <h3 className="text-lg font-medium mb-4 flex items-center space-x-2">
              <UserPlus className="h-5 w-5" />
              <span>{t("Basic Information", "بنیادی معلومات")}</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium">{t("Full Name", "مکمل نام")} *</label>
                <Input 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  placeholder={t("Enter full name", "مکمل نام درج کریں")}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">{t("Position", "عہدہ")} *</label>
                <Select value={position} onValueChange={setPosition}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("Select position", "عہدہ منتخب کریں")} />
                  </SelectTrigger>
                  <SelectContent>
                    {positions.map((pos) => (
                      <SelectItem key={pos} value={pos}>{pos}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">{t("Department", "شعبہ")} *</label>
                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("Select department", "شعبہ منتخب کریں")} />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">{t("Phone Number", "فون نمبر")}</label>
                <Input 
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)} 
                  placeholder={t("+1-555-000-0001", "+1-555-000-0001")}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">{t("Email Address", "ای میل ایڈریس")}</label>
                <Input 
                  type="email"
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  placeholder={t("staff@hospital.com", "staff@hospital.com")}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">{t("Join Date", "شمولیت کی تاریخ")}</label>
                <Input 
                  type="date" 
                  value={joinDate} 
                  onChange={(e) => setJoinDate(e.target.value)} 
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">{t("Monthly Salary", "ماہانہ تنخواہ")}</label>
                <Input 
                  type="number" 
                  value={salary} 
                  onChange={(e) => setSalary(e.target.value)} 
                  placeholder={t("50000", "50000")}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">{t("Status", "حیثیت")}</label>
                <Select value={status} onValueChange={(value) => setStatus(value as "active" | "inactive")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t("Active", "فعال")}</SelectItem>
                    <SelectItem value="inactive">{t("Inactive", "غیرفعال")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <label className="block text-sm font-medium">{t("Address", "پتہ")}</label>
              <Textarea 
                value={address} 
                onChange={(e) => setAddress(e.target.value)} 
                rows={2}
                placeholder={t("Enter complete address", "مکمل پتہ درج کریں")}
              />
            </div>
          </div>

          {/* Professional Information */}
          <div className="border rounded-lg p-4">
            <h3 className="text-lg font-medium mb-4 flex items-center space-x-2">
              <Stethoscope className="h-5 w-5" />
              <span>{t("Professional Information", "پیشہ ورانہ معلومات")}</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium">{t("Specialization", "تخصص")}</label>
                <Input 
                  value={specialization} 
                  onChange={(e) => setSpecialization(e.target.value)} 
                  placeholder={t("e.g., Emergency Medicine", "مثال: ایمرجنسی میڈیسن")}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">{t("License Number", "لائسنس نمبر")}</label>
                <Input 
                  value={licenseNumber} 
                  onChange={(e) => setLicenseNumber(e.target.value)} 
                  placeholder={t("e.g., PMC-12345", "مثال: PMC-12345")}
                />
              </div>
            </div>
          </div>

          {/* Shift Information */}
          <div className="border rounded-lg p-4">
            <h3 className="text-lg font-medium mb-4 flex items-center space-x-2">
              <Sun className="h-5 w-5" />
              <span>{t("Shift Information", "شفٹ کی معلومات")}</span>
            </h3>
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
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("Cancel", "منسوخ")}
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={!name.trim() || !position.trim() || !department.trim()}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {t("Save Staff Member", "عملہ محفوظ کریں")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default HospitalStaffForm;
