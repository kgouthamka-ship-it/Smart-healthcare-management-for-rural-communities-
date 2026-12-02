import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  latestVitalsUpdate: any;
  latestRiskUpdate: any;
  latestAlert: any;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
  latestVitalsUpdate: null,
  latestRiskUpdate: null,
  latestAlert: null,
});

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [latestVitalsUpdate, setLatestVitalsUpdate] = useState<any>(null);
  const [latestRiskUpdate, setLatestRiskUpdate] = useState<any>(null);
  const [latestAlert, setLatestAlert] = useState<any>(null);

  useEffect(() => {
    const socketUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const newSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    newSocket.on('connect', () => {
      setIsConnected(true);
      if (user) {
        newSocket.emit('joinRoom', `user:${user._id}`);
      }
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    newSocket.on('newVitalReading', (data) => {
      setLatestVitalsUpdate(data);
    });

    newSocket.on('riskUpdated', (data) => {
      setLatestRiskUpdate(data);
    });

    newSocket.on('newAlert', (data) => {
      setLatestAlert(data);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        latestVitalsUpdate,
        latestRiskUpdate,
        latestAlert,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = (): SocketContextType => useContext(SocketContext);
