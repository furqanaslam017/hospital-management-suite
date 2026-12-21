import React, { useState } from 'react';
import { useRealtimeAttendance } from './hooks/useRealtimeAttendance.js';
import { AttendanceLiveBoard } from './components/AttendanceLiveBoard.jsx';
import { AttendanceMiniWidget } from './components/AttendanceMiniWidget.jsx';

export default function App() {
  const [filters, setFilters] = useState({ deviceId: '', search: '' });
  const {
    attendances,
    lastEvent,
    connected,
    acknowledgeAttendance,
  } = useRealtimeAttendance();

  const filtered = attendances.filter((a) => {
    if (filters.deviceId && a.deviceId !== filters.deviceId) return false;
    if (filters.search) {
      const term = filters.search.toLowerCase();
      const haystack = [a.employeeName, a.employeeCode, a.userId]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });

  const devices = Array.from(new Set(attendances.map((a) => a.deviceId).filter(Boolean)));

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 p-4 space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Realtime Attendance Demo</h1>
          <p className="text-sm text-gray-600">
            Socket.IO client connected to Node server. You will plug these pieces into your Hospital Management System UI.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={
              'inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ' +
              (connected
                ? 'bg-green-100 text-green-800'
                : 'bg-red-100 text-red-800')
            }
          >
            <span className="mr-1 inline-block h-2 w-2 rounded-full bg-current" />
            {connected ? 'Connected' : 'Disconnected'}
          </span>
          {lastEvent && (
            <span className="text-xs text-gray-500">
              Last event: {lastEvent.employeeName || lastEvent.userId} — {lastEvent.punchType} at{' '}
              {new Date(lastEvent.timestamp).toLocaleTimeString()}
            </span>
          )}
        </div>
      </header>

      <section className="flex flex-wrap items-center gap-3 bg-white rounded-lg shadow px-4 py-3">
        <div>
          <label className="block text-xs font-semibold text-gray-500">Device</label>
          <select
            className="mt-1 rounded border border-gray-300 px-2 py-1 text-sm"
            value={filters.deviceId}
            onChange={(e) => setFilters((f) => ({ ...f, deviceId: e.target.value }))}
          >
            <option value="">All devices</option>
            {devices.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500">Search (name / code / userId)</label>
          <input
            className="mt-1 rounded border border-gray-300 px-2 py-1 text-sm min-w-[200px]"
            placeholder="Type to filter..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          />
        </div>
      </section>

      <main className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <AttendanceLiveBoard
            attendances={filtered}
            onAcknowledge={acknowledgeAttendance}
          />
        </div>
        <div className="space-y-4">
          <AttendanceMiniWidget
            attendances={attendances}
            lastEvent={lastEvent}
          />
        </div>
      </main>
    </div>
  );
}
