const logger = require('../utils/logger');

/**
 * Custom API Error class
 * Usage: throw new ApiError('Not found', 404)
 */
class ApiError extends Error {
    constructor(message, statusCode = 500) {
        super(message);
        this.statusCode = statusCode;
        this.name = 'ApiError';
        Error.captureStackTrace(this, this.constructor);
    }
}

/**
 * Global error handling middleware
 * Must be registered LAST in app.js
 */
const errorHandler = (err, req, res, next) => {
    // Mongoose duplicate key
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue || {})[0] || 'field';
        return res.status(409).json({
            status: 'error',
            message: `Duplicate value: ${field} already exists.`,
        });
    }

    // Mongoose validation / cast errors
    if (err.name === 'ValidationError') {
        return res.status(400).json({ status: 'error', message: err.message });
    }
    if (err.name === 'CastError') {
        return res.status(400).json({ status: 'error', message: `Invalid ${err.path}: ${err.value}` });
    }

    // Known ApiError
    if (err.name === 'ApiError') {
        return res.status(err.statusCode).json({
            status: 'error',
            message: err.message,
        });
    }

    // Multer file-upload errors → map to 400/413 with the underlying reason.
    if (err.name === 'MulterError') {
        const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        return res.status(status).json({ status: 'error', message: err.message, code: err.code });
    }
    // Custom upload-service errors carry `.status`
    if (err.status && err.status >= 400 && err.status < 500) {
        return res.status(err.status).json({ status: 'error', message: err.message });
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({ status: 'error', message: 'Invalid token.' });
    }
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ status: 'error', message: 'Token expired.' });
    }

    // Fallback
    logger.error(`Unhandled error: ${err.message}`, err.stack);
    return res.status(500).json({
        status: 'error',
        message: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message,
    });
};

module.exports = { errorHandler, ApiError };
