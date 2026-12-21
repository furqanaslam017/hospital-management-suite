const express = require('express');
const router = express.Router();
const attendanceService = require('../services/attendanceService');

// GET /device-users/unmapped
router.get('/unmapped', async (req, res) => {
  try {
    const data = await attendanceService.getUnmappedDeviceUsers();
    res.json({ success: true, data });
  } catch (err) {
    console.error('GET /device-users/unmapped error', err);
    res.status(500).json({ success: false, error: 'Failed to fetch unmapped device users' });
  }
});

// POST /device-users/map
router.post('/map', async (req, res) => {
  try {
    const result = await attendanceService.mapDeviceUserToEmployee(req.body || {});
    res.json({ success: true, data: result });
  } catch (err) {
    console.error('POST /device-users/map error', err);
    res.status(400).json({ success: false, error: err.message || 'Failed to map device user' });
  }
});

module.exports = router;
