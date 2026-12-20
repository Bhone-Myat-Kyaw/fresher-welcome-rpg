# syntax=docker/dockerfile:1

# Build context is the repository root because this is an npm-workspaces
# monorepo and the web app depends on the @fresher/contracts workspace.

# ---------- build ----------
FROM node:24-bookworm-slim AS build
ENV npm_config_update_notifier=false \
    npm_config_fund=false \
    npm_config_audit=false
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --ignore-scripts \
      --workspace @fresher/web \
      --workspace @fresher/contracts

COPY packages/contracts packages/contracts
COPY apps/web apps/web

# Vite inlines VITE_* variables at build time.
# Leave VITE_API_URL empty for same-origin requests through the nginx proxy.
ARG VITE_API_URL=
ARG VITE_EVENT_ID
ARG VITE_BOSS_GATE_X
ARG VITE_BOSS_GATE_Y
ENV VITE_API_URL=${VITE_API_URL} \
    VITE_EVENT_ID=${VITE_EVENT_ID} \
    VITE_BOSS_GATE_X=${VITE_BOSS_GATE_X} \
    VITE_BOSS_GATE_Y=${VITE_BOSS_GATE_Y}

RUN npm run build -w @fresher/contracts \
 && npm run build -w @fresher/web

# ---------- runtime ----------
FROM nginx:stable-alpine AS runtime

COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80
