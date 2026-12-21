const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const DeviceUser = require('../models/DeviceUser');
let Staff;
try {
  // Use the main hospital Staff model so mapped device users appear in /api/staff
  Staff = require('../../../../models/Staff');
} catch (e) {
  console.warn(
    '[realtime-attendance] Staff model not available; mapped users will not appear in /api/staff list:',
    e?.message || e,
  );
}

// Prevent duplicate punches within this time window (milliseconds)
const DUPLICATE_WINDOW_MS = 30 * 60 * 1000; // 30 minutes

function buildAttendancePayload(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(obj._id || obj.id),
    deviceId: obj.deviceId,
    userId: obj.deviceUserId,
    employeeId: obj.employeeId ? String(obj.employeeId) : undefined,
    employeeCode: obj.employeeCode,
    employeeName: obj.employeeName,
    department: obj.department,
    timestamp: obj.timestamp instanceof Date ? obj.timestamp.toISOString() : obj.timestamp,
    punchType: obj.punchType || 'UNKNOWN',
    receivedAt: obj.createdAt instanceof Date ? obj.createdAt.toISOString() : obj.receivedAt,
    meta: obj.meta || {},
  };
}

async function findOrCreateDeviceUser(deviceId, deviceUserId, ts, raw) {
  let du = await DeviceUser.findOne({ deviceUserId });
  if (!du) {
    du = await DeviceUser.create({
      deviceUserId,
      biometricId: deviceUserId,
      deviceId,
      firstSeenAt: ts,
      lastPunchAt: ts,
      punchCount: 1,
      meta: { lastRaw: raw },
    });
  } else {
    du.lastPunchAt = ts;
    du.punchCount = (du.punchCount || 0) + 1;
    du.meta = Object.assign({}, du.meta || {}, { lastRaw: raw });
    await du.save();
  }
  return du;
}

async function resolveEmployeeForDeviceUser(deviceUserId) {
  if (!deviceUserId) return null;
  const emp = await Employee.findOne({
    $or: [
      { biometricId: deviceUserId },
      { deviceUserId },
      { employeeCode: deviceUserId },
    ],
  });
  return emp;
}

async function upsertFromBridgeEvent(event) {
  const { deviceId, userId, timestamp, punchType, raw } = event;
  const ts = timestamp ? new Date(timestamp) : new Date();
  if (isNaN(ts.getTime())) {
    throw new Error('Invalid timestamp in bridge event');
  }
  const dateStr = ts.toISOString().slice(0, 10);

  // De-duplicate punches: if the same user sends the same punchType within
  // DUPLICATE_WINDOW_MS, update the latest record instead of inserting a new one.
  const effectivePunchType = punchType || 'UNKNOWN';
  const since = new Date(ts.getTime() - DUPLICATE_WINDOW_MS);

  // Last punch for this user (any type), used to prevent an immediate OUT
  // from being treated as a checkout right after an IN.
  const lastAny = await Attendance.findOne({ deviceUserId: userId })
    .sort({ timestamp: -1 })
    .exec();

  // Last punch of the same type within the duplicate window.
  const recent = await Attendance.findOne({
    deviceUserId: userId,
    punchType: effectivePunchType,
    timestamp: { $gte: since, $lte: ts },
  })
    .sort({ timestamp: -1 })
    .exec();

  const employee = await resolveEmployeeForDeviceUser(userId);
  if (!employee) {
    await findOrCreateDeviceUser(deviceId, userId, ts, raw);
  }

  const employeeCode = employee ? employee.employeeCode : undefined;
  const employeeName = employee
    ? employee.name || `${employee.firstName || ''} ${employee.lastName || ''}`.trim()
    : undefined;
  const department = employee ? employee.department : undefined;

  // 1) Same-type de-duplication: merge punches of the same type within the window
  if (recent) {
    recent.timestamp = ts;
    recent.date = dateStr;
    recent.employeeId = employee ? employee._id : recent.employeeId;
    recent.employeeCode = employeeCode || recent.employeeCode;
    recent.employeeName = employeeName || recent.employeeName;
    recent.department = department || recent.department;
    recent.meta = Object.assign({}, recent.meta || {}, { raw });
    await recent.save();
    return buildAttendancePayload(recent);
  }

  // 2) Protect against immediate checkout: if the last punch was an IN
  // within the duplicate window and the current punch is OUT, treat it as
  // an update to the IN record instead of creating a separate OUT.
  if (
    lastAny &&
    lastAny.punchType === 'IN' &&
    effectivePunchType === 'OUT' &&
    lastAny.timestamp &&
    lastAny.timestamp >= since &&
    lastAny.timestamp <= ts
  ) {
    lastAny.timestamp = ts;
    lastAny.date = dateStr;
    lastAny.employeeId = employee ? employee._id : lastAny.employeeId;
    lastAny.employeeCode = employeeCode || lastAny.employeeCode;
    lastAny.employeeName = employeeName || lastAny.employeeName;
    lastAny.department = department || lastAny.department;
    lastAny.meta = Object.assign({}, lastAny.meta || {}, { raw });
    await lastAny.save();
    return buildAttendancePayload(lastAny);
  }

  const attendance = await Attendance.create({
    deviceId,
    deviceUserId: userId,
    employeeId: employee ? employee._id : undefined,
    employeeCode,
    employeeName,
    department,
    timestamp: ts,
    punchType: effectivePunchType,
    date: dateStr,
    meta: { raw },
  });

  return buildAttendancePayload(attendance);
}

