# Écrire un cours

Tout le contenu vit ici, en fichiers texte versionnés. Ce guide est aussi la
spécification que suivra la génération de cours par IA.

**Un cours = un dossier.** Tout ce qui le compose (leçons, quiz, labs, fichiers de départ)
est rangé dedans, chapitre par chapitre, dans l'ordre du programme.

```
content/
├── cours/
│   └── 01-kubernetes/                     un cours
│       ├── cours.yaml                     sa fiche
│       ├── 01-fondamentaux/               un chapitre
│       │   ├── chapitre.yaml
│       │   ├── 01-pourquoi-kubernetes.mdx          leçon
│       │   ├── 02-architecture-cluster.mdx         vidéo (type: video)
│       │   └── 03-qcm-fondamentaux/                quiz
│       │       ├── index.mdx
│       │       └── quiz.yaml
│       ├── 02-pods/
│       │   ├── chapitre.yaml
│       │   ├── 01-premier-pod.mdx
│       │   └── 02-lab-premier-pod/                 lab
│       │       ├── index.mdx
│       │       ├── lab.yaml
│       │       └── fichiers/                       fichiers de départ (→ /root du poste)
│       │           └── exemples/pod.yaml
│       └── playgrounds/                   clusters libres du cours (pas un chapitre)
│           └── kubernetes.yaml
```

## Les règles

- **Une étape = un élément du programme**, de quatre types possibles :

  | Type | Forme | Ce qui s'affiche |
  | --- | --- | --- |
  | leçon | `NN-slug.mdx` | le texte |
  | vidéo | `NN-slug.mdx` avec `type: video` | le lecteur vidéo, puis le texte |
  | quiz | dossier `NN-slug/` avec `index.mdx` + `quiz.yaml` | l'introduction, puis le quiz |
  | lab | dossier `NN-slug/` avec `index.mdx` + `lab.yaml` | le lab plein écran ; le texte devient ses « Consignes et rappels » |

  Le type d'une étape **se déduit de son dossier**. Seul `type: video` s'écrit.
- **Les préfixes `NN-` fixent l'ordre** (cours, chapitres, étapes) et disparaissent des URL et des
  identifiants : `01-kubernetes/02-pods/01-premier-pod.mdx` → `/parcours/kubernetes/pods/premier-pod`.
- **L'identifiant d'une étape** est `cours/chapitre/étape` (ici `kubernetes/pods/premier-pod`). Il
  sert pour la progression, les quiz et les labs. On peut réordonner librement en changeant les
  préfixes, mais **renommer un slug fait perdre la progression associée**.
- Une étape en dossier peut contenir des images (`.png`, `.svg`…) à côté de son `index.mdx`.

## `cours.yaml`

```yaml
title: Kubernetes
tagline: Du premier Pod à la mise en production    # accroche courte (carte du catalogue)
description: Paragraphe de présentation (page du cours).
level: Débutant → Avancé
category: Orchestration                            # overline de la carte
command: kubectl get pods -A                       # commande du bandeau terminal de la carte
```

## `chapitre.yaml`

```yaml
title: Les Pods
description: Une phrase.
```

## En-tête d'une étape (`.mdx` ou `index.mdx`)

```yaml
---
title: Ton premier Pod
description: Créer, inspecter et supprimer un Pod avec kubectl.
duration: 10                # minutes
# type: video               # seulement pour une vidéo
# video: /videos/xxx.mp4    # vidéo maison (muette, voir packages/video), lien YouTube, ou une liste des deux :
# video:
#   - /videos/kubernetes/architecture-cluster.mp4
#   - https://www.youtube.com/watch?v=XXXXXXXXXXX
---
```

## Le texte (MDX)

Du Markdown (tableaux GFM inclus), plus ces composants :

```mdx
<Encadre type="info" title="Titre facultatif">
Texte **Markdown**.
</Encadre>
```

`type` : `info` · `astuce` · `attention` · `danger`.

