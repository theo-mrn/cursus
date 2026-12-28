# Cursus

Plateforme perso pour apprendre Kubernetes et le DevSecOps, **en français** :
cours, vidéos, QCM, labs pratiques sur de vrais clusters, et un assistant IA.

## Démarrer

Prérequis : Node 24+, pnpm, Docker.

```bash
pnpm install
pnpm db:up        # démarre Postgres (Docker)
pnpm db:push      # crée / met à jour les tables
pnpm dev          # app sur http://localhost:3000 + service sandbox sur :4000
```

Au premier lancement d'un lab, le service télécharge l'image des nœuds et construit
l'image du poste (deux à trois minutes). Ensuite, un lab démarre en 20 à 25 secondes.

Tout en Docker (app, service sandbox et base) :

```bash
docker compose --profile app up -d --build
docker compose --profile app down        # tout arrêter (la base garde ses données)
```

Dans Docker Desktop, deux groupes : **cursus** (`cursus-db`, et en mode tout-Docker `cursus-sandbox`,
`cursus-web`) et **cursus-labs**, les conteneurs du lab en cours (`cursus-<lab>-controlplane`,
`cursus-<lab>-node01`, `cursus-<lab>-poste`), supprimés quand le lab s'arrête.

Si Postgres n'est pas lancé, les cours restent consultables : seule la progression est désactivée.
Si le service sandbox n'est pas lancé, seuls les labs sont indisponibles.

Déployer sur le cluster k3s (accès privé, labs compris) : voir [deploy/k3s/README.md](deploy/k3s/README.md).

## Organisation

```
apps/web/          Next.js 16 (App Router, Cache Components) + Tailwind 4 + shadcn/ui (Base UI)
  src/app/         pages : tableau de bord, cours, leçon, labs, API assistant
  src/components/  mdx/ (composants des cours), lesson/, assistant/, layout/
  src/lib/content/ lecture des fichiers de cours + compilation MDX
  src/db/          schéma Drizzle (Postgres)
apps/sandbox/      service des labs : Fastify + dockerode, TypeScript exécuté directement par Node 24
  src/sessions.ts  cycle de vie d'un lab (réseau, nœuds, terminal, vérifications)
  src/cluster.ts   cluster kubeadm dans Docker (kubeadm init / join, réseau des Pods)
  src/terminal.ts  pont WebSocket ↔ shell du conteneur (terminal xterm.js dans le navigateur)
  src/editor.ts    accès à distance : VS Code du poste relayé par le service (EDITOR_PROXY=true)
  images/workspace image du poste (Debian) : bash, kubectl, helm, vim, openvscode-server + extensions YAML et Kubernetes
packages/content/  @cursus/content : lecture et validation du contenu (partagé par le site et le service)
deploy/k3s/        manifestes Kubernetes (site, base, labs avec Docker dans un Pod privilégié)
content/           les cours (un dossier par cours : leçons, quiz, labs) → voir content/README.md
```

## Comment marche un lab