async function getDailyStaffSummary(date) {
  const targetDate = date || new Date().toISOString().slice(0, 10);

  // If the main Staff model is not available, we cannot build a per-staff view.
  if (!Staff) {
    return [];
  }

  // Only include registered, active staff that have an employeeCode defined.
  const staffDocs = await Staff.find({
    status: 'active',
    employeeCode: { $exists: true, $ne: null },
  })
    .lean();

  if (!staffDocs.length) return [];

  const codes = staffDocs
    .map((s) => s.employeeCode)
    .filter((c) => typeof c === 'string' && c.trim().length > 0);

  if (!codes.length) return [];

  const attendanceDocs = await Attendance.find({
    date: targetDate,
    employeeCode: { $in: codes },
  })
    .sort({ timestamp: 1 })
    .lean();

  const byCode = new Map();

  attendanceDocs.forEach((doc) => {
    const code = doc.employeeCode;
    if (!code) return;
    let agg = byCode.get(code);
    if (!agg) {
      agg = { firstIn: null, lastOut: null, hasPunch: false };
      byCode.set(code, agg);
    }

    const ts = doc.timestamp instanceof Date ? doc.timestamp : new Date(doc.timestamp);
    if (!ts || isNaN(ts.getTime())) return;

    if (doc.punchType === 'OUT') {
      if (!agg.lastOut || ts > agg.lastOut) agg.lastOut = ts;
    } else {
      // Treat IN and UNKNOWN/other as potential check-in candidates.
      if (!agg.firstIn || ts < agg.firstIn) agg.firstIn = ts;
    }
    agg.hasPunch = true;
  });

  return staffDocs.map((s) => {
    const agg = byCode.get(s.employeeCode) || {};
    return {
      staffId: String(s._id),
      name: s.name,
      employeeCode: s.employeeCode,
      department: s.department,
      status: agg.hasPunch ? 'present' : 'absent',
      checkIn: agg.firstIn ? agg.firstIn.toISOString() : null,
      checkOut: agg.lastOut ? agg.lastOut.toISOString() : null,
    };
  });
}

