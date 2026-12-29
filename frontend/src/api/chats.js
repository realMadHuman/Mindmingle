import axiosClient from './axiosClient';

export const startChat = async (postId) => (await axiosClient.post('/chats', { postId })).data;
export const getConversations = async () => (await axiosClient.get('/chats')).data;
export const getUnreadCount = async () => (await axiosClient.get('/chats/unread-count')).data;
export const getMessages = async (id) => (await axiosClient.get(`/chats/${id}/messages`)).data;
export const sendMessage = async (id, body) => (await axiosClient.post(`/chats/${id}/messages`, { body })).data;
