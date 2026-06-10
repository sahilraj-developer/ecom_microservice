const { Kafka } = require('kafkajs');
const logger = require('./logger');

const kafka = new Kafka({
  clientId: 'ecommerce-microservices',
  brokers: [process.env.KAFKA_BROKERS || 'localhost:9092']
});

const producer = kafka.producer();

const connectKafkaProducer = async () => {
  try {
    await producer.connect();
    logger.info('Kafka Producer connected successfully');
  } catch (error) {
    logger.error(`Kafka Producer connection error: ${error.message}`);
  }
};

const publishEvent = async (topic, eventType, payload) => {
  try {
    await producer.send({
      topic,
      messages: [
        { key: eventType, value: JSON.stringify(payload) }
      ]
    });
    logger.info(`Kafka Event published: ${topic} - ${eventType}`);
  } catch (error) {
    logger.error(`Failed to publish Kafka event: ${error.message}`);
  }
};

const createKafkaConsumer = async (groupId, topics, messageHandler) => {
  const consumer = kafka.consumer({ groupId });
  try {
    await consumer.connect();
    for (const topic of topics) {
      await consumer.subscribe({ topic, fromBeginning: false });
    }
    logger.info(`Kafka Consumer connected and subscribed to topics: ${topics.join(', ')}`);

    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        const eventType = message.key ? message.key.toString() : 'unknown';
        const payload = message.value ? JSON.parse(message.value.toString()) : {};
        await messageHandler(topic, eventType, payload);
      },
    });
  } catch (error) {
    logger.error(`Kafka Consumer error: ${error.message}`);
  }
};

module.exports = {
  connectKafkaProducer,
  publishEvent,
  createKafkaConsumer
};
