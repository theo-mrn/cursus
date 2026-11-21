# DevOps Lab

Plateforme perso pour apprendre Kubernetes et le DevSecOps, **en français** :
cours, vidéos, QCM, glossaire FR/EN, assistant IA et (bientôt) labs sur de vrais clusters.

## Démarrer

Prérequis : Node 24+, pnpm, Docker.

```bash
pnpm install
pnpm db:up        # démarre Postgres (Docker)
pnpm db:push      # crée / met à jour les tables
pnpm dev          # http://localhost:3000
```

Tout en Docker (app + base) :

```bash
docker compose --profile app up --build
```

Si Postgres n'est pas lancé, les cours restent consultables : seule la progression est désactivée.

## Organisation

```
apps/web/          Next.js 16 (App Router, Cache Components) + Tailwind 4 + shadcn/ui (Base UI)
  src/app/         pages : tableau de bord, parcours, leçon, glossaire, API assistant
  src/components/  mdx/ (composants des cours), lesson/, assistant/, layout/
  src/lib/content/ lecture des fichiers de cours + compilation MDX
  src/db/          schéma Drizzle (Postgres)
content/           cours en MDX + glossaire → voir content/README.md
```

À venir : `apps/sandbox/`, le service qui créera des clusters jetables pour les labs.

## Commandes utiles

| Commande          | Rôle                                 |
| ----------------- | ------------------------------------ |
| `pnpm dev`        | serveur de dev                       |
| `pnpm build`      | build de production                  |
| `pnpm lint`       | ESLint                               |
| `pnpm --filter web typecheck` | vérification TypeScript  |
| `pnpm db:studio`  | explorer la base (Drizzle Studio)    |

## Feuille de route

1. **Plateforme** ✅ : parcours, leçons MDX, vidéos, QCM, progression, glossaire, interface de l'assistant.
2. **Assistant IA** : brancher l'API Anthropic sur `apps/web/src/app/api/assistant/route.ts`, avec le contexte de la leçon et des réponses en streaming.
3. **Sandboxes** : service séparé qui crée un cluster isolé par lab (kind / k3s / vcluster), un terminal web (xterm.js + WebSocket) et une vérification automatique des tâches.
4. **Génération des cours** : pipeline IA qui produit des fichiers au format de `content/README.md`, plus les vidéos.
