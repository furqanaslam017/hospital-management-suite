import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

function getSocketUrl() {
  if (typeof window !== 'undefined') {
    if (window.ELECTRON_SOCKET_URL) return window.ELECTRON_SOCKET_URL;
    if (window.__SOCKET_URL__) return window.__SOCKET_URL__;
  }
  if (typeof __SOCKET_URL__ !== 'undefined') return __SOCKET_URL__;
  return 'http://localhost:4000';
}

export function useRealtimeAttendance() {
  const [connected, setConnected] = useState(false);
  const [attendances, setAttendances] = useState([]);
  const [lastEvent, setLastEvent] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    const url = getSocketUrl();
    const socket = io(url, {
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

    socket.on('attendance:scan', (payload) => {
      if (!payload) return;
      setAttendances((prev) => {
        const map = new Map();
        const add = (item) => {
          if (!item) return;
          const id = item.id || `${item.deviceId}_${item.userId}_${item.timestamp}`;
          map.set(id, { ...item, id });
        };
        prev.forEach(add);
        if (Array.isArray(payload)) {
          payload.forEach(add);
        } else {
          add(payload);
        }
        const arr = Array.from(map.values());
        arr.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        return arr;
      });
      setLastEvent((Array.isArray(payload) ? payload[payload.length - 1] : payload) || null);
    });

    socket.on('attendance:ack', (payload) => {
      if (!payload) return;
      setAttendances((prev) => {
        const map = new Map();
        prev.forEach((item) => {
          const id = item.id || `${item.deviceId}_${item.userId}_${item.timestamp}`;
          map.set(id, { ...item, id });
        });
        const incoming = Array.isArray(payload) ? payload : [payload];
        incoming.forEach((item) => {
          if (!item) return;
          const id = item.id || `${item.deviceId}_${item.userId}_${item.timestamp}`;
          const existing = map.get(id) || {};
          map.set(id, { ...existing, ...item, id });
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

  const acknowledgeAttendance = (id) => {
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
