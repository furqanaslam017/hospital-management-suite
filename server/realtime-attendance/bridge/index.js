const path = require('path');
const dotenv = require('dotenv');
const { io } = require('socket.io-client');

// Load env from module root
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { normalizeLogs } = require('./normalize');

let ZKLib;
try {
  ZKLib = require('node-zklib');
} catch (e) {
  console.error('node-zklib not installed. Install it in bridge folder with `npm install`.');
}

const DEVICES = [
  {
    ip: process.env.DEVICE_IP || '192.168.1.201',
    port: parseInt(process.env.DEVICE_PORT || '4370', 10),
    password: parseInt(process.env.DEVICE_PWD || '0', 10),
    model: process.env.DEVICE_MODEL || 'K40',
  },
];
const BRIDGE_SERVER_URL = process.env.BRIDGE_SERVER_URL || 'http://localhost:4000';
const BRIDGE_MOCK = String(process.env.BRIDGE_MOCK || 'true').toLowerCase() === 'true';
const BRIDGE_POLL_INTERVAL = parseInt(process.env.BRIDGE_POLL_INTERVAL || '10000', 10);
const BRIDGE_MAX_RETRIES = parseInt(process.env.BRIDGE_MAX_RETRIES || '3', 10);
const BRIDGE_RETRY_BASE_DELAY = parseInt(process.env.BRIDGE_RETRY_BASE_DELAY || '2000', 10);
const BRIDGE_FALLBACK_TO_MOCK = String(process.env.BRIDGE_FALLBACK_TO_MOCK || 'true').toLowerCase() === 'true';

const PRIMARY_DEVICE = DEVICES[0];
const DEVICE_LABEL = PRIMARY_DEVICE
  ? `${PRIMARY_DEVICE.model}-${PRIMARY_DEVICE.ip}:${PRIMARY_DEVICE.port}`
  : 'UNKNOWN-DEVICE';

console.log('=== Realtime Attendance Bridge ===');
console.log('Server URL:', BRIDGE_SERVER_URL);
console.log('Device:', DEVICE_LABEL, 'Mock:', BRIDGE_MOCK);

// Socket.IO client with auto-reconnect
const socket = io(BRIDGE_SERVER_URL, {
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});

socket.on('connect', () => {
  console.log('✅ Bridge connected to server via Socket.IO, id =', socket.id);
});

socket.on('connect_error', (err) => {
  console.error('⚠️  Bridge connect_error:', err.message || err);
});

socket.on('disconnect', (reason) => {
  console.log('⚠️  Bridge disconnected from server:', reason);
});

function emitEvents(events) {
  const arr = Array.isArray(events) ? events : [events];
  if (!arr.length) return;

  socket.emit('bridge:attendance', arr);
  console.log(`📤 Sent ${arr.length} event(s) to server`);
}

async function runMockLoop() {
  console.log('Running in MOCK mode. Generating fake punches every', BRIDGE_POLL_INTERVAL, 'ms');
  let counter = 1;

  setInterval(() => {
    const now = new Date();
    const punchType = counter % 2 === 1 ? 'IN' : 'OUT';
    const userId = `EMP${String(100 + (counter % 5)).padStart(4, '0')}`;

    const event = {
      deviceId: DEVICE_LABEL,
      userId,
      timestamp: now.toISOString(),
      punchType,
      raw: {
        mock: true,
        seq: counter,
      },
    };

    console.log('🧪 MOCK punch:', event.userId, punchType, event.timestamp);
    emitEvents(event);
    counter += 1;
  }, BRIDGE_POLL_INTERVAL);
}

async function connectToDevice(device) {
  console.log(`🔌 Connecting to ${device.model} at ${device.ip}:${device.port}`);

  try {
    const zk = new ZKLib(
      device.ip,
      device.port,
      10000,
      4000,
      device.password
    );

    await zk.createSocket();
    console.log(`✅ Successfully connected to ${device.model}`);
    return zk;
  } catch (e) {
    console.error(`❌ Failed to connect to ${device.model}:`, e?.message || e);
    return null;
  }
}

async function connectToDeviceWithRetry(device, maxRetries = BRIDGE_MAX_RETRIES) {
  let lastError = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    console.log(`🔌 Connection attempt ${attempt}/${maxRetries} for ${device.model} at ${device.ip}:${device.port}`);

    const zk = await connectToDevice(device);
    if (zk) {
      return zk;
    }

    lastError = new Error(`Failed after ${maxRetries} attempts`);

    if (attempt < maxRetries) {
      const delay = BRIDGE_RETRY_BASE_DELAY * Math.pow(2, attempt - 1);
      console.log(`⏳ Retrying in ${delay}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  console.error(`❌ All ${maxRetries} connection attempts failed for ${device.model}`);
  return null;
}

async function runDeviceLoop() {
  if (!ZKLib) {
    console.error('node-zklib not available; cannot connect to device.');
    if (BRIDGE_FALLBACK_TO_MOCK) {
      console.log('🔄 Falling back to MOCK mode due to missing node-zklib');
      runMockLoop();
      return;
    }
    process.exit(1);
  }

  console.log(`🚀 Starting device loop for ${DEVICES.length} device(s)`);

  let connectedCount = 0;

  for (const device of DEVICES) {
    const zk = await connectToDeviceWithRetry(device);
    if (zk) {
      startPolling(zk, device);
      connectedCount++;
    } else {
      console.error(`⚠️ Skipping ${device.model} - connection failed after retries`);
    }
  }

  if (connectedCount === 0 && BRIDGE_FALLBACK_TO_MOCK) {
    console.log('🔄 No devices connected. Falling back to MOCK mode for development.');
    runMockLoop();
  } else if (connectedCount === 0) {
    console.error('❌ No devices connected and mock fallback is disabled. Exiting.');
    process.exit(1);
  }
}

function startPolling(zk, device) {
  const processedKeys = new Set();
  const deviceId = `${device.model}-${device.ip}:${device.port}`;

  console.log(`📡 Starting polling for ${deviceId}`);

  async function pollOnce() {
    try {
      const res = await zk.getAttendances();
      const logs = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];

      if (!logs.length) {
        return;
      }

      console.log(`📦 ${device.model} returned ${logs.length} raw log(s)`);

      const normalized = normalizeLogs(logs, deviceId);
      if (!normalized.length) {
        console.log(`⚠️  All ${logs.length} log(s) from ${device.model} were discarded during normalization (missing userId or timestamp).`);
        return;
      }

      if (normalized.length < logs.length) {
        console.log(`⚠️  Normalized ${normalized.length}/${logs.length} log(s) from ${device.model}`);
      }

      const fresh = [];
      for (const ev of normalized) {
        const key = `${ev.userId}_${ev.timestamp}`;
        if (processedKeys.has(key)) {
          console.log(`⏭️  Skipping already processed log: ${key}`);
          continue;
        }

        processedKeys.add(key);
        console.log(`✓ Processing: ID ${ev.userId} at ${ev.timestamp}`);
        fresh.push(ev);
      }

      if (fresh.length) {
        console.log(`📥 Received ${fresh.length} new attendance log(s) from ${device.model}`);
        emitEvents(fresh);
      }
    } catch (e) {
      console.error(`⚠️ Error polling ${device.model}:`, e?.message || e);
    }
  }

  // Start interval polling
  setInterval(pollOnce, BRIDGE_POLL_INTERVAL);
  pollOnce();
}

if (BRIDGE_MOCK) {
  runMockLoop();
} else {
  runDeviceLoop().catch((e) => {
    console.error('Fatal error in bridge:', e);
    process.exit(1);
  });
}
