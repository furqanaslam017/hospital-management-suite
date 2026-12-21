# Realtime Attendance Module – Integration Guide

This guide explains how to plug the **realtime-attendance** module into your Hospital Management System that uses **MongoDB (Compass)** and runs as an **Electron desktop app**.

---

## 1. Components Overview

- **Server (`/server`)**
  - Node/Express + Socket.IO.
  - MongoDB models: `Attendance`, `Employee`, `DeviceUser`.
  - REST endpoints:
    - `GET /attendance` — list history.
    - `POST /attendance/manual` — manual entries.
    - `POST /bridge/attendance` — HTTP bridge endpoint (optional, we mainly use Socket.IO `bridge:attendance`).
    - `GET /device-users/unmapped` — list device users that are not mapped to employees.
    - `POST /device-users/map` — create/mapping between device user and employee.
  - Socket.IO events:
    - **Server → Client:** `attendance:scan` (new attendance record).
    - **Client → Server:** `attendance:ack` (mark as acknowledged).

- **Bridge (`/bridge`)**
  - Connects to ZKTeco K40/K50 via TCP on **port 4370** (default from ZKTeco docs).
  - Uses `node-zklib`.
  - Normalizes raw logs to:
    ```json
    {
      "deviceId": "K40-192.168.1.201:4370",
      "userId": "EMP1234",
      "timestamp": "2025-11-17T08:12:23.000Z",
      "punchType": "IN",
      "raw": { /* full device log */ }
    }
    ```
  - Emits events to server via Socket.IO: `bridge:attendance`.
  - **Mock mode** (`BRIDGE_MOCK=true`) simulates punches without a real device.

- **Client (`/client`)**
  - React (Vite) demo using:
    - `useRealtimeAttendance()` hook.
    - `AttendanceLiveBoard` (full view).
    - `AttendanceMiniWidget` (dashboard widget).
  - You copy these hook/components into your Electron renderer and style to match your app.

---

## 2. MongoDB Schema & Mapping

### 2.1 Collections

- **Attendance**
  - Fields:
    - `deviceId: string`
    - `deviceUserId: string` (raw user ID from device)
    - `employeeId: ObjectId | null`
    - `employeeCode: string | null`
    - `employeeName: string | null`
    - `timestamp: Date`
    - `punchType: 'IN' | 'OUT' | 'UNKNOWN'`
    - `date: string` (YYYY-MM-DD)
    - `meta: any`
    - `ackAt?: Date`
    - `ackBy?: string`

- **Employee** (module-local helper; you can adapt to your existing schema)
  - Fields:
    - `employeeCode: string` (e.g. EMP-001)
    - `name: string`
    - `firstName?: string`
    - `lastName?: string`
    - `department?: string`
    - `role?: string`
    - `biometricId?: string`
    - `deviceUserId?: string`

- **DeviceUser**
  - Tracks K50 device users that are **not yet mapped** to employees.
  - Fields:
    - `deviceUserId: string`
    - `biometricId?: string`
    - `deviceId?: string`
    - `firstSeenAt?: Date`
    - `lastPunchAt?: Date`
    - `punchCount?: number`
    - `mappedEmployeeId?: ObjectId`

### 2.2 Migration / Index Setup

Run once to create collections & indexes:

```bash
cd realtime-attendance
node migrations/createAttendanceCollections.js
```

This uses `DB_URL` from `.env` and will create indexes on Attendance, Employee, and DeviceUser.

---

## 3. Device Setup (ZKTeco K40/K50)

### 3.1 Network / Port

- Default ZKTeco port: **4370** (TCP, sometimes UDP). Source: zkteco.eu
- Configure in `.env`:

```env
DEVICE_IP=192.168.1.201
DEVICE_PORT=4370
DEVICE_PWD=0
```

- Make sure:
  - Device and server/bridge machine are on the same LAN.
  - Firewall allows outbound 4370 from bridge machine to device.
  - Do **not** expose 4370 on the public internet.

### 3.2 Push vs Polling

- Some firmwares support **real-time push**; others only polling.
- This bridge currently uses **polling** via `getAttendances()` every `BRIDGE_POLL_INTERVAL` ms.
- If you want to use `getRealTimeLogs` in the future, you can extend `bridge/index.js` accordingly.

### 3.3 Unmapped Users Flow

1. Enroll users on device (User ID should match or be mappable to your employee codes).
2. When they punch, bridge sends events.
3. If a userId is not mapped to any employee, the server stores a `DeviceUser` record.
4. View unmapped users:

   ```http
   GET /device-users/unmapped
   ```

5. Map them to employees (and optionally create employee record):

   ```http
   POST /device-users/map
   Content-Type: application/json

   {
     "deviceUserId": "123",
     "employeeCode": "EMP-1234",
     "name": "Ali Khan",
     "department": "OPD"
   }
   ```

