// Simple Socket.IO connectivity test
// Usage: start the server first, then run this script.

const { io } = require('socket.io-client');

const url = process.env.TEST_SOCKET_URL || 'http://localhost:4000';

const socket = io(url, {
  transports: ['websocket', 'polling'],
  reconnection: false,
  timeout: 5000,
});

let done = false;

socket.on('connect', () => {
  console.log('server.socket.test: connected to', url, 'socket id =', socket.id);
  done = true;
  socket.disconnect();
});

socket.on('connect_error', (err) => {
  console.error('server.socket.test: connect_error', err.message || err);
  process.exit(1);
});

setTimeout(() => {
  if (!done) {
    console.error('server.socket.test: timeout connecting to', url);
    process.exit(1);
  }
}, 7000);
