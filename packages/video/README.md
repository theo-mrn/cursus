# @cursus/video — fabrique de vidéos

Des schémas animés aux couleurs de Cursus, **muets** : la phrase de chaque réplique s'affiche en bas de l'image.
Une vidéo de 3 min se fabrique en ~20 s, en 1080p.

```bash
pnpm video:render content/cours/01-kubernetes/videos/architecture-cluster --frame 75   # une image (1-2 s), identique à la vidéo
pnpm video:render content/cours/01-kubernetes/videos/architecture-cluster --draft      # brouillon 540p
pnpm video:render content/cours/01-kubernetes/videos/architecture-cluster              # finale
```

La finale sort dans `apps/web/public/videos/<cours>/<nom>.mp4`, avec `.jpg` (affiche).
Il reste à mettre `video: /videos/<cours>/<nom>.mp4` dans le frontmatter de l'étape. `video:` accepte
aussi un lien YouTube, ou une liste mêlant les deux. Pas de vidéo narrée.

## Une vidéo = un dossier dans le cours

```
content/cours/<NN-cours>/videos/<nom>/
  video.yaml     scènes → répliques (texte affiché) et repères d'animation
  diagram.html   le schéma : briques de la charte + schémas réutilisables
```

### video.yaml

```yaml
kicker: "<b>kubernetes</b> · les fondamentaux"   # en-tête, au-dessus du titre
scenes:
  - title: "etcd : la mémoire"                   # titre affiché pendant la scène
    beats:
      - text: Juste à côté, **etcd**, la mémoire du cluster.   # affiché en bas ; **gras** (ambre), `code`
        hold: 4                                  # facultatif : durée en secondes
        show: [etcd, l-api-etcd]                 # repères appliqués au début de la réplique
        focus: [etcd]
```

Chaque réplique reste à l'écran le temps de la lire (~2,8 mots/s, 3 s minimum), ou `hold:` secondes,
et au moins jusqu'à la fin de ses animations. Chaque repère s'applique au début de sa réplique,
et `at: <s>` le décale à l'intérieur de la réplique.

| Repère | Effet |
| --- | --- |
| `show: [id…]` / `hide: [id…]` | apparition / disparition en fondu. Un élément dont le premier repère est `show` démarre caché |
| `focus: [id…]` | met en avant (contour ambre net, sans lueur) et atténue les autres briques. `focus: []` rend tout normal |
| `flow: [{path, at, dur, reverse}]` | un paquet parcourt une liaison |
| `set: [{id, text, at}]` | remplace le contenu (HTML) d'un élément |
| `cls: [{id, add, remove, at}]` | change ses classes (p. ex. un statut `wait` → `ok`) |
| `type: [{id, text, before, cps, at}]` | tape un texte dans un terminal |
| `title` | (scène ou réplique) change le titre |

## La charte (`src/kit/style.css`)

Toujours les mêmes briques, en positionnement absolu sur 1920×1080 (zone libre : x 96–1824, y 220–980).
Le schéma est ensuite affiché réduit (92 %) pour laisser la place de la phrase en bas.

| Classe | Usage |
| --- | --- |
| `.panel` (+ `.head`) | une zone : machine, control plane, namespace. `.dashed` pour un regroupement logique |
| `.c` (`.name`, `.role`, `.state`) | un composant. `.c.chip` : version compacte, juste un nom |
| `.pod` (`.name`, `.status`) | un Pod |
| `.status` `.wait` `.ok` `.ko` | un statut avec pastille |
| `.term` (`.p` invite, `.k` mot-clé, `.file` nom de fichier) | terminal ou fichier |
| `.tag` / `.tag.info` | étiquette qui pointe une idée clé / une précision |
| `.badge` | petit marqueur dans une brique |
| `.say` | phrase libre (récapitulatif) |
| `<svg class="links">` + `<path id>` | liaisons ; `.solid` pour un trait plein |
| `data-slot` | élément caché tant qu'un `show` ne l'a pas fait apparaître |

Couleurs : ambre = ce dont on parle (un seul signal), cyan = précision, vert/rouge = verdicts.

## Schémas réutilisables (`src/kit/parts/`)

Une ligne `<!-- @cluster -->` dans `diagram.html` insère le schéma `parts/cluster.html` : kubectl,
le control plane et ses quatre composants, deux nœuds avec kubelet, containerd, kube-proxy et des
emplacements de Pods, toutes les liaisons. Les identifiants sont listés en tête du fichier.
Quand un schéma revient dans plusieurs vidéos (réseau des Pods, Service, Deployment…), on l'ajoute ici.

`<!-- @deployment -->` insère `parts/deployment.html` : un Deployment, ses deux ReplicaSets (ancienne et
nouvelle version) et quatre emplacements de Pods chacun ; la colonne de droite reste libre pour un Service
(exemple : `content/cours/01-kubernetes/videos/rolling-update`).

## Schémas récapitulatifs (images fixes)

Un schéma qui résume une idée en une image, avec les mêmes briques. **Seulement quand il aide l'apprenant** :
une leçon dont l'idée se dessine (architecture, flux, avant/après), ou une fin de chapitre qui relie plusieurs
leçons. Pas de schéma forcé sur une leçon qui n'en a pas besoin (une liste de commandes, de la syntaxe…).

```bash
pnpm schema:render                         # tous les schémas modifiés (1 s chacun)
pnpm schema:render content/cours/01-kubernetes/schemas/anatomie-manifeste.html
```

- Source : `content/cours/<NN-cours>/schemas/<nom>.html` (un fichier, nommé comme la leçon).
- Sortie : `apps/web/public/schemas/<cours>/<nom>.png` (2x).
- Dans la leçon, en général à la fin : `<Schema src="/schemas/<cours>/<nom>.png" alt="phrase qui décrit le schéma" />`.
- Toile 1280×720 par défaut (`<!-- 1280x800 -->` en première ligne pour changer), affichée à ~720 px de large :
  peu de briques, gros texte, une idée. Pas de titre dans l'image (le site l'affiche).
- Positionnement absolu, comme les vidéos ; liaisons dans `<svg class="links" viewBox="0 0 1280 720">`.
- `<!-- @cluster -->` marche aussi, mais ses emplacements `data-slot` restent cachés : les afficher
  avec un style local (`<style>#n1-pod-a { visibility: visible }</style>`).
- Le rendu signale une brique qui dépasse de la toile. Toujours regarder l'image produite.
- Pas de lueur ni d'ombre : mise en avant par `border-color: var(--amber)` (ou vert/cyan).
- Jamais de texte estompé avec `opacity` : il devient illisible. Pour un élément « hors jeu », utiliser
  un contour en pointillés (`border-style: dashed`, en rouge s'il est exclu) et `color: var(--text-muted)`.
