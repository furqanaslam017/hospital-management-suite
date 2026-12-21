const { Router } = require('express');
const { verifyJWT, authorizeRoles } = require('../middleware/auth');
const attendanceService = require('../realtime-attendance/server/src/services/attendanceService');

const router = Router();

// Protect all realtime attendance APIs with the same roles as existing staff attendance
router.use(verifyJWT, authorizeRoles(['admin', 'labTech', 'researcher']));

// GET /api/realtime-attendance?from=&to=&employeeCode=&deviceId=&limit=
router.get('/', async (req, res) => {
  try {
    const { from, to, employeeCode, deviceId, department, limit } = req.query || {};
    const data = await attendanceService.listAttendance({ from, to, employeeCode, deviceId, department, limit });
    res.json({ success: true, data });
  } catch (err) {
    console.error('GET /api/realtime-attendance error', err);
    res.status(500).json({ success: false, error: 'Failed to fetch attendance' });
  }
});

// GET /api/realtime-attendance/export-monthly?month=YYYY-MM
router.get('/export-monthly', async (req, res) => {
  try {
    const { month } = req.query || {};
    const rows = await attendanceService.getMonthlyStaffDailySummary(month);

    const safeMonth = (month || new Date().toISOString().slice(0, 7)).replace(/[^0-9-]/g, '');

    const header = ['Employee Code', 'Name', 'Department', 'Date', 'Status', 'Check-in', 'Check-out'];

    const formatTime = (iso) => {
      if (!iso) return '';
      const d = new Date(iso);
      if (!d || Number.isNaN(d.getTime())) return '';
      return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    };

    const lines = [header.join(',')];
    rows.forEach((r) => {
      const cols = [
        r.employeeCode || '',
        (r.name || '').replace(/"/g, '""'),
        (r.department || '').replace(/"/g, '""'),
        r.date || '',
        r.status || '',
        formatTime(r.checkIn),
        formatTime(r.checkOut),
      ];
      const escaped = cols.map((c) => {
        const s = String(c ?? '');
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      });
      lines.push(escaped.join(','));
    });

    const csv = lines.join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="realtime-attendance-${safeMonth}.csv"`);
    res.send(csv);
  } catch (err) {
    console.error('GET /api/realtime-attendance/export-monthly error', err);
    res.status(500).json({ success: false, error: 'Failed to export monthly attendance' });
  }
});

// GET /api/realtime-attendance/employee-monthly?employeeCode=&month=YYYY-MM
router.get('/employee-monthly', async (req, res) => {
  try {
    const { employeeCode, month } = req.query || {};
    if (!employeeCode) {
      return res.status(400).json({ success: false, error: 'employeeCode is required' });
    }
    const data = await attendanceService.getEmployeeMonthlySummary({ employeeCode, month });
    res.json({ success: true, data });
  } catch (err) {
    console.error('GET /api/realtime-attendance/employee-monthly error', err);
    res.status(500).json({ success: false, error: 'Failed to fetch employee monthly summary' });
  }
});

// GET /api/realtime-attendance/daily-summary?date=YYYY-MM-DD
router.get('/daily-summary', async (req, res) => {
  try {
    const { date } = req.query || {};
    const data = await attendanceService.getDailyStaffSummary(date);
    res.json({ success: true, data });
  } catch (err) {
    console.error('GET /api/realtime-attendance/daily-summary error', err);
    res.status(500).json({ success: false, error: 'Failed to fetch daily summary' });
  }
});

// GET /api/realtime-attendance/unmapped-device-users
router.get('/unmapped-device-users', async (_req, res) => {
  try {
    const data = await attendanceService.getUnmappedDeviceUsers();
    res.json({ success: true, data });
  } catch (err) {
    console.error('GET /api/realtime-attendance/unmapped-device-users error', err);
    res.status(500).json({ success: false, error: 'Failed to fetch unmapped device users' });
  }
});

// POST /api/realtime-attendance/map-device-user
router.post('/map-device-user', async (req, res) => {
  try {
    const result = await attendanceService.mapDeviceUserToEmployee(req.body || {});
    res.json({ success: true, data: result });
  } catch (err) {
    console.error('POST /api/realtime-attendance/map-device-user error', err);
    res.status(400).json({ success: false, error: err.message || 'Failed to map device user' });
  }
});

// POST /api/realtime-attendance/manual
router.post('/manual', async (req, res) => {
  try {
    const record = await attendanceService.createManualAttendance(req.body || {});
    res.status(201).json({ success: true, data: record });
  } catch (err) {
    console.error('POST /api/realtime-attendance/manual error', err);
    res.status(400).json({ success: false, error: err.message || 'Failed to create manual attendance' });
  }
});

module.exports = router;
