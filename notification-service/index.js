require('dotenv').config({ path: '../.env' });
const { logger, broker } = require('shared');

const startService = async () => {
  try {
    await broker.connectRabbitMQ();
    logger.info('Notification Service connected to broker');

    // Subscribe to user registration events
    setTimeout(() => {
      broker.subscribeToQueue('notification_user_events_queue', 'user_events', 'user.registered', (msg) => {
        logger.info(`[Notification Service] Received user.registered event. Sending welcome email to: ${msg.email}`);
        // Mock email sending logic
      });

      // Subscribe to chat events
      broker.subscribeToQueue('notification_chat_events_queue', 'chat_events', 'message.sent', (msg) => {
        logger.info(`[Notification Service] Received message.sent event. Sending push notification to user ${msg.receiverId}`);
        // Mock push notification logic
      });
    }, 2000); // Small delay to ensure channel is ready
    
  } catch (err) {
    logger.error('Failed to start Notification Service:', err);
  }
};

startService();
