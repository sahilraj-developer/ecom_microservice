# E-Commerce Microservices Architecture

This project is a highly scalable, decoupled, event-driven E-Commerce platform built with Node.js, utilizing the Database-per-Service pattern, Saga Choreography, API Gateway routing, and an ETL data pipeline.

## 🏗 Architecture Overview

The system is broken down into domain-specific microservices, orchestrated via Docker Compose:

1. **API Gateway (`:3000`)**: The single entry point for all frontend traffic. Routes requests securely to underlying services.
2. **User Service (`:3001`)**: Handles user authentication, JWT generation, and profiles.
3. **Chat Service (`:3002`)**: Facilitates real-time messaging between users.
4. **Product Service (`:3003`)**: Manages the product catalog. Integrates with **Cloudinary** for image uploads and **Redis** for high-speed caching.
5. **Order Service (`:3004`)**: Manages orders and acts as the orchestrator of the **Saga Pattern**.
6. **Payment Service**: A backend worker that processes payments asynchronously and participates in the Saga.
7. **Notification Service**: Listens for system-wide events and dispatches alerts (e.g., emails/push notifications).
8. **ETL Service**: An analytics pipeline that quietly extracts, transforms, and loads data flowing through Kafka into a Data Warehouse.

### Infrastructure
- **MongoDB**: Dedicated databases for each service.
- **Redis**: In-memory caching to reduce network latency.
- **Kafka & Zookeeper**: Distributed event streaming for asynchronous inter-service communication.

---

## 🚀 How to Run the Project

You can run the entire ecosystem locally using Docker Compose. 

### Prerequisites
- Docker and Docker Compose installed on your machine.
- Cloudinary Account (for product image uploads).

### Setup
1. Clone the repository.
2. In the root directory, create a `.env` file based on `.env.example` (or configure your credentials).
   *Make sure you provide your Cloudinary credentials:*
   ```env
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   ```

### Start the Services
Run the following command in the root directory to build the images and start all 12 containers in the background:
```bash
docker-compose up -d --build
```

### Stop the Services
To shut down the architecture gracefully without destroying your database data:
```bash
docker-compose down
```
To shut down and wipe the database volumes completely:
```bash
docker-compose down -v
```

---

## 📊 Viewing Logs

Since this is a distributed system, tracing logs is essential. You can view logs directly through Docker Compose.

**View all logs streaming in real-time:**
```bash
docker-compose logs -f
```

**View logs for a specific service:**
```bash
docker-compose logs -f api-gateway
docker-compose logs -f order-service
```

**View the last 100 lines of a specific service:**
```bash
docker-compose logs --tail=100 payment-service
```
