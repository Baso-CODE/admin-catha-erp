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
# Public flags must reach Next.js at build time. Default OFF when not supplied.
ARG NEXT_PUBLIC_ACCOUNT_BULK_INVITATION_ENABLED=false

ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_PUBLIC_AUTH_REFRESH_ENABLED=${NEXT_PUBLIC_AUTH_REFRESH_ENABLED}
ENV NEXT_PUBLIC_ACCOUNT_BULK_INVITATION_ENABLED=${NEXT_PUBLIC_ACCOUNT_BULK_INVITATION_ENABLED}
ENV NEXT_TELEMETRY_DISABLED=1

RUN test ! -e /app/.env \
    && test ! -e /app/.git \
    && test -n "$NEXT_PUBLIC_API_URL" \
    && test "$NEXT_PUBLIC_AUTH_REFRESH_ENABLED" = "true" \
    && (test "$NEXT_PUBLIC_ACCOUNT_BULK_INVITATION_ENABLED" = "true" || test "$NEXT_PUBLIC_ACCOUNT_BULK_INVITATION_ENABLED" = "false")

# Persist Next.js build cache across code-only rebuilds on the same BuildKit builder.
RUN --mount=type=cache,id=catha-admin-next-build-v1,target=/app/.next/cache,sharing=locked \
    bun run build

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

# Prepare writable runtime directories before copying the generated application.
RUN mkdir -p /app/.next/cache /app/scripts \
    && chown node:node /app /app/.next /app/.next/cache /app/scripts

# Set ownership while copying instead of duplicating a large recursive chown layer.
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/node_modules/playwright-core ./node_modules/playwright-core
COPY --from=builder --chown=node:node /app/scripts/healthcheck.mjs ./scripts/healthcheck.mjs

USER node

RUN test ! -e /app/.env \
    && test ! -e /app/.git \
    && test -r /app/server.js \
    && test -x /usr/bin/chromium \
    && test -r /app/node_modules/playwright-core/package.json \
    && test -r /app/scripts/healthcheck.mjs \
    && test -w /app/.next/cache

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=3 \
    CMD ["node", "scripts/healthcheck.mjs"]

CMD ["node", "server.js"]
