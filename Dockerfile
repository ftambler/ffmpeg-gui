# ---------- Stage 1: Build ----------
FROM node:22-trixie-slim AS builder

WORKDIR /app

ENV VITE_API_URL=/api

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

RUN npm run build:frontend
RUN npm run build:server


# ---------- Stage 2: Runtime ----------
FROM node:22-trixie-slim

# Debian's ffmpeg supports NVIDIA, va-driver-all adds Intel and AMD
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg va-driver-all \
    && rm -rf /var/lib/apt/lists/*

ENV INPUT_FOLDER=/video \
    OUTPUT_FOLDER=/video/Trimmed \
    TEMP_FOLDER=/tmp \
    NVIDIA_DRIVER_CAPABILITIES=compute,video,utility

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy built output
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/dist-server ./dist-server

EXPOSE 3000

CMD ["node", "dist-server/index.js"]