1. L'étape « lab » d'un cours (ou la page d'un playground) demande une session au service sandbox.
2. Le service crée un réseau Docker isolé et un **vrai cluster kubeadm** : chaque nœud
   (`controlplane`, `node01`…) est un conteneur lancé depuis une image de nœud du projet kind,
   initialisé avec `kubeadm init` / `kubeadm join`, comme un cluster d'entreprise ou d'examen
   (Pods statiques du control plane, etcd, certificats). Plus un conteneur « poste » avec kubectl configuré.
3. Le navigateur ouvre un terminal (xterm.js) relié au shell de ce conteneur par WebSocket.
   Les onglets « ssh controlplane » / « ssh node01 » ouvrent un shell directement sur un nœud
   (`crictl`, `journalctl -u kubelet`, `/etc/kubernetes/manifests`…), comme le `ssh node01` des examens.
   Deux autres onglets : « Éditeur », un vrai VS Code (openvscode-server) qui tourne sur le poste, publié
   sur 127.0.0.1 avec un jeton propre au lab, et « Navigateur » : un navigateur
   qui tourne sur le poste (barre d'adresse libre). Il voit ce que voit le poste : les NodePorts des nœuds
   (`http://node01:30080`), un `kubectl port-forward` (`http://localhost:8080`), pas les ClusterIP.
4. « Vérifier » exécute le script `check` de la tâche dans ce conteneur. Le résultat
   est enregistré en base, et quand toutes les tâches sont validées, la leçon est terminée.
5. Aucun cluster ne doit tourner une fois le lab quitté. Plusieurs filets, du plus rapide au dernier recours :
   - **départ de la page** : quitter le lab (« Terminer », étape suivante, autre page, rechargement,
     fermeture d'onglet) prévient le service, qui détruit le lab **15 s** plus tard, sauf si la page revient ;
   - **lab réussi** : le cluster s'arrête tout seul 5 min après la dernière question validée ;
   - **bail de présence** : la page donne signe de vie toutes les 20 s. Sans signe de vie pendant
     **2 min 30** (navigateur planté, réseau coupé, veille), le lab est détruit ;
   - **inactivité** : 30 min sans frappe ni vérification, et 3 h maximum ;
   - **arrêt du service** (Ctrl+C, `docker stop`) : tous les labs sont détruits. Seul le redémarrage
     automatique de `node --watch` en dev les garde, et le bail s'applique à la reprise ;
   - **chien de garde** : un petit conteneur `cursus-labs-watchdog`, indépendant du service. Il supprime
     les labs si le service ne répond plus pendant 3 min (plantage, `kill -9`), ou si un lab dépasse son
     échéance. Il s'arrête de lui-même quand il n'y a plus de lab.

   Un seul lab tourne à la fois, car un cluster utilise environ 0,6 à 1 Go de RAM. Réglages dans
   `apps/sandbox/src/config.ts` et `apps/sandbox/src/watchdog.ts`.

Les conteneurs des nœuds tournent en mode **privileged** (indispensable pour Kubernetes dans
Docker). Le service sandbox n'écoute que sur `127.0.0.1` : ne l'expose pas sur un réseau.

## Commandes utiles

| Commande          | Rôle                                 |
| ----------------- | ------------------------------------ |
| `pnpm dev`        | app + service sandbox en dev         |
| `pnpm dev:web` / `pnpm dev:sandbox` | l'un ou l'autre seulement |
| `pnpm build`      | build de production                  |
| `pnpm lint`       | ESLint                               |
| `pnpm typecheck`  | vérification TypeScript (tous les paquets) |
| `pnpm db:studio`  | explorer la base (Drizzle Studio)    |
| `pnpm content:check` | vérifier le contenu (sans cluster) |
| `pnpm lab:test [id]` | jouer les labs sur un vrai cluster  |

## Feuille de route

1. **Plateforme** ✅ : parcours, leçons MDX, vidéos, QCM, progression, interface de l'assistant.
2. **Sandboxes** ✅ : un cluster kubeadm jetable par lab, questions (QCM, réponse, tâche) vérifiées automatiquement,
   solutions, terminal, éditeur de fichiers, navigateur vers les Services, playgrounds libres.
   Côté suivi : série de jours, page Progression, notes par leçon, page Réglages (thème, export JSON,
   remise à zéro, état des services). Outils de contenu : `pnpm content:check` et `pnpm lab:test`.
3. **Assistant IA** ✅ : Claude (API Anthropic) en streaming, panneau ⌘J. Il lit la leçon ouverte ; dans un lab,
   il voit la question en cours et un instantané en lecture seule du cluster (commandes `kubectl get` fixes),
   et guide sans donner la solution d'emblée. Clé dans `apps/web/.env.local` (`ANTHROPIC_API_KEY`), voir `.env.example`.
4. **Génération des cours** : pipeline IA qui produit des fichiers au format de `content/README.md`, plus les vidéos.
