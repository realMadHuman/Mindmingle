import axiosClient from './axiosClient';

export const getPosts = async ({ category, q, mood } = {}) =>
  (await axiosClient.get('/community/posts', { params: { category, q, mood } })).data;

export const getPeople = async ({ mood }) =>
  (await axiosClient.get('/community/people', { params: { mood } })).data;

export const createPost = async ({ body, category, mood }) =>
  (await axiosClient.post('/community/posts', { body, category, mood })).data;

export const toggleLike = async (id) =>
  (await axiosClient.post(`/community/posts/${id}/like`)).data;
