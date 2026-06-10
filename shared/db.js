const mongoose = require('mongoose');
const logger = require('./logger');

const connectDB = async (serviceName) => {
  try {
    const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/microservices_app';
    await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    logger.info(`[${serviceName}] Successfully connected to MongoDB`);
  } catch (error) {
    logger.error(`[${serviceName}] MongoDB connection error: ${error.message}`);
    process.exit(1); // Exit process with failure
  }
};

module.exports = connectDB;
