import React from 'react';
import { useParams } from 'react-router-dom';
import { Box, Grid } from '@mui/material';
import ChatIcon from '@mui/icons-material/ChatBubbleOutline';
import useConversations from '../hooks/useConversations';
import ConversationList from '../components/ConversationList';
import ChatWindow from '../components/ChatWindow';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertMessage from '../components/AlertMessage';
import PageHeader from '../components/common/PageHeader';
import SectionCard from '../components/common/SectionCard';
import EmptyState from '../components/common/EmptyState';

const MessagesPage = () => {
  const { conversationId } = useParams();
  const { items: conversations, loading, error, setError } = useConversations();

  // On phones show either the list or the open chat, never both.
  const listDisplay = { xs: conversationId ? 'none' : 'block', md: 'block' };

  return (
    <>
      <PageHeader title="Messages" subtitle="Private one-on-one chats. You and your partner stay anonymous." />
      <Grid container spacing={3}>
        <Grid item xs={12} md={5} lg={4} sx={{ display: listDisplay }}>
          <SectionCard title="Conversations" Icon={ChatIcon} sx={{ height: 'auto' }}>
            <AlertMessage severity="error" message={error} onClose={() => setError('')} />
            {loading && conversations.length === 0 ? (
              <LoadingSpinner message="Loading conversations..." minHeight="120px" />
            ) : conversations.length === 0 ? (
              <EmptyState
                Icon={ChatIcon}
                tone="lavender"
                title="No conversations yet."
                description="Find people who feel the way you do in Community and say hi."
              />
            ) : (
              <ConversationList conversations={conversations} selectedId={conversationId} />
            )}
          </SectionCard>
        </Grid>

        <Grid item xs={12} md={7} lg={8} sx={{ display: { xs: conversationId ? 'block' : 'none', md: 'block' } }}>
          {conversationId ? (
            <ChatWindow key={conversationId} conversationId={conversationId} />
          ) : (
            <Box sx={{ display: { xs: 'none', md: 'block' } }}>
              <SectionCard sx={{ height: 'auto' }}>
                <EmptyState Icon={ChatIcon} tone="lavender" title="Select a conversation" description="Pick a chat on the left to read and reply." />
              </SectionCard>
            </Box>
          )}
        </Grid>
      </Grid>
    </>
  );
};

export default MessagesPage;
