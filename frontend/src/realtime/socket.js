import { io } from 'socket.io-client';
import { SOCKET_URL } from '../config';

let socket = null;

// One shared connection per browser tab. The JWT is read on every (re)connect.
export const getSocket = () => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      auth: (cb) => cb({ token: localStorage.getItem('token') }),
    });
  }
  return socket;
};

export const connectSocket = () => {
  const s = getSocket();
  if (!s.active) s.connect();
};

export const disconnectSocket = () => {
  if (socket) socket.disconnect();
};
