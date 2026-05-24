const config = require('../config/env');

const levels = { info: '✅', warn: '⚠️ ', error: '❌' };

const logger = {
    info: (msg, meta = '') => {
        if (config.nodeEnv !== 'test') console.log(`${levels.info} [INFO]  ${msg}`, meta);
    },
    warn: (msg, meta = '') => {
        if (config.nodeEnv !== 'test') console.warn(`${levels.warn} [WARN]  ${msg}`, meta);
    },
    error: (msg, meta = '') => {
        console.error(`${levels.error} [ERROR] ${msg}`, meta);
    },
};

module.exports = logger;
