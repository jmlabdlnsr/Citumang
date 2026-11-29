# Dockerfile Citumang — hasil gabungan dua versi (29 Nov 2026).
#
# Struktur, libc6-compat, dan penanganan .next/cache berasal dari versi Jamal.
# Versi Node dipin persis ke .node-version (bukan tag mayor) sesuai ketentuan
# §8 nomor 3 Dokumen Rancangan: tidak ada tag yang bisa berubah diam-diam.
#
# Kredensial asli disuntik Compose saat runtime, tidak pernah masuk image.

ARG NODE_VERSION=24.22.1

FROM node:${NODE_VERSION}-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---------- Dependencies ----------
FROM base AS deps
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci

# ---------- Build ----------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# DATABASE_URL di bawah hanya placeholder agar `next build` tidak gagal saat
# membaca process.env di level modul. Nilai aslinya datang dari Compose.
RUN DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build npm run build

# ---------- Runtime ----------
FROM base AS runner
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

# Jalan sebagai non-root — prinsip least privilege (§8 Dokumen Rancangan)
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Next.js butuh direktori cache yang bisa ditulis saat runtime; tanpa baris ini
# proses non-root gagal menulis dan sebagian fitur cache mati diam-diam.
RUN mkdir -p .next/cache && chown -R nextjs:nodejs .next

USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
