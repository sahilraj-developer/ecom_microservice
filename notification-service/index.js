require('dotenv').config({ path: '../.env' });
const { logger, createKafkaConsumer } = require('shared');

const handleKafkaMessages = async (topic, eventType, payload) => {
  if (topic === 'user_events' && eventType === 'user.registered') {
    logger.info(`[Notification Service] Received user.registered event. Sending welcome email to: ${payload.email}`);
    // Mock email sending logic
  } else if (topic === 'chat_events' && eventType === 'message.sent') {
    logger.info(`[Notification Service] Received message.sent event. Sending push notification to user ${payload.receiverId}`);
    // Mock push notification logic
  }
};

const startService = async () => {
  try {
    setTimeout(() => {
      createKafkaConsumer(
        'notification-service-group', 
        ['user_events', 'chat_events'], 
        handleKafkaMessages
      );
    }, 2000);
    logger.info('Notification Service started and listening to Kafka events...');
  } catch (err) {
    logger.error('Failed to start Notification Service:', err);
  }
};

startService();
