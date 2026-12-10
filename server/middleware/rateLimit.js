const { rateLimit } = require('express-rate-limit');
const config = require('../config');

const WINDOW_MS = 15 * 60 * 1000;

// Builds a per-IP limiter that answers in the API's usual { error, details }
// shape. A limit of 0 means "no limit" (express-rate-limit would read 0 as
// "block everything"), so it returns a middleware that does nothing.
function createLimiter(limit, message, options = {}) {
  if (!limit) return (req, res, next) => next();
  return rateLimit({
    windowMs: WINDOW_MS,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    ...options,
    handler: (req, res, next, opts) => {
      res.status(opts.statusCode).json({ error: message, details: [] });
    },
  });
}

// Counts only wrong passwords (401), so someone who types the right password
// is never slowed down, and a database outage (500) does not lock people out,
// while password guessing is stopped.
const loginLimiter = createLimiter(
  config.loginFailureLimit,
  'Too many failed login attempts. Try again in 15 minutes.',
  {
    skipSuccessfulRequests: true,
    requestWasSuccessful: (req, res) => res.statusCode !== 401,
  }
);

// Counts only accounts actually created, so typos in the form (400) or an
// email that is already taken (409) do not use up the allowance.
const registerLimiter = createLimiter(
  config.registerLimit,
  'Too many sign-ups from this network. Try again in 15 minutes.',
  { skipFailedRequests: true }
);

// Password change: counts only refused attempts (400: wrong current password
// or an invalid new one), so a stolen session cannot be used to guess the
// password. Like login, a database outage (500) does not lock anyone out.
const passwordChangeLimiter = createLimiter(
  config.loginFailureLimit,
  'Too many failed password changes. Try again in 15 minutes.',
  {
    skipSuccessfulRequests: true,
    requestWasSuccessful: (req, res) => res.statusCode !== 400,
  }
);

module.exports = { createLimiter, loginLimiter, registerLimiter, passwordChangeLimiter };
