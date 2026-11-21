# Format du contenu

Tout le contenu pédagogique vit ici, en fichiers texte versionnés. C'est aussi
la « spécification » que suivra le futur générateur de cours par IA.

```
content/
├── glossaire.json                 # termes officiels (EN) ↔ français
└── parcours/
    └── 01-kubernetes/             # un parcours (le préfixe numérique = l'ordre)
        ├── parcours.json
        ├── 01-fondamentaux/       # un module
        │   ├── module.json
        │   ├── 01-pourquoi-kubernetes.mdx   # une leçon
        │   └── 02-architecture-cluster.mdx
        └── 02-pods/
            └── …
```

- Les préfixes `01-`, `02-`… fixent l'ordre et disparaissent des URL :
  `01-kubernetes/02-pods/01-premier-pod.mdx` → `/parcours/kubernetes/pods/premier-pod`.
- L'identifiant d'une leçon en base est `kubernetes/pods/premier-pod`.
  **Renommer un fichier (hors préfixe) fait perdre la progression associée.**

## `parcours.json`

```json
{
  "title": "Kubernetes",
  "tagline": "Phrase d'accroche courte",
  "description": "Paragraphe de présentation.",
  "level": "Débutant → Avancé"
}
```

## `module.json`

```json
{ "title": "Les Pods", "description": "Une phrase." }
```

## Leçon (`.mdx`)

En-tête YAML :

| Champ         | Obligatoire | Valeurs                                   |
| ------------- | ----------- | ----------------------------------------- |
| `title`       | oui         | texte                                     |
| `description` | non         | une phrase                                |
| `type`        | oui         | `lecon` · `video` · `quiz` · `lab`        |
| `duration`    | oui         | minutes (nombre)                          |
| `video`       | non         | `/videos/xxx.mp4` (dans `apps/web/public`) ou URL |
| `lab`         | non         | identifiant du lab associé (phase 2)      |

Une leçon de type `video` (ou qui a un champ `video`) affiche le lecteur en haut
de page, ou un emplacement « vidéo en préparation » s'il n'y a pas encore de fichier.

Le corps est du Markdown (tableaux GFM inclus) avec ces composants :

### Encadré

```mdx
<Encadre type="info" title="Titre facultatif">
Texte **Markdown**.
</Encadre>
```

`type` : `info` · `astuce` · `attention` · `danger`.

### Terme du glossaire

```mdx
Un <Terme id="pod">Pod</Terme> est…
```

L'`id` doit exister dans `glossaire.json`. Au survol : le terme officiel, sa traduction et sa définition.

### Étapes

```mdx
<Etapes>
<Etape title="Première étape">
Contenu…
</Etape>
</Etapes>
```

### Vidéo dans le texte

```mdx
<Video src="/videos/demo.mp4" title="Démo" />
```

### QCM

```mdx
<QCM
  id="identifiant-unique-du-qcm"
  questions={[
    {
      question: "Texte de la question ?",
      options: ["A", "B", "C", "D"],
      answer: 1,                 // index de la bonne réponse (0 = première)
      explanation: "Pourquoi."
    },
    {
      question: "Plusieurs réponses ?",
      options: ["A", "B", "C"],
      answer: [0, 2],            // tableau = plusieurs bonnes réponses
      explanation: "…"
    }
  ]}
/>
```

Un QCM est réussi à partir de 70 % de bonnes réponses. Dans une leçon de type
`quiz`, le réussir valide automatiquement la leçon.

### Lab pratique

```mdx
<Lab id="k8s-premier-pod" title="Créer et inspecter un Pod" tasks={["Tâche 1", "Tâche 2"]}>
Description facultative.
</Lab>
```

Pour l'instant, le lab s'affiche avec le bouton désactivé. En phase 2, le bouton
lancera un cluster jetable et un terminal, et les `tasks` seront vérifiées automatiquement.

### Blocs de code

````mdx
```yaml title="pod.yaml" {2-3}
apiVersion: v1
kind: Pod
```

```bash
$ kubectl get pods
NAME    READY   STATUS
```
````

- `title="…"` affiche le nom du fichier, `{2-3}` surligne des lignes.
- Dans un bloc terminal, préfixe les commandes par `$ `. Le bouton « Copier » ne
  copie alors que les commandes, sans leur sortie.
