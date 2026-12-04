# Stage 1: Build Angular 22 frontend
FROM node:24-slim AS build-app
WORKDIR /workspace/app
COPY app/package*.json ./
RUN npm ci
COPY app/ ./
RUN npm run build

# Stage 2: Build NestJS 12 backend
FROM node:24-slim AS build-api
WORKDIR /workspace/api
COPY api/package*.json ./
RUN npm ci
COPY api/ ./
RUN npm run build

# Stage 3: Production runtime (single server: Angular SPA + /api)
FROM node:24-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV STATIC_DIR=/app/app/dist/app/browser

COPY api/package*.json ./api/
RUN cd api && npm ci --omit=dev

COPY --from=build-api /workspace/api/dist ./api/dist
COPY --from=build-app /workspace/app/dist/app/browser ./app/dist/app/browser

EXPOSE 3000
CMD ["node", "api/dist/main.js"]