---

## 4. Server & Bridge – How They Talk

- Bridge connects to server via Socket.IO (`BRIDGE_SERVER_URL`).
- For each device log, bridge emits:

```js
socket.emit('bridge:attendance', {
  deviceId: 'K40-192.168.1.201:4370',
  userId: 'EMP1234',
  timestamp: '2025-11-17T08:12:23.000Z',
  punchType: 'IN',
  raw: { /* raw device log */ }
});
```

- Server receives this, resolves employee mapping, saves into MongoDB and emits to all clients:

```js
io.emit('attendance:scan', savedAttendanceRecord);
```

- Client can acknowledge:

```js
socket.emit('attendance:ack', { id: '<attendance-id>', ackAt: new Date().toISOString() });
```

- Server updates the record and re-broadcasts `attendance:ack`.

---

## 5. React / Electron Integration

### 5.1 Using the Hook in Your Hospital React UI

Copy from this module into your app:

- `client/src/hooks/useRealtimeAttendance.js`
- `client/src/components/AttendanceLiveBoard.jsx`
- `client/src/components/AttendanceMiniWidget.jsx`

Example usage inside your own component:

```jsx
import { useRealtimeAttendance } from './hooks/useRealtimeAttendance';
import { AttendanceLiveBoard } from './components/AttendanceLiveBoard';

function AttendancePage() {
  const { attendances, lastEvent, connected, acknowledgeAttendance } = useRealtimeAttendance();

  return (
    <div>
      <h1>Realtime Attendance</h1>
      <p>Status: {connected ? 'Connected' : 'Disconnected'}</p>
      <AttendanceLiveBoard
        attendances={attendances}
        onAcknowledge={acknowledgeAttendance}
      />
    </div>
  );
}
```

### 5.2 Electron Renderer vs Main

- **Server & Bridge** should run as **child Node processes** from the Electron **main** process.
- The React UI (renderer) will connect to `http://localhost:SOCKET_PORT`.

Example `main.js` snippet:

```js
const { app, BrowserWindow } = require('electron');
const { spawn } = require('child_process');

let serverProc;
let bridgeProc;

function startBackend() {
  serverProc = spawn('node', ['realtime-attendance/server/src/index.js'], {
    cwd: __dirname,
    env: { ...process.env, DB_URL: 'mongodb://localhost:27017/hospital_attendance', HTTP_PORT: '4000' },
  });

  bridgeProc = spawn('node', ['realtime-attendance/bridge/index.js'], {
    cwd: __dirname,
    env: { ...process.env, BRIDGE_SERVER_URL: 'http://localhost:4000', BRIDGE_MOCK: 'true' },
  });
}

app.whenReady().then(() => {
  startBackend();
  const win = new BrowserWindow({
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  });
  win.loadURL('http://localhost:5173');
});

app.on('will-quit', () => {
  if (serverProc) serverProc.kill();
  if (bridgeProc) bridgeProc.kill();
});
```

In your renderer, you can set:

```js
window.ELECTRON_SOCKET_URL = 'http://localhost:4000';
```

so the hook uses the correct URL.

---

## 6. Running with Docker

From `realtime-attendance/`:

```bash
cp .env.example .env
# edit DEVICE_IP / DB_URL as needed

docker compose up --build
```

This starts:

- `mongo` (MongoDB)
- `attendance-server` (Node/Express + Socket.IO)
- `attendance-bridge` (mock bridge by default)
- `attendance-client` (Vite build served via `serve` on port 5173)

Open: `http://localhost:5173` to see realtime events.

---

## 7. REST & curl Examples

### 7.1 Get Attendance History

```bash
curl "http://localhost:4000/attendance?limit=50"
```

### 7.2 Manual Attendance Entry

```bash
curl -X POST "http://localhost:4000/attendance/manual" \
  -H "Content-Type: application/json" \
  -d '{
    "employeeCode": "EMP-1234",
    "employeeName": "Ali Khan",
    "timestamp": "2025-11-17T08:12:23.000Z",
    "punchType": "IN"
  }'
```

### 7.3 List Unmapped Device Users

```bash
curl "http://localhost:4000/device-users/unmapped"
```

### 7.4 Map Device User to Employee

```bash
curl -X POST "http://localhost:4000/device-users/map" \
  -H "Content-Type: application/json" \
  -d '{
    "deviceUserId": "123",
    "employeeCode": "EMP-1234",
    "name": "Ali Khan",
    "department": "OPD"
  }'
```

---

## 8. Security Notes

- Keep server+bridge on **LAN**.
- For remote sites, use **VPN** or **SSH tunnel**; do not open device port 4370 to internet.
- Add proper authentication/authorization around the REST & Socket.IO endpoints before production (JWT, API keys, or your hospital system auth).
