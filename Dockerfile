# syntax=docker/dockerfile:1

# ---- Stage 1: build frontend (React + Vite) ----
FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN NODE_OPTIONS="--max-old-space-size=512" npm run build

# ---- Stage 2: backend dependencies (production only) ----
FROM node:20-alpine AS backend-deps
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev

# ---- Stage 3: runtime ----
FROM node:20-alpine
ENV NODE_ENV=production \
    PORT=5050
WORKDIR /app

# Layout harus sama dengan di repo: backend/, ../frontend/dist, dan ../database/patrabooking_phpmyadmin.sql
COPY --from=backend-deps /app/backend/node_modules ./backend/node_modules
COPY backend/ ./backend/
COPY --from=frontend-build /app/frontend/dist ./frontend/dist
COPY database/patrabooking_phpmyadmin.sql ./database/patrabooking_phpmyadmin.sql

# Folder upload gambar lapangan (di-mount sebagai volume)
RUN mkdir -p /app/backend/public/uploads/courts \
    && chown -R node:node /app/backend/public

USER node
WORKDIR /app/backend
EXPOSE 5050
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5050/api/status >/dev/null || exit 1

CMD ["node", "src/server.js"]
