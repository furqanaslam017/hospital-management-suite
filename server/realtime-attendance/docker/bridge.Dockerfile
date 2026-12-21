FROM node:20-alpine

WORKDIR /app

# Build context is realtime-attendance/bridge
COPY package*.json ./
COPY normalize.js ./normalize.js
COPY index.js ./index.js

RUN npm install --omit=dev

ENV NODE_ENV=production

CMD ["node", "index.js"]
