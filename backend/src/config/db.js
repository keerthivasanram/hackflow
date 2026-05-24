const mongoose = require('mongoose');
const config = require('./env');
const logger = require('../utils/logger');

mongoose.set('strictQuery', true);

/** Connect to MongoDB (idempotent — safe to call once at startup). */
async function connectDB() {
  const uri = config.mongoUri;
  try {
    await mongoose.connect(uri);
    logger.info(`🍃 MongoDB connected: ${uri}`);
  } catch (err) {
    logger.error(`MongoDB connection failed: ${err.message}`);
    throw err;
  }
}

module.exports = { connectDB, mongoose };
