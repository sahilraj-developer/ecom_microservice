require('dotenv').config({ path: '../.env' });
const { logger, connectDB, connectKafkaProducer, publishEvent, createKafkaConsumer } = require('shared');
const Payment = require('./models/Payment');

const processPayment = async (orderData) => {
  const { orderId, userId, amount } = orderData;
  logger.info(`Processing payment for Order ${orderId} (Amount: $${amount})`);

  try {
    // Mock Payment Gateway Logic (80% success rate)
    const isSuccess = Math.random() > 0.2;
    const status = isSuccess ? 'SUCCESS' : 'FAILED';

    const payment = new Payment({ orderId, userId, amount, status });
    await payment.save();

    if (isSuccess) {
      logger.info(`Payment SUCCESS for Order ${orderId}`);
      await publishEvent('payment_events', 'PaymentProcessed', { orderId, paymentId: payment._id });
    } else {
      logger.error(`Payment FAILED for Order ${orderId}`);
      await publishEvent('payment_events', 'PaymentFailed', { orderId, reason: 'Insufficient Funds' });
    }
  } catch (error) {
    logger.error('Payment processing error:', error);
    await publishEvent('payment_events', 'PaymentFailed', { orderId, reason: 'System Error' });
  }
};

const handleKafkaMessages = async (topic, eventType, payload) => {
  if (topic === 'order_events' && eventType === 'OrderCreated') {
    // Participate in Saga: Process Payment when Order is created
    await processPayment(payload);
  }
};

const startService = async () => {
  try {
    await connectDB('payment-service');
    await connectKafkaProducer();

    setTimeout(() => {
      createKafkaConsumer('payment-service-group', ['order_events'], handleKafkaMessages);
    }, 2000);
    
    logger.info('Payment Service started and listening for Order events...');
  } catch (err) {
    logger.error('Failed to start Payment Service:', err);
  }
};

startService();
