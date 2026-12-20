# syntax=docker/dockerfile:1

# Build context is the repository root because this is an npm-workspaces
# monorepo and the API depends on the @fresher/contracts workspace.

# ---------- base ----------
FROM node:24-bookworm-slim AS base
# Prisma's schema/migration engines need OpenSSL, which the slim image omits.
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl \
 && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=development \
    npm_config_update_notifier=false \
    npm_config_fund=false \
    npm_config_audit=false
WORKDIR /app

# ---------- deps ----------
# Copy only manifests first so dependency installation is cached independently
# of source changes. --ignore-scripts avoids the API postinstall (prisma
# generate) before the schema is available.
FROM base AS deps
COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --ignore-scripts \
      --workspace @fresher/api \
      --workspace @fresher/contracts

# ---------- build ----------
FROM deps AS build
COPY packages/contracts packages/contracts
COPY apps/api apps/api
RUN npm run build -w @fresher/contracts \
 && npm run build -w @fresher/api

# ---------- migrate ----------
# Release job image: keeps the Prisma CLI, migrations, seed and dev tooling.
# Used by the one-shot compose "migrate" service and for manual seeding.
FROM build AS migrate
WORKDIR /app
CMD ["npm", "run", "db:migrate:deploy", "-w", "@fresher/api"]

# ---------- runtime ----------
FROM base AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --omit=dev --ignore-scripts \
      --workspace @fresher/api \
      --workspace @fresher/contracts \
 && npm cache clean --force

COPY --from=build /app/packages/contracts/dist packages/contracts/dist
COPY --from=build /app/apps/api/dist apps/api/dist

USER node
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4000/health/ready').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "apps/api/dist/server.js"]