```mdx
<Etapes>
<Etape title="Regarder l'état">
Contenu…
</Etape>
</Etapes>

<Video src="/videos/demo.mp4" title="Démo" />          {/* ou src="https://youtu.be/XXXXXXXXXXX" */}
```

Blocs de code :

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

- `title="…"` affiche un nom de fichier, `{2-3}` surligne des lignes.
- Dans un bloc terminal, préfixe les commandes par `$ `. Le bouton « Copier » ne copie alors que
  les commandes, sans leur sortie.

Un quiz ou un lab ne s'insère pas dans un texte : c'est une étape à part entière.

## Quiz (`quiz.yaml`)

```yaml
# pass_ratio: 0.7           # part de bonnes réponses pour réussir (0,7 par défaut)
questions:
  - question: Quel composant stocke l'état complet du cluster ?
    options: [kube-scheduler, etcd, kubelet, kube-proxy]
    answer: etcd                       # le texte exact de la bonne option
    explanation: etcd est la base clé-valeur du cluster.

  - question: Quels composants font partie du control plane ?
    options: [kube-apiserver, kubelet, kube-scheduler, etcd]
    answer: [kube-apiserver, kube-scheduler, etcd]    # plusieurs bonnes réponses
    explanation: Le kubelet tourne sur chaque nœud.
```

- 9 options au maximum (raccourcis clavier 1 à 9). Une `explanation` par question est vivement
  conseillée : elle s'affiche après la réponse.
- Réussir le quiz termine l'étape. L'`index.mdx` sert d'introduction (une ou deux phrases suffisent).

## Lab (`lab.yaml` + `fichiers/`)

Le titre et la description du lab sont ceux de l'en-tête de `index.mdx`. Le texte de `index.mdx`
s'affiche dans « Consignes et rappels » : commandes utiles, méthode, rappels de la leçon.

```yaml
cluster:
  workers: 1          # 0, 1 ou 2 nœuds en plus du control plane

# Facultatif : exécuté une fois le cluster prêt, avant de donner la main.
setup: |
  kubectl run api --image=nginx:1.277

tasks:
  # QCM : bonne réponse fixe (answer) ou lue dans le cluster (answer_cmd)
  - type: choice
    title: Combien de nœuds compte ce cluster ?
    hint: kubectl get nodes
    options: ["1", "2", "3", "4"]
    answer_cmd: kubectl get nodes --no-headers | wc -l
    solution: kubectl get nodes

  # Réponse à saisir : comparée sans tenir compte de la casse, des espaces ni des guillemets
  - type: input
    title: Sur quel nœud tourne le Pod « web » ?
    answer_cmd: kubectl get pod web -o jsonpath='{.spec.nodeName}'

  # Tâche (type par défaut) : un script bash vérifie le résultat
  - title: Crée un Pod nommé « web » avec l'image nginx:1.27
    hint: Utilise kubectl run.                     # indice, à la demande
    solution: kubectl run web --image=nginx:1.27   # proposée après un essai raté
    check: |
      test "$(kubectl get pod web -o jsonpath='{.spec.containers[0].image}')" = "nginx:1.27"
```

**Lab Wazuh** : `environment: wazuh` remplace le bloc `cluster:`. L'apprenant reçoit un Wazuh 5 complet
(machines `indexer`, `manager` et `agent`, plus son poste), sans dashboard. Le reste du fichier est identique.

```yaml
environment: wazuh

tasks:
  - title: Fais collecter /var/log/boutique/access.log par l'agent.
    solve: |
      sur agent '/var/ossec/bin/wazuh-control restart'
    check: |
      sur agent 'grep -c boutique /var/ossec/etc/ossec.conf'
```

- `sur <machine> '<commande>'` exécute une commande sur `agent` depuis le poste, sans produire
  d'événement de connexion. À réserver aux scripts du lab : l'apprenant, lui, ouvre l'onglet de la machine.
