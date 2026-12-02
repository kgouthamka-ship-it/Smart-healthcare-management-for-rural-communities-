import { Server as SocketServer, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import { config } from '../config';

let io: SocketServer | null = null;

export const initializeSocket = (server: HttpServer): SocketServer => {
  io = new SocketServer(server, {
    cors: {
      origin: config.corsOrigin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket: Socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Join room for real-time updates
    socket.on('joinRoom', (room: string) => {
      socket.join(room);
      console.log(`Socket ${socket.id} joined room: ${room}`);
    });

    socket.on('leaveRoom', (room: string) => {
      socket.leave(room);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });

  console.log('✅ Socket.IO initialized');
  return io;
};

export const getIO = (): SocketServer | null => io;

// Emit events
export const emitNewVitalReading = (patientId: string, data: any): void => {
  if (io) {
    io.emit('newVitalReading', { patientId, data });
    io.to(`patient:${patientId}`).emit('newVitalReading', { patientId, data });
  }
};

export const emitRiskUpdated = (patientId: string, data: any): void => {
  if (io) {
    io.emit('riskUpdated', { patientId, data });
    io.to(`patient:${patientId}`).emit('riskUpdated', { patientId, data });
  }
};

export const emitNewAlert = (data: any): void => {
  if (io) {
    io.emit('newAlert', data);
  }
};

export const emitDeviceStatusChanged = (deviceId: string, status: string): void => {
  if (io) {
    io.emit('deviceStatusChanged', { deviceId, status });
  }
};

export const emitNotification = (userId: string, data: any): void => {
  if (io) {
    io.to(`user:${userId}`).emit('notification', data);
  }
};
