import { getConversations } from '../api/chats';
import useApiResource from './useApiResource';
import useSocketEvent from './useSocketEvent';

const select = (data) => data.conversations;

// The inbox, refreshed whenever a message arrives or is read.
export default function useConversations() {
  const resource = useApiResource(getConversations, select, 'Failed to load conversations.');
  useSocketEvent('message:new', resource.reload);
  useSocketEvent('chat:read', resource.reload);
  useSocketEvent('connect', resource.reload);
  return resource;
}
