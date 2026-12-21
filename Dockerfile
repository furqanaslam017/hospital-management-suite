# Use official Node.js image
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY server/package*.json ./server/

# Install dependencies
RUN npm ci
RUN cd server && npm ci

# Copy source code
COPY . .

# Build frontend
RUN npm run build

# Build lab module
RUN cd server && npm run build:lab

# Expose port
EXPOSE 5002

# Start server
CMD ["node", "server/index.js"]
