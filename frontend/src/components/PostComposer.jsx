import React, { useState } from 'react';
import { Box, Button, CircularProgress, MenuItem, TextField } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import AlertMessage from './AlertMessage';
import SectionCard from './common/SectionCard';
import { POST_CATEGORIES, MAX_POST_LENGTH } from '../constants/community';
import { MOODS } from '../constants/moods';

const PostComposer = ({ onSubmit, loading, error, onClearStatus }) => {
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('General');
  const [mood, setMood] = useState('');
  const [validation, setValidation] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onClearStatus) onClearStatus();
    if (!body.trim()) {
      setValidation('Write something to share with the community.');
      return;
    }
    if (!mood) {
      setValidation('Select how you are feeling so others who feel the same can find you.');
      return;
    }
    setValidation('');
    onSubmit({ body: body.trim(), category, mood }, () => {
      setBody('');
      setMood('');
    });
  };

  return (
    <SectionCard title="Share with the community" subtitle="Posts are anonymous. Never include personal details." sx={{ height: 'auto' }}>
      <AlertMessage severity="error" message={validation || error} onClose={validation ? () => setValidation('') : onClearStatus} />
      <Box component="form" onSubmit={handleSubmit} noValidate sx={{ display: 'grid', gap: 2 }}>
        <TextField
          multiline
          rows={3}
          label="Your message"
          value={body}
          onChange={(e) => setBody(e.target.value.slice(0, MAX_POST_LENGTH))}
          helperText={`${body.length}/${MAX_POST_LENGTH} characters`}
          fullWidth
        />
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField select label="I'm feeling" value={mood} onChange={(e) => setMood(e.target.value)} sx={{ minWidth: 180 }} required>
            {MOODS.map((m) => (
              <MenuItem key={m.label} value={m.label}>
                {m.emoji} {m.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField select label="Category" value={category} onChange={(e) => setCategory(e.target.value)} sx={{ minWidth: 180 }}>
            {POST_CATEGORIES.map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </TextField>
          <Button type="submit" variant="contained" disabled={loading} endIcon={loading ? <CircularProgress size={18} color="inherit" /> : <SendIcon />}>
            Share Post
          </Button>
        </Box>
      </Box>
    </SectionCard>
  );
};

export default PostComposer;
