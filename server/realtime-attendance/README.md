# Realtime Attendance Module

Standalone realtime attendance package for React/Electron Hospital Management System using **Node/Express + Socket.IO + MongoDB + ZKTeco bridge**.

This is extracted conceptually from your Next.js ERP attendance + K50 flows and packaged so you can drop it into a MongoDB-based desktop app.

## Features

- **Server (Node/Express + Socket.IO)**
  - REST API for attendance history and manual entries.
  - Socket.IO broadcasts `attendance:scan` to all connected clients.
  - Handles `attendance:ack` from clients.
  - Bridge HTTP endpoint (`POST /bridge/attendance`) for ZKTeco bridge or mock.
  - MongoDB storage for `attendances` and `employees`.
- **Bridge (ZKTeco device connector)**
  - Connects to ZKTeco K40/K50 style devices via TCP port **4370** by default.
  - Supports **real-time logs** (push) and **polling** fallback.
  - Normalizes payload:
    ```json
    {
      "deviceId": "K40-192.168.1.201",
      "userId": "EMP1234",
      "timestamp": "2025-11-17T08:12:23.000Z",
      "punchType": "IN",
      "raw": { }
    }
    ```
  - Sends events to server via Socket.IO `bridge:attendance` (with retries).
  - **Mock mode** (`BRIDGE_MOCK=true`) to simulate punches every ~10s.
- **Client (React)**
  - `useRealtimeAttendance()` hook using Socket.IO client.
  - `AttendanceLiveBoard` component for full-screen live view.
  - `AttendanceMiniWidget` for dashboard usage.
  - Plain JavaScript + Tailwind-friendly classes, Electron-ready.
- **Docker & Scripts**
  - `docker-compose.yml` to run MongoDB + server + mock bridge + client.
  - Example `.env.example` for DEVICE_IP/PORT, DB_URL, SOCKET_PORT, etc.
- **Tests & Docs**
  - Basic unit tests for bridge normalization & server socket.
  - Integration flow (mock bridge → server → client).
  - Device setup and Electron integration notes.

## Directory Structure

```text
realtime-attendance/
  README.md
  .env.example
  docker-compose.yml

  server/
    package.json
    src/
      index.js
      config.js
      models/
        Attendance.js
        Employee.js
      services/
        attendanceService.js
      routes/
        attendance.js
        bridge.js
      sockets/
        index.js

  bridge/
    package.json
    index.js
    normalize.js

  client/
    package.json
    vite.config.js
    index.html
    src/
      main.jsx
      App.jsx
      hooks/
        useRealtimeAttendance.js
      components/
        AttendanceLiveBoard.jsx
        AttendanceMiniWidget.jsx

  migrations/
    createAttendanceCollections.js

  docs/
    INTEGRATION.md

  docker/
    server.Dockerfile
    bridge.Dockerfile
    client.Dockerfile

  tests/
    server.socket.test.js
    bridge.normalize.test.js
```

## Quick Start (local, no Docker)

1. **Create env file**

   ```bash
   cp .env.example .env
   # then edit DB_URL, DEVICE_IP, etc.
   ```

2. **Run MongoDB** (you can keep using your existing local MongoDB / Compass).

3. **Start server**

   ```bash
   cd server
   npm install
   npm run start
   ```

4. **Run bridge in mock mode**

   ```bash
   cd ../bridge
   npm install
   BRIDGE_MOCK=true node index.js
   ```

5. **Start React client** (demo UI)

   ```bash
   cd ../client
   npm install
   npm run dev
   ```

Then open the client in the browser; you should see `attendance:scan` events coming from the mock bridge in realtime.

For Electron, you will embed the client pieces (`useRealtimeAttendance`, `AttendanceLiveBoard`, `AttendanceMiniWidget`) into your existing renderer and run the server/bridge as background Node processes.
