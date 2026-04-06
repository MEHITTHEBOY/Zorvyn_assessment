const Joi = require('joi');

// Common validation schemas
const schemas = {
  id: Joi.number().integer().positive().required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  username: Joi.string().alphanum().min(3).max(30).required(),
  amount: Joi.number().positive().precision(2).required(),
  date: Joi.date().iso().required(),
  type: Joi.string().valid('income', 'expense').required(),
  status: Joi.string().valid('active', 'inactive').required(),
  description: Joi.string().max(500).allow(''),
  search: Joi.string().max(100).allow(''),
  limit: Joi.number().integer().positive().default(50),
  offset: Joi.number().integer().min(0).default(0)
};

// Validation middleware factory
function validate(schema, property = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property]);
    
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }
    
    req[property] = value;
    next();
  };
}

// Query parameter validation
function validateQuery(schema) {
  return validate(schema, 'query');
}

// Route parameter validation
function validateParams(schema) {
  return validate(schema, 'params');
}

// Custom validation functions
function validateDateRange(req, res, next) {
  const { startDate, endDate } = req.query;
  
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (start > end) {
      return res.status(400).json({
        error: 'Start date must be before end date'
      });
    }
    
    // Check if date range is reasonable (not more than 2 years)
    const maxRange = 2 * 365 * 24 * 60 * 60 * 1000; // 2 years in milliseconds
    if (end - start > maxRange) {
      return res.status(400).json({
        error: 'Date range cannot exceed 2 years'
      });
    }
  }
  
  next();
}

function validatePagination(req, res, next) {
  const { limit, offset } = req.query;
  
  if (limit && (limit < 1 || limit > 1000)) {
    return res.status(400).json({
      error: 'Limit must be between 1 and 1000'
    });
  }
  
  if (offset && offset < 0) {
    return res.status(400).json({
      error: 'Offset must be non-negative'
    });
  }
  
  next();
}

// Request sanitization
function sanitizeInput(req, res, next) {
  // Trim string values
  const trimStrings = (obj) => {
    if (typeof obj !== 'object' || obj === null) {
      return obj;
    }
    
    const sanitized = Array.isArray(obj) ? [] : {};
    
    for (const key in obj) {
      if (typeof obj[key] === 'string') {
        sanitized[key] = obj[key].trim();
      } else if (typeof obj[key] === 'object') {
        sanitized[key] = trimStrings(obj[key]);
      } else {
        sanitized[key] = obj[key];
      }
    }
    
    return sanitized;
  };
  
  if (req.body) {
    req.body = trimStrings(req.body);
  }
  
  if (req.query) {
    req.query = trimStrings(req.query);
  }
  
  next();
}

// Rate limiting validation
function validateRateLimit(req, res, next) {
  // Check if user is trying to make too many requests
  // This is a simple example - in production, you'd use a proper rate limiting store
  const userRequests = req.app.locals.userRequests || {};
  const userId = req.user?.id || req.ip;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 minutes
  const maxRequests = 100;
  
  if (!userRequests[userId]) {
    userRequests[userId] = [];
  }
  
  // Clean old requests
  userRequests[userId] = userRequests[userId].filter(timestamp => 
    now - timestamp < windowMs
  );
  
  // Check if user exceeded limit
  if (userRequests[userId].length >= maxRequests) {
    return res.status(429).json({
      error: 'Too many requests',
      message: `Rate limit exceeded. Try again in ${Math.ceil((windowMs - (now - userRequests[userId][0])) / 1000)} seconds`
    });
  }
  
  // Add current request
  userRequests[userId].push(now);
  req.app.locals.userRequests = userRequests;
  
  next();
}

// Content type validation
function validateContentType(allowedTypes = ['application/json']) {
  return (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'DELETE') {
      const contentType = req.get('Content-Type');
      
      if (!contentType || !allowedTypes.some(type => contentType.includes(type))) {
        return res.status(415).json({
          error: 'Unsupported Media Type',
          message: `Content-Type must be one of: ${allowedTypes.join(', ')}`
        });
      }
    }
    
    next();
  };
}

module.exports = {
  schemas,
  validate,
  validateQuery,
  validateParams,
  validateDateRange,
  validatePagination,
  sanitizeInput,
  validateRateLimit,
  validateContentType
};
