FROM node:24-slim AS build

ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/contracts/package.json packages/shared/contracts/
COPY packages/apps/api/package.json packages/apps/api/
COPY packages/apps/runner/package.json packages/apps/runner/
COPY packages/apps/web/package.json packages/apps/web/

RUN pnpm install --frozen-lockfile --filter @science/web... --filter @science/runner...

COPY packages/shared/contracts packages/shared/contracts
COPY packages/apps/web packages/apps/web
COPY packages/apps/runner packages/apps/runner

ARG VITE_OMNI_URL=
ARG VITE_OMNI_API_URL=
ENV VITE_OMNI_URL=$VITE_OMNI_URL
ENV VITE_OMNI_API_URL=$VITE_OMNI_API_URL

RUN pnpm --filter @science/web build && pnpm --filter @science/runner build

FROM nginx:alpine

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/packages/apps/web/dist /usr/share/nginx/html
COPY --from=build /app/packages/apps/runner/dist/cli.js /usr/share/nginx/html/runner/cli.js
COPY packages/apps/runner/connect.sh /usr/share/nginx/html/connect

EXPOSE 80
