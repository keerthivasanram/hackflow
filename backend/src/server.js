require('dotenv').config();
const app = require('./app');
const logger = require('./utils/logger');
const config = require('./config/env');
const { connectDB } = require('./config/db');

const PORT = config.port;

let server;
connectDB()
    .then(() => {
        server = app.listen(PORT, () => {
            logger.info(`🚀 HackFlow API running on http://localhost:${PORT}`);
            logger.info(`📦 Environment : ${config.nodeEnv}`);
            logger.info(`🩺 Health check: http://localhost:${PORT}/api/health`);
        });
    })
    .catch((err) => {
        logger.error(`Failed to start: ${err.message}`);
        process.exit(1);
    });

// Graceful shutdown
process.on('SIGTERM', () => {
    logger.warn('SIGTERM received — shutting down gracefully');
    if (server) server.close(() => { logger.info('Server closed'); process.exit(0); });
    else process.exit(0);
});

process.on('unhandledRejection', (err) => {
    logger.error(`Unhandled Rejection: ${err.message}`);
    if (server) server.close(() => process.exit(1));
    else process.exit(1);
});
