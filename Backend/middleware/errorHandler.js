const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error to console for development
  console.error('Error Details:'.red, {
    message: err.message,
    stack: err.stack,
    name: err.name,
    code: err.code,
    keyValue: err.keyValue,
    errors: err.errors
  });

  // Mongoose bad ObjectId (Cast Error)
  if (err.name === 'CastError') {
    const message = `Resource not found with id of ${err.value}`;
    error = { 
      message, 
      statusCode: 404,
      name: 'NotFoundError'
    };
  }

  // Mongoose duplicate key error (11000 code)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const value = Object.values(err.keyValue)[0];
    const message = `Duplicate field value: ${value} already exists for ${field}`;
    error = { 
      message, 
      statusCode: 400,
      name: 'DuplicateError'
    };
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(val => val.message);
    const message = `Invalid input data. ${errors.join('. ')}`;
    error = { 
      message, 
      statusCode: 400,
      name: 'ValidationError',
      details: errors
    };
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid token. Please log in again.';
    error = { 
      message, 
      statusCode: 401,
      name: 'TokenError'
    };
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Token expired. Please log in again.';
    error = { 
      message, 
      statusCode: 401,
      name: 'TokenExpiredError'
    };
  }

  // Multer file upload errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    const message = 'File too large. Please upload a smaller file.';
    error = { 
      message, 
      statusCode: 400,
      name: 'FileSizeError'
    };
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    const message = 'Unexpected file field.';
    error = { 
      message, 
      statusCode: 400,
      name: 'FileFieldError'
    };
  }

  // Default to 500 server error
  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Server Error',
    ...(process.env.NODE_ENV === 'development' && {
      stack: error.stack,
      details: error.details,
      fullError: err
    })
  });
};

export default errorHandler;