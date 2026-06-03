require('dotenv').config();

const config = {
    port: process.env.PORT || 5000,
    nodeEnv: process.env.NODE_ENV || 'development',
    databaseUrl: process.env.DATABASE_URL,
    mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/hackflow',

    jwt: {
        secret: process.env.JWT_SECRET || 'change_this_secret',
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    },

    cloudinary: {
        cloudName: process.env.CLOUDINARY_CLOUD_NAME,
        apiKey: process.env.CLOUDINARY_API_KEY,
        apiSecret: process.env.CLOUDINARY_API_SECRET,
    },

    smtp: {
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
        from: process.env.EMAIL_FROM || 'noreply@hackflow.com',
    },

    clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',

    flagPepper: process.env.FLAG_PEPPER || 'hackflow-dev-pepper-change-me',
    uploadRoot: process.env.UPLOAD_ROOT || './uploads',
};

/**
 * In production, fail fast on missing/insecure config. In development we accept
 * placeholders so onboarding is friction-free.
 */
function validate() {
    if (config.nodeEnv !== 'production') return;

    const fatal = [];
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'change_this_secret') {
        fatal.push('JWT_SECRET must be set to a non-default value');
    }
    if (!process.env.FLAG_PEPPER || process.env.FLAG_PEPPER === 'hackflow-dev-pepper-change-me') {
        fatal.push('FLAG_PEPPER must be set to a non-default value (rotating it invalidates all stored flag hashes)');
    }
    if (!process.env.MONGODB_URI) {
        fatal.push('MONGODB_URI is required');
    }
    if (!process.env.CLIENT_URL) {
        fatal.push('CLIENT_URL is required for CORS');
    }

    if (fatal.length > 0) {
        console.error('\n❌  Production config errors — refusing to start:');
        for (const msg of fatal) console.error('   • ' + msg);
        console.error('');
        process.exit(1);
    }
}

validate();

module.exports = config;
