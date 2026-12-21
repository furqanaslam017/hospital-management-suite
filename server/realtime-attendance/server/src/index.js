const http = require('http');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { DB_URL, HTTP_PORT } = require('./config');
const { initSockets } = require('./sockets');

const attendanceRoutes = require('./routes/attendance');
const bridgeRoutes = require('./routes/bridge');
const deviceUserRoutes = require('./routes/deviceUsers');

async function start() {
  await mongoose.connect(DB_URL, {
    serverSelectionTimeoutMS: 5000,
  });
  console.log('✅ Connected to MongoDB at', DB_URL);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/health', (req, res) => {
    res.json({ ok: true, status: 'attendance-server', time: new Date().toISOString() });
  });

  app.use('/attendance', attendanceRoutes);
  app.use('/bridge', bridgeRoutes);
  app.use('/device-users', deviceUserRoutes);

  const server = http.createServer(app);
  initSockets(server);

  server.listen(HTTP_PORT, () => {
    console.log(`🚀 Realtime attendance server listening on http://localhost:${HTTP_PORT}`);
  });

  const shutdown = (signal) => {
    console.log(`Received ${signal}, shutting down...`);
    server.close(() => {
      mongoose.connection.close(false, () => {
        process.exit(0);
      });
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('Failed to start attendance server', err);
  process.exit(1);
});
