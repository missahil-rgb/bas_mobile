import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const connectSocket = (token: string, apiUrl: string): Socket => {
  const socketUrl = apiUrl.replace(/\/api\/?$/, '');

  if (socket) {
    if (token && (!socket.auth || (socket.auth as any).token !== token)) {
      socket.auth = { token };
      if (socket.connected) {
        socket.disconnect().connect();
      }
    }
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }

  socket = io(socketUrl, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 20,
    reconnectionDelay: 1000,
    timeout: 10000,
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

export const emitFmsTaskCompleted = (payload: {
  taskId: string;
  action: string;
  data?: any;
  result?: any;
}): void => {
  try {
    if (socket && socket.connected) {
      socket.emit('fms_task_completed', {
        ...payload,
        timestamp: new Date().toISOString(),
      });
    }
  } catch (err) {
    console.warn('Failed to emit fms_task_completed over socket:', err);
  }
};

export const disconnectSocket = (): void => {
  if (socket) {
    try {
      socket.disconnect();
    } catch {}
    socket = null;
  }
};
