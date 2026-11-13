import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

//const WS_URL = 'ws://localhost:8080';
const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
const wsHost = window.location.hostname || 'localhost';
const WS_URL = import.meta.env.VITE_WS_URL || `${wsProtocol}//${wsHost}:8080`;

export const SocketProvider = ({ children }) => {
  const { user, token } = useAuth();

  const [isConnected, setIsConnected] = useState(false);
  const [latencyMs, setLatencyMs] = useState(14);
  const [onlineUsers, setOnlineUsers] = useState([]);

  const wsRef = useRef(null);
  const activeBoardRef = useRef(null);
  const listenersRef = useRef(new Map());
  const reconnectTimerRef = useRef(null);
  const pingIntervalRef = useRef(null);

  // Suscripción a eventos específicos del servidor WebSocket
  const subscribe = useCallback((eventType, handler) => {
    if (!listenersRef.current.has(eventType)) {
      listenersRef.current.set(eventType, new Set());
    }
    listenersRef.current.get(eventType).add(handler);

    return () => {
      const set = listenersRef.current.get(eventType);
      if (set) {
        set.delete(handler);
      }
    };
  }, []);

  // Emisión de eventos JSON por el túnel WebSocket
  const emitEvent = useCallback((type, payload = {}) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type,
          boardId: payload.boardId || activeBoardRef.current,
          ...payload
        })
      );
    }
  }, []);

  // Unirse a la sala de un tablero
  const joinBoard = useCallback(
    (boardId) => {
      if (!boardId) return;
      activeBoardRef.current = boardId;

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && token) {
        wsRef.current.send(
          JSON.stringify({
            type: 'JOIN_BOARD',
            token,
            boardId,
            userName: user?.name || 'Participante'
          })
        );
      }
    },
    [token, user?.name]
  );

  // Salir de la sala actual
  const leaveBoard = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && activeBoardRef.current) {
      wsRef.current.send(
        JSON.stringify({
          type: 'LEAVE_BOARD',
          boardId: activeBoardRef.current
        })
      );
    }
    activeBoardRef.current = null;
    setOnlineUsers([]);
  }, []);

  useEffect(() => {
    if (!token || !user) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setIsConnected(false);
      setOnlineUsers([]);
      return;
    }

    let isUnmounted = false;

    const connect = () => {
      if (isUnmounted) return;

      try {
        const ws = new WebSocket(WS_URL);
        wsRef.current = ws;

        ws.onopen = () => {
          if (isUnmounted) return;
          setIsConnected(true);

          // Si ya había un tablero abierto, re-suscribirse automáticamente
          if (activeBoardRef.current) {
            ws.send(
              JSON.stringify({
                type: 'JOIN_BOARD',
                token,
                boardId: activeBoardRef.current,
                userName: user?.name || 'Participante'
              })
            );
          }

          // Medición periódica de latencia (Ping / Pong)
          ws.send(JSON.stringify({ type: 'PING', clientTs: performance.now() }));
          pingIntervalRef.current = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'PING', clientTs: performance.now() }));
            }
          }, 10000);
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (!data || !data.type) return;

            if (data.type === 'PONG' && typeof data.clientTs === 'number') {
              const rtt = Math.max(1, Math.round(performance.now() - data.clientTs));
              setLatencyMs(rtt);
              return;
            }

            if (data.type === 'ROOM_USERS' && Array.isArray(data.users)) {
              setOnlineUsers(data.users);
            }

            const handlers = listenersRef.current.get(data.type);
            if (handlers) {
              handlers.forEach((fn) => fn(data));
            }
          } catch {
            // Ignorar tramas malformadas
          }
        };

        ws.onclose = () => {
          if (isUnmounted) return;
          setIsConnected(false);
          if (pingIntervalRef.current) {
            clearInterval(pingIntervalRef.current);
          }
          // Reconexión automática cada 4 segundos
          reconnectTimerRef.current = setTimeout(connect, 4000);
        };

        ws.onerror = () => {
          // El cierre limpiará y activará la reconexión automática sin romper la UI
        };
      } catch {
        reconnectTimerRef.current = setTimeout(connect, 4000);
      }
    };

    connect();

    return () => {
      isUnmounted = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [token, user]);

  return (
    <SocketContext.Provider
      value={{
        isConnected,
        latencyMs,
        onlineUsers,
        joinBoard,
        leaveBoard,
        emitEvent,
        subscribe
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket debe utilizarse dentro de un SocketProvider');
  }
  return context;
};