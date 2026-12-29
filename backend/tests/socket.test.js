const http = require('http');
const request = require('supertest');
const { io: connectClient } = require('socket.io-client');
const app = require('../src/app');
const { initSocket } = require('../src/realtime/socket');
const { connect, close, clear } = require('./testHelper');

const signup = async (email) => {
  const res = await request(app).post('/auth/signup').send({ name: 'Real Name', email, password: 'password123' });
  return res.body.token;
};

const once = (socket, event) => new Promise((resolve) => socket.once(event, resolve));
const ready = (socket) => new Promise((resolve, reject) => {
  socket.once('connect', resolve);
  socket.once('connect_error', reject);
});
const emitAck = (socket, event, payload) => new Promise((resolve) => socket.emit(event, payload, resolve));

describe('Chat over WebSocket', () => {
  let server;
  let io;
  let url;
  let t1;
  let t2;
  let t3;
  let conversationId;
  const clients = [];

  const client = (token) => {
    const c = connectClient(url, { auth: { token }, transports: ['websocket'], reconnection: false });
    clients.push(c);
    return c;
  };

  beforeAll(async () => {
    await connect();
    server = http.createServer(app);
    io = initSocket(server);
    await new Promise((resolve) => server.listen(0, resolve));
    url = `http://localhost:${server.address().port}`;
  });

  afterAll(async () => {
    io.close();
    await close();
  });

  beforeEach(async () => {
    await clear();
    t1 = await signup('a@example.com');
    t2 = await signup('b@example.com');
    t3 = await signup('c@example.com');
    const auth = (t) => ({ Authorization: `Bearer ${t}` });
    const p = await request(app).post('/community/posts').set(auth(t2)).send({ body: 'hi', mood: 'Calm' });
    conversationId = (await request(app).post('/chats').set(auth(t1)).send({ postId: p.body.post.id })).body.conversation.id;
  });

  afterEach(() => {
    clients.splice(0).forEach((c) => c.close());
  });

  it('rejects connections without a valid token', async () => {
    const c = client('not-a-token');
    await expect(ready(c)).rejects.toThrow(/Authentication required/);
  });

  it('delivers a sent message to the recipient instantly and acks the sender', async () => {
    const a = client(t1);
    const b = client(t2);
    await Promise.all([ready(a), ready(b)]);

    const incoming = once(b, 'message:new');
    const ack = await emitAck(a, 'message:send', { conversationId, body: 'hello live' });

    expect(ack).toMatchObject({ ok: true, message: { body: 'hello live', mine: true } });
    const event = await incoming;
    expect(event.conversationId).toBe(conversationId);
    expect(event.message).toMatchObject({ body: 'hello live', mine: false });
    expect(event.senderAlias).toMatch(/^Anonymous_[0-9a-f]{6}$/);
    expect(JSON.stringify(event)).not.toMatch(/Real Name|a@example|senderId|userId/);
  });

  it("syncs the sender's other tabs", async () => {
    const tab1 = client(t1);
    const tab2 = client(t1);
    await Promise.all([ready(tab1), ready(tab2)]);
    const echo = once(tab2, 'message:new');
    await emitAck(tab1, 'message:send', { conversationId, body: 'from tab one' });
    expect((await echo).message).toMatchObject({ body: 'from tab one', mine: true });
  });

  it('persists socket messages so they appear in the REST thread', async () => {
    const a = client(t1);
    await ready(a);
    await emitAck(a, 'message:send', { conversationId, body: 'stored' });
    const thread = await request(app).get(`/chats/${conversationId}/messages`).set('Authorization', `Bearer ${t2}`);
    expect(thread.body.messages.map((m) => m.body)).toEqual(['stored']);
  });

  it('REST sends are also pushed live', async () => {
    const b = client(t2);
    await ready(b);
    const incoming = once(b, 'message:new');
    await request(app).post(`/chats/${conversationId}/messages`).set('Authorization', `Bearer ${t1}`).send({ body: 'via rest' });
    expect((await incoming).message.body).toBe('via rest');
  });

  it('refuses outsiders and invalid messages', async () => {
    const outsider = client(t3);
    const a = client(t1);
    await Promise.all([ready(outsider), ready(a)]);
    expect(await emitAck(outsider, 'message:send', { conversationId, body: 'sneaky' })).toEqual({ ok: false, error: 'Conversation not found' });
    expect(await emitAck(a, 'message:send', { conversationId, body: '   ' })).toMatchObject({ ok: false });
    expect(await emitAck(a, 'message:send', { conversationId, body: 'x'.repeat(1001) })).toMatchObject({ ok: false });
    expect(await emitAck(a, 'message:send', { conversationId: 'bad', body: 'hi' })).toMatchObject({ ok: false });
  });

  it('tells the reader\'s tabs when messages are read', async () => {
    const a = client(t1);
    const bTab = client(t2);
    await Promise.all([ready(a), ready(bTab)]);
    await emitAck(a, 'message:send', { conversationId, body: 'unread one' });
    const read = once(bTab, 'chat:read');
    await request(app).get(`/chats/${conversationId}/messages`).set('Authorization', `Bearer ${t2}`);
    expect((await read).conversationId).toBe(conversationId);
  });
});
