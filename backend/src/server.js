require('dotenv').config();
const app = require('./app');
const logger = require('./utils/logger');
const config = require('./config/env');
const { connectDB } = require('./config/db');
const lifecycle = require('./services/event-lifecycle.service');

const PORT = config.port;
const SWEEPER_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

let server;
let sweeperHandle;
connectDB()
    .then(() => {
        server = app.listen(PORT, () => {
            logger.info(`🚀 HackFlow API running on http://localhost:${PORT}`);
            logger.info(`📦 Environment : ${config.nodeEnv}`);
            logger.info(`🩺 Health check: http://localhost:${PORT}/api/health`);
        });
        // Lifecycle sweeper — auto-transition events as their deadlines pass.
        const sweep = async () => {
            try {
                const { scanned, changed } = await lifecycle.runSweeper();
                if (changed > 0) logger.info(`⏱️  Lifecycle sweep: ${changed}/${scanned} events transitioned`);
            } catch (err) {
                logger.error(`Lifecycle sweep failed: ${err.message}`);
            }
        };
        sweep();
        sweeperHandle = setInterval(sweep, SWEEPER_INTERVAL_MS);
    })
    .catch((err) => {
        logger.error(`Failed to start: ${err.message}`);
        process.exit(1);
    });

// Graceful shutdown
process.on('SIGTERM', () => {
    logger.warn('SIGTERM received — shutting down gracefully');
    if (sweeperHandle) clearInterval(sweeperHandle);
    if (server) server.close(() => { logger.info('Server closed'); process.exit(0); });
    else process.exit(0);
});

process.on('unhandledRejection', (err) => {
    logger.error(`Unhandled Rejection: ${err.message}`);
    if (server) server.close(() => process.exit(1));
    else process.exit(1);
});
