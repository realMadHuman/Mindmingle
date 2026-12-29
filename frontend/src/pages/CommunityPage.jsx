import React, { useState } from 'react';
import { Chip, InputAdornment, Stack, TextField } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ForumIcon from '@mui/icons-material/ForumOutlined';
import { createPost, toggleLike } from '../api/community';
import useCommunityPosts from '../hooks/useCommunityPosts';
import useDebouncedValue from '../hooks/useDebouncedValue';
import useSubmitAction from '../hooks/useSubmitAction';
import { getErrorMessage } from '../utils/errors';
import useStartChat from '../hooks/useStartChat';
import { POST_CATEGORIES } from '../constants/community';
import { MOODS } from '../constants/moods';
import MoodPeople from '../components/MoodPeople';
import PostComposer from '../components/PostComposer';
import PostCard from '../components/PostCard';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertMessage from '../components/AlertMessage';
import PageHeader from '../components/common/PageHeader';
import EmptyState from '../components/common/EmptyState';

const CommunityPage = () => {
  const [category, setCategory] = useState('');
  const [mood, setMood] = useState('');
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search.trim());
  const posts = useCommunityPosts({ category: category || undefined, q: q || undefined, mood: mood || undefined });

  const compose = useSubmitAction(createPost, {
    fallbackError: 'Failed to share your post. Please try again.',
    onDone: posts.reload,
  });

  const chat = useStartChat();

  const handleLike = async (id) => {
    try {
      const { post } = await toggleLike(id);
      posts.setItems((prev) => prev.map((p) => (p.id === id ? post : p)));
    } catch (err) {
      posts.setError(getErrorMessage(err, 'Failed to update like.'));
    }
  };

  return (
    <>
      <PageHeader title="Community" subtitle="Share, support, and grow — anonymously." />

      <Stack spacing={3}>
        <PostComposer onSubmit={compose.submit} loading={compose.loading} error={compose.error} onClearStatus={compose.clear} />

        <TextField
          placeholder="Search topics (e.g. anxiety, stress...)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          inputProps={{ 'aria-label': 'Search posts' }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }}
          fullWidth
        />

        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
          {['', ...POST_CATEGORIES].map((c) => (
            <Chip
              key={c || 'all'}
              label={c || 'All Posts'}
              onClick={() => setCategory(c)}
              color={category === c ? 'primary' : 'default'}
              variant={category === c ? 'filled' : 'outlined'}
              aria-pressed={category === c}
            />
          ))}
        </Stack>

        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }} aria-label="Filter by mood">
          {[{ label: '', emoji: '' }, ...MOODS].map((m) => (
            <Chip
              key={m.label || 'any'}
              label={m.label ? `${m.emoji} ${m.label}` : 'Any mood'}
              onClick={() => setMood(m.label)}
              color={mood === m.label ? 'secondary' : 'default'}
              variant={mood === m.label ? 'filled' : 'outlined'}
              aria-pressed={mood === m.label}
            />
          ))}
        </Stack>

        {mood && <MoodPeople key={mood} mood={mood} />}

        <AlertMessage severity="error" message={posts.error || chat.error} onClose={posts.error ? () => posts.setError('') : chat.clearError} />

        {posts.loading && posts.items.length === 0 ? (
          <LoadingSpinner message="Loading posts..." minHeight="200px" />
        ) : posts.items.length === 0 ? (
          <EmptyState Icon={ForumIcon} tone="lavender" title="No posts found." description="Be the first to share something supportive." />
        ) : (
          <Stack spacing={2}>
            {posts.items.map((post) => (
              <PostCard key={post.id} post={post} onLike={handleLike} onChat={chat.start} chatDisabled={chat.starting} />
            ))}
          </Stack>
        )}
      </Stack>
    </>
  );
};

export default CommunityPage;
