// Custom error classes
class ValidationError extends Error {
  constructor(message, details = null) {
    super(message);
    this.name = 'ValidationError';
    this.status = 400;
    this.details = details;
  }
}

class AuthenticationError extends Error {
  constructor(message = 'Authentication failed') {
    super(message);
    this.name = 'AuthenticationError';
    this.status = 401;
  }
}

class AuthorizationError extends Error {
  constructor(message = 'Access denied') {
    super(message);
    this.name = 'AuthorizationError';
    this.status = 403;
  }
}

class NotFoundError extends Error {
  constructor(message = 'Resource not found') {
    super(message);
    this.name = 'NotFoundError';
    this.status = 404;
  }
}

class ConflictError extends Error {
  constructor(message = 'Resource conflict') {
    super(message);
    this.name = 'ConflictError';
    this.status = 409;
  }
}

class DatabaseError extends Error {
  constructor(message = 'Database operation failed') {
    super(message);
    this.name = 'DatabaseError';
    this.status = 500;
  }
}

// Error handling middleware
function errorHandler(err, req, res, next) {
  // Log error
  console.error(`[${new Date().toISOString()}] ${err.name}: ${err.message}`);
  console.error(err.stack);
  
  // Default error response
  let status = err.status || 500;
  let message = err.message || 'Internal server error';
  let details = null;
  
  // Handle specific error types
  switch (err.name) {
    case 'ValidationError':
      status = 400;
      details = err.details;
      break;
      
    case 'AuthenticationError':
      status = 401;
      break;
      
    case 'AuthorizationError':
      status = 403;
      break;
      
    case 'NotFoundError':
      status = 404;
      break;
      
    case 'ConflictError':
      status = 409;
      break;
      
    case 'DatabaseError':
      status = 500;
      break;
      
    // Handle SQLite errors
    case 'SQLiteError':
      if (err.code === 'SQLITE_CONSTRAINT') {
        status = 400;
        message = 'Data constraint violation';
      } else {
        status = 500;
        message = 'Database error';
      }
      break;
      
    // Handle JWT errors
    case 'JsonWebTokenError':
      status = 401;
      message = 'Invalid token';
      break;
      
    case 'TokenExpiredError':
      status = 401;
      message = 'Token expired';
      break;
      
    // Handle Joi validation errors
    case 'ValidationError': // Joi's ValidationError
      if (err.isJoi) {
        status = 400;
        message = 'Validation failed';
        details = err.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }));
      }
      break;
  }
  
  // Build error response
  const errorResponse = {
    error: message,
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method
  };
  
  // Add details if available and in development mode
  if (details && (process.env.NODE_ENV === 'development' || status < 500)) {
    errorResponse.details = details;
  }
  
  // Add stack trace in development mode
  if (process.env.NODE_ENV === 'development') {
    errorResponse.stack = err.stack;
  }
  
  // Send error response
  res.status(status).json(errorResponse);
}

// Async error wrapper
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// 404 handler
function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Route not found',
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method
  });
}

module.exports = {
  errorHandler,
  asyncHandler,
  notFoundHandler,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  DatabaseError
};
