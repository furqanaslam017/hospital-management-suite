FROM node:20-alpine

WORKDIR /app

# Build context is realtime-attendance/server
COPY package*.json ./
COPY src ./src

RUN npm install --omit=dev

ENV NODE_ENV=production

EXPOSE 4000

CMD ["node", "src/index.js"]
