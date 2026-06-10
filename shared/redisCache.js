const { createClient } = require('redis');
const logger = require('./logger');

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => logger.error(`Redis Client Error: ${err}`));

const connectRedis = async () => {
  try {
    if (!redisClient.isOpen) {
      await redisClient.connect();
      logger.info('Connected to Redis Cache');
    }
  } catch (error) {
    logger.error(`Redis Connection Error: ${error.message}`);
  }
};

const getCache = async (key) => {
  try {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    logger.error(`Redis Get Error: ${error.message}`);
    return null;
  }
};

const setCache = async (key, value, expInSeconds = 3600) => {
  try {
    await redisClient.setEx(key, expInSeconds, JSON.stringify(value));
  } catch (error) {
    logger.error(`Redis Set Error: ${error.message}`);
  }
};

module.exports = {
  redisClient,
  connectRedis,
  getCache,
  setCache
};
