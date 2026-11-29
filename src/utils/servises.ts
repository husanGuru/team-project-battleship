import { WSMessage } from './ws';

const WS_URL = 'wss://team-project-battleship.onrender.com/'; // wss://team-project-battleship.onrender.com/ import.meta.env.VITE_WS_URL

let socket: WebSocket | null = null;

type WSListener = (payload: unknown) => void;
const listeners: Record<string, WSListener[]> = {};

export const connectWS = (): void => {
  if (socket) return;

  socket = new WebSocket(WS_URL);

  socket.onopen = () => {
    console.log('✅ WebSocket подключен');
    sendWS('update_room');
  };

  socket.onmessage = (event: MessageEvent) => {
    const message: WSMessage = JSON.parse(event.data);

    let payload: unknown = null;
    if (message.data) {
      try {
        payload = JSON.parse(message.data);
      } catch {
        payload = message.data;
      }
    }

    if (listeners[message.type]) {
      listeners[message.type]?.forEach((cb) => cb(payload));
    }
  };

  socket.onclose = () => {
    console.log('❌ WebSocket отключен');
    socket = null;
  };
};

export const sendWS = <T = unknown>(type: string, data?: T): void => {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    console.error('WebSocket не подключен');
    return;
  }

  const payload: WSMessage = {
    type,
    data: data !== undefined && data !== null ? JSON.stringify(data) : '',
    id: 0,
  };

  socket.send(JSON.stringify(payload));
};

export const onWS = <T = unknown>(type: string, callback: (payload: T) => void): void => {
  if (!listeners[type]) {
    listeners[type] = [];
  }
  listeners[type].push(callback as WSListener);
};

export const offWS = <T = unknown>(type: string, callback: (payload: T) => void): void => {
  if (listeners[type]) {
    listeners[type] = listeners[type].filter((cb) => cb !== callback);
  }
};
