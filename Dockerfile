ARG BUN_IMAGE=oven/bun:1.4.5
ARG NODE_IMAGE=node:22-bookworm-slim

FROM ${BUN_IMAGE} AS deps

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

FROM ${BUN_IMAGE} AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_AUTH_REFRESH_ENABLED

ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_PUBLIC_AUTH_REFRESH_ENABLED=${NEXT_PUBLIC_AUTH_REFRESH_ENABLED}
ENV NEXT_TELEMETRY_DISABLED=1

RUN test ! -e /app/.env \
    && test ! -e /app/.git \
    && test -n "$NEXT_PUBLIC_API_URL" \
    && test "$NEXT_PUBLIC_AUTH_REFRESH_ENABLED" = "true"

RUN bun run build

FROM ${NODE_IMAGE} AS runner

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        chromium \
        fonts-liberation \
        fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*

ENV CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium
ENV CHROMIUM_NO_SANDBOX=1
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/node_modules/playwright-core ./node_modules/playwright-core

RUN mkdir -p /app/.next/cache \
    && chown -R node:node /app \
    && test ! -e /app/.env \
    && test ! -e /app/.git

USER node

EXPOSE 3000

CMD ["node", "server.js"]