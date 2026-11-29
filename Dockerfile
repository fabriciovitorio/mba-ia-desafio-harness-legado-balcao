FROM node:24-bookworm-slim AS api
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app/api
COPY api/package*.json ./
COPY api/prisma ./prisma
RUN npm ci && ./node_modules/.bin/prisma generate
COPY api/ .
RUN touch .env

FROM node:24-bookworm-slim AS web
WORKDIR /app/web
COPY web/package*.json ./
RUN npm ci
COPY web/ .
