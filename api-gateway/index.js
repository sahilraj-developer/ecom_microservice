require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { logger } = require('shared');

const app = express();
const PORT = process.env.GATEWAY_PORT || 3000;

app.use(cors());

// Logging middleware
app.use((req, res, next) => {
  logger.info(`[API Gateway] ${req.method} ${req.url}`);
  next();
});

// Proxy routes
app.use('/api/users', createProxyMiddleware({ 
  target: 'http://localhost:3001', 
  changeOrigin: true,
  pathRewrite: { '^/api/users': '' },
}));

app.use('/api/messages', createProxyMiddleware({ 
  target: 'http://localhost:3002', 
  changeOrigin: true,
  pathRewrite: { '^/api/messages': '' },
}));

app.use('/api/products', createProxyMiddleware({ 
  target: 'http://localhost:3003', 
  changeOrigin: true,
  pathRewrite: { '^/api/products': '' },
}));

app.use('/api/orders', createProxyMiddleware({ 
  target: 'http://localhost:3004', 
  changeOrigin: true,
  pathRewrite: { '^/api/orders': '' },
}));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', service: 'api-gateway' });
});

app.listen(PORT, () => {
  logger.info(`API Gateway running on port ${PORT}`);
});
