import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { API_URL } from '@/lib/api';

export interface RealtimeAttendanceEvent {
  id?: string;
  deviceId?: string;
  userId?: string;
  employeeId?: string;
  employeeCode?: string;
  employeeName?: string;
  timestamp?: string;
  punchType?: 'IN' | 'OUT' | 'UNKNOWN' | string;
  receivedAt?: string;
  ackAt?: string;
  ackBy?: string;
  meta?: any;
}

function getSocketUrl(): string {
  if (typeof window !== 'undefined') {
    const w = window as any;
    if (w.ELECTRON_SOCKET_URL) return String(w.ELECTRON_SOCKET_URL);
    if (w.__SOCKET_URL__) return String(w.__SOCKET_URL__);
  }
  if (API_URL) return API_URL;
  return 'http://127.0.0.1:5002';
}

export function useRealtimeAttendance() {
  const [connected, setConnected] = useState(false);
  const [attendances, setAttendances] = useState<RealtimeAttendanceEvent[]>([]);
  const [lastEvent, setLastEvent] = useState<RealtimeAttendanceEvent | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const url = getSocketUrl();
    const socket: Socket = io(url, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('attendance:scan', (payload: RealtimeAttendanceEvent | RealtimeAttendanceEvent[]) => {
      if (!payload) return;
      setAttendances((prev) => {
        const map = new Map<string, RealtimeAttendanceEvent>();
        const add = (item?: RealtimeAttendanceEvent) => {
          if (!item) return;
          const id = item.id || `${item.deviceId || ''}_${item.userId || ''}_${item.timestamp || ''}`;
          map.set(id, { ...item, id });
        };
        prev.forEach(add);
        if (Array.isArray(payload)) {
          payload.forEach(add);
        } else {
          add(payload);
        }
        const arr = Array.from(map.values());
        arr.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());
        return arr;
      });
      const last = Array.isArray(payload) ? payload[payload.length - 1] : payload;
      setLastEvent(last || null);
    });

    socket.on('attendance:ack', (payload: RealtimeAttendanceEvent | RealtimeAttendanceEvent[]) => {
      if (!payload) return;
      setAttendances((prev) => {
        const map = new Map<string, RealtimeAttendanceEvent>();
        prev.forEach((item) => {
          const id = item.id || `${item.deviceId || ''}_${item.userId || ''}_${item.timestamp || ''}`;
          map.set(id, { ...item, id });
        });
        const incoming = Array.isArray(payload) ? payload : [payload];
        incoming.forEach((item) => {
          if (!item) return;
          const id = item.id || `${item.deviceId || ''}_${item.userId || ''}_${item.timestamp || ''}`;
          const existing = map.get(id) || {};
          map.set(id, { ...(existing as RealtimeAttendanceEvent), ...item, id });
        });
        return Array.from(map.values());
      });
    });

    return () => {
      socket.off('attendance:scan');
      socket.off('attendance:ack');
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const acknowledgeAttendance = (id: string) => {
    if (!id || !socketRef.current) return;
    const ackAt = new Date().toISOString();
    socketRef.current.emit('attendance:ack', { id, ackAt });
  };

  return {
    connected,
    attendances,
    lastEvent,
    acknowledgeAttendance,
  };
}
