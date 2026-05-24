/**
 * Send a consistent success response
 */
const sendSuccess = (res, data = {}, message = 'Success', statusCode = 200) => {
    return res.status(statusCode).json({
        status: 'success',
        message,
        data,
    });
};

/**
 * Send a consistent error response
 */
const sendError = (res, message = 'Something went wrong', statusCode = 500, errors = null) => {
    const body = { status: 'error', message };
    if (errors) body.errors = errors;
    return res.status(statusCode).json(body);
};

module.exports = { sendSuccess, sendError };
