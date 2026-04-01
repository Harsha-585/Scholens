FROM node:20-slim AS builder
WORKDIR /app

# Install all deps and build frontend
COPY package.json ./
COPY frontend/package.json ./frontend/
COPY backend/package.json ./backend/
RUN npm run install:all

COPY . .
RUN npm run build

# Production image
FROM node:20-slim
WORKDIR /app

COPY --from=builder /app/backend ./backend
COPY --from=builder /app/frontend/dist ./frontend/dist
COPY --from=builder /app/backend/node_modules ./backend/node_modules

EXPOSE 3001
ENV NODE_ENV=production
CMD ["node", "backend/server.js"]
