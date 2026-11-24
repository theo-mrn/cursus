# syntax=docker/dockerfile:1
# Service sandbox : pilote Docker (via le socket monté) pour créer les clusters des labs.
FROM node:24-alpine
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable
WORKDIR /repo

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/sandbox/package.json apps/sandbox/
COPY packages/content/package.json packages/content/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile --prod --filter sandbox...

# Paquet partagé de lecture du contenu (TypeScript exécuté directement, comme le service).
COPY packages packages
COPY apps/sandbox apps/sandbox
# Contenu embarqué pour le déploiement ; en local, docker-compose monte le dossier par-dessus.
COPY content/cours content/cours

# Node 24 exécute directement le TypeScript (type stripping) : pas d'étape de build.
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4000 CONTENT_DIR=/repo/content
EXPOSE 4000
CMD ["node", "apps/sandbox/src/index.ts"]
