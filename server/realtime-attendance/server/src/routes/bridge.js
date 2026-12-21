const express = require('express');
const router = express.Router();
const attendanceService = require('../services/attendanceService');
const { getIO } = require('../sockets');

// POST /bridge/attendance
// Accepts either a single event object or { events: [...] }
router.post('/attendance', async (req, res) => {
  try {
    const payload = req.body || {};
    const events = Array.isArray(payload)
      ? payload
      : Array.isArray(payload.events)
        ? payload.events
        : [payload];

    const io = getIO();
    const saved = [];

    for (const event of events) {
      if (!event || !event.userId) continue;
      const record = await attendanceService.upsertFromBridgeEvent(event);
      saved.push(record);
      if (io && record) {
        io.emit('attendance:scan', record);
      }
    }

    res.json({ success: true, count: saved.length, data: saved });
  } catch (err) {
    console.error('POST /bridge/attendance error', err);
    res.status(400).json({ success: false, error: err.message || 'Failed to process bridge events' });
  }
});

module.exports = router;
