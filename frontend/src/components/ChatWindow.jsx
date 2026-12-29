import React, { useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Avatar, Box, IconButton, Paper, TextField, Typography } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import useChatMessages from '../hooks/useChatMessages';
import useSocketStatus from '../hooks/useSocketStatus';
import MessageBubble from './MessageBubble';
import AlertMessage from './AlertMessage';
import LoadingSpinner from './LoadingSpinner';
import EmptyState from './common/EmptyState';
import ChatIcon from '@mui/icons-material/ChatBubbleOutline';

export const MAX_MESSAGE_LENGTH = 1000;

const ChatWindow = ({ conversationId }) => {
  const { messages, partnerAlias, loading, error, setError, sending, send } = useChatMessages(conversationId);
  const online = useSocketStatus();
  const [draft, setDraft] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [messages.length]);

  const submit = async () => {
    const body = draft.trim();
    if (!body || sending) return;
    if (await send(body)) setDraft('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <Paper elevation={1} sx={{ display: 'flex', flexDirection: 'column', height: { xs: '70vh', md: 560 }, overflow: 'hidden' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <IconButton component={RouterLink} to="/messages" aria-label="back to conversations" sx={{ display: { md: 'none' } }}>
          <ArrowBackIcon />
        </IconButton>
        <Avatar sx={{ bgcolor: 'secondary.light', color: 'secondary.dark', fontWeight: 700 }}>
          {partnerAlias ? partnerAlias.slice(-2).toUpperCase() : '?'}
        </Avatar>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            {partnerAlias || 'Loading...'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {online ? 'Anonymous chat. Never share personal details.' : 'Reconnecting… messages will still send.'}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 1 }} aria-live="polite">
        <AlertMessage severity="error" message={error} onClose={() => setError('')} />
        {loading ? (
          <LoadingSpinner message="Loading messages..." minHeight="120px" />
        ) : messages.length === 0 && !error ? (
          <EmptyState Icon={ChatIcon} tone="lavender" title="Say hello ðŸ‘‹" description="Start the conversation. You are both anonymous." />
        ) : (
          messages.map((m) => <MessageBubble key={m.id} message={m} />)
        )}
        <div ref={endRef} />
      </Box>

      <Box sx={{ display: 'flex', gap: 1, p: 2, borderTop: '1px solid', borderColor: 'divider' }}>
        <TextField
          fullWidth
          multiline
          maxRows={4}
          size="small"
          placeholder="Write a message..."
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, MAX_MESSAGE_LENGTH))}
          onKeyDown={handleKeyDown}
          inputProps={{ 'aria-label': 'Message' }}
        />
        <IconButton color="primary" aria-label="send message" onClick={submit} disabled={sending || !draft.trim()}>
          <SendIcon />
        </IconButton>
      </Box>
    </Paper>
  );
};

export default ChatWindow;
