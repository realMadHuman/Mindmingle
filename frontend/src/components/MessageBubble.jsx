import React from 'react';
import { Box, Typography } from '@mui/material';
import { formatTime } from '../utils/format';

const MessageBubble = ({ message }) => (
  <Box sx={{ display: 'flex', justifyContent: message.mine ? 'flex-end' : 'flex-start' }}>
    <Box
      sx={{
        maxWidth: '78%',
        px: 2,
        py: 1,
        borderRadius: message.mine ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
        backgroundColor: message.mine ? 'primary.main' : '#EEE6F9',
        color: message.mine ? 'primary.contrastText' : 'text.primary',
      }}
    >
      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.5 }}>
        {message.body}
      </Typography>
      <Typography variant="caption" sx={{ opacity: 0.7, display: 'block', textAlign: 'right' }}>
        {formatTime(message.createdAt)}
      </Typography>
    </Box>
  </Box>
);

export default MessageBubble;
