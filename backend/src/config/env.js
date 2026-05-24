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
};

module.exports = config;
