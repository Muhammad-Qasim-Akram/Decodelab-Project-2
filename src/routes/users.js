const express = require('express');
const router = express.Router();
const userStore = require('../data/store');
const { syntacticValidation, semanticValidation } = require('../middleware/validation');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');
const { STATUS_CODES } = require('../utils/statusCodes');

router.get('/', optionalAuth, (req, res) => {
  try {
    const users = userStore.getAll();
    const safeUsers = users.map(({ createdAt, updatedAt, ...user }) => user);
    res.status(STATUS_CODES.OK).json({
      data: safeUsers,
      count: safeUsers.length,
    });
  } catch (error) {
    res.status(STATUS_CODES.INTERNAL_SERVER_ERROR).json({
      error: 'Internal server error',
      message: 'Failed to retrieve users',
      code: 'SERVER_ERROR',
    });
  }
});

router.get('/:id', optionalAuth, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(STATUS_CODES.BAD_REQUEST).json({
        error: 'Invalid ID',
        message: 'User ID must be a valid integer',
        code: 'VALIDATION_ERROR',
      });
    }

    const user = userStore.getById(id);
    if (!user) {
      return res.status(STATUS_CODES.NOT_FOUND).json({
        error: 'User not found',
        message: `No user found with ID ${id}`,
        code: 'NOT_FOUND',
      });
    }

    const { createdAt, updatedAt, ...safeUser } = user;
    res.status(STATUS_CODES.OK).json({ data: safeUser });
  } catch (error) {
    res.status(STATUS_CODES.INTERNAL_SERVER_ERROR).json({
      error: 'Internal server error',
      message: 'Failed to retrieve user',
      code: 'SERVER_ERROR',
    });
  }
});

router.post('/', authenticate, authorize('write'), syntacticValidation, semanticValidation, (req, res) => {
  try {
    const user = userStore.create(req.validatedBody);
    const { createdAt, updatedAt, ...safeUser } = user;
    res.status(STATUS_CODES.CREATED).json({
      data: safeUser,
      message: 'User created successfully',
    });
  } catch (error) {
    res.status(STATUS_CODES.INTERNAL_SERVER_ERROR).json({
      error: 'Internal server error',
      message: 'Failed to create user',
      code: 'SERVER_ERROR',
    });
  }
});

router.put('/:id', authenticate, authorize('write'), syntacticValidation, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(STATUS_CODES.BAD_REQUEST).json({
        error: 'Invalid ID',
        message: 'User ID must be a valid integer',
        code: 'VALIDATION_ERROR',
      });
    }

    const existingUser = userStore.getById(id);
    if (!existingUser) {
      return res.status(STATUS_CODES.NOT_FOUND).json({
        error: 'User not found',
        message: `No user found with ID ${id}`,
        code: 'NOT_FOUND',
      });
    }

    if (req.validatedBody.email !== existingUser.email) {
      const emailExists = userStore.getAll().some(u => u.email === req.validatedBody.email && u.id !== id);
      if (emailExists) {
        return res.status(STATUS_CODES.BAD_REQUEST).json({
          error: 'Duplicate resource',
          message: 'A user with this email already exists',
          code: 'SEMANTIC_ERROR',
        });
      }
    }

    const updatedUser = userStore.update(id, req.validatedBody);
    const { createdAt, updatedAt, ...safeUser } = updatedUser;
    res.status(STATUS_CODES.OK).json({
      data: safeUser,
      message: 'User updated successfully',
    });
  } catch (error) {
    res.status(STATUS_CODES.INTERNAL_SERVER_ERROR).json({
      error: 'Internal server error',
      message: 'Failed to update user',
      code: 'SERVER_ERROR',
    });
  }
});

router.delete('/:id', authenticate, authorize('delete'), (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(STATUS_CODES.BAD_REQUEST).json({
        error: 'Invalid ID',
        message: 'User ID must be a valid integer',
        code: 'VALIDATION_ERROR',
      });
    }

    const deleted = userStore.delete(id);
    if (!deleted) {
      return res.status(STATUS_CODES.NOT_FOUND).json({
        error: 'User not found',
        message: `No user found with ID ${id}`,
        code: 'NOT_FOUND',
      });
    }

    res.status(STATUS_CODES.NO_CONTENT).send();
  } catch (error) {
    res.status(STATUS_CODES.INTERNAL_SERVER_ERROR).json({
      error: 'Internal server error',
      message: 'Failed to delete user',
      code: 'SERVER_ERROR',
    });
  }
});

module.exports = router;