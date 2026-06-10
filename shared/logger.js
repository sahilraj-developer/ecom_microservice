const winston = require('winston');

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json() // JSON format is standard for distributed logging (e.g., ELK stack, Datadog, Splunk)
);

// Create the logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  defaultMeta: { service: 'user-service' }, // Microservice name
  transports: [
    // Console transport for local dev/container logs
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    // In a real distributed system, you might add an HTTP transport to send logs to Logstash
    // new winston.transports.Http({ host: 'logstash.internal', port: 8080 })
  ]
});

module.exports = logger;
