FROM node:24-slim AS base

ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/contracts/package.json packages/shared/contracts/
COPY packages/apps/api/package.json packages/apps/api/
COPY packages/apps/runner/package.json packages/apps/runner/
COPY packages/apps/web/package.json packages/apps/web/

FROM base AS build

RUN pnpm install --frozen-lockfile --ignore-scripts --filter @science/api...

COPY templates templates
COPY craft craft
COPY packages/shared/contracts packages/shared/contracts
COPY packages/apps/api packages/apps/api

RUN pnpm --filter @science/api build

FROM base AS deps

RUN pnpm install --prod --frozen-lockfile --ignore-scripts --no-optional --shamefully-hoist --filter @science/api...

FROM node:24-slim

ENV NODE_ENV=production

WORKDIR /app

COPY --from=deps /app ./
COPY --from=build /app/packages/apps/api/dist packages/apps/api/dist

WORKDIR /app/packages/apps/api

USER node

EXPOSE 4300

CMD ["node", "dist/server.js"]
