# Cursus : règles d'interface

Décision du 24/11/2026 : l'interface suit **shadcn/ui standard**. Elle remplace les anciennes maquettes « Cursus v2 » (police mono partout, capitales espacées, fond à points), jugées peu lisibles.

## Principes

- **Composants shadcn d'abord** : `src/components/ui/`, style `base-nova`, construits sur Base UI. Pour passer un enfant personnalisé, on utilise la prop `render` (pas `asChild`).
  - Il en manque un : `pnpm exec shadcn add -y <nom>`, **sans `-o`** (l'option écrase les fichiers existants).
- **Couleurs** : la palette neutre de shadcn, définie dans `src/app/globals.css`. L'ambre est la seule couleur d'accent (`primary`) :
  - cyan pour l'info et les liens ;
  - vert et rouge pour les verdicts (`success`, `destructive`).
- **Typographie** : Geist pour l'interface et les titres. La police mono (Geist Mono) est réservée au code, aux commandes et aux terminaux.
- **Icônes** : lucide-react.
- **Noms de classes** : dans le code neuf, `bg-card`, `bg-muted`, `text-muted-foreground`, `border`, `bg-primary`…
  - Les anciens noms (`bg-surface`, `text-text-muted`, `border-line`…) sont des alias provisoires, à remplacer au fil de l'eau.
- **Thème** : sombre uniquement. Le thème clair a été retiré le 24/11/2026 à la demande de l'utilisateur.

## Où trouver quoi

| Élément | Fichier |
| --- | --- |
| Coquille et navigation (Sidebar shadcn) | `src/components/shell/shell.tsx` |
| Briques de page (titre, chiffres clés) | `src/components/shell/page.tsx` |
| Programme d'un cours (Accordion) | `src/components/course/curriculum.tsx` |
| Barre du lecteur | `src/components/lesson/app-bar.tsx` |
| Composants des leçons (Encadre = Alert, Etapes, Video, Schema) | `src/components/mdx/` |
