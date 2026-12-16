# Build context je koren monorepoa (vidi docker-compose.yml):
#   docker build -f apps/api/Dockerfile --target prod -t fixme-api .

FROM node:24-alpine AS base
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
# package.json mobilne aplikacije treba samo da bi lockfile bio usklađen; njene zavisnosti se ne instaliraju
COPY apps/mobile/package.json apps/mobile/

# ---- dev: hot reload, izvorni kod se mount-uje iz docker-compose.yml ----
FROM base AS dev
RUN npm ci -w api -w @fixme/shared --include-workspace-root
COPY packages/shared packages/shared
COPY apps/api apps/api
ENV NODE_ENV=development \
    TSC_WATCHFILE=DynamicPriorityPolling \
    TSC_WATCHDIRECTORY=DynamicPriorityPolling
EXPOSE 3000
CMD ["sh", "-c", "npm run build -w @fixme/shared && npm run start:dev -w api"]

# ---- build: kompajlira shared i api ----
FROM dev AS build
RUN npm run build -w api

# ---- prod: samo produkcione zavisnosti i kompajliran kod ----
FROM base AS prod
ENV NODE_ENV=production
RUN npm ci -w api -w @fixme/shared --include-workspace-root --omit=dev && npm cache clean --force
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/api/dist apps/api/dist
WORKDIR /app/apps/api
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
