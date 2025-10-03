FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
# The API reads .env placed at /app/.env via docker-compose bind mount
EXPOSE 4000
CMD ["node","server.js"]
