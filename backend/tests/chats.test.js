const request = require('supertest');
const app = require('../src/app');
const { connect, close, clear } = require('./testHelper');

const signup = async (email) => {
  const res = await request(app).post('/auth/signup').send({ name: 'Real Name', email, password: 'password123' });
  return res.body.token;
};

describe('Anonymous chat', () => {
  let t1;
  let t2;
  let t3;
  let postId; // authored by user 2

  const auth = (t) => ({ Authorization: `Bearer ${t}` });
  const start = (t, id = postId) => request(app).post('/chats').set(auth(t)).send({ postId: id });
  const send = (t, id, body) => request(app).post(`/chats/${id}/messages`).set(auth(t)).send({ body });

  beforeAll(connect);
  afterAll(close);
  beforeEach(async () => {
    await clear();
    t1 = await signup('a@example.com');
    t2 = await signup('b@example.com');
    t3 = await signup('c@example.com');
    const p = await request(app).post('/community/posts').set(auth(t2)).send({ body: 'hi all', mood: 'Calm' });
    postId = p.body.post.id;
  });

  it('requires auth', async () => {
    expect((await request(app).get('/chats')).status).toBe(401);
  });

  it('starts a chat with a post author and is idempotent; hides identity', async () => {
    const a = await start(t1);
    const b = await start(t1);
    expect(a.status).toBe(200);
    expect(a.body.conversation.partnerAlias).toMatch(/^Anonymous_[0-9a-f]{6}$/);
    expect(a.body.conversation.id).toBe(b.body.conversation.id);
    expect(JSON.stringify(a.body)).not.toMatch(/userId|Real Name|b@example/);
  });

  it('is the same conversation from either side', async () => {
    const mine = await start(t1);
    const p1 = await request(app).post('/community/posts').set(auth(t1)).send({ body: 'yo', mood: 'Happy' });
    const theirs = await start(t2, p1.body.post.id);
    expect(theirs.body.conversation.id).toBe(mine.body.conversation.id);
  });

  it('rejects chatting with yourself, unknown or invalid posts', async () => {
    expect((await start(t2)).status).toBe(400);
    expect((await start(t1, '507f1f77bcf86cd799439011')).status).toBe(404);
    expect((await start(t1, 'bad')).status).toBe(400);
  });

  it('sends and reads messages; partner sees unread then read', async () => {
    const { id } = (await start(t1)).body.conversation;
    expect((await send(t1, id, 'hello there')).status).toBe(201);

    const inbox2 = await request(app).get('/chats').set(auth(t2));
    expect(inbox2.body.conversations[0]).toMatchObject({ lastMessage: 'hello there', unreadCount: 1 });
    expect((await request(app).get('/chats/unread-count').set(auth(t2))).body.unreadCount).toBe(1);
    expect((await request(app).get('/chats/unread-count').set(auth(t1))).body.unreadCount).toBe(0);

    const thread = await request(app).get(`/chats/${id}/messages`).set(auth(t2));
    expect(thread.body.messages).toEqual([expect.objectContaining({ body: 'hello there', mine: false })]);
    expect(thread.body.partnerAlias).toMatch(/^Anonymous_/);

    expect((await request(app).get('/chats/unread-count').set(auth(t2))).body.unreadCount).toBe(0);
    await send(t2, id, 'hi back');
    const mine = await request(app).get(`/chats/${id}/messages`).set(auth(t1));
    expect(mine.body.messages.map((m) => [m.body, m.mine])).toEqual([['hello there', true], ['hi back', false]]);
  });

  it('keeps empty conversations out of the inbox', async () => {
    await start(t1);
    expect((await request(app).get('/chats').set(auth(t1))).body.conversations).toHaveLength(0);
    expect((await request(app).get('/chats').set(auth(t2))).body.conversations).toHaveLength(0);
  });

  it('blocks outsiders from reading or writing a conversation', async () => {
    const { id } = (await start(t1)).body.conversation;
    expect((await request(app).get(`/chats/${id}/messages`).set(auth(t3))).status).toBe(404);
    expect((await send(t3, id, 'sneaky')).status).toBe(404);
    expect((await request(app).get('/chats/bad/messages').set(auth(t1))).status).toBe(400);
  });

  it('validates message body', async () => {
    const { id } = (await start(t1)).body.conversation;
    expect((await send(t1, id, '   ')).status).toBe(400);
    expect((await send(t1, id, 'x'.repeat(1001))).status).toBe(400);
  });
});
