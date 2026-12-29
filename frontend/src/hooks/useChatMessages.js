import { useCallback, useEffect, useState } from 'react';
import { getMessages, sendMessage as sendMessageRest } from '../api/chats';
import { getSocket } from '../realtime/socket';
import { getErrorMessage } from '../utils/errors';
import useSocketEvent from './useSocketEvent';

const ACK_TIMEOUT_MS = 8000;

const appendUnique = (list, message) => (list.some((m) => m.id === message.id) ? list : [...list, message]);

// Sends over the socket and resolves with the saved message (rejects with the server's error text).
const sendViaSocket = (conversationId, body) =>
  new Promise((resolve, reject) => {
    getSocket()
      .timeout(ACK_TIMEOUT_MS)
      .emit('message:send', { conversationId, body }, (err, res) => {
        if (err) return reject(new Error('No response from the server. Please try again.'));
        return res.ok ? resolve(res.message) : reject(new Error(res.error));
      });
  });

// Loads one thread and keeps it live over the socket. Falls back to REST for sending while offline.
export default function useChatMessages(conversationId) {
  const [messages, setMessages] = useState([]);
  const [partnerAlias, setPartnerAlias] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getMessages(conversationId); // also marks the partner's messages as read
      setMessages(data.messages);
      setPartnerAlias(data.partnerAlias);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load messages.'));
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    setMessages([]);
    setLoading(true);
    load();
  }, [load]);

  useSocketEvent('message:new', (event) => {
    if (event.conversationId !== conversationId) return;
    if (event.message.mine) setMessages((prev) => appendUnique(prev, event.message));
    else load(); // reloading also marks the new message as read
  });
  useSocketEvent('connect', load); // resync after a dropped connection

  // Resolves true when sent, so the composer knows whether to clear its input.
  const send = async (body) => {
    setSending(true);
    try {
      const message = getSocket().connected
        ? await sendViaSocket(conversationId, body)
        : (await sendMessageRest(conversationId, body)).message;
      setMessages((prev) => appendUnique(prev, message));
      setError('');
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to send message.'));
      return false;
    } finally {
      setSending(false);
    }
  };

  return { messages, partnerAlias, loading, error, setError, sending, send };
}
