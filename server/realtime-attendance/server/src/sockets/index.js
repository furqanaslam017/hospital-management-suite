const { Server } = require('socket.io');
const attendanceService = require('../services/attendanceService');

let ioInstance = null;

function initSockets(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  ioInstance.on('connection', (socket) => {
    console.log('Socket connected:', socket.id);

    socket.on('attendance:ack', async (payload) => {
      try {
        const { id, ackAt, ackBy } = payload || {};
        if (!id) return;
        const updated = await attendanceService.acknowledgeAttendance(id, ackAt, ackBy || socket.id);
        if (updated) {
          ioInstance.emit('attendance:ack', updated);
        }
      } catch (err) {
        console.error('attendance:ack handler error', err);
      }
    });

    socket.on('bridge:attendance', async (data) => {
      try {
        const events = Array.isArray(data) ? data : [data];
        for (const event of events) {
          if (!event || !event.userId) continue;
          const record = await attendanceService.upsertFromBridgeEvent(event);
          if (record) {
            ioInstance.emit('attendance:scan', record);
          }
        }
      } catch (err) {
        console.error('bridge:attendance handler error', err);
      }
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected:', socket.id);
    });
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

module.exports = {
  initSockets,
  getIO,
};
