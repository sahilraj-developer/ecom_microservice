require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const { logger, connectKafkaProducer, publishEvent, connectDB } = require('shared');
const Message = require('./models/Message');

const app = express();
const PORT = process.env.CHAT_SERVICE_PORT || 3002;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', service: 'chat-service' });
});

app.post('/messages', async (req, res) => {
  try {
    const { senderId, receiverId, content } = req.body;
    
    if (!senderId || !receiverId || !content) {
      return res.status(400).json({ error: 'senderId, receiverId, and content are required' });
    }

    const newMessage = new Message({ senderId, receiverId, content });
    await newMessage.save();
    
    logger.info(`Message saved to DB from ${senderId} to ${receiverId}`);

    // Publish event for real-time notifications or other services
    await publishEvent('chat_events', 'message.sent', {
      id: newMessage._id,
      senderId,
      receiverId,
      content,
      timestamp: newMessage.createdAt
    });

    res.status(201).json(newMessage);
  } catch (error) {
    logger.error(`Error sending message: ${error.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/messages/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const userMessages = await Message.find({
      $or: [{ senderId: userId }, { receiverId: userId }]
    }).sort({ createdAt: 1 });
    
    res.status(200).json(userMessages);
  } catch (error) {
    logger.error(`Error fetching messages: ${error.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

const startService = async () => {
  try {
    await connectDB('chat-service');
    await connectKafkaProducer();
    app.listen(PORT, () => {
      logger.info(`Chat Service running on port ${PORT}`);
    });
  } catch (err) {
    logger.error('Failed to start Chat Service:', err);
  }
};

startService();
