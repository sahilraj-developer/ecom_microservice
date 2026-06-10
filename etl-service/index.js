require('dotenv').config({ path: '../.env' });
const { logger, createKafkaConsumer } = require('shared');

// Mock Data Warehouse
const dataWarehouse = {
  sales: [],
  userSignups: 0,
  productsAdded: 0
};

const handleKafkaMessages = async (topic, eventType, payload) => {
  logger.info(`[ETL Pipeline] Extracting ${eventType} from ${topic}`);
  
  // Transform & Load
  if (eventType === 'OrderCreated') {
    // We only care about confirmed orders for sales, but maybe we track all initiated orders
    logger.info(`[ETL] Logged initiated order ${payload.orderId}`);
  } else if (eventType === 'PaymentProcessed') {
    dataWarehouse.sales.push(payload);
    logger.info(`[ETL] Loaded sale into Data Warehouse. Total Sales: ${dataWarehouse.sales.length}`);
  } else if (eventType === 'ProductCreated') {
    dataWarehouse.productsAdded += 1;
    logger.info(`[ETL] Loaded product catalog update. Total Products: ${dataWarehouse.productsAdded}`);
  } else if (eventType === 'user.registered') {
    dataWarehouse.userSignups += 1;
    logger.info(`[ETL] Loaded user signups. Total Signups: ${dataWarehouse.userSignups}`);
  }
};

const startService = async () => {
  try {
    setTimeout(() => {
      // Consume from ALL topics to build a complete analytical picture
      createKafkaConsumer(
        'etl-service-group', 
        ['order_events', 'payment_events', 'product_events', 'user_events'], 
        handleKafkaMessages
      );
    }, 2000);
    
    logger.info('ETL Service started. Ingesting data pipelines...');
  } catch (err) {
    logger.error('Failed to start ETL Service:', err);
  }
};

startService();
