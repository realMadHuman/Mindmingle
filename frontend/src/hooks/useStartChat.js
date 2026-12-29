import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { startChat } from '../api/chats';
import { getErrorMessage } from '../utils/errors';

// Opens (or creates) a one-on-one chat with the author of a post, then navigates to it.
export default function useStartChat() {
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  const start = async (postId) => {
    setStarting(true);
    setError('');
    try {
      const { conversation } = await startChat(postId);
      navigate(`/messages/${conversation.id}`);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not start the chat. Please try again.'));
    } finally {
      setStarting(false);
    }
  };

  return { start, starting, error, clearError: () => setError('') };
}