- `curl` et `jq` sont réglés sur le poste pour `https://indexer:9200` et `https://manager:55000`.
- Un finding arrive une à trois minutes après l'action. Un `check` qui en dépend n'attend pas : il
  échoue, et l'apprenant réessaie (`pnpm lab:test` insiste quatre minutes).
- Prévois environ 2,3 Go de mémoire par environnement.

**Fichiers de départ** : tout ce qui est dans `fichiers/` est recopié dans `/root` sur le poste de
l'apprenant (visible dans le terminal et dans l'éditeur VS Code), en gardant l'arborescence.

À savoir :

- `check`, `answer_cmd`, `setup` et `solve` sont des scripts **bash** exécutés sur le poste de
  l'apprenant (kubectl configuré), en mode strict (`set -eo pipefail`). Ils ne quittent jamais le
  service des labs : le navigateur ne voit ni les scripts ni les bonnes réponses.
- `solve` (facultatif) : script **non interactif** qui résout la question, joué par `pnpm lab:test`
  à la place de `solution`. Obligatoire quand la solution montrée est interactive (`kubectl edit`,
  `-w`, vim…), par exemple `kubectl wait --for=condition=Ready pod/api`.
- `answer_cmd` lit le cluster **au moment de la vérification**. Si une autre question modifie cet état
  (réparer, supprimer…), utilise une réponse fixe (`answer`).
- N'envoie jamais une commande dans `grep -q` par un pipe : `grep` s'arrête dès qu'il a trouvé, la commande
  peut être coupée en pleine écriture, et le mode strict refuse alors une bonne réponse, de temps en temps.
  Lis d'abord toute la sortie : `grep -q 'motif' <<<"$(kubectl logs web)"` au lieu de
  `kubectl logs web | grep -q 'motif'`. `pnpm content:check` signale cette forme (sauf dans `solution`,
  qui est seulement montrée). Le même piège existe avec `| head -1` après une commande bavarde.
- Écris des vérifications tolérantes : un Pod « Terminating » compte comme supprimé.
- Une question validée le reste. **Ne réordonne pas les questions** d'un lab déjà utilisé : la
  progression est enregistrée par numéro de question.
- `lab.yaml` est relu à chaque vérification. `fichiers/` et `setup` s'appliquent au démarrage du cluster.
- Pour l'administration (crictl, kubelet, Pods statiques, etcd…), l'apprenant ouvre un shell directement sur un
  nœud : onglets « ssh controlplane », « ssh node01 ».

## Playgrounds (`cours/<cours>/playgrounds/<nom>.yaml`)

Un cluster libre, sans questions, rangé avec son cours et listé dans la page « Playgrounds »
(`/playgrounds/<nom>`). Le nom du fichier doit être unique dans tout le contenu.

```yaml
title: Kubernetes · 3 nœuds
description: Un cluster kubeadm avec un control plane et deux workers.
cluster:
  workers: 2
```

Pour un playground Wazuh, remplace `cluster:` par `environment: wazuh`.

## Vérifier

| Commande | Ce qu'elle vérifie |
| --- | --- |
| `pnpm content:check` | En quelques secondes, sans cluster : structure, fiches, en-têtes, MDX qui compile, composants connus, `quiz.yaml` (réponses parmi les options), `lab.yaml` (questions valides, pas de `… \| grep -q` dans les scripts). |
| `pnpm lab:test [id…]` | Sur un vrai cluster : chaque question est jouée. Le check d'une tâche doit échouer avant la solution puis passer après ; la bonne réponse d'un QCM doit être une option. `--keep` garde le cluster en cas d'échec. Exemple : `pnpm lab:test kubernetes/pods/lab-premier-pod`. |

À lancer après chaque ajout ou génération de contenu.

## Pour les développeurs

Le contenu n'est lu qu'à un seul endroit : le paquet `packages/content` (`@cursus/content`). Le site,
le service des labs et les deux commandes ci-dessus s'appuient dessus.
