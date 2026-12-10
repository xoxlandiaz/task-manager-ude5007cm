jest.mock('../server/db/pool', () => require('./helpers/mockDb'));

const request = require('supertest');
const app = require('../server/app');
const mockDb = require('./helpers/mockDb');

describe('Health and Static File Serving', () => {
  it('GET /api/health should return 200 with status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /api/health should return 503 when the database is unreachable', async () => {
    const spy = jest.spyOn(mockDb, 'query').mockRejectedValueOnce(new Error('connect ECONNREFUSED'));
    try {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(503);
      expect(res.body).toMatchObject({ status: 'error', details: [] });
      expect(JSON.stringify(res.body)).not.toContain('ECONNREFUSED');
    } finally {
      spy.mockRestore();
    }
  });

  it('sends security headers, including a Content-Security-Policy', async () => {
    const res = await request(app).get('/index.html');
    const csp = res.headers['content-security-policy'];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self' https://cdn.jsdelivr.net");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('GET /api/unknown-endpoint should return 404 with error and empty details array', async () => {
    const res = await request(app).get('/api/unknown-endpoint');
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error');
    expect(Array.isArray(res.body.details)).toBe(true);
    expect(res.body.details).toEqual([]);
  });

  it('GET /index.html should serve the static homepage', async () => {
    const res = await request(app).get('/index.html');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/html/);
    expect(res.text).toContain('TaskFlow');
  });
});
