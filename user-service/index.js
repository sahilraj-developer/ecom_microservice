require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { logger, connectKafkaProducer, publishEvent, connectDB } = require('shared');
const User = require('./models/User');

const app = express();
const PORT = process.env.USER_SERVICE_PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwt';

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', service: 'user-service' });
});

app.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password required' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const newUser = new User({ username, email, password });
    await newUser.save();
    
    logger.info(`User registered: ${username}`);

    // Publish event for other services (e.g., Notification Service)
    await publishEvent('user_events', 'user.registered', {
      id: newUser._id,
      username: newUser.username,
      email: newUser.email
    });

    res.status(201).json({ message: 'User registered successfully', userId: newUser._id });
  } catch (error) {
    logger.error(`Error in user registration: ${error.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '1d' });
    
    logger.info(`User logged in: ${user.username}`);
    res.status(200).json({ token, userId: user._id, username: user.username });
  } catch (error) {
    logger.error(`Error in user login: ${error.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/', async (req, res) => {
  const users = await User.find({}, '-password');
  res.status(200).json(users);
});

const startService = async () => {
  try {
    await connectDB('user-service');
    await connectKafkaProducer();
    app.listen(PORT, () => {
      logger.info(`User Service running on port ${PORT}`);
    });
  } catch (err) {
    logger.error('Failed to start User Service:', err);
  }
};

startService();
