// src/middleware/errorHandler.js

// Express identifies error middleware by the 4-parameter signature
export const errorHandler = (err, req, res, next) => {
  console.error('[ERROR]', err.stack || err.message);

  const status = err.status || 500;
  const response = {
    error: err.message || 'Internal Server Error'
  };

  // Add stack trace only in non-production environments
  if (process.env.NODE_ENV !== 'production') {
    response.stack = err.stack;
  }

  res.status(status).json(response);
};
