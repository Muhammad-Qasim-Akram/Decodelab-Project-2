const { STATUS_CODES } = require('../utils/statusCodes');

const requiredFields = ['name', 'email'];
const optionalFields = ['age', 'role'];

const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validateName = (name) => {
  return typeof name === 'string' && name.trim().length >= 2 && name.trim().length <= 50;
};

const validateAge = (age) => {
  if (age === undefined || age === null) return true;
  const numAge = Number(age);
  return Number.isInteger(numAge) && numAge >= 0 && numAge <= 120;
};

const validateRole = (role) => {
  if (role === undefined || role === null) return true;
  const validRoles = ['user', 'admin', 'moderator'];
  return validRoles.includes(role);
};

const syntacticValidation = (req, res, next) => {
  const body = req.body;

  if (!body || typeof body !== 'object') {
    return res.status(STATUS_CODES.BAD_REQUEST).json({
      error: 'Invalid payload',
      message: 'Request body must be a valid JSON object',
      code: 'SYNTACTIC_ERROR',
    });
  }

  const missingFields = requiredFields.filter(field => !body.hasOwnProperty(field));
  if (missingFields.length > 0) {
    return res.status(STATUS_CODES.BAD_REQUEST).json({
      error: 'Missing required fields',
      message: `Required fields: ${missingFields.join(', ')}`,
      code: 'SYNTACTIC_ERROR',
    });
  }

  const extraFields = Object.keys(body).filter(
    key => !requiredFields.includes(key) && !optionalFields.includes(key)
  );
  if (extraFields.length > 0) {
    return res.status(STATUS_CODES.BAD_REQUEST).json({
      error: 'Unexpected fields',
      message: `Unexpected fields: ${extraFields.join(', ')}`,
      code: 'SYNTACTIC_ERROR',
    });
  }

  if (!validateName(body.name)) {
    return res.status(STATUS_CODES.BAD_REQUEST).json({
      error: 'Invalid name',
      message: 'Name must be a string between 2 and 50 characters',
      code: 'SYNTACTIC_ERROR',
    });
  }

  if (!validateEmail(body.email)) {
    return res.status(STATUS_CODES.BAD_REQUEST).json({
      error: 'Invalid email',
      message: 'Email must be a valid email address',
      code: 'SYNTACTIC_ERROR',
    });
  }

  if (!validateAge(body.age)) {
    return res.status(STATUS_CODES.BAD_REQUEST).json({
      error: 'Invalid age',
      message: 'Age must be an integer between 0 and 120',
      code: 'SYNTACTIC_ERROR',
    });
  }

  if (!validateRole(body.role)) {
    return res.status(STATUS_CODES.BAD_REQUEST).json({
      error: 'Invalid role',
      message: 'Role must be one of: user, admin, moderator',
      code: 'SYNTACTIC_ERROR',
    });
  }

  req.validatedBody = {
    name: body.name.trim(),
    email: body.email.toLowerCase().trim(),
    age: body.age !== undefined ? Number(body.age) : undefined,
    role: body.role || 'user',
  };

  next();
};

const semanticValidation = (req, res, next) => {
  const { email } = req.validatedBody;
  const userStore = require('../data/store');

  const existingUser = userStore.getAll().find(u => u.email === email);
  if (existingUser) {
    return res.status(STATUS_CODES.BAD_REQUEST).json({
      error: 'Duplicate resource',
      message: 'A user with this email already exists',
      code: 'SEMANTIC_ERROR',
    });
  }

  if (req.validatedBody.role === 'admin') {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(STATUS_CODES.FORBIDDEN).json({
        error: 'Insufficient permissions',
        message: 'Creating admin users requires admin role',
        code: 'SEMANTIC_ERROR',
      });
    }
  }

  next();
};

module.exports = { syntacticValidation, semanticValidation };