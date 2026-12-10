// Runs before every test file. The suites register and log in far more often
// than a person would, all from one IP, so the auth rate limits must be off.
// A local .env copied from .env.example could switch them on (dotenv never
// overrides a variable that is already set, so setting them here wins).
// rateLimit.test.js turns them on per case on purpose.
process.env.LOGIN_FAILURE_LIMIT = process.env.LOGIN_FAILURE_LIMIT || '0';
process.env.REGISTER_LIMIT = process.env.REGISTER_LIMIT || '0';
