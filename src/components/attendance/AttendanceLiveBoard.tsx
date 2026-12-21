import React from 'react';
import type { RealtimeAttendanceEvent } from '@/hooks/useRealtimeAttendance';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';

interface Props {
  attendances: RealtimeAttendanceEvent[];
  onAcknowledge?: (id: string) => void;
}

const AttendanceLiveBoard: React.FC<Props> = ({ attendances, onAcknowledge }) => {
  const rows = attendances || [];

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="text-base">Live Attendance Board</CardTitle>
          <CardDescription>Newest punches first. Click Ack to mark as seen.</CardDescription>
        </div>
        <Badge variant="outline" className="tabular-nums shrink-0">
          Events: {rows.length}
        </Badge>
      </CardHeader>

      <CardContent className="flex-1 overflow-hidden">
        <div className="h-full overflow-auto border border-border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Employee</TableHead>
                <TableHead>Code / UserId</TableHead>
                <TableHead>Device</TableHead>
                <TableHead>Punch</TableHead>
                <TableHead>Ack</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="px-3 py-8 text-center text-muted-foreground text-sm">
                    Waiting for events from device/bridge...
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => {
                const ts = row.timestamp ? new Date(row.timestamp) : null;
                const isAcked = !!row.ackAt;

                return (
                  <TableRow key={row.id}>
                    <TableCell className="whitespace-nowrap text-xs">
                      {ts ? (
                        <>
                          <div className="font-mono tabular-nums text-foreground">
                            {ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </div>
                          <div className="text-xs text-muted-foreground tabular-nums">{ts.toLocaleDateString()}</div>
                        </>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell className="font-medium text-foreground">
                      {row.employeeName || 'Unknown'}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="text-foreground tabular-nums">{row.employeeCode || '-'}</div>
                      <div className="text-xs text-muted-foreground tabular-nums">UserId: {row.userId}</div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {row.deviceId}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          row.punchType === 'IN'
                            ? 'success'
                            : row.punchType === 'OUT'
                            ? 'default'
                            : 'secondary'
                        }
                      >
                        {row.punchType || 'UNKNOWN'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {isAcked ? (
                        <span className="text-emerald-600 dark:text-emerald-400 text-xs font-medium tabular-nums">
                          Ack {new Date(row.ackAt as string).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => row.id && onAcknowledge && onAcknowledge(row.id)}
                        >
                          Ack
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};

export default AttendanceLiveBoard;
