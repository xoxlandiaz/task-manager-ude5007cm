// Lets a frontend on another origin (the Vercel site) call the API from the
// browser. Allowed origins come from CORS_ORIGIN, comma-separated. With none
// set, no CORS headers are sent and only same-origin pages can use the API.
// Auth is a Bearer header, not a cookie, so credentials are never allowed.
function cors(allowedOrigins) {
  return (req, res, next) => {
    const origin = req.headers.origin;
    res.vary('Origin');
    if (origin && allowedOrigins.includes(origin)) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
      res.set('Access-Control-Max-Age', '600');
    }
    // Preflight: answer here, without auth or rate limits
    if (req.method === 'OPTIONS') return res.status(204).end();
    next();
  };
}

module.exports = cors;
