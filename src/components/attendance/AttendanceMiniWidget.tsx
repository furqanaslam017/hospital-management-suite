import React from 'react';
import type { RealtimeAttendanceEvent } from '@/hooks/useRealtimeAttendance';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface Props {
  attendances: RealtimeAttendanceEvent[];
  lastEvent: RealtimeAttendanceEvent | null;
}

const AttendanceMiniWidget: React.FC<Props> = ({ attendances, lastEvent }) => {
  const rows = attendances || [];
  const today = new Date().toISOString().slice(0, 10);
  const todayEvents = rows.filter((r) => (r.timestamp || '').startsWith(today));
  const inCount = todayEvents.filter((r) => r.punchType === 'IN').length;
  const outCount = todayEvents.filter((r) => r.punchType === 'OUT').length;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Today Attendance Snapshot</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-3 text-sm">
          <div>
            <div className="text-muted-foreground text-xs">Events today</div>
            <div className="text-2xl font-bold text-foreground tabular-nums">{todayEvents.length}</div>
          </div>
          <div className="text-xs space-y-1 text-foreground tabular-nums">
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
              IN: {inCount}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-primary" />
              OUT: {outCount}
            </div>
          </div>
        </div>

        <div className="border-t border-border pt-3 mt-auto text-xs flex-1">
          <div className="font-semibold mb-1 text-foreground">Last punch</div>
          {lastEvent ? (
            <div className="space-y-0.5">
              <div className="font-medium text-foreground">
                {lastEvent.employeeName || lastEvent.userId || 'Unknown'}
              </div>
              <div className="text-muted-foreground tabular-nums">
                {lastEvent.punchType} at{' '}
                {new Date(lastEvent.timestamp as string).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
              <div className="text-xs text-muted-foreground mt-1">Device: {lastEvent.deviceId}</div>
            </div>
          ) : (
            <div className="text-muted-foreground">No events yet.</div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default AttendanceMiniWidget;
