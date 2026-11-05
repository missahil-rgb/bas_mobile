import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const connectSocket = (token: string, apiUrl: string): Socket => {
  const socketUrl = apiUrl.replace(/\/api\/?$/, '');

  if (socket) {
    if (token && (!socket.auth || (socket.auth as any).token !== token)) {
      socket.auth = { token };
    }
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }

  socket = io(socketUrl, {
    auth: { token },
    transports: ['polling', 'websocket'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 3000,
  });

  socket.on('connect', () => {
    // Connected to server socket
  });

  socket.on('connect_error', (err) => {
    console.warn('Socket connection error:', err?.message || err);
  });

  return socket;
};

export const getSocket = (): Socket | null => socket;

export const disconnectSocket = (): void => {
  if (socket) {
    try {
      socket.disconnect();
    } catch {}
    socket = null;
  }
};
