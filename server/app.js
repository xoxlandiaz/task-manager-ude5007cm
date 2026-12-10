const express = require('express');
const path = require('path');
const helmet = require('helmet');
const pool = require('./db/pool');
const errorHandler = require('./middleware/errorHandler');
const rejectNullBytes = require('./middleware/rejectNullBytes');
const cors = require('./middleware/cors');
const config = require('./config');

const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const projectsRoutes = require('./routes/projects.routes');
const tasksRoutes = require('./routes/tasks.routes');
const commentsRoutes = require('./routes/comments.routes');

const app = express();

// The app runs behind one reverse proxy (Render or nginx): trust its
// X-Forwarded-* headers so req.ip and req.protocol describe the real client.
app.set('trust proxy', 1);
// Do not advertise the framework in response headers.
app.disable('x-powered-by');

// Security headers. The CSP allows our own files plus the two CDNs the pages
// use (Bootstrap from jsDelivr, the font from Google Fonts). Inline style
// attributes are allowed because the markup and ui.js use a few of them;
// scripts must come from files, never inline. nginx/nginx.conf sends the same
// policy when nginx serves public/ itself: keep the two in step.
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net', 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
}));

// A frontend on another origin (Vercel) calls the API directly, not through a
// proxy, so req.ip stays the visitor's address for the rate limits.
app.use('/api', cors(config.corsOrigins));

// Request size limit. A body is held in memory before it is parsed, so an
// unbounded one could exhaust the server. The largest legitimate body is a
// task with a 5000-character description: about 15 KB in UTF-8 even if every
// character takes 3 bytes. 64 KB leaves room for that and refuses anything
// bigger with 413 before it is parsed. (Express's own default is 100 KB;
// nginx, when used, also caps bodies at 1 MB with client_max_body_size.)
const BODY_LIMIT = '64kb';
app.use(express.json({ limit: BODY_LIMIT }));
app.use(express.urlencoded({ extended: false, limit: BODY_LIMIT }));
app.use('/api', rejectNullBytes);

// Health check: also asks the database, so the platform sees the service as
// down when PostgreSQL is unreachable instead of reporting it healthy.
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('Health check: database query failed:', err.message);
    }
    res.status(503).json({ status: 'error', error: 'Database is not reachable', details: [] });
  }
});

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/comments', commentsRoutes);

// 404 for unhandled API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    error: 'API endpoint not found',
    details: [],
  });
});

// Serve frontend static files from public/
const publicDir = path.resolve(__dirname, '../public');
app.use(express.static(publicDir, { extensions: ['html'] }));

// Fallback to index.html for root or SPA non-file routes if needed
app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// Global error handler
app.use(errorHandler);

module.exports = app;
