require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { logger, connectDB, connectRedis, getCache, setCache, upload, connectKafkaProducer, publishEvent } = require('shared');

const app = express();
const PORT = process.env.PRODUCT_SERVICE_PORT || 3003;

app.use(cors());
app.use(express.json());

// Product Model
const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  imageUrl: { type: String },
  stock: { type: Number, default: 0 }
}, { timestamps: true });
const Product = mongoose.model('Product', productSchema);

app.get('/products', async (req, res) => {
  try {
    const cachedProducts = await getCache('products_list');
    if (cachedProducts) {
      logger.info('Serving products from Redis cache');
      return res.status(200).json(cachedProducts);
    }

    const products = await Product.find({});
    await setCache('products_list', products, 3600); // cache for 1 hr
    logger.info('Serving products from MongoDB');
    
    res.status(200).json(products);
  } catch (error) {
    logger.error('Error fetching products:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.post('/products', upload.single('image'), async (req, res) => {
  try {
    const { name, price, stock } = req.body;
    let imageUrl = '';
    
    // Multer-Cloudinary attached the uploaded file info to req.file
    if (req.file) {
      imageUrl = req.file.path;
      logger.info(`Image uploaded to Cloudinary: ${imageUrl}`);
    }

    const product = new Product({ name, price, stock, imageUrl });
    await product.save();
    
    // Invalidate Cache
    await setCache('products_list', null, 1);
    
    // Publish Kafka Event (For ETL or Inventory services)
    await publishEvent('product_events', 'ProductCreated', product);

    res.status(201).json(product);
  } catch (error) {
    logger.error('Error creating product:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

const startService = async () => {
  try {
    await connectDB('product-service');
    await connectRedis();
    await connectKafkaProducer();
    app.listen(PORT, () => {
      logger.info(`Product Service running on port ${PORT}`);
    });
  } catch (err) {
    logger.error('Failed to start Product Service:', err);
  }
};

startService();
