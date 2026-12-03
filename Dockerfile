FROM oven/bun:latest AS deps

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM oven/bun:latest AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN bun run build

FROM node:22-bookworm-slim AS runner

WORKDIR /app

# Q5: Chromium in the Node production runner; Bun remains the build tool.
RUN apt-get update && apt-get install -y --no-install-recommends chromium fonts-liberation fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
ENV CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium
# Restricted Docker runtime: only escaped local HTML with network blocked.
ENV CHROMIUM_NO_SANDBOX=1
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
# Explicit full package copy avoids standalone file-tracing omissions.
COPY --from=builder /app/node_modules/playwright-core ./node_modules/playwright-core
RUN chown -R node:node /app
USER node

EXPOSE 3000

CMD ["node", "server.js"]