import React from 'react';
import { Avatar, Box, Button, Chip, IconButton, Paper, Typography } from '@mui/material';
import ChatIcon from '@mui/icons-material/ChatBubbleOutline';
import { MOODS } from '../constants/moods';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import { formatDateTime } from '../utils/format';

const PostCard = ({ post, onLike, onChat, chatDisabled }) => {
  const mood = MOODS.find((m) => m.label === post.mood);
  return (
  <Paper elevation={1} sx={{ p: 2.5 }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
      <Avatar sx={{ bgcolor: 'secondary.light', color: 'secondary.dark', width: 36, height: 36, fontSize: 14, fontWeight: 700 }}>
        {post.alias.slice(-2).toUpperCase()}
      </Avatar>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }} noWrap>
          {post.alias}
          {post.mine && ' (you)'}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {formatDateTime(post.createdAt)}
        </Typography>
      </Box>
      {mood && <Chip label={`${mood.emoji} ${mood.label}`} size="small" sx={{ backgroundColor: mood.bg, border: `1px solid ${mood.border}` }} />}
      <Chip label={post.category} size="small" sx={{ backgroundColor: '#E6EFE2' }} />
    </Box>
    <Typography variant="body1" sx={{ lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
      {post.body}
    </Typography>
    <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
      <IconButton
        size="small"
        aria-label={post.liked ? 'unlike post' : 'like post'}
        aria-pressed={post.liked}
        onClick={() => onLike(post.id)}
        color={post.liked ? 'error' : 'default'}
      >
        {post.liked ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
      </IconButton>
      <Typography variant="body2" color="text.secondary">
        {post.likeCount}
      </Typography>
      {!post.mine && (
        <Button size="small" startIcon={<ChatIcon />} onClick={() => onChat(post.id)} disabled={chatDisabled} sx={{ ml: 'auto' }} aria-label={`chat with ${post.alias}`}>
          Chat
        </Button>
      )}
    </Box>
  </Paper>
  );
};

export default PostCard;
