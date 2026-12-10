const {
  validateRegister, validateLogin, validateUpdateProfile, validateChangePassword,
} = require('./auth.validator');
const { validateCreateProject, validateUpdateProject, validateAddMember } = require('./projects.validator');
const { validateCreateTask, validateUpdateTask } = require('./tasks.validator');
const { validateCreateComment } = require('./comments.validator');

module.exports = {
  validateRegister,
  validateLogin,
  validateUpdateProfile,
  validateChangePassword,
  validateCreateProject,
  validateUpdateProject,
  validateAddMember,
  validateCreateTask,
  validateUpdateTask,
  validateCreateComment,
};
