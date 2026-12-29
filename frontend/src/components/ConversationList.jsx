import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Avatar, Badge, Box, List, ListItemAvatar, ListItemButton, ListItemText, Typography } from '@mui/material';
import { formatDateTime } from '../utils/format';

const ConversationList = ({ conversations, selectedId }) => (
  <List disablePadding aria-label="Conversations">
    {conversations.map((c) => (
      <ListItemButton
        key={c.id}
        component={RouterLink}
        to={`/messages/${c.id}`}
        selected={c.id === selectedId}
        sx={{ borderRadius: '14px', mb: 0.5, '&.Mui-selected': { backgroundColor: 'rgba(167,196,160,0.3)' } }}
      >
        <ListItemAvatar>
          <Badge color="error" badgeContent={c.unreadCount} invisible={c.unreadCount === 0}>
            <Avatar sx={{ bgcolor: 'secondary.light', color: 'secondary.dark', fontWeight: 700 }}>
              {c.partnerAlias.slice(-2).toUpperCase()}
            </Avatar>
          </Badge>
        </ListItemAvatar>
        <ListItemText
          primary={
            <Typography variant="subtitle2" noWrap sx={{ fontWeight: c.unreadCount ? 800 : 600 }}>
              {c.partnerAlias}
            </Typography>
          }
          secondary={
            <Box component="span" sx={{ display: 'block' }}>
              <Typography variant="body2" color="text.secondary" noWrap component="span" sx={{ display: 'block' }}>
                {c.lastMessage}
              </Typography>
              <Typography variant="caption" color="text.secondary" component="span">
                {formatDateTime(c.lastMessageAt)}
              </Typography>
            </Box>
          }
        />
      </ListItemButton>
    ))}
  </List>
);

export default ConversationList;
