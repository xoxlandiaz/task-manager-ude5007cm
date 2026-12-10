const { parseId } = require('../utils/ids');

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

// Longest free texts we accept (counted after trimming). The columns are TEXT,
// so these limits exist only to keep one request from storing a huge blob.
const MAX_DESCRIPTION_LENGTH = 5000;
const MAX_COMMENT_LENGTH = 2000;

// Optional free text: absent, null or a string.
function isOptionalText(value) {
  return value === undefined || value === null || typeof value === 'string';
}

// Adds an error if an optional description is not text or is too long.
function checkDescription(value, errors) {
  if (!isOptionalText(value)) {
    errors.push({ field: 'description', message: 'Description must be text' });
  } else if (typeof value === 'string' && value.trim().length > MAX_DESCRIPTION_LENGTH) {
    errors.push({
      field: 'description',
      message: `Description must not exceed ${MAX_DESCRIPTION_LENGTH} characters`,
    });
  }
}

// True only for a real calendar date written as YYYY-MM-DD
// ("2026-02-31" and "2026-13-01" are rejected).
function isValidDate(value) {
  if (typeof value !== 'string' || !dateRegex.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isValidId(value) {
  return !isNaN(parseId(value));
}

module.exports = {
  emailRegex,
  isOptionalText,
  checkDescription,
  isValidDate,
  isValidId,
  MAX_DESCRIPTION_LENGTH,
  MAX_COMMENT_LENGTH,
};
