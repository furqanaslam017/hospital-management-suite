// Hospital Staff management and attendance utilities
// Adapted for hospital/indoor patient care system

export interface HospitalStaff {
  _id: string;
  name: string;
  position: string;
  department: string;
  phone?: string;
  email?: string;
  address?: string;
  salary?: number;
  joinDate?: string; // ISO date string
  status?: "active" | "inactive";
  shift?: "morning" | "evening" | "night" | "rotating";
  shiftStartTime?: string; // HH:MM format
  shiftEndTime?: string; // HH:MM format
  specialization?: string; // For doctors/nurses
  licenseNumber?: string; // Professional license
  // Optional attendance array if backend returns embedded attendance
  attendance?: HospitalAttendanceRecord[];
}

export interface HospitalAttendanceRecord {
  _id?: string;
  staffId: string;
  date: string; // ISO date string
  status: "present" | "absent" | "leave" | "sick";
  checkInTime?: string;
  checkOutTime?: string;
  department?: string;
  notes?: string;
  // aliases used by some UI components
  checkIn?: string;
  checkOut?: string;
}

const API_BASE = "/api/indoor/staff";

// Helper to handle fetch with JSON
async function http<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("indoor_token") || ""}`,
      ...options.headers,
    },
    credentials: "include",
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    const err: any = new Error(text || res.statusText);
    err.status = res.status;
    try { err.body = JSON.parse(text); } catch (_) { err.body = text; }
    throw err;
  }
  return res.json();
}

// Staff Management Functions
export async function getHospitalStaff(): Promise<HospitalStaff[]> {
  try {
    return await http<HospitalStaff[]>(`${API_BASE}`);
  } catch (error) {
    console.error("Failed to fetch hospital staff:", error);
    // Return mock data for development
    return [
      {
        _id: "1",
        name: "Dr. Sarah Ahmed",
        position: "Senior Doctor",
        department: "Emergency",
        phone: "+1-555-000-0001",
        email: "sarah.ahmed@hospital.com",
        salary: 150000,
        joinDate: "2023-01-15",
        status: "active",
        shift: "morning",
        shiftStartTime: "08:00",
        shiftEndTime: "16:00",
        specialization: "Emergency Medicine",
        licenseNumber: "PMC-12345"
      },
      {
        _id: "2",
        name: "Nurse Fatima Khan",
        position: "Head Nurse",
        department: "ICU",
        phone: "0301-2345678",
        email: "fatima.khan@hospital.com",
        salary: 80000,
        joinDate: "2022-06-10",
        status: "active",
        shift: "night",
        shiftStartTime: "20:00",
        shiftEndTime: "08:00",
        specialization: "Critical Care",
        licenseNumber: "PNC-67890"
      },
      {
        _id: "3",
        name: "Dr. Ali Hassan",
        position: "Resident Doctor",
        department: "General Medicine",
        phone: "0302-3456789",
        email: "ali.hassan@hospital.com",
        salary: 100000,
        joinDate: "2023-03-20",
        status: "active",
        shift: "evening",
        shiftStartTime: "16:00",
        shiftEndTime: "00:00",
        specialization: "Internal Medicine",
        licenseNumber: "PMC-54321"
      },
      {
        _id: "4",
        name: "Technician Ahmed Malik",
        position: "Lab Technician",
        department: "Laboratory",
        phone: "0303-4567890",
        email: "ahmed.malik@hospital.com",
        salary: 60000,
        joinDate: "2022-11-05",
        status: "active",
        shift: "rotating",
        shiftStartTime: "09:00",
        shiftEndTime: "17:00",
        specialization: "Medical Laboratory",
        licenseNumber: "MLT-98765"
      }
    ];
  }
}

export async function addHospitalStaff(staff: Partial<HospitalStaff>): Promise<HospitalStaff> {
  try {
    return await http<HospitalStaff>(`${API_BASE}`, {
      method: "POST",
      body: JSON.stringify(staff),
    });
  } catch (error) {
    console.error("Failed to add hospital staff:", error);
    throw error;
  }
}

export async function updateHospitalStaff(id: string, staff: Partial<HospitalStaff>): Promise<HospitalStaff> {
  try {
    return await http<HospitalStaff>(`${API_BASE}/${id}`, {
      method: "PUT",
      body: JSON.stringify(staff),
    });
  } catch (error) {
    console.error("Failed to update hospital staff:", error);
    throw error;
  }
}

export async function deleteHospitalStaff(id: string): Promise<void> {
  try {
    await http<void>(`${API_BASE}/${id}`, {
      method: "DELETE",
    });
  } catch (error) {
    console.error("Failed to delete hospital staff:", error);
    throw error;
  }
}

// Attendance Functions
export async function getHospitalDailyAttendance(): Promise<HospitalAttendanceRecord[]> {
  try {
    const today = new Date().toISOString().split('T')[0];
    return await http<HospitalAttendanceRecord[]>(`${API_BASE}/attendance/daily?date=${today}`);
  } catch (error) {
    console.error("Failed to fetch daily attendance:", error);
    // Return mock data for development
    return [
      {
        _id: "att1",
        staffId: "1",
        date: new Date().toISOString().split('T')[0],
        status: "present",
        checkInTime: new Date().toISOString(),
        department: "Emergency"
      }
    ];
  }
}

export async function hospitalClockIn(staffId: string): Promise<void> {
  try {
    await http<void>(`${API_BASE}/${staffId}/clock-in`, {
      method: "POST",
    });
  } catch (error) {
    console.error("Failed to clock in:", error);
    throw error;
  }
}

export async function hospitalClockOut(staffId: string): Promise<void> {
  try {
    await http<void>(`${API_BASE}/${staffId}/clock-out`, {
      method: "POST",
    });
  } catch (error) {
    console.error("Failed to clock out:", error);
    throw error;
  }
}

export async function addHospitalAttendance(attendance: Partial<HospitalAttendanceRecord>): Promise<HospitalAttendanceRecord> {
  try {
    return await http<HospitalAttendanceRecord>(`${API_BASE}/attendance`, {
      method: "POST",
      body: JSON.stringify(attendance),
    });
  } catch (error) {
    console.error("Failed to add attendance:", error);
    throw error;
  }
}

export async function getHospitalMonthlyAttendance(staffId: string, month: string): Promise<HospitalAttendanceRecord[]> {
  try {
    return await http<HospitalAttendanceRecord[]>(`${API_BASE}/${staffId}/attendance/monthly?month=${month}`);
  } catch (error) {
    console.error("Failed to fetch monthly attendance:", error);
    return [];
  }
}

// Hospital-specific utility functions
export function getHospitalDepartments(): string[] {
  return [
    "Emergency",
    "ICU",
    "General Medicine",
    "Surgery",
    "Pediatrics",
    "Gynecology",
    "Orthopedics",
    "Cardiology",
    "Neurology",
    "Laboratory",
    "Radiology",
    "Pharmacy",
    "Administration",
    "Nursing",
    "Housekeeping",
    "Security"
  ];
}

export function getHospitalPositions(): string[] {
  return [
    "Senior Doctor",
    "Resident Doctor",
    "Consultant",
    "Head Nurse",
    "Staff Nurse",
    "Lab Technician",
    "Radiologist",
    "Pharmacist",
    "Administrator",
    "Receptionist",
    "Security Guard",
    "Cleaner",
    "Ward Boy",
    "Physiotherapist",
    "Dietitian"
  ];
}
