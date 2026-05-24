const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { User } = require('../models');
const { ApiError } = require('./errorHandler');
const asyncHandler = require('../utils/asyncHandler');

const DEV_USER = process.env.NODE_ENV === 'development' && process.env.DEV_USER_EMAIL
    ? {
        id: 'dev-user-001',
        name: process.env.DEV_USER_NAME || 'Dev User',
        email: process.env.DEV_USER_EMAIL.toLowerCase(),
        role: process.env.DEV_USER_ROLE || 'ADMIN',
        isVerified: true,
    }
    : null;

const protect = asyncHandler(async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        throw new ApiError('Not authorized, no token provided', 401);
    }

    try {
        const decoded = jwt.verify(token, config.jwt.secret);

        // Dev user bypass — no DB lookup needed
        if (DEV_USER && decoded.id === DEV_USER.id) {
            req.user = DEV_USER;
            return next();
        }

        const user = await User.findById(decoded.id);
        if (!user) {
            throw new ApiError('The user belonging to this token no longer exists', 401);
        }

        req.user = user.toJSON();
        next();
    } catch (error) {
        throw new ApiError('Not authorized, token failed', 401);
    }
});

const restrictTo = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return next(new ApiError('You do not have permission to perform this action', 403));
        }
        next();
    };
};

module.exports = { protect, restrictTo };
