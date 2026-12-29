const request = require('supertest');
const app = require('../src/app');
const { connect, close, clear } = require('./testHelper');

const signup = async (email) => {
  const res = await request(app).post('/auth/signup').send({ name: 'Real Name', email, password: 'password123' });
  return res.body.token;
};

describe('Community', () => {
  let t1;
  let t2;

  beforeAll(connect);
  afterAll(close);
  beforeEach(async () => {
    await clear();
    t1 = await signup('a@example.com');
    t2 = await signup('b@example.com');
  });

  const post = (token, data) => request(app).post('/community/posts').set('Authorization', `Bearer ${token}`).send(data);
  const list = (token, qs = '') => request(app).get(`/community/posts${qs}`).set('Authorization', `Bearer ${token}`);

  it('requires auth', async () => {
    expect((await request(app).get('/community/posts')).status).toBe(401);
  });

  it('creates an anonymous post with a stable alias and no identity leak', async () => {
    const a = await post(t1, { body: 'Feeling overwhelmed', category: 'Anxiety', mood: 'Anxious' });
    const b = await post(t1, { body: 'Another one', mood: 'Calm' });
    expect(a.status).toBe(201);
    expect(a.body.post.alias).toMatch(/^Anonymous_[0-9a-f]{6}$/);
    expect(a.body.post.alias).toBe(b.body.post.alias);
    expect(JSON.stringify(a.body)).not.toMatch(/Real Name|a@example|userId/);
  });

  it('validates body and category', async () => {
    expect((await post(t1, { body: '', mood: 'Calm' })).status).toBe(400);
    expect((await post(t1, { body: 'no mood' })).status).toBe(400);
    expect((await post(t1, { body: 'bad mood', mood: 'Nope' })).status).toBe(400);
    expect((await post(t1, { body: 'x'.repeat(501), mood: 'Calm' })).status).toBe(400);
    expect((await post(t1, { body: 'ok', category: 'Nope', mood: 'Calm' })).status).toBe(400);
  });

  it('lists newest first, filters by category and search, flags own posts', async () => {
    await post(t1, { body: 'first anxiety', category: 'Anxiety', mood: 'Anxious' });
    await post(t2, { body: 'second selfcare', category: 'Self-Care', mood: 'Calm' });
    const all = await list(t1);
    expect(all.body.posts.map((p) => p.body)).toEqual(['second selfcare', 'first anxiety']);
    expect(all.body.posts.map((p) => p.mine)).toEqual([false, true]);
    expect((await list(t1, '?category=Anxiety')).body.posts).toHaveLength(1);
    expect((await list(t1, '?q=SELFCARE')).body.posts).toHaveLength(1);
    expect((await list(t1, '?q=(')).status).toBe(200);
  });

  it('toggles likes per user', async () => {
    const { id } = (await post(t1, { body: 'hello', mood: 'Happy' })).body.post;
    const like = (t) => request(app).post(`/community/posts/${id}/like`).set('Authorization', `Bearer ${t}`);
    expect((await like(t1)).body.post).toMatchObject({ likeCount: 1, liked: true });
    expect((await like(t2)).body.post).toMatchObject({ likeCount: 2, liked: true });
    expect((await like(t1)).body.post).toMatchObject({ likeCount: 1, liked: false });
    expect((await like(t1)).status).toBe(200);
    expect((await request(app).post('/community/posts/bad/like').set('Authorization', `Bearer ${t1}`)).status).toBe(400);
    expect((await request(app).post('/community/posts/507f1f77bcf86cd799439011/like').set('Authorization', `Bearer ${t1}`)).status).toBe(404);
  });

  it('filters posts by mood and returns the mood', async () => {
    await post(t1, { body: 'anx post', mood: 'Anxious' });
    await post(t1, { body: 'happy post', mood: 'Happy' });
    const res = await list(t2, '?mood=Anxious');
    expect(res.body.posts).toHaveLength(1);
    expect(res.body.posts[0]).toMatchObject({ body: 'anx post', mood: 'Anxious' });
  });

  it('finds people by mood (aliases only, excluding yourself)', async () => {
    await post(t1, { body: 'one', mood: 'Anxious' });
    await post(t1, { body: 'two', mood: 'Anxious' });
    await post(t2, { body: 'mine', mood: 'Anxious' });
    const people = (mood, t) => request(app).get(`/community/people?mood=${mood}`).set('Authorization', `Bearer ${t}`);

    const res = await people('Anxious', t2);
    expect(res.status).toBe(200);
    expect(res.body.people).toHaveLength(1);
    expect(res.body.people[0]).toMatchObject({ mood: 'Anxious', postCount: 2 });
    expect(res.body.people[0].alias).toMatch(/^Anonymous_[0-9a-f]{6}$/);
    expect(JSON.stringify(res.body)).not.toMatch(/userId|a@example|Real Name/);
    expect((await people('Happy', t2)).body.people).toHaveLength(0);
    expect((await people('Nope', t2)).status).toBe(400);
  });
});
