import React from 'react';

export function AttendanceLiveBoard({ attendances, onAcknowledge }) {
  const rows = attendances || [];

  return (
    <div className="bg-white rounded-lg shadow p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-lg font-semibold">Live Attendance Board</h2>
          <p className="text-xs text-gray-500">Newest punches first. Click Ack to mark as seen.</p>
        </div>
        <div className="text-xs text-gray-500">Total events: {rows.length}</div>
      </div>

      <div className="flex-1 overflow-auto border border-gray-200 rounded">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-gray-600">Time</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600">Employee</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600">Code / UserId</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600">Device</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600">Punch</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600">Ack</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-gray-400 text-sm">
                  Waiting for events from bridge...
                </td>
              </tr>
            )}
            {rows.map((row) => {
              const ts = row.timestamp ? new Date(row.timestamp) : null;
              const isAcked = !!row.ackAt;

              return (
                <tr
                  key={row.id}
                  className={
                    'border-t border-gray-100 ' +
                    (row.punchType === 'IN'
                      ? 'bg-green-50'
                      : row.punchType === 'OUT'
                      ? 'bg-blue-50'
                      : 'bg-white')
                  }
                >
                  <td className="px-3 py-2 whitespace-nowrap text-xs">
                    {ts ? (
                      <>
                        <div className="font-mono">
                          {ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </div>
                        <div className="text-[10px] text-gray-500">{ts.toLocaleDateString()}</div>
                      </>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <div className="text-sm font-medium">
                      {row.employeeName || 'Unknown'}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-xs text-gray-700">
                    <div>{row.employeeCode || '-'}</div>
                    <div className="text-[10px] text-gray-400">UserId: {row.userId}</div>
                  </td>
                  <td className="px-3 py-2 text-xs text-gray-700">
                    {row.deviceId}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={
                        'inline-flex items-center rounded-full px-2 py-1 text-[10px] font-semibold ' +
                        (row.punchType === 'IN'
                          ? 'bg-green-100 text-green-800'
                          : row.punchType === 'OUT'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-gray-100 text-gray-700')
                      }
                    >
                      {row.punchType || 'UNKNOWN'}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {isAcked ? (
                      <div className="text-green-600 text-[10px]">
                        Ack at {new Date(row.ackAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    ) : (
                      <button
                        className="rounded bg-gray-800 text-white px-2 py-1 text-[10px] hover:bg-gray-900"
                        onClick={() => onAcknowledge && onAcknowledge(row.id)}
                      >
                        Ack
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
