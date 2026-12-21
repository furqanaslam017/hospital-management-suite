FROM node:20-alpine AS build

WORKDIR /app

# Build context is realtime-attendance/client
COPY package*.json ./
COPY vite.config.js ./vite.config.js
COPY index.html ./index.html
COPY src ./src

RUN npm install && npm run build

FROM node:20-alpine

WORKDIR /app

COPY --from=build /app/dist ./dist

RUN npm install -g serve

EXPOSE 5173

CMD ["serve", "-s", "dist", "-l", "5173"]
