const amqp = require('amqplib');
const logger = require('./logger');

let connection = null;
let channel = null;

const connectRabbitMQ = async () => {
  try {
    const amqpUrl = process.env.RABBITMQ_URL || 'amqp://localhost';
    connection = await amqp.connect(amqpUrl);
    channel = await connection.createChannel();
    logger.info('Connected to RabbitMQ successfully');

    // Handle connection errors
    connection.on('error', (err) => {
      logger.error('RabbitMQ connection error:', err);
    });

    connection.on('close', () => {
      logger.info('RabbitMQ connection closed, attempting to reconnect...');
      setTimeout(connectRabbitMQ, 5000);
    });

  } catch (error) {
    logger.error('Failed to connect to RabbitMQ:', error);
    // Retry connection
    setTimeout(connectRabbitMQ, 5000);
  }
};

const publishMessage = async (exchange, routingKey, message) => {
  try {
    if (!channel) {
      throw new Error('RabbitMQ channel not established');
    }
    await channel.assertExchange(exchange, 'topic', { durable: true });
    
    const msgBuffer = Buffer.from(JSON.stringify(message));
    channel.publish(exchange, routingKey, msgBuffer, { persistent: true });
    logger.info(`Message published to exchange ${exchange} with routing key ${routingKey}`);
    return true;
  } catch (error) {
    logger.error('Error publishing message:', error);
    return false;
  }
};

const subscribeToQueue = async (queueName, exchange, routingKey, callback) => {
  try {
    if (!channel) {
      throw new Error('RabbitMQ channel not established');
    }
    await channel.assertExchange(exchange, 'topic', { durable: true });
    const q = await channel.assertQueue(queueName, { durable: true });
    
    await channel.bindQueue(q.queue, exchange, routingKey);
    logger.info(`Waiting for messages in queue: ${q.queue}`);

    channel.consume(q.queue, (msg) => {
      if (msg !== null) {
        const content = JSON.parse(msg.content.toString());
        callback(content);
        channel.ack(msg);
      }
    });
  } catch (error) {
    logger.error('Error subscribing to queue:', error);
  }
};

module.exports = {
  connectRabbitMQ,
  publishMessage,
  subscribeToQueue
};
