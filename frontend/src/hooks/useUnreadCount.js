import { useCallback, useEffect, useState } from 'react';
import { getUnreadCount } from '../api/chats';
import useSocketEvent from './useSocketEvent';

// Total unread chat messages, kept live by the socket. `refreshKey` (e.g. the current path) forces a refetch.
export default function useUnreadCount(refreshKey) {
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    try {
      setCount((await getUnreadCount()).unreadCount);
    } catch {
      // The badge is non-critical; keep the previous value.
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, refreshKey]);

  useSocketEvent('message:new', (e) => {
    if (!e.message.mine) refresh();
  });
  useSocketEvent('chat:read', refresh);
  useSocketEvent('connect', refresh); // catches anything missed while offline

  return count;
}
