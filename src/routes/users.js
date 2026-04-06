const express = require('express');
const Joi = require('joi');
const User = require('../models/User');
const Role = require('../models/Role');
const { authenticate, authorize, adminOnly } = require('../middleware/auth');

const router = express.Router();

// All user routes require authentication
router.use(authenticate);

// Validation schemas
const createUserSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  roleId: Joi.number().integer().positive().required()
});

const updateUserSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30),
  email: Joi.string().email(),
  roleId: Joi.number().integer().positive(),
  status: Joi.string().valid('active', 'inactive')
});

// GET /api/users - Get all users (admin only)
router.get('/', adminOnly, async (req, res, next) => {
  try {
    const { status, role, limit } = req.query;
    const filters = {};
    
    if (status) filters.status = status;
    if (role) filters.role = role;
    if (limit) filters.limit = parseInt(limit);
    
    const users = await User.findAll(filters);
    res.json(users);
  } catch (error) {
    next(error);
  }
});

// GET /api/users/profile - Get current user profile
router.get('/profile', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Remove sensitive data
    const { password_hash, ...userProfile } = user;
    res.json(userProfile);
  } catch (error) {
    next(error);
  }
});

// GET /api/users/:id - Get user by ID (admin only or own profile)
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Users can only view their own profile unless they're admin
    if (req.user.id !== parseInt(id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Remove sensitive data
    const { password_hash, ...userProfile } = user;
    res.json(userProfile);
  } catch (error) {
    next(error);
  }
});

// POST /api/users - Create new user (admin only)
router.post('/', adminOnly, async (req, res, next) => {
  try {
    const { error, value } = createUserSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.details[0].message 
      });
    }
    
    const user = await User.create(value);
    
    // Remove sensitive data
    const { password_hash, ...userResponse } = user;
    
    res.status(201).json({
      message: 'User created successfully',
      user: userResponse
    });
  } catch (error) {
    if (error.message === 'Username or email already exists') {
      return res.status(409).json({ error: error.message });
    }
    next(error);
  }
});

// PUT /api/users/:id - Update user (admin only or own profile)
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Users can only update their own profile unless they're admin
    if (req.user.id !== parseInt(id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const { error, value } = updateUserSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.details[0].message 
      });
    }
    
    // Non-admin users cannot change their role or status
    if (req.user.role !== 'admin') {
      delete value.roleId;
      delete value.status;
    }
    
    const user = await User.update(id, value);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Remove sensitive data
    const { password_hash, ...userResponse } = user;
    
    res.json({
      message: 'User updated successfully',
      user: userResponse
    });
  } catch (error) {
    if (error.message === 'Username or email already exists') {
      return res.status(409).json({ error: error.message });
    }
    next(error);
  }
});

// DELETE /api/users/:id - Delete user (admin only)
router.delete('/:id', adminOnly, async (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Prevent admin from deleting themselves
    if (req.user.id === parseInt(id)) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }
    
    const deleted = await User.delete(id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// PUT /api/users/:id/password - Update password (own profile only)
router.put('/:id/password', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { currentPassword, newPassword } = req.body;
    
    // Users can only update their own password
    if (req.user.id !== parseInt(id)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long' });
    }
    
    // Verify current password
    const user = await User.findByEmail(req.user.email);
    const isValidPassword = await User.validatePassword(currentPassword, user.password_hash);
    
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    
    await User.updatePassword(id, newPassword);
    
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
});

// GET /api/users/roles - Get all roles (authenticated users)
router.get('/roles', async (req, res, next) => {
  try {
    const roles = await Role.findAll();
    res.json(roles);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
