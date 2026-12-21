const express = require('express');
const router = express.Router();
const attendanceService = require('../services/attendanceService');

// GET /attendance?from=&to=&employeeCode=&deviceId=&limit=
router.get('/', async (req, res) => {
  try {
    const { from, to, employeeCode, deviceId, limit } = req.query;
    const data = await attendanceService.listAttendance({
      from,
      to,
      employeeCode,
      deviceId,
      limit,
    });
    res.json({ success: true, data });
  } catch (err) {
    console.error('GET /attendance error', err);
    res.status(500).json({ success: false, error: 'Failed to fetch attendance' });
  }
});

// POST /attendance/manual
router.post('/manual', async (req, res) => {
  try {
    const record = await attendanceService.createManualAttendance(req.body || {});
    res.status(201).json({ success: true, data: record });
  } catch (err) {
    console.error('POST /attendance/manual error', err);
    res.status(400).json({ success: false, error: err.message || 'Failed to create manual attendance' });
  }
});

module.exports = router;