async function getEmployeeMonthlySummary(params) {
  const { employeeCode, month } = params || {};
  if (!employeeCode) {
    throw new Error('employeeCode is required');
  }

  const targetMonth = month || new Date().toISOString().slice(0, 7); // YYYY-MM
  const [yearStr, monthStr] = targetMonth.split('-');
  const year = parseInt(yearStr, 10);
  const monthIndex = parseInt(monthStr || '1', 10) - 1; // 0-based
  if (Number.isNaN(year) || Number.isNaN(monthIndex)) {
    throw new Error('Invalid month format, expected YYYY-MM');
  }

  const start = new Date(year, monthIndex, 1, 0, 0, 0, 0);
  const end = new Date(year, monthIndex + 1, 1, 0, 0, 0, 0); // first day of next month

  const staffDoc = Staff ? await Staff.findOne({ employeeCode }).lean() : null;

  const docs = await Attendance.find({
    employeeCode,
    timestamp: { $gte: start, $lt: end },
  })
    .sort({ timestamp: 1 })
    .lean();

  const byDate = new Map();

  docs.forEach((doc) => {
    const ts = doc.timestamp instanceof Date ? doc.timestamp : new Date(doc.timestamp);
    if (!ts || isNaN(ts.getTime())) return;
    const dateStr = ts.toISOString().slice(0, 10);

    let agg = byDate.get(dateStr);
    if (!agg) {
      agg = { firstIn: null, lastOut: null, hasPunch: false };
      byDate.set(dateStr, agg);
    }

    if (doc.punchType === 'OUT') {
      if (!agg.lastOut || ts > agg.lastOut) agg.lastOut = ts;
    } else {
      if (!agg.firstIn || ts < agg.firstIn) agg.firstIn = ts;
    }
    agg.hasPunch = true;
  });

  const days = [];
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  for (let day = 1; day <= daysInMonth; day += 1) {
    const d = new Date(year, monthIndex, day, 0, 0, 0, 0);
    const dateStr = d.toISOString().slice(0, 10);
    const agg = byDate.get(dateStr) || {};
    const hasPunch = !!agg.hasPunch;
    days.push({
      date: dateStr,
      status: hasPunch ? 'present' : 'absent',
      checkIn: agg.firstIn ? agg.firstIn.toISOString() : null,
      checkOut: agg.lastOut ? agg.lastOut.toISOString() : null,
    });
  }

  const presentCount = days.filter((d) => d.status === 'present').length;
  const absentCount = days.filter((d) => d.status === 'absent').length;
  const leaveCount = 0; // Leave integration can come from manual attendance later.

  const recentDocs = await Attendance.find({ employeeCode })
    .sort({ timestamp: -1 })
    .limit(10)
    .lean();

  const recent = recentDocs.map((doc) => ({
    timestamp: doc.timestamp instanceof Date ? doc.timestamp.toISOString() : doc.timestamp,
    punchType: doc.punchType || 'UNKNOWN',
  }));

  return {
    employee: staffDoc
      ? {
          name: staffDoc.name,
          employeeCode: staffDoc.employeeCode,
          department: staffDoc.department,
          joinDate:
            staffDoc.joinDate instanceof Date
              ? staffDoc.joinDate.toISOString()
              : staffDoc.joinDate,
        }
      : { employeeCode },
    month: targetMonth,
    stats: {
      present: presentCount,
      absent: absentCount,
      leave: leaveCount,
    },
    days,
    recent,
  };
}

