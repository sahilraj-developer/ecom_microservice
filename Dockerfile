FROM node:18-alpine

WORKDIR /usr/src/app

# Copy package.json and workspace package.json files
COPY package*.json ./
COPY shared/package.json ./shared/
COPY api-gateway/package.json ./api-gateway/
COPY user-service/package.json ./user-service/
COPY chat-service/package.json ./chat-service/
COPY product-service/package.json ./product-service/
COPY order-service/package.json ./order-service/
COPY payment-service/package.json ./payment-service/
COPY etl-service/package.json ./etl-service/
COPY notification-service/package.json ./notification-service/

# Install dependencies for all workspaces
RUN npm install

# Copy all source code
COPY . .

# Expose ports that might be used
EXPOSE 3000 3001 3002 3003 3004

# Use an environment variable to determine which service to start
# Default to running the whole monorepo if not specified
ENV SERVICE_NAME=""

CMD if [ -z "$SERVICE_NAME" ]; then npm start; else npm run start --workspace=$SERVICE_NAME; fi
