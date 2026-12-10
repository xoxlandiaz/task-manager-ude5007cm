jest.mock('../server/db/pool', () => require('./helpers/mockDb'));

const request = require('supertest');
const app = require('../server/app');
const mockDb = require('./helpers/mockDb');
const { verifyToken } = require('../server/utils/jwt');

describe('Profile and my tasks (/api/users/me)', () => {
  let token;
  let user;

  const auth = (req, t = token) => req.set('Authorization', `Bearer ${t}`);

  beforeEach(async () => {
    mockDb.reset();
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'test@example.com',
      password: 'Password123!',
    });
    token = res.body.token;
    user = res.body.user;
  });

  describe('PUT /api/users/me', () => {
    it('renames the user and returns a token carrying the new name', async () => {
      const res = await auth(request(app).put('/api/users/me')).send({ name: '  New Name  ' });
      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({ id: user.id, name: 'New Name', email: 'test@example.com' });
      expect(verifyToken(res.body.token)).toMatchObject({ id: user.id, name: 'New Name' });

      const me = await auth(request(app).get('/api/users/me'));
      expect(me.body.user.name).toBe('New Name');
    });

    it('rejects an empty or too long name', async () => {
      for (const name of ['   ', 'x'.repeat(101), 42]) {
        const res = await auth(request(app).put('/api/users/me')).send({ name });
        expect(res.status).toBe(400);
        expect(res.body.details.map((d) => d.field)).toEqual(['name']);
      }
    });

    it('needs a token', async () => {
      expect((await request(app).put('/api/users/me').send({ name: 'X' })).status).toBe(401);
    });
  });

  describe('PUT /api/users/me/password', () => {
    const change = (body) => auth(request(app).put('/api/users/me/password')).send(body);

    it('changes the password when the current one is right', async () => {
      const res = await change({ current_password: 'Password123!', new_password: 'BetterPass456!' });
      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({ id: user.id, name: 'Test User', email: 'test@example.com' });

      const oldLogin = await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'Password123!' });
      expect(oldLogin.status).toBe(401);
      const newLogin = await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'BetterPass456!' });
      expect(newLogin.status).toBe(200);
    });

    it('ends every older session and keeps this browser logged in with the new token', async () => {
      const otherDevice = (await request(app).post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'Password123!' })).body.token;

      const res = await change({ current_password: 'Password123!', new_password: 'BetterPass456!' });
      expect(verifyToken(res.body.token)).toMatchObject({ id: user.id, ver: 1 });

      for (const old of [token, otherDevice]) {
        const stale = await auth(request(app).get('/api/projects'), old);
        expect(stale.status).toBe(401);
        expect(stale.body.error).toBe('Your session has ended. Please log in again.');
      }
      expect((await auth(request(app).get('/api/projects'), res.body.token)).status).toBe(200);

      // A rename keeps the version, so the renamed token stays valid
      const renamed = await auth(request(app).put('/api/users/me'), res.body.token).send({ name: 'Renamed' });
      expect((await auth(request(app).get('/api/projects'), renamed.body.token)).status).toBe(200);
      expect((await auth(request(app).get('/api/projects'), res.body.token)).status).toBe(200);
    });

    it('does not mint a fresh token for a rename that races a password change', async () => {
      // The middleware reads the old version, then the password change commits
      // before the rename's UPDATE runs: simulated by answering the
      // middleware's query with the stale version.
      mockDb.users[0].token_version = 1;
      const realQuery = mockDb.query.bind(mockDb);
      const spy = jest.spyOn(mockDb, 'query').mockImplementation((sql, params) => (
        /SELECT token_version FROM users/.test(sql)
          ? Promise.resolve({ rows: [{ token_version: 0 }], rowCount: 1 })
          : realQuery(sql, params)));
      try {
        const rename = await auth(request(app).put('/api/users/me')).send({ name: 'Attacker' });
        expect(rename.status).toBe(401);
        expect(rename.body).not.toHaveProperty('token');
        const change = await auth(request(app).put('/api/users/me/password'))
          .send({ current_password: 'Password123!', new_password: 'Attacker456!' });
        expect(change.status).toBe(401);
      } finally {
        spy.mockRestore();
      }
      expect(mockDb.users[0].name).toBe('Test User');
    });

    it('accepts tokens issued before token_version existed (no ver) as version 0', async () => {
      const { signToken } = require('../server/utils/jwt');
      const legacy = signToken({ id: user.id, email: user.email, name: user.name });
      expect((await auth(request(app).get('/api/projects'), legacy)).status).toBe(200);
    });

    it('refuses a valid token for an account that no longer exists', async () => {
      mockDb.users = [];
      expect((await auth(request(app).get('/api/projects'))).status).toBe(401);
    });

    it('refuses a wrong current password with 400 on that field, not 401', async () => {
      const res = await change({ current_password: 'WrongPass000!', new_password: 'BetterPass456!' });
      expect(res.status).toBe(400);
      expect(res.body.details).toEqual([{ field: 'current_password', message: 'Current password is incorrect' }]);
    });

    it('validates both fields', async () => {
      const res = await change({ new_password: 'short' });
      expect(res.status).toBe(400);
      expect(res.body.details.map((d) => d.field)).toEqual(['current_password', 'new_password']);

      const tooLong = await change({ current_password: 'Password123!', new_password: 'é'.repeat(40) });
      expect(tooLong.status).toBe(400);
      expect(tooLong.body.details[0].field).toBe('new_password');
    });
  });

  describe('GET /api/users/me/tasks', () => {
    it('lists my tasks across projects: open first, then by due date', async () => {
      const p1 = await auth(request(app).post('/api/projects')).send({ name: 'Alpha' });
      const p2 = await auth(request(app).post('/api/projects')).send({ name: 'Beta' });
      const add = (projectId, body) => auth(request(app).post(`/api/projects/${projectId}/tasks`)).send(body);

      await add(p1.body.id, { title: 'No date', assignee_id: user.id });
      await add(p2.body.id, { title: 'Later', assignee_id: user.id, due_date: '2027-03-01' });
      await add(p1.body.id, { title: 'Sooner', assignee_id: user.id, due_date: '2027-01-15' });
      await add(p2.body.id, { title: 'Finished', assignee_id: user.id, status: 'done', due_date: '2026-01-01' });
      await add(p1.body.id, { title: 'Nobody' });

      const res = await auth(request(app).get('/api/users/me/tasks'));
      expect(res.status).toBe(200);
      expect(res.body.map((t) => t.title)).toEqual(['Sooner', 'Later', 'No date', 'Finished']);
      expect(res.body[0]).toMatchObject({ project_id: p1.body.id, project_name: 'Alpha', priority: 'medium', status: 'todo' });
    });

    it('returns an empty list when nothing is assigned', async () => {
      const res = await auth(request(app).get('/api/users/me/tasks'));
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
  });
});
