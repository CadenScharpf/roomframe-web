# syntax=docker/dockerfile:1
ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-alpine AS toolchain
WORKDIR /app
RUN --mount=type=secret,id=npm_ca \
    if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi; \
    npm install --global pnpm@11.25.0

FROM toolchain AS workspace
RUN --mount=type=secret,id=npm_ca \
    if [ -f /run/secrets/npm_ca ]; then export SSL_CERT_FILE=/run/secrets/npm_ca; fi; \
    apk add --no-cache bash git

FROM toolchain AS builder
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY public/downloads/roomframe.tgz ./public/downloads/roomframe.tgz
RUN --mount=type=cache,target=/root/.local/share/pnpm/store --mount=type=secret,id=npm_ca \
    if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi; \
    pnpm install --frozen-lockfile
COPY . ./
RUN pnpm build && test -s .output/server/index.mjs

FROM node:${NODE_VERSION}-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=builder --chown=node:node /app/.output/ ./.output/
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
