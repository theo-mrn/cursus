# Cursus : règles d'interface

Refonte du 29/12/2026 : interface de travail sombre en gris carbone neutres (sans flou ni teinte bleutée), navigation supérieure en pilule texte et surfaces à filets fins (`border-white/10`, `divide-y`).

## Principes

- **Composants shadcn d'abord** : `src/components/ui/`, style `base-nova`, construits sur Base UI. Pour passer un enfant personnalisé, on utilise la prop `render` (pas `asChild`).
  - Il en manque un : `pnpm exec shadcn add -y <nom>`, **sans `-o`**.
- **Couleurs** : fond `#09090b`, en-tête/sidebar `#0d0d0f`, cartes `#111113`, bordures `rgba(255,255,255,0.09)`, texte `#f4f4f5` / `#94949c`.
  - L'ambre Cursus (`#ffb224`, `primary`) est l'accent unique de la marque.
  - Vert (`#34d399`) et rouge (`#f87171`) pour les verdicts ; cyan (`#38bdf8`) réservé aux terminaux ANSI, liens de prose et encadrés d'info.
- **Typographie** : Geist pour l'interface et les titres. Geist Mono est réservée aux données techniques (commandes, compteurs `24/226`, nœuds, versions, raccourcis clavier).
- **Icônes** : jeu Cursus maison (`src/components/icons/cursus-icons.tsx`) pour les concepts métier (chapitres, labs, conteneurs, quiz, vidéo, terminal), complété par lucide-react uniquement pour les contrôles génériques (`strokeWidth={1.75}`). Pas de tuiles d'icônes décoratives ni de `backdrop-blur`.
- **Thème** : sombre uniquement.

## Où trouver quoi

| Élément | Fichier |
| --- | --- |
| Coquille et navigation haute | `src/components/shell/shell.tsx` |
| Icônes métier Cursus | `src/components/icons/cursus-icons.tsx` |
| Briques de page (titre, métriques sur filets) | `src/components/shell/page.tsx` |
| Espace d'accueil (onglets, assistant) | `src/app/page.tsx`, `src/components/home/` |
| Programme d'un cours (Accordion) | `src/components/course/curriculum.tsx` |
| Annuaire des labs (filtres par chapitre) | `src/components/lab/labs-list.tsx` |
| Barre du lecteur | `src/components/lesson/app-bar.tsx` |
| Composants des leçons (Encadre, Etapes, Video, Schema) | `src/components/mdx/` |
