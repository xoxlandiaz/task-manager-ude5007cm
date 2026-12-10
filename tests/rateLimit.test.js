jest.mock('../server/db/pool', () => require('./helpers/mockDb'));

const request = require('supertest');

// The limits are read from the environment when the app is loaded, and are off
// by default under NODE_ENV=test, so each case loads a fresh copy of the app
// with small limits switched on. Each copy also gets its own empty mock database.
function loadApp(env) {
  const saved = { ...process.env };
  Object.assign(process.env, env);
  let app;
  let pool;
  jest.isolateModules(() => {
    app = require('../server/app');
    pool = require('../server/db/pool');
  });
  process.env = saved;
  app.pool = pool; // this copy's own mock database
  return app;
}

describe('Rate limits on /api/auth', () => {
  const user = { name: 'Rate User', email: 'rate@example.com', password: 'Password123!' };

  it('blocks login from an IP after too many failed attempts, with the usual error shape', async () => {
    const app = loadApp({ LOGIN_FAILURE_LIMIT: '3' });
    await request(app).post('/api/auth/register').send(user);

    for (let i = 0; i < 3; i += 1) {
      const res = await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong-password' });
      expect(res.status).toBe(401);
    }

    // Even the right password is refused until the window passes
    const blocked = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({ error: 'Too many failed login attempts. Try again in 15 minutes.', details: [] });
  });

  it('does not count server errors, so a database outage locks nobody out', async () => {
    const app = loadApp({ LOGIN_FAILURE_LIMIT: '2' });
    const spy = jest.spyOn(app.pool, 'query').mockRejectedValue(new Error('db down'));
    try {
      for (let i = 0; i < 4; i += 1) {
        const res = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
        expect(res.status).toBe(500);
      }
    } finally {
      spy.mockRestore();
    }
  });

  it('does not count successful logins', async () => {
    const app = loadApp({ LOGIN_FAILURE_LIMIT: '2' });
    await request(app).post('/api/auth/register').send(user);

    for (let i = 0; i < 5; i += 1) {
      const res = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
      expect(res.status).toBe(200);
    }
  });

  it('does not count failed sign-ups (validation errors, taken email)', async () => {
    const app = loadApp({ REGISTER_LIMIT: '1' });
    for (let i = 0; i < 3; i += 1) {
      const res = await request(app).post('/api/auth/register').send({ ...user, email: 'not-an-email' });
      expect(res.status).toBe(400);
    }
    expect((await request(app).post('/api/auth/register').send(user)).status).toBe(201);
    expect((await request(app).post('/api/auth/register').send({ ...user, email: 'next@example.com' })).status).toBe(429);
  });

  it('limits sign-ups per IP', async () => {
    const app = loadApp({ REGISTER_LIMIT: '2' });
    for (let i = 0; i < 2; i += 1) {
      const res = await request(app).post('/api/auth/register').send({ ...user, email: `u${i}@example.com` });
      expect(res.status).toBe(201);
    }
    const blocked = await request(app).post('/api/auth/register').send({ ...user, email: 'u9@example.com' });
    expect(blocked.status).toBe(429);
    expect(blocked.body.details).toEqual([]);
  });

  it('blocks password changes after too many wrong current passwords', async () => {
    const app = loadApp({ LOGIN_FAILURE_LIMIT: '2' });
    const { token } = (await request(app).post('/api/auth/register').send(user)).body;
    const change = (current) => request(app).put('/api/users/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ current_password: current, new_password: 'BetterPass456!' });

    for (let i = 0; i < 2; i += 1) {
      expect((await change('wrong-password')).status).toBe(400);
    }
    const blocked = await change(user.password);
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({ error: 'Too many failed password changes. Try again in 15 minutes.', details: [] });
  });

  it('does not count server errors on password change', async () => {
    const app = loadApp({ LOGIN_FAILURE_LIMIT: '1' });
    const { token } = (await request(app).post('/api/auth/register').send(user)).body;
    const spy = jest.spyOn(app.pool, 'query').mockRejectedValue(new Error('db down'));
    try {
      for (let i = 0; i < 3; i += 1) {
        const res = await request(app).put('/api/users/me/password')
          .set('Authorization', `Bearer ${token}`)
          .send({ current_password: user.password, new_password: 'BetterPass456!' });
        expect(res.status).toBe(500);
      }
    } finally {
      spy.mockRestore();
    }
  });
});
