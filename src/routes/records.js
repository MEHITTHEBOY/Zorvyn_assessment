const express = require('express');
const Joi = require('joi');
const FinancialRecord = require('../models/FinancialRecord');
const Category = require('../models/Category');
const { authenticate, authorize, authorizeAny } = require('../middleware/auth');

const router = express.Router();

// All record routes require authentication
router.use(authenticate);

// Validation schemas
const createRecordSchema = Joi.object({
  categoryId: Joi.number().integer().positive().required(),
  amount: Joi.number().positive().precision(2).required(),
  type: Joi.string().valid('income', 'expense').required(),
  date: Joi.date().iso().required(),
  description: Joi.string().max(500).allow('')
});

const updateRecordSchema = Joi.object({
  categoryId: Joi.number().integer().positive(),
  amount: Joi.number().positive().precision(2),
  type: Joi.string().valid('income', 'expense'),
  date: Joi.date().iso(),
  description: Joi.string().max(500).allow('')
});

// GET /api/records - Get financial records
router.get('/', async (req, res, next) => {
  try {
    const { 
      categoryId, 
      type, 
      startDate, 
      endDate, 
      search, 
      limit = 50, 
      offset = 0 
    } = req.query;
    
    const filters = {};
    
    // Users can view their own records, admins can view all
    if (req.user.role !== 'admin') {
      filters.userId = req.user.id;
    }
    
    if (categoryId) filters.categoryId = parseInt(categoryId);
    if (type) filters.type = type;
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    if (search) filters.search = search;
    if (limit) filters.limit = parseInt(limit);
    if (offset) filters.offset = parseInt(offset);
    
    const records = await FinancialRecord.findAll(filters);
    
    res.json({
      records,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: records.length
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/records/:id - Get specific record
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const record = await FinancialRecord.findById(id);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }
    
    // Users can only view their own records unless they're admin
    if (req.user.role !== 'admin' && record.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json(record);
  } catch (error) {
    next(error);
  }
});

// POST /api/records - Create new record
router.post('/', authorize('write:records'), async (req, res, next) => {
  try {
    const { error, value } = createRecordSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.details[0].message 
      });
    }
    
    // Verify category exists and matches type
    const category = await Category.findById(value.categoryId);
    if (!category) {
      return res.status(400).json({ error: 'Invalid category' });
    }
    
    if (category.type !== value.type) {
      return res.status(400).json({ 
        error: `Category type mismatch. Category '${category.name}' is for ${category.type}` 
      });
    }
    
    const recordData = {
      ...value,
      userId: req.user.id
    };
    
    const record = await FinancialRecord.create(recordData);
    
    res.status(201).json({
      message: 'Record created successfully',
      record
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/records/:id - Update record
router.put('/:id', authorize('write:records'), async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const existingRecord = await FinancialRecord.findById(id);
    if (!existingRecord) {
      return res.status(404).json({ error: 'Record not found' });
    }
    
    // Users can only update their own records unless they're admin
    if (req.user.role !== 'admin' && existingRecord.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const { error, value } = updateRecordSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.details[0].message 
      });
    }
    
    // If category is being updated, verify it exists and matches type
    if (value.categoryId) {
      const category = await Category.findById(value.categoryId);
      if (!category) {
        return res.status(400).json({ error: 'Invalid category' });
      }
      
      const recordType = value.type || existingRecord.type;
      if (category.type !== recordType) {
        return res.status(400).json({ 
          error: `Category type mismatch. Category '${category.name}' is for ${category.type}` 
        });
      }
    }
    
    const record = await FinancialRecord.update(id, value);
    
    res.json({
      message: 'Record updated successfully',
      record
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/records/:id - Delete record
router.delete('/:id', authorize('delete:records'), async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const existingRecord = await FinancialRecord.findById(id);
    if (!existingRecord) {
      return res.status(404).json({ error: 'Record not found' });
    }
    
    // Users can only delete their own records unless they're admin
    if (req.user.role !== 'admin' && existingRecord.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const deleted = await FinancialRecord.delete(id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Record not found' });
    }
    
    res.json({ message: 'Record deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// GET /api/records/categories - Get all categories
router.get('/categories', async (req, res, next) => {
  try {
    const { type } = req.query;
    const filters = {};
    
    if (type) filters.type = type;
    
    const categories = await Category.findAll(filters);
    res.json(categories);
  } catch (error) {
    next(error);
  }
});

// GET /api/records/categories/stats - Get category usage statistics
router.get('/categories/stats', authorizeAny(['read:analytics', 'write:records']), async (req, res, next) => {
  try {
    const stats = await Category.getUsageStats();
    res.json(stats);
  } catch (error) {
    next(error);
  }
});

// POST /api/records/categories - Create new category (admin only)
router.post('/categories', authorize('write:users'), async (req, res, next) => {
  try {
    const schema = Joi.object({
      name: Joi.string().min(1).max(100).required(),
      type: Joi.string().valid('income', 'expense').required(),
      description: Joi.string().max(500).allow('')
    });
    
    const { error, value } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.details[0].message 
      });
    }
    
    const category = await Category.create(value);
    
    res.status(201).json({
      message: 'Category created successfully',
      category
    });
  } catch (error) {
    if (error.message === 'Category name already exists') {
      return res.status(409).json({ error: error.message });
    }
    next(error);
  }
});

module.exports = router;
