jest.mock('../server/db/pool', () => require('./helpers/mockDb'));

const request = require('supertest');

// CORS_ORIGIN is read when the app is loaded, so each case loads its own copy.
function loadApp(corsOrigin) {
  const saved = process.env.CORS_ORIGIN;
  process.env.CORS_ORIGIN = corsOrigin;
  let app;
  jest.isolateModules(() => {
    app = require('../server/app');
  });
  if (saved === undefined) delete process.env.CORS_ORIGIN;
  else process.env.CORS_ORIGIN = saved;
  return app;
}

describe('CORS for a frontend on another origin', () => {
  const vercel = 'https://crewdo.vercel.app';

  it('answers the preflight for an allowed origin without needing a token', async () => {
    const app = loadApp(`${vercel}/, https://other.example`);
    const res = await request(app)
      .options('/api/projects')
      .set('Origin', vercel)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization, content-type');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(vercel);
    expect(res.headers['access-control-allow-headers']).toMatch(/Authorization/);
    expect(res.headers['access-control-allow-methods']).toMatch(/PUT/);
    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
    expect(res.headers.vary).toMatch(/Origin/);
  });

  it('adds the header to real responses, errors included', async () => {
    const app = loadApp(vercel);
    const res = await request(app).get('/api/projects').set('Origin', vercel);
    expect(res.status).toBe(401);
    expect(res.headers['access-control-allow-origin']).toBe(vercel);
  });

  it('sends no CORS headers to an origin that is not listed', async () => {
    const app = loadApp(vercel);
    const res = await request(app).options('/api/projects').set('Origin', 'https://evil.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('sends no CORS headers when CORS_ORIGIN is not set', async () => {
    const app = loadApp('');
    const res = await request(app).get('/api/health').set('Origin', vercel);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