async function getMonthlyStaffDailySummary(month) {
  const targetMonth = month || new Date().toISOString().slice(0, 7); // YYYY-MM

  if (!Staff) {
    return [];
  }

  const [yearStr, monthStr] = targetMonth.split('-');
  const year = parseInt(yearStr, 10);
  const monthIndex = parseInt(monthStr || '1', 10) - 1; // 0-based
  if (Number.isNaN(year) || Number.isNaN(monthIndex)) {
    throw new Error('Invalid month format, expected YYYY-MM');
  }

  const start = new Date(year, monthIndex, 1, 0, 0, 0, 0);
  const end = new Date(year, monthIndex + 1, 1, 0, 0, 0, 0);

  const staffDocs = await Staff.find({
    status: 'active',
    employeeCode: { $exists: true, $ne: null },
  }).lean();

  if (!staffDocs.length) return [];

  const codes = staffDocs
    .map((s) => s.employeeCode)
    .filter((c) => typeof c === 'string' && c.trim().length > 0);

  if (!codes.length) return [];

  const docs = await Attendance.find({
    employeeCode: { $in: codes },
    timestamp: { $gte: start, $lt: end },
  })
    .sort({ timestamp: 1 })
    .lean();

  const byEmpDate = new Map(); // key: employeeCode|dateStr -> { firstIn, lastOut }

  docs.forEach((doc) => {
    const code = doc.employeeCode;
    if (!code) return;
    const ts = doc.timestamp instanceof Date ? doc.timestamp : new Date(doc.timestamp);
    if (!ts || isNaN(ts.getTime())) return;
    const dateStr = ts.toISOString().slice(0, 10);
    const key = `${code}|${dateStr}`;
    let agg = byEmpDate.get(key);
    if (!agg) {
      agg = { firstIn: null, lastOut: null };
      byEmpDate.set(key, agg);
    }
    if (doc.punchType === 'OUT') {
      if (!agg.lastOut || ts > agg.lastOut) agg.lastOut = ts;
    } else {
      if (!agg.firstIn || ts < agg.firstIn) agg.firstIn = ts;
    }
  });

  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const rows = [];

  staffDocs.forEach((s) => {
    const code = s.employeeCode;
    for (let day = 1; day <= daysInMonth; day += 1) {
      const d = new Date(year, monthIndex, day, 0, 0, 0, 0);
      const dateStr = d.toISOString().slice(0, 10);
      const key = `${code}|${dateStr}`;
      const agg = byEmpDate.get(key) || {};
      const hasPunch = !!(agg.firstIn || agg.lastOut);
      rows.push({
        employeeCode: code,
        name: s.name,
        department: s.department,
        date: dateStr,
        status: hasPunch ? 'present' : 'absent',
        checkIn: agg.firstIn ? agg.firstIn.toISOString() : null,
        checkOut: agg.lastOut ? agg.lastOut.toISOString() : null,
      });
    }
  });

  return rows;
}

async function listAttendance(filters) {
  const {
    from,
    to,
    employeeCode,
    deviceId,
    department,
    limit = 200,
  } = filters || {};

  const query = {};
  if (from || to) {
    query.timestamp = {};
    if (from) query.timestamp.$gte = new Date(from);
    if (to) query.timestamp.$lte = new Date(to);
  }
  if (employeeCode) {
    query.employeeCode = employeeCode;
  }
  if (deviceId) {
    query.deviceId = deviceId;
  }
  if (department) {
    query.department = department;
  }

  const docs = await Attendance.find(query)
    .sort({ timestamp: -1 })
    .limit(Number(limit) || 200)
    .exec();

  return docs.map(buildAttendancePayload);
}

async function createManualAttendance(body) {
  const {
    employeeCode,
    employeeName,
    employeeId,
    timestamp,
    punchType,
    meta,
  } = body;

  const ts = timestamp ? new Date(timestamp) : new Date();
  const dateStr = ts.toISOString().slice(0, 10);

  let empDoc = null;
  if (employeeId) {
    empDoc = await Employee.findById(employeeId).catch(() => null);
  }
  if (!empDoc && employeeCode) {
    empDoc = await Employee.findOne({ employeeCode });
  }

  const finalName = employeeName || (empDoc ? empDoc.name : undefined);

  const attendance = await Attendance.create({
    deviceId: 'manual',
    deviceUserId: employeeCode || (empDoc ? empDoc.employeeCode : undefined) || 'manual',
    employeeId: empDoc ? empDoc._id : undefined,
    employeeCode: empDoc ? empDoc.employeeCode : employeeCode,
    employeeName: finalName,
    timestamp: ts,
    punchType: punchType || 'IN',
    date: dateStr,
    meta: meta || {},
  });

  return buildAttendancePayload(attendance);
}

