import React from 'react';

export function AttendanceMiniWidget({ attendances, lastEvent }) {
  const rows = attendances || [];
  const today = new Date().toISOString().slice(0, 10);
  const todayEvents = rows.filter((r) => (r.timestamp || '').startsWith(today));
  const inCount = todayEvents.filter((r) => r.punchType === 'IN').length;
  const outCount = todayEvents.filter((r) => r.punchType === 'OUT').length;

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h2 className="text-base font-semibold mb-2">Today Attendance Snapshot</h2>
      <div className="flex items-center justify-between mb-3 text-sm">
        <div>
          <div className="text-gray-500 text-xs">Events today</div>
          <div className="text-xl font-bold">{todayEvents.length}</div>
        </div>
        <div className="text-xs space-y-1 text-gray-700">
          <div>
            <span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-1" />
            IN: {inCount}
          </div>
          <div>
            <span className="inline-block w-2 h-2 rounded-full bg-blue-500 mr-1" />
            OUT: {outCount}
          </div>
        </div>
      </div>

      <div className="border-t border-gray-200 pt-2 mt-2 text-xs">
        <div className="font-semibold mb-1 text-gray-700">Last punch</div>
        {lastEvent ? (
          <div>
            <div className="font-medium">
              {lastEvent.employeeName || lastEvent.userId || 'Unknown'}
            </div>
            <div className="text-gray-500">
              {lastEvent.punchType} at{' '}
              {new Date(lastEvent.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
            <div className="text-[10px] text-gray-400 mt-1">Device: {lastEvent.deviceId}</div>
          </div>
        ) : (
          <div className="text-gray-400">No events yet.</div>
        )}
      </div>
    </div>
  );
}
