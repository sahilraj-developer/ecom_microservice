const logger = require('./logger');
const broker = require('./broker');
const connectDB = require('./db');
const kafka = require('./kafka');
const redisCache = require('./redisCache');
const cloudinaryConfig = require('./cloudinary');

module.exports = {
  logger,
  broker,
  connectDB,
  ...kafka,
  ...redisCache,
  ...cloudinaryConfig
};