async function acknowledgeAttendance(id, ackAt, ackBy) {
  const ts = ackAt ? new Date(ackAt) : new Date();
  const doc = await Attendance.findByIdAndUpdate(
    id,
    { ackAt: ts, ackBy: ackBy || 'client' },
    { new: true }
  );
  if (!doc) return null;
  return buildAttendancePayload(doc);
}

async function getUnmappedDeviceUsers() {
  const docs = await DeviceUser.find({ mappedEmployeeId: { $exists: false } })
    .sort({ lastPunchAt: -1 })
    .limit(200)
    .exec();
  return docs.map((d) => {
    const obj = d.toObject();
    return {
      id: String(obj._id || obj.id),
      deviceUserId: obj.deviceUserId,
      biometricId: obj.biometricId,
      deviceId: obj.deviceId,
      firstSeenAt: obj.firstSeenAt,
      lastPunchAt: obj.lastPunchAt,
      punchCount: obj.punchCount,
      mappedEmployeeId: obj.mappedEmployeeId,
    };
  });
}

async function mapDeviceUserToEmployee(payload) {
  const { deviceUserId, employeeCode, name, department } = payload;
  if (!deviceUserId || !employeeCode || !name) {
    throw new Error('deviceUserId, employeeCode and name are required');
  }

  const du = await DeviceUser.findOne({ deviceUserId });
  if (!du) {
    throw new Error('Device user not found');
  }

  let emp = await Employee.findOne({ employeeCode });
  if (!emp) {
    emp = await Employee.create({
      employeeCode,
      name,
      department,
      biometricId: du.biometricId || du.deviceUserId,
      deviceUserId: du.deviceUserId,
    });
  } else {
    emp.name = emp.name || name;
    emp.department = emp.department || department;
    emp.biometricId = emp.biometricId || du.biometricId || du.deviceUserId;
    emp.deviceUserId = emp.deviceUserId || du.deviceUserId;
    await emp.save();
  }

  du.mappedEmployeeId = emp._id;
  await du.save();

  // Mirror into main Staff collection so the Staff Management UI can list mapped users.
  if (Staff) {
    try {
      const staffQuery = employeeCode
        ? { employeeCode }
        : { deviceUserId: du.deviceUserId };

      const staffUpdate = {
        name,
        position: 'Staff',
        status: 'active',
        employeeCode,
        department,
        deviceUserId: du.deviceUserId,
        biometricId: du.biometricId || du.deviceUserId,
      };

      await Staff.findOneAndUpdate(
        staffQuery,
        { $setOnInsert: { joinDate: new Date() }, $set: staffUpdate },
        { upsert: true, new: true }
      );
    } catch (err) {
      console.warn(
        '[realtime-attendance] Failed to mirror mapped employee into Staff collection:',
        err?.message || err,
      );
    }
  }

  return {
    deviceUser: {
      id: String(du._id),
      deviceUserId: du.deviceUserId,
      mappedEmployeeId: String(emp._id),
    },
    employee: {
      id: String(emp._id),
      employeeCode: emp.employeeCode,
      name: emp.name,
      department: emp.department,
      biometricId: emp.biometricId,
      deviceUserId: emp.deviceUserId,
    },
  };
}

module.exports = {
  upsertFromBridgeEvent,
  listAttendance,
  createManualAttendance,
  acknowledgeAttendance,
  getUnmappedDeviceUsers,
  mapDeviceUserToEmployee,
  getDailyStaffSummary,
  getEmployeeMonthlySummary,
  getMonthlyStaffDailySummary,
};
