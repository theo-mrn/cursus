# syntax=docker/dockerfile:1

FROM node:24-alpine AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable
WORKDIR /repo

# --- Dépendances (sert aussi pour les migrations drizzle-kit) ---
FROM base AS deps
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/web/package.json apps/web/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
COPY apps/web/drizzle.config.ts apps/web/
COPY apps/web/src/db apps/web/src/db

# --- Build ---
FROM deps AS build
COPY apps/web apps/web
COPY content content
ENV NEXT_TELEMETRY_DISABLED=1 CONTENT_DIR=/repo/content
RUN pnpm --filter web build

# --- Image finale (sortie standalone de Next.js) ---
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 CONTENT_DIR=/app/content
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /repo/apps/web/.next/standalone ./
COPY --from=build --chown=app:app /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=app:app /repo/apps/web/public ./apps/web/public
COPY --from=build --chown=app:app /repo/content ./content
USER app
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
