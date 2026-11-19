# Contexto de construccion: la RAIZ del repo (docker build -f apps/api/Dockerfile .)
# La API importa @patio/contracts como TypeScript y lo ejecuta con el soporte nativo de Node (type stripping),
# por eso se conserva la estructura del workspace en la imagen en lugar de usar `pnpm deploy`.
# Sin secretos: toda la configuracion entra como variables de entorno al ejecutar.
ARG NODE_VERSION=24.18.0

FROM node:${NODE_VERSION}-slim AS base
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/game/package.json apps/game/
COPY apps/panel/package.json apps/panel/
COPY packages/contracts/package.json packages/contracts/
COPY packages/theme/package.json packages/theme/
COPY tools/package.json tools/

FROM base AS build
RUN pnpm install --frozen-lockfile --filter "@patio/api..."
COPY tsconfig.base.json ./
COPY packages/contracts packages/contracts
COPY apps/api apps/api
RUN pnpm --filter @patio/api build

FROM base AS prod-deps
RUN pnpm install --frozen-lockfile --prod --filter "@patio/api..."

FROM node:${NODE_VERSION}-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=prod-deps /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=prod-deps /app/node_modules node_modules
COPY --from=prod-deps /app/apps/api/package.json /app/apps/api/package.json
COPY --from=prod-deps /app/apps/api/node_modules apps/api/node_modules
COPY --from=prod-deps /app/packages/contracts/node_modules packages/contracts/node_modules
COPY packages/contracts/package.json packages/contracts/
COPY packages/contracts/src packages/contracts/src
COPY packages/contracts/schemas packages/contracts/schemas
COPY --from=build /app/apps/api/dist apps/api/dist
USER node
EXPOSE 8080
CMD ["node", "apps/api/dist/main.js"]
