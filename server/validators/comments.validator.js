const { MAX_COMMENT_LENGTH } = require('./common');

function validateCreateComment(body = {}) {
  const errors = [];
  const bodyText = typeof body.body === 'string' ? body.body.trim() : '';

  if (!bodyText) {
    errors.push({ field: 'body', message: 'Comment body cannot be empty' });
  } else if (bodyText.length > MAX_COMMENT_LENGTH) {
    errors.push({ field: 'body', message: `Comment must not exceed ${MAX_COMMENT_LENGTH} characters` });
  }

  return errors;
}

module.exports = {
  validateCreateComment,
};
