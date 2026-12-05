FROM node:24-slim AS build

ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/contracts/package.json packages/shared/contracts/
COPY packages/apps/api/package.json packages/apps/api/
COPY packages/apps/runner/package.json packages/apps/runner/
COPY packages/apps/web/package.json packages/apps/web/

RUN pnpm install --frozen-lockfile --filter @science/web...

COPY packages/shared/contracts packages/shared/contracts
COPY packages/apps/web packages/apps/web

ARG VITE_OMNI_URL=
ARG VITE_OMNI_API_URL=
ENV VITE_OMNI_URL=$VITE_OMNI_URL
ENV VITE_OMNI_API_URL=$VITE_OMNI_API_URL

RUN pnpm --filter @science/web build

FROM nginx:alpine

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/packages/apps/web/dist /usr/share/nginx/html

EXPOSE 80
