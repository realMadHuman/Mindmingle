import { useEffect, useRef } from 'react';
import { getSocket } from '../realtime/socket';

// Subscribes to a socket event for the component's lifetime. Always calls the latest handler.
export default function useSocketEvent(event, handler) {
  const saved = useRef(handler);
  useEffect(() => {
    saved.current = handler;
  }, [handler]);

  useEffect(() => {
    const socket = getSocket();
    const listener = (...args) => saved.current(...args);
    socket.on(event, listener);
    return () => socket.off(event, listener);
  }, [event]);
}
