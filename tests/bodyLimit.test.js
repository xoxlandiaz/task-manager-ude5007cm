jest.mock('../server/db/pool', () => require('./helpers/mockDb'));

const request = require('supertest');
const app = require('../server/app');
const mockDb = require('./helpers/mockDb');

describe('Request size limit (64 KB)', () => {
  beforeEach(() => mockDb.reset());

  it('accepts the largest legitimate body: a 5000-character description of 3-byte characters', async () => {
    const { token } = (await request(app).post('/api/auth/register')
      .send({ name: 'Big', email: 'big@example.com', password: 'Password123!' })).body;
    const auth = (req) => req.set('Authorization', `Bearer ${token}`);
    const project = await auth(request(app).post('/api/projects')).send({ name: 'P' });

    const description = '€'.repeat(5000); // 15 000 bytes in UTF-8
    const res = await auth(request(app).post(`/api/projects/${project.body.id}/tasks`))
      .send({ title: 'Long one', description });
    expect(res.status).toBe(201);
    expect(res.body.description).toBe(description);
  });

  it('refuses a larger JSON body with 413 in the usual error shape, before validation', async () => {
    const res = await request(app).post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ name: 'x'.repeat(70 * 1024), email: 'a@example.com', password: 'Password123!' }));
    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: 'Request body is too large', details: [] });
  });

  it('applies the same limit to form-encoded bodies', async () => {
    const res = await request(app).post('/api/auth/login')
      .type('form')
      .send(`email=a%40example.com&password=${'x'.repeat(70 * 1024)}`);
    expect(res.status).toBe(413);
  });
});
