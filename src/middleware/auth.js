const { STATUS_CODES } = require('../utils/statusCodes');

const VALID_TOKENS = new Map([
  ['admin-token-123', { userId: 1, role: 'admin', permissions: ['read', 'write', 'delete', 'admin'] }],
  ['user-token-456', { userId: 2, role: 'user', permissions: ['read', 'write'] }],
  ['mod-token-789', { userId: 3, role: 'moderator', permissions: ['read', 'write', 'moderate'] }],
]);

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(STATUS_CODES.UNAUTHORIZED).json({
      error: 'Authentication required',
      message: 'Authorization header is missing',
      code: 'AUTH_ERROR',
    });
  }

  const [scheme, token] = authHeader.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(STATUS_CODES.UNAUTHORIZED).json({
      error: 'Invalid authorization format',
      message: 'Authorization header must be "Bearer <token>"',
      code: 'AUTH_ERROR',
    });
  }

  const user = VALID_TOKENS.get(token);
  if (!user) {
    return res.status(STATUS_CODES.UNAUTHORIZED).json({
      error: 'Invalid token',
      message: 'Authentication token is invalid or expired',
      code: 'AUTH_ERROR',
    });
  }

  req.user = user;
  req.token = token;
  next();
};

const authorize = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(STATUS_CODES.UNAUTHORIZED).json({
        error: 'Authentication required',
        message: 'User not authenticated',
        code: 'AUTH_ERROR',
      });
    }

    const hasPermission = requiredPermissions.every(perm => req.user.permissions.includes(perm));
    if (!hasPermission) {
      return res.status(STATUS_CODES.FORBIDDEN).json({
        error: 'Insufficient permissions',
        message: `Required permissions: ${requiredPermissions.join(', ')}`,
        code: 'AUTHZ_ERROR',
      });
    }

    next();
  };
};

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const [scheme, token] = authHeader.split(' ');
    if (scheme === 'Bearer' && token) {
      const user = VALID_TOKENS.get(token);
      if (user) {
        req.user = user;
        req.token = token;
      }
    }
  }
  next();
};

module.exports = { authenticate, authorize, optionalAuth };