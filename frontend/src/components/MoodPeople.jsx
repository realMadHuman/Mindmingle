import React from 'react';
import { Avatar, Box, Button, Stack, Typography } from '@mui/material';
import useMoodPeople from '../hooks/useMoodPeople';
import useStartChat from '../hooks/useStartChat';
import { MOOD_EMOJIS } from '../constants/moods';
import AlertMessage from './AlertMessage';
import LoadingSpinner from './LoadingSpinner';
import SectionCard from './common/SectionCard';

// People who recently posted with `mood`, with a button to start an anonymous 1:1 chat.
const MoodPeople = ({ mood }) => {
  const { items: people, loading, error, setError } = useMoodPeople(mood);
  const chat = useStartChat();

  return (
    <SectionCard
      title={`People feeling ${mood} ${MOOD_EMOJIS[mood] || ''}`}
      subtitle="Recent posters with this mood. Say hi privately and anonymously."
      sx={{ height: 'auto' }}
    >
      <AlertMessage severity="error" message={error || chat.error} onClose={error ? () => setError('') : chat.clearError} />
      {loading ? (
        <LoadingSpinner message="" minHeight="80px" />
      ) : people.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No one else has posted feeling {mood.toLowerCase()} yet.
        </Typography>
      ) : (
        <Stack spacing={1.5}>
          {people.map((p) => (
            <Box key={p.alias} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, borderRadius: '14px', backgroundColor: 'background.default' }}>
              <Avatar sx={{ bgcolor: 'secondary.light', color: 'secondary.dark', fontWeight: 700 }}>{p.alias.slice(-2).toUpperCase()}</Avatar>
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }} noWrap>
                  {p.alias}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {p.postCount} {p.postCount === 1 ? 'post' : 'posts'} feeling {mood.toLowerCase()}
                </Typography>
              </Box>
              <Button size="small" variant="outlined" disabled={chat.starting} onClick={() => chat.start(p.latestPostId)} aria-label={`chat with ${p.alias}`}>
                Chat
              </Button>
            </Box>
          ))}
        </Stack>
      )}
    </SectionCard>
  );
};

export default MoodPeople;
