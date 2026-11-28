# syntax=docker/dockerfile:1

# Dockerfile Citumang — mengikuti §5.2/§5.6 Dokumen Rancangan:
# - multi-stage agar image runtime kecil (next.config.ts sudah `output: "standalone"`)
# - versi Node mengikuti .node-version (24.22.1) agar identik dengan dev
# - image akhir TIDAK menyertakan devDependencies maupun source TypeScript

ARG NODE_VERSION=24.22.1

# ---------- Stage 1: install dependencies ----------
FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

# ---------- Stage 2: build aplikasi ----------
FROM node:${NODE_VERSION}-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build-time env dummy — hanya supaya `next build` tidak gagal saat membaca
# process.env di level modul. Nilai asli disuntik saat container berjalan
# (lihat deploy/ct101/docker-compose.yml), bukan di-bake ke image.
ENV NEXT_TELEMETRY_DISABLED=1
ENV DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder"
ENV ADMIN_SESSION_SECRET="build-time-placeholder-not-used-at-runtime"

RUN npm run build

# ---------- Stage 3: runtime minimal ----------
FROM node:${NODE_VERSION}-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Jalan sebagai non-root — prinsip least privilege (§8 Dokumen Rancangan)
RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
