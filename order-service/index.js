require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const { logger, connectDB, connectKafkaProducer, publishEvent, createKafkaConsumer } = require('shared');
const Order = require('./models/Order');

const app = express();
const PORT = process.env.ORDER_SERVICE_PORT || 3004;

app.use(cors());
app.use(express.json());

app.post('/orders', async (req, res) => {
  try {
    const { userId, productId, amount } = req.body;
    
    // 1. Create order in PENDING state (Local Transaction)
    const order = new Order({ userId, productId, amount, status: 'PENDING' });
    await order.save();
    
    logger.info(`Order ${order._id} created with PENDING status`);

    // 2. Publish OrderCreated Event (Initiate Saga)
    await publishEvent('order_events', 'OrderCreated', {
      orderId: order._id,
      userId,
      amount
    });

    res.status(201).json(order);
  } catch (error) {
    logger.error('Error creating order:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/orders/:id', async (req, res) => {
  const order = await Order.findById(req.params.id);
  res.status(200).json(order);
});

const handleKafkaMessages = async (topic, eventType, payload) => {
  if (topic === 'payment_events') {
    const { orderId } = payload;
    const order = await Order.findById(orderId);
    if (!order) return;

    if (eventType === 'PaymentProcessed') {
      order.status = 'CONFIRMED';
      await order.save();
      logger.info(`Saga Complete: Order ${orderId} CONFIRMED`);
    } else if (eventType === 'PaymentFailed') {
      order.status = 'CANCELLED'; // Compensating transaction
      await order.save();
      logger.warn(`Saga Rolled Back: Order ${orderId} CANCELLED due to payment failure`);
    }
  }
};

const startService = async () => {
  try {
    await connectDB('order-service');
    await connectKafkaProducer();
    
    // Listen for Payment Events to complete the Saga
    setTimeout(() => {
      createKafkaConsumer('order-service-group', ['payment_events'], handleKafkaMessages);
    }, 2000);

    app.listen(PORT, () => {
      logger.info(`Order Service running on port ${PORT}`);
    });
  } catch (err) {
    logger.error('Failed to start Order Service:', err);
  }
};

startService();
