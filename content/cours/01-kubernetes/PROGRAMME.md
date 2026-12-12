# Programme du cours Kubernetes

Feuille de route du cours : ce qui est prévu, chapitre par chapitre. Elle sert à
rédiger (à la main ou par IA) dans le bon ordre, sans trou ni doublon. Ce fichier n'est
pas affiché sur le site.

Du débutant jusqu'au niveau des certifications CKAD / CKA. Chaque chapitre suit le même
rythme : **leçons courtes → quiz → lab(s)**. On ne passe à la suite qu'après avoir
pratiqué sur un vrai cluster.

Légende : 📖 leçon · 🎬 vidéo · ❓ quiz · 🧪 lab · ✅ déjà écrit · ⚠️ dépend d'une
décision (voir la fin du document)

32 chapitres, 345 étapes (224 leçons, 32 quiz, 87 labs). Partie 1 (chapitres 1 à 17, 207 étapes) écrite et testée ; partie 2 (18 à 32, avancé puis expert) en cours : chapitres 19 et 21 publiés et testés, les autres sont écrits dans les brouillons.

---

## 01 · Les fondamentaux (`01-fondamentaux`)

Pourquoi Kubernetes existe, comment un cluster est organisé et comment une demande devient un conteneur qui tourne, puis l'outil du quotidien.

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `des-conteneurs-a-l-orchestration` | Des conteneurs à l'orchestration (une machine, plusieurs machines, pannes, montée en charge : ce qui coince sans orchestrateur) | 15 |
| 📖 ✅ | `pourquoi-kubernetes` | Pourquoi Kubernetes ? (déclaratif contre impératif, boucle de réconciliation, ce que K8s fait et ne fait pas) | 15 |
| 🎬 ✅ | `architecture-cluster` | L'architecture d'un cluster (vidéo, puis vue d'ensemble) | 15 |
| 📖 ✅ | `control-plane-en-detail` | Le control plane en détail (apiserver, etcd, scheduler, controller-manager, cloud-controller-manager) | 18 |
| 📖 ✅ | `noeuds-en-detail` | Les nœuds en détail (kubelet, container runtime et CRI, kube-proxy, CNI) | 18 |
| 📖 ✅ | `parcours-d-une-requete` | Le parcours d'une requête : de `kubectl run` à un conteneur qui tourne, étape par étape | 15 |
| 📖 ✅ | `objets-et-api` | Les objets et l'API Kubernetes (ressources, groupes, versions, namespacé ou non) | 15 |
| 📖 ✅ | `kubectl-et-contextes` | kubectl : parler au cluster (kubeconfig, clusters, utilisateurs, contextes) | 15 |
| 📖 ✅ | `kubectl-au-quotidien` | kubectl au quotidien (get, describe, explain, `-o wide/yaml/json`, `--watch`, alias et complétion) | 20 |
| ❓ ✅ | `qcm-fondamentaux` | QCM · Les fondamentaux (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-explorer-un-cluster` | Lab : explorer un cluster | 15 |
| 🧪 ✅ | `lab-kubectl` | Lab : maîtriser kubectl (contextes, sorties, explain, filtres) | 20 |

## 02 · Les Pods (`02-pods`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `qu-est-ce-qu-un-pod` | Qu'est-ce qu'un Pod, et pourquoi pas directement des conteneurs ? | 15 |
| 📖 ✅ | `premier-pod` | Ton premier Pod (impératif, puis manifeste) | 15 |
| 🧪 ✅ | `lab-premier-pod` | Lab : créer et inspecter un Pod | 15 |
| 📖 ✅ | `anatomie-spec-pod` | La spec d'un Pod, champ par champ (containers, image, ports, env, labels) | 18 |
| 📖 ✅ | `images-et-registres` | Images et registres (tags, `latest`, imagePullPolicy, ErrImagePull, registre privé) | 15 |
| 📖 ✅ | `commande-et-arguments` | Commande et arguments (`command`/`args` face à ENTRYPOINT/CMD) | 15 |
| 📖 ✅ | `cycle-de-vie-pod` | Le cycle de vie d'un Pod (phases, statuts, conditions) | 18 |
| 📖 ✅ | `redemarrages-et-crashloop` | Redémarrages : restartPolicy, codes de sortie, CrashLoopBackOff | 15 |
| 📖 ✅ | `observer-un-pod` | Observer un Pod : logs, exec, describe, events, port-forward | 18 |
| 📖 ✅ | `pods-multi-conteneurs` | Plusieurs conteneurs dans un Pod (réseau et volume partagés) | 15 |
| 📖 ✅ | `patterns-multi-conteneurs` | Sidecar, ambassador, adapter, et les sidecars natifs | 15 |
| ❓ ✅ | `qcm-pods` | QCM · Les Pods (10 à 12 questions) | 8 |
| 🧪 ✅ | `depanner-un-pod` | Lab : dépanner un Pod | 10 |
| 🧪 ✅ | `lab-pod-multi-conteneurs` | Lab : un Pod avec un sidecar | 15 |
| 🧪 ✅ | `lab-pods-casses` | Lab : cinq Pods cassés à réparer (image, commande, crash, port, config) | 25 |

## 03 · Manifestes YAML et approche déclarative (`03-manifestes`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `yaml-pour-kubernetes` | Le YAML qu'il faut connaître (indentation, listes, dictionnaires, blocs, pièges) | 18 |
| 📖 ✅ | `yaml-avance` | YAML avancé (multi-documents `---`, chaînes multilignes, types, ancres à éviter) | 12 |
| 📖 ✅ | `anatomie-manifeste` | Anatomie d'un manifeste (`apiVersion`, `kind`, `metadata`, `spec`, `status`) | 15 |
| 📖 ✅ | `trouver-les-champs` | Trouver les bons champs : `kubectl explain`, la doc officielle, `--dry-run -o yaml` | 15 |
| 📖 ✅ | `apply-create-replace` | Impératif ou déclaratif : `create`, `apply`, `replace`, `delete -f` | 18 |
| 📖 ✅ | `comment-marche-apply` | Comment marche `apply` (last-applied, fusion à trois voies, server-side apply) | 15 |
| 📖 ✅ | `modifier-une-ressource` | Modifier une ressource : `edit`, `patch`, `set`, `label`… et pourquoi le fichier reste la référence | 15 |
| 📖 ✅ | `valider-avant-d-appliquer` | Valider avant d'appliquer : `--dry-run=client/server`, `diff`, erreurs de validation | 12 |
| 📖 ✅ | `organiser-ses-manifestes` | Organiser ses manifestes (un dossier par appli, `apply -f dossier/ -R`, conventions) | 12 |
| ❓ ✅ | `qcm-manifestes` | QCM · Les manifestes (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-manifestes` | Lab : écrire, corriger et appliquer des manifestes | 20 |
| 🧪 ✅ | `lab-declaratif` | Lab : gérer une appli uniquement par fichiers (modifier, diff, patch, revenir) | 20 |

## 04 · Labels, sélecteurs et namespaces (`04-organisation`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `labels-et-selecteurs` | Labels et sélecteurs (syntaxe, égalité, ensembles, `-l`, `--show-labels`, `-L`) | 18 |
| 📖 ✅ | `labels-dans-les-objets` | À quoi servent vraiment les labels : comment Services et contrôleurs retrouvent leurs Pods | 15 |
| 📖 ✅ | `conventions-de-labels` | Conventions de labels (`app.kubernetes.io/*`, environnement, équipe, version) | 12 |
| 📖 ✅ | `field-selectors` | Field selectors et tris (`--field-selector`, `--sort-by`, colonnes personnalisées) | 12 |
| 📖 ✅ | `annotations` | Annotations : à quoi elles servent, qui les lit | 10 |
| 📖 ✅ | `namespaces` | Les namespaces (isolation logique, ressources non namespacées) | 15 |
| 📖 ✅ | `travailler-avec-les-namespaces` | Travailler avec les namespaces (namespace par défaut du contexte, DNS entre namespaces, quotas en aperçu, bonnes pratiques) | 15 |
| ❓ ✅ | `qcm-organisation` | QCM · Organiser ses ressources (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-organisation` | Lab : trier une application en vrac | 15 |
| 🧪 ✅ | `lab-multi-equipes` | Lab : un cluster pour trois équipes (namespaces, labels, requêtes croisées) | 20 |

## 05 · ReplicaSets et Deployments (`05-deployments`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `pods-nus-et-controleurs` | Pourquoi ne jamais lancer de Pods nus : contrôleurs et auto-réparation | 12 |
| 📖 ✅ | `replicasets` | ReplicaSet : garder N copies en vie (selector, template, propriétaire) | 18 |
| 📖 ✅ | `deployments` | Deployment : la façon normale de lancer une appli | 18 |
| 📖 ✅ | `anatomie-deployment` | Le manifeste d'un Deployment, champ par champ | 15 |
| 🎬 ✅ | `rolling-update` | Mise à jour progressive, en images | 12 |
| 📖 ✅ | `maxsurge-maxunavailable` | maxSurge et maxUnavailable : faire les calculs | 15 |
| 📖 ✅ | `strategies-et-rollback` | Stratégies (`RollingUpdate`, `Recreate`), historique, `rollout undo` | 18 |
| 📖 ✅ | `piloter-un-rollout` | Piloter un rollout : `status`, `pause`, `resume`, `restart`, change-cause | 15 |
| 📖 ✅ | `scaling` | Passer à l'échelle (`scale`, déclaratif, introduction à l'HPA) | 12 |
| 📖 ✅ | `blue-green-et-canary` | Blue/green et canary avec des labels | 15 |
| ❓ ✅ | `qcm-deployments` | QCM · Les Deployments (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-deployer-une-appli` | Lab : déployer, mettre à l'échelle, mettre à jour | 20 |
| 🧪 ✅ | `lab-rollback` | Lab : une mise à jour qui casse tout | 15 |
| 🧪 ✅ | `lab-canary` | Lab : déployer une nouvelle version à 25 % du trafic | 20 |

## 06 · Services et réseau (`06-services`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `modele-reseau` | Le modèle réseau de Kubernetes (une IP par Pod, pas de NAT entre Pods) | 15 |
| 📖 ✅ | `cni-et-communication` | CNI : comment les Pods se parlent, sur un nœud et entre nœuds | 18 |
| 📖 ✅ | `services-clusterip` | Service ClusterIP : une adresse stable devant des Pods | 18 |
| 📖 ✅ | `ports-d-un-service` | Les ports d'un Service (port, targetPort, nodePort, ports nommés, multi-ports) | 15 |
| 📖 ✅ | `kube-proxy` | kube-proxy : comment le trafic arrive au bon Pod (iptables, IPVS, nftables) | 15 |
| 📖 ✅ | `nodeport-loadbalancer` | NodePort et LoadBalancer : sortir du cluster | 15 |
| 📖 ✅ | `services-particuliers` | Services particuliers : headless, ExternalName, sans sélecteur, affinité de session | 15 |
| 📖 ✅ | `dns-interne` | Le DNS du cluster (CoreDNS, noms courts, resolv.conf) | 15 |
| 📖 ✅ | `endpoints-et-port-forward` | Endpoints, EndpointSlices, `port-forward` | 12 |
| 📖 ✅ | `depanner-le-reseau` | Dépanner le réseau : la méthode (Pod, Service, endpoints, DNS, port) | 18 |
| ❓ ✅ | `qcm-services` | QCM · Services et réseau (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-exposer-une-appli` | Lab : exposer une appli | 20 |
| 🧪 ✅ | `lab-service-sans-endpoints` | Lab : un Service qui ne répond pas | 15 |
| 🧪 ✅ | `lab-dns-et-multiports` | Lab : DNS entre namespaces, headless et Service multi-ports | 20 |

## 07 · ConfigMaps et Secrets (`07-configuration`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `configuration-12-facteurs` | Séparer la configuration du code (les 12 facteurs, une image pour tous les environnements) | 12 |
| 📖 ✅ | `configmaps` | ConfigMap : créer et lire (`--from-literal`, `--from-file`, `--from-env-file`, YAML) | 18 |
| 📖 ✅ | `variables-d-environnement` | Variables d'environnement (`env`, `valueFrom`, `envFrom`, Downward API) | 15 |
| 📖 ✅ | `fichiers-de-configuration` | Fichiers de configuration montés (volumes, `items`, `subPath`, permissions) | 15 |
| 📖 ✅ | `injecter-la-config` | Mettre à jour la configuration (à chaud ou non, `immutable`, `rollout restart`) | 15 |
| 📖 ✅ | `secrets` | Secret : ce qu'il protège… et ce qu'il ne protège pas | 18 |
| 📖 ✅ | `types-de-secrets` | Les types de Secrets (opaque, docker-registry, TLS, service account) | 12 |
| 📖 ✅ | `gerer-les-secrets` | Gérer les secrets en vrai (chiffrement au repos, RBAC, Sealed Secrets, External Secrets) | 15 |
| ❓ ✅ | `qcm-configuration` | QCM · Configuration (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-configurer-une-appli` | Lab : configurer une appli par ConfigMap et Secret | 20 |
| 🧪 ✅ | `lab-config-a-chaud` | Lab : changer la config sans redéployer (et quand c'est impossible) | 20 |

## 08 · Stockage (`08-stockage`)

Brouillons de départ dans `content/brouillons/01-kubernetes/08-stockage/` (inachevés, non testés).

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `pourquoi-le-stockage` | Le problème : un conteneur oublie tout (système de fichiers éphémère, redémarrage contre recréation) | 12 |
| 📖 ✅ | `volumes` | Les volumes : déclarer, monter, et emptyDir pour partager entre conteneurs | 18 |
| 📖 ✅ | `hostpath-et-volumes-de-config` | hostPath (et ses dangers), configMap, secret, projected | 15 |
| 📖 ✅ | `pv-pvc` | PersistentVolume et PersistentVolumeClaim : séparer le besoin de la fourniture | 18 |
| 📖 ✅ | `cycle-de-vie-pv-pvc` | Liaison et cycle de vie (Available, Bound, Released, reclaimPolicy Retain et Delete) | 15 |
| 📖 ✅ | `storageclass` | StorageClass et provisionnement dynamique (local-path, WaitForFirstConsumer) | 18 |
| 📖 ✅ | `modes-d-acces` | Les modes d'accès (RWO, ROX, RWX, RWOP) et ce qu'ils veulent vraiment dire | 12 |
| 📖 ✅ | `monter-le-stockage` | Monter le stockage dans un Pod (volumeMounts, subPath, readOnly, permissions et fsGroup) | 15 |
| 📖 ✅ | `agrandir-et-sauvegarder` | Agrandir un volume, CSI et snapshots en aperçu | 12 |
| ❓ ✅ | `qcm-stockage` | QCM · Stockage (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-donnees-persistantes` | Lab : des données qui survivent au Pod (PVC, local-path) | 20 |
| 🧪 ✅ | `lab-stockage-pending` | Lab : un Pod coincé à cause de son stockage (PVC Pending, mauvais mode, mauvaise classe) | 20 |

## 09 · Placer les Pods (`09-scheduling`)

Brouillons de départ dans `content/brouillons/01-kubernetes/09-scheduling/` (inachevés, non testés).

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `requests-et-limits` | Requests et limits : réserver et plafonner (CPU, mémoire, unités) | 18 |
| 📖 ✅ | `depasser-ses-limites` | Dépasser ses limites : OOMKilled, CPU throttling, éviction d'un nœud saturé | 15 |
| 📖 ✅ | `classes-qos` | Les classes QoS (Guaranteed, Burstable, BestEffort) et l'ordre d'éviction | 12 |
| 📖 ✅ | `quotas-et-limitranges` | ResourceQuota et LimitRange : des règles par namespace | 15 |
| 📖 ✅ | `nodeselector-affinite` | nodeSelector et affinité de nœud (required, preferred, opérateurs) | 18 |
| 📖 ✅ | `affinite-entre-pods` | Affinité et anti-affinité entre Pods, topologyKey, topologySpreadConstraints | 18 |
| 📖 ✅ | `taints-tolerations` | Taints et tolerations (effets, NoExecute, tolerationSeconds, le control plane) | 18 |
| 📖 ✅ | `scheduler` | Comment le scheduler décide (filtres, scores, binding, events FailedScheduling) | 15 |
| 📖 ✅ | `nodename-et-priorites` | nodeName, PriorityClass et préemption | 12 |
| ❓ ✅ | `qcm-scheduling` | QCM · Placer les Pods (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-placer-les-pods` | Lab : contrôler où tournent les Pods (2 workers) | 20 |
| 🧪 ✅ | `lab-pod-pending` | Lab : un Pod coincé en Pending | 15 |
| 🧪 ✅ | `lab-ressources` | Lab : requests, limits et quotas (un namespace qui refuse les Pods) | 20 |

## 10 · Santé et cycle de vie (`10-sante`)

Brouillons de départ dans `content/brouillons/01-kubernetes/10-sante/` (inachevés, non testés).

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `sante-d-une-appli` | Running ne veut pas dire « ça marche » : vivant, prêt, démarré | 12 |
| 📖 ✅ | `probes` | Les trois probes : liveness, readiness, startup | 18 |
| 📖 ✅ | `configurer-une-probe` | Configurer une probe (httpGet, tcpSocket, exec, grpc ; délais, seuils, timeouts) | 18 |
| 📖 ✅ | `readiness-et-trafic` | Readiness et trafic : sortir un Pod du Service sans le tuer, et les rollouts | 15 |
| 📖 ✅ | `pieges-des-probes` | Les pièges des probes (liveness trop agressive, dépendances, démarrage lent) | 15 |
| 📖 ✅ | `init-containers` | Init containers : préparer avant de démarrer | 15 |
| 📖 ✅ | `sidecars-natifs` | Sidecars natifs (init container avec `restartPolicy: Always`) | 12 |
| 📖 ✅ | `hooks-et-arret` | Hooks `postStart` / `preStop` et arrêt propre (SIGTERM, délai de grâce, SIGKILL) | 18 |
| ❓ ✅ | `qcm-sante` | QCM · Santé (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-probes` | Lab : une appli qui redémarre en boucle (réparer ses probes) | 20 |
| 🧪 ✅ | `lab-arret-propre` | Lab : init containers et arrêt propre | 20 |

## 11 · Autres charges de travail (`11-workloads`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `au-dela-des-deployments` | Au-delà des Deployments : quel contrôleur pour quel besoin ? | 12 |
| 📖 ✅ | `jobs` | Jobs : un travail qui se termine (completions, parallelism, backoffLimit, activeDeadlineSeconds, TTL) | 18 |
| 📖 ✅ | `jobs-paralleles` | Jobs parallèles et indexés (file de travail, mode Indexed, podFailurePolicy) | 15 |
| 📖 ✅ | `cronjobs` | CronJobs (schedule, timeZone, concurrencyPolicy, historique, suspend) | 15 |
| 📖 ✅ | `daemonsets` | DaemonSets : un Pod par nœud (tolerations, nœuds choisis, mises à jour) | 15 |
| 📖 ✅ | `statefulsets` | StatefulSets : une identité stable (ordre, noms, Service headless, DNS par Pod) | 18 |
| 📖 ✅ | `statefulsets-et-stockage` | StatefulSets et stockage (volumeClaimTemplates, mises à jour, partition, suppression) | 15 |
| 📖 ✅ | `pods-statiques` | Pods statiques : gérés par le kubelet (manifests, mirror pods, le control plane) | 12 |
| ❓ ✅ | `qcm-workloads` | QCM · Charges de travail (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-jobs` | Lab : traitements ponctuels et planifiés | 15 |
| 🧪 ✅ | `lab-daemonset-statefulset` | Lab : un agent sur chaque nœud et une base répliquée | 20 |
| 🧪 ✅ | `lab-pods-statiques` | Lab : créer, retrouver et réparer un Pod statique | 15 |

## 12 · Ingress et Gateway API (`12-ingress`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `exposer-en-http` | Le problème : exposer plusieurs applis HTTP sans un LoadBalancer par appli | 12 |
| 📖 ✅ | `ingress` | Ingress : router par hôte et par chemin | 18 |
| 📖 ✅ | `controleur-ingress` | Le contrôleur Ingress (NGINX Ingress Controller, IngressClass, installation) | 15 |
| 📖 ✅ | `ingress-avance` | pathType, backend par défaut, réécritures et annotations | 15 |
| 📖 ✅ | `tls` | HTTPS : certificats, Secret TLS, terminaison TLS sur l'Ingress (cert-manager en aperçu) | 15 |
| 📖 ✅ | `gateway-api` | Gateway API : GatewayClass, Gateway, HTTPRoute | 18 |
| 📖 ✅ | `gateway-api-avance` | Gateway API en pratique : partage de trafic, en-têtes, migrer depuis Ingress | 15 |
| ❓ ✅ | `qcm-ingress` | QCM · Ingress et Gateway API (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-ingress` | Lab : router deux applis par chemin et par hôte | 20 |
| 🧪 ✅ | `lab-tls` | Lab : passer une appli en HTTPS | 15 |
| 🧪 ✅ | `lab-gateway-api` | Lab : la même appli avec Gateway API, puis un canary à 20 % | 20 |

## 13 · Sécurité (`13-securite`)

Fil rouge : chaque requête vers l'API passe trois portes (authentification, autorisation, admission),
puis on protège les Pods eux-mêmes (securityContext, Pod Security) et le réseau entre eux (NetworkPolicy).
NetworkPolicy est appliquée par kindnet dans les clusters de lab : à vérifier sur un vrai cluster avant d'écrire.

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `qui-parle-a-l-api` | Le problème : qui parle à l'API, et qu'a-t-il le droit de faire ? (authentification, autorisation, admission) | 12 |
| 📖 ✅ | `utilisateurs-et-certificats` | Les utilisateurs humains : certificats X.509, CertificateSigningRequest, kubeconfig | 18 |
| 📖 ✅ | `serviceaccounts` | ServiceAccounts : l'identité des Pods (token projeté, automount, `kubectl create token`) | 15 |
| 📖 ✅ | `rbac` | RBAC : Role et RoleBinding, verbes et ressources, `kubectl auth can-i` | 18 |
| 📖 ✅ | `rbac-cluster` | ClusterRole et ClusterRoleBinding, rôles par défaut, agrégation, moindre privilège | 15 |
| 📖 ✅ | `security-context` | securityContext : utilisateur, groupe, `runAsNonRoot`, `fsGroup` | 15 |
| 📖 ✅ | `capacites-et-lecture-seule` | Capacités Linux, mode privilégié, `readOnlyRootFilesystem`, `allowPrivilegeEscalation`, seccomp | 15 |
| 📖 ✅ | `pod-security` | Pod Security Standards et Pod Security Admission (privileged, baseline, restricted ; enforce, warn, audit) | 15 |
| 📖 ✅ | `network-policies` | NetworkPolicy : tout fermer puis ouvrir (podSelector, namespaceSelector, ports) | 18 |
| 📖 ✅ | `network-policies-avance` | NetworkPolicy en pratique : egress, DNS, règles additives, pièges et tests | 15 |
| ❓ ✅ | `qcm-securite` | QCM · Sécurité (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-rbac` | Lab : un utilisateur et un ServiceAccount avec juste les droits nécessaires | 20 |
| 🧪 ✅ | `lab-securite-pods` | Lab : durcir un Pod et respecter le profil restricted | 20 |
| 🧪 ✅ | `lab-network-policies` | Lab : isoler une base de données | 20 |

## 14 · Observabilité et dépannage (`14-depannage`)

Fil rouge : une méthode (du symptôme à la cause) appliquée couche par couche : Pod, réseau, nœud, control plane.
metrics-server n'existe pas dans les clusters de lab : les labs qui en ont besoin l'installent dans leur `setup` (décision 2).

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `methode-de-depannage` | La méthode : du symptôme à la cause (`get`, `describe`, events, logs) | 15 |
| 📖 ✅ | `logs` | Les logs des conteneurs : `kubectl logs` (`-p`, `-c`, `-l`, `--since`), et où ils vivent sur le nœud | 15 |
| 📖 ✅ | `events` | Les events : ce que le cluster raconte (types, raisons, durée de vie, `kubectl events`) | 12 |
| 📖 ✅ | `pods-en-erreur` | Diagnostiquer un Pod : Pending, ImagePullBackOff, CrashLoopBackOff, OOMKilled, CreateContainerConfigError | 20 |
| 📖 ✅ | `reseau-en-erreur` | Diagnostiquer le réseau : Service sans endpoints, DNS, mauvais port, NetworkPolicy | 18 |
| 📖 ✅ | `debug` | `kubectl debug` : conteneurs éphémères, copie d'un Pod, débogage d'un nœud | 15 |
| 📖 ✅ | `metriques` | Métriques : metrics-server, `kubectl top`, requests et consommation réelle | 15 |
| 📖 ✅ | `hpa` | HorizontalPodAutoscaler : grossir sous la charge (cible CPU, bornes, `behavior`) | 18 |
| 📖 ✅ | `depanner-un-noeud` | Dépanner un nœud : `NotReady`, kubelet, `journalctl`, `crictl` | 18 |
| 📖 ✅ | `depanner-le-control-plane` | Dépanner le control plane : apiserver, scheduler, controller-manager, etcd (manifestes statiques) | 15 |
| ❓ ✅ | `qcm-depannage` | QCM · Dépannage (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-diagnostic-pods` | Lab : cinq Pods en panne, cinq causes différentes | 20 |
| 🧪 ✅ | `lab-autoscaling` | Lab : faire grossir une appli sous la charge (HPA) | 20 |
| 🧪 ✅ | `lab-tout-est-casse` | Lab : le cluster est cassé (nœud, control plane, réseau) | 25 |

## 15 · Administrer un cluster (`15-administration`)

Fil rouge : le cluster kubeadm des labs, vu de l'intérieur, puis sa maintenance (nœuds, etcd, versions, certificats).
`lab-mise-a-jour` fait un vrai `kubeadm upgrade` (v1.36.4 → v1.36.7, binaires téléchargés dans le `setup`, ~180 Mo, cluster prêt en 100 à 120 s).

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `anatomie-d-un-cluster` | Anatomie d'un cluster kubeadm : composants, manifestes statiques, fichiers des nœuds | 15 |
| 📖 ✅ | `installer-un-cluster` | Installer un cluster avec kubeadm (init, join, CNI) ; k3s et offres managées en comparaison | 18 |
| 📖 ✅ | `ajouter-et-retirer-un-noeud` | Ajouter et retirer un nœud (token, `kubeadm join`, `kubectl delete node`) | 12 |
| 📖 ✅ | `maintenance-noeuds` | Maintenance des nœuds : `cordon`, `drain`, `uncordon` | 15 |
| 📖 ✅ | `pod-disruption-budgets` | PodDisruptionBudget : garder l'appli debout pendant la maintenance | 12 |
| 📖 ✅ | `sauvegarde-etcd` | etcd : ce qu'il contient, sauvegarder avec `etcdctl snapshot save` | 15 |
| 📖 ✅ | `restauration-etcd` | Restaurer etcd (nouveau répertoire de données, manifeste statique, vérifications) | 15 |
| 📖 ✅ | `mises-a-jour` | Mettre à jour un cluster avec kubeadm (écarts de version, `upgrade plan`/`apply`, nœud par nœud) | 18 |
| 📖 ✅ | `certificats` | Les certificats du cluster (PKI, `kubeadm certs check-expiration`, `renew`) | 15 |
| ❓ ✅ | `qcm-administration` | QCM · Administration (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-maintenance` | Lab : vider un nœud pour maintenance sans coupure | 20 |
| 🧪 ✅ | `lab-sauvegarde` | Lab : sauvegarder puis restaurer l'état du cluster | 20 |
| 🧪 ✅ | `lab-mise-a-jour` | Lab : mettre à jour le control plane puis un nœud | 25 |

## 16 · Helm et Kustomize (`16-packaging`)

Fil rouge : la même appli en dev et en prod sans copier-coller de YAML.
Le poste des labs a `helm` 4.3.2 (apps/sandbox/images/workspace/Dockerfile).

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `pourquoi-packager` | Le problème : les mêmes YAML recopiés d'un environnement à l'autre | 12 |
| 📖 ✅ | `kustomize` | Kustomize : une base, des overlays, `kubectl apply -k` | 18 |
| 📖 ✅ | `kustomize-avance` | Kustomize en pratique : patches, générateurs de ConfigMap et Secret, images, composants | 15 |
| 📖 ✅ | `helm` | Helm : charts, dépôts, releases (`install`, `list`, `status`, `uninstall`) | 18 |
| 📖 ✅ | `helm-values` | Configurer un chart : values, `--set`, `helm show values`, `helm template` | 15 |
| 📖 ✅ | `helm-cycle-de-vie` | Mettre à jour et revenir en arrière : `upgrade`, `rollback`, historique | 15 |
| 📖 ✅ | `ecrire-un-chart` | Écrire son premier chart (templates, values, helpers, `helm lint`) | 18 |
| 📖 ✅ | `helm-ou-kustomize` | Helm ou Kustomize ? Les combiner, et un mot de GitOps | 12 |
| ❓ ✅ | `qcm-packaging` | QCM · Helm et Kustomize (10 à 12 questions) | 8 |
| 🧪 ✅ | `lab-kustomize` | Lab : dev et prod avec Kustomize | 20 |
| 🧪 ✅ | `lab-helm` | Lab : installer, configurer et mettre à jour une appli avec Helm | 20 |
| 🧪 ✅ | `lab-ecrire-un-chart` | Lab : transformer des manifestes en chart | 20 |

## 17 · Projet final (`17-projet`)

Fil rouge : une appli web, son API et sa base, mises en production étape par étape, avec tout le cours.
Chaque lab repart d'un cluster neuf, préparé dans l'état où le lab précédent s'arrêtait.

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 ✅ | `cahier-des-charges` | Le projet : une appli web, son API et sa base | 12 |
| 📖 ✅ | `plan-de-deploiement` | Préparer le déploiement : découper, nommer, ordonner | 12 |
| 🧪 ✅ | `lab-projet-base` | Lab 1 : namespace, Secret et base de données (StatefulSet, stockage) | 30 |
| 🧪 ✅ | `lab-projet-applis` | Lab 2 : l'API et le site (Deployments, config, probes, Services, Ingress) | 40 |
| 🧪 ✅ | `lab-projet-securite` | Lab 3 : sécuriser (RBAC, securityContext, Pod Security, NetworkPolicy) | 30 |
| 🧪 ✅ | `lab-projet-incident` | Lab 4 : l'incident de production (dépanner, monter en charge, revenir en arrière) | 30 |
| ❓ ✅ | `qcm-final` | QCM final · Tout le cours (20 questions) | 20 |

---

# Partie 2 · Niveau avancé puis expert (chapitres 18 à 32)

Décidé le 12/12/2026 : le cours ne s'arrête pas aux bases. Après le projet final (niveau CKA/CKAD),
la partie 2 mène jusqu'au niveau expert : le fonctionnement interne, l'extension de Kubernetes,
la production à grande échelle et la sécurité au niveau CKS. Elle suppose les chapitres 1 à 17 acquis :
un rappel tient en une phrase et un lien, jamais en une leçon.

Progression : 18 à 21, avancé (l'API, l'extension, l'admission). 22 à 27, production (performance,
autoscaling, réseau, stockage, observabilité, sécurité). 28 à 31, expert (GitOps, service mesh,
plateforme, haute disponibilité). 32, projet expert.

## 18 · L'API en profondeur (`18-api-en-profondeur`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `api-rest-et-discovery` | L'API vue de près : REST, discovery, OpenAPI, `kubectl --raw` et `-v=8` | 18 |
| 📖 | `versions-et-concurrence` | resourceVersion, concurrence optimiste, conflits 409, `generation` et `observedGeneration` | 18 |
| 📖 | `watch-et-informers` | watch, bookmarks, listes paginées, informers et caches : comment les contrôleurs voient le cluster | 20 |
| 📖 | `server-side-apply-avance` | Server-side apply en profondeur : managedFields, gestionnaires de champs, conflits, `--force-conflicts`, listes associatives | 20 |
| 📖 | `finalizers-et-gc` | ownerReferences, garbage collector (foreground, background, orphan), finalizers et objets coincés en Terminating | 20 |
| 📖 | `apf-et-limites` | API Priority and Fairness : files, niveaux de priorité, 429, protéger l'apiserver | 15 |
| 📖 | `authentification-avancee` | Authentification avancée : OIDC (configuration structurée), webhooks, impersonation (`--as`), `auth whoami` | 18 |
| ❓ | `qcm-api` | QCM · L'API en profondeur (10 à 12 questions) | 8 |
| 🧪 | `lab-api-brute` | Lab : parler à l'API sans kubectl (curl, token, watch, conflits) | 25 |
| 🧪 | `lab-finalizers` | Lab : des objets qui refusent de mourir (finalizers, namespace en Terminating, orphelins) | 20 |
| 🧪 | `lab-ssa-conflits` | Lab : deux gestionnaires se disputent un champ (server-side apply) | 20 |

## 19 · Étendre l'API : les CRD (`19-crd`) ✅

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `pourquoi-etendre` | Pourquoi étendre l'API (CRD, API agrégée, ou simplement une ConfigMap ?) | 15 |
| 📖 | `premiere-crd` | Une première CRD : groupe, noms, portée, schéma OpenAPI v3 structurel | 20 |
| 📖 | `validation-cel` | Valider : schéma, valeurs par défaut, règles CEL (`x-kubernetes-validations`), règles de transition | 22 |
| 📖 | `sous-ressources-et-colonnes` | Sous-ressources `status` et `scale`, colonnes affichées, catégories, noms courts | 15 |
| 📖 | `versions-de-crd` | Faire évoluer une CRD : versions servies, version stockée, webhook de conversion, migration | 20 |
| 📖 | `api-aggregation` | L'agrégation d'API (APIService) : l'exemple de metrics-server | 15 |
| ❓ | `qcm-crd` | QCM · Les CRD (10 à 12 questions) | 8 |
| 🧪 | `lab-crd` | Lab : concevoir une CRD qui refuse les objets invalides (CEL) | 25 |
| 🧪 | `lab-crd-versions` | Lab : passer une CRD de v1alpha1 à v1 sans perdre d'objets | 25 |

## 20 · Contrôleurs et opérateurs (`20-operateurs`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `boucle-de-controle` | Anatomie d'un contrôleur : observer, comparer, agir ; déclenché par niveau, pas par événement | 18 |
| 📖 | `controleur-a-la-main` | Écrire un contrôleur minimal (Python sans dépendance, API REST, dans un Pod, avec ses droits RBAC) | 25 |
| 📖 | `reconcile-idempotent` | Une réconciliation correcte : idempotence, status et conditions, ownerReferences, finalizers, nouvelles tentatives | 22 |
| 📖 | `controller-runtime` | controller-runtime et kubebuilder : la structure d'un vrai opérateur en Go (lecture de code commentée) | 20 |
| 📖 | `leader-election` | Plusieurs réplicas d'un contrôleur : Leases et élection d'un leader | 15 |
| 📖 | `utiliser-des-operateurs` | Utiliser des opérateurs : maturité, risques, l'exemple de CloudNativePG, quand s'en passer | 18 |
| ❓ | `qcm-operateurs` | QCM · Contrôleurs et opérateurs (10 à 12 questions) | 8 |
| 🧪 | `lab-controleur` | Lab : terminer et réparer un contrôleur qui réconcilie une CRD | 30 |
| 🧪 | `lab-operateur-postgres` | Lab : une base PostgreSQL pilotée par un opérateur (création, bascule, sauvegarde) | 25 |

## 21 · Politiques et admission (`21-admission`) ✅

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `chaine-d-admission` | La chaîne d'admission en détail : mutation, validation, ordre, plugins intégrés | 18 |
| 📖 | `validating-admission-policy` | ValidatingAdmissionPolicy : des règles en CEL sans webhook (bindings, paramètres, actions) | 22 |
| 📖 | `mutating-admission-policy` | MutatingAdmissionPolicy : modifier les objets en CEL | 18 |
| 📖 | `webhooks` | Les webhooks d'admission : TLS, `failurePolicy`, délais, et comment un webhook bloque tout un cluster | 20 |
| 📖 | `kyverno` | Kyverno : valider, muter, générer, vérifier les images | 22 |
| 📖 | `politiques-en-pratique` | Les politiques en pratique : audit avant blocage, exceptions, tests, Gatekeeper en comparaison | 15 |
| ❓ | `qcm-admission` | QCM · Politiques et admission (10 à 12 questions) | 8 |
| 🧪 | `lab-vap` | Lab : imposer des règles maison avec ValidatingAdmissionPolicy | 25 |
| 🧪 | `lab-kyverno` | Lab : garde-fous automatiques avec Kyverno (valider, muter, générer) | 25 |
| 🧪 | `lab-webhook-casse` | Lab : plus rien ne se crée dans le cluster (un webhook en panne) | 20 |

## 22 · Ressources et performance (`22-performance`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `cgroups-v2` | Ce que font vraiment requests et limits : cgroups v2, `cpu.weight`, `cpu.max`, `memory.max` | 20 |
| 📖 | `cpu-throttling` | Le throttling CPU en profondeur : période CFS, `nr_throttled`, faut-il des limites CPU ? | 20 |
| 📖 | `memoire-et-oom` | La mémoire : working set, cache de pages, OOM killer du noyau contre éviction du kubelet | 20 |
| 📖 | `pression-sur-les-noeuds` | Pression sur un nœud : allocatable, réservations, seuils d'éviction, configuration du kubelet | 18 |
| 📖 | `redimensionnement-en-place` | Redimensionner un Pod sans le redémarrer (in-place resize, `resizePolicy`) | 15 |
| 📖 | `cpu-manager-et-topologie` | CPU manager, Topology manager, hugepages : pour les charges sensibles à la latence | 15 |
| 📖 | `vpa` | Vertical Pod Autoscaler : recommandations, modes, cohabitation avec le HPA | 18 |
| ❓ | `qcm-performance` | QCM · Ressources et performance (10 à 12 questions) | 8 |
| 🧪 | `lab-throttling` | Lab : une appli lente sans raison apparente (mesurer et corriger le throttling) | 25 |
| 🧪 | `lab-pression-noeud` | Lab : un nœud qui expulse ses Pods (éviction, réservations, kubelet) | 25 |
| 🧪 | `lab-vpa-et-resize` | Lab : dimensionner juste (VPA en recommandation, redimensionnement en place) | 20 |

## 23 · Autoscaling avancé (`23-autoscaling`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `hpa-en-profondeur` | Le HPA en profondeur : l'algorithme, la tolérance, plusieurs métriques, `behavior` | 20 |
| 📖 | `metriques-personnalisees` | Métriques personnalisées et externes : les API `custom.metrics` et `external.metrics`, Prometheus Adapter | 20 |
| 📖 | `keda` | KEDA : autoscaling piloté par les événements, jusqu'à zéro Pod | 20 |
| 📖 | `autoscaling-des-noeuds` | Autoscaling des nœuds : Cluster Autoscaler et Karpenter (fonctionnement, compromis) | 18 |
| 📖 | `planifier-la-capacite` | Planifier la capacité : surprovisionnement par Pods de basse priorité, PDB et autoscaling | 15 |
| ❓ | `qcm-autoscaling` | QCM · Autoscaling avancé (10 à 12 questions) | 8 |
| 🧪 | `lab-hpa-metriques` | Lab : faire grossir une appli sur une métrique métier | 25 |
| 🧪 | `lab-keda` | Lab : des workers qui suivent une file d'attente, jusqu'à zéro | 25 |

## 24 · Réseau en profondeur (`24-reseau-avance`)

⚠️ `lab-cilium` suppose de remplacer kindnet par Cilium dans le `setup` d'un lab. À prouver d'abord ; sinon, la leçon reste théorique et le lab est remplacé par un autre lab réseau.

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `chemin-d-un-paquet` | Le chemin d'un paquet : veth, namespaces réseau, routes, d'un Pod à l'autre (`ip`, `nsenter`, `tcpdump`) | 22 |
| 📖 | `services-sous-le-capot` | Les Services sous le capot : règles de kube-proxy (nftables, iptables), DNAT, conntrack | 22 |
| 📖 | `politiques-de-trafic` | `externalTrafficPolicy`, `internalTrafficPolicy`, IP source, `trafficDistribution` | 18 |
| 📖 | `coredns-avance` | CoreDNS avancé : Corefile, `ndots` et son coût, domaines délégués, NodeLocal DNSCache | 20 |
| 📖 | `ebpf-et-cilium` | eBPF et Cilium : sans kube-proxy, politiques L7, Hubble | 20 |
| 📖 | `ipam-et-dual-stack` | IPAM, plages des Pods et des Services, dual-stack | 15 |
| ❓ | `qcm-reseau-avance` | QCM · Réseau en profondeur (10 à 12 questions) | 8 |
| 🧪 | `lab-tracer-un-paquet` | Lab : suivre un paquet de bout en bout sur les nœuds | 25 |
| 🧪 | `lab-dns-en-production` | Lab : un DNS lent et des noms qui ne résolvent pas | 20 |
| 🧪 ⚠️ | `lab-cilium` | Lab : politiques L7 et observation du trafic avec Cilium | 25 |

## 25 · Stockage avancé (`25-stockage-avance`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `csi-en-profondeur` | CSI en profondeur : contrôleur, plugin de nœud, sidecars, VolumeAttachment, CSINode | 20 |
| 📖 | `snapshots-et-clones` | VolumeSnapshot et VolumeSnapshotClass : sauvegarder, restaurer, cloner | 18 |
| 📖 | `topologie-et-volumes-locaux` | Topologie du stockage, volumes locaux, volumes éphémères génériques | 18 |
| 📖 | `bases-de-donnees` | Des bases de données sur Kubernetes : quorum, sauvegardes, bascule, ce qui est vraiment difficile | 20 |
| 📖 | `velero` | Sauvegarder des applications entières avec Velero (objets et volumes), stratégies de reprise | 20 |
| ❓ | `qcm-stockage-avance` | QCM · Stockage avancé (10 à 12 questions) | 8 |
| 🧪 | `lab-snapshots` | Lab : snapshot, restauration et clone d'un volume (pilote CSI hostpath) | 25 |
| 🧪 | `lab-velero` | Lab : sauvegarder un namespace et le restaurer après une catastrophe | 25 |

## 26 · Observabilité en production (`26-observabilite`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `mesurer-ce-qui-compte` | Métriques, logs, traces : ce qu'on mesure et pourquoi (RED, USE, SLI) | 18 |
| 📖 | `prometheus` | Prometheus dans Kubernetes : scrape, découverte des cibles, kube-state-metrics, cAdvisor | 22 |
| 📖 | `promql` | PromQL pour Kubernetes : `rate`, agrégations, histogrammes, requêtes utiles | 22 |
| 📖 | `alertes-et-slo` | Alertes et SLO : règles, Alertmanager, alertes sur le taux de consommation | 20 |
| 📖 | `logs-centralises` | Logs centralisés : agents (Fluent Bit, Vector), Loki, LogQL | 18 |
| 📖 | `traces-et-opentelemetry` | Traces distribuées et OpenTelemetry Collector | 18 |
| ❓ | `qcm-observabilite` | QCM · Observabilité (10 à 12 questions) | 8 |
| 🧪 | `lab-promql` | Lab : répondre à des questions de production avec PromQL | 25 |
| 🧪 | `lab-alertes` | Lab : écrire les alertes qui auraient réveillé l'astreinte | 25 |
| 🧪 | `lab-logs` | Lab : retrouver une erreur dans les logs de tout le cluster | 20 |

## 27 · Sécurité avancée (`27-securite-avancee`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `modele-de-menaces` | Le modèle de menaces d'un cluster : surfaces d'attaque, CIS Benchmark, kube-bench | 18 |
| 📖 | `durcir-le-control-plane` | Durcir l'apiserver et le kubelet (accès anonyme, modes d'autorisation, ports, autorisation du kubelet) | 20 |
| 📖 | `audit` | Les logs d'audit : politique, niveaux, reconstituer une attaque | 20 |
| 📖 | `chiffrement-au-repos` | Chiffrer les Secrets dans etcd : EncryptionConfiguration, rotation des clés, KMS v2 | 18 |
| 📖 | `seccomp-et-apparmor` | seccomp et AppArmor : restreindre les appels système et les accès | 20 |
| 📖 | `chaine-d-approvisionnement` | La chaîne d'approvisionnement : scanner (Trivy), signer (cosign), SBOM, vérifier à l'admission | 22 |
| 📖 | `securite-a-l-execution` | Détecter à l'exécution (Falco) et isoler davantage (gVisor, Kata) | 18 |
| ❓ | `qcm-securite-avancee` | QCM · Sécurité avancée (10 à 12 questions) | 8 |
| 🧪 | `lab-durcissement` | Lab : corriger un cluster qui échoue au CIS Benchmark | 25 |
| 🧪 | `lab-audit-et-chiffrement` | Lab : activer l'audit et le chiffrement des Secrets, puis enquêter | 30 |
| 🧪 | `lab-seccomp` | Lab : enfermer une appli dans un profil seccomp | 20 |
| 🧪 | `lab-images-signees` | Lab : n'accepter que des images signées | 25 |

## 28 · GitOps et livraison continue (`28-gitops`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `principes-gitops` | GitOps : principes, modèle pull contre push, dérive | 15 |
| 📖 | `argocd` | Argo CD : Applications, synchronisation, santé, dérive | 22 |
| 📖 | `argocd-a-l-echelle` | Argo CD à l'échelle : app of apps, ApplicationSet, vagues de synchronisation, hooks, environnements | 22 |
| 📖 | `flux` | Flux : la même idée, une autre architecture | 15 |
| 📖 | `livraison-progressive` | Livraison progressive avec Argo Rollouts : canary et analyse automatique | 20 |
| 📖 | `secrets-et-gitops` | Les secrets en GitOps : Sealed Secrets, External Secrets Operator, SOPS | 18 |
| ❓ | `qcm-gitops` | QCM · GitOps (10 à 12 questions) | 8 |
| 🧪 | `lab-argocd` | Lab : déployer depuis Git et corriger une dérive | 25 |
| 🧪 | `lab-rollouts` | Lab : un canary qui s'annule tout seul quand les erreurs montent | 25 |
| 🧪 | `lab-sealed-secrets` | Lab : mettre des secrets dans Git sans les exposer | 20 |

## 29 · Service mesh (`29-service-mesh`)

⚠️ Les labs supposent qu'Istio (mode ambient) tienne dans un cluster de lab. À prouver d'abord (mémoire, temps de démarrage).

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `pourquoi-un-mesh` | Pourquoi un service mesh, et quand s'en passer | 15 |
| 📖 | `istio-ambient` | Istio en mode ambient : ztunnel, waypoints, sans sidecar | 22 |
| 📖 | `mtls-et-autorisation` | mTLS automatique et AuthorizationPolicy | 20 |
| 📖 | `gestion-du-trafic` | Gérer le trafic : nouvelles tentatives, délais, coupe-circuit, canary par Gateway API | 20 |
| 📖 | `observer-le-mesh` | Observer le mesh : métriques, traces et graphe des services | 15 |
| ❓ | `qcm-service-mesh` | QCM · Service mesh (10 à 12 questions) | 8 |
| 🧪 ⚠️ | `lab-mtls` | Lab : chiffrer et autoriser le trafic entre services | 25 |
| 🧪 ⚠️ | `lab-resilience` | Lab : rendre une appli résistante à un service instable | 25 |

## 30 · Multi-tenance et plateforme (`30-plateforme`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `multi-tenance` | Multi-tenance : souple ou stricte, ce que les namespaces n'isolent pas | 18 |
| 📖 | `garde-fous-par-equipe` | Les garde-fous d'une équipe, automatisés : quotas, LimitRange, NetworkPolicy, Pod Security, RBAC | 20 |
| 📖 | `clusters-virtuels` | Des clusters virtuels avec vCluster | 18 |
| 📖 | `plateforme-interne` | Construire une plateforme interne : chemins balisés, Crossplane, Backstage | 18 |
| 📖 | `plusieurs-clusters` | Plusieurs clusters : pourquoi, comment les gérer, Cluster API | 18 |
| ❓ | `qcm-plateforme` | QCM · Plateforme (10 à 12 questions) | 8 |
| 🧪 | `lab-nouvelle-equipe` | Lab : accueillir une nouvelle équipe en une commande | 25 |
| 🧪 | `lab-vcluster` | Lab : un cluster virtuel pour chaque équipe | 25 |

## 31 · Haute disponibilité et reprise (`31-haute-dispo`)

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `etcd-en-profondeur` | etcd en profondeur : Raft, quorum, leader, performances disque, compaction, défragmentation | 22 |
| 📖 | `control-plane-ha` | Un control plane hautement disponible : etcd empilé ou externe, répartiteur de charge, kubeadm | 20 |
| 📖 | `perte-de-quorum` | Perdre le quorum : scénarios et reprise | 20 |
| 📖 | `fiabilite-des-applis` | Des applis qui survivent aux pannes : zones, anti-affinité, arrêt propre, chaos engineering | 18 |
| 📖 | `plan-de-reprise` | Le plan de reprise : RPO, RTO, sauvegardes, exercices | 15 |
| ❓ | `qcm-haute-dispo` | QCM · Haute disponibilité (10 à 12 questions) | 8 |
| 🧪 | `lab-etcd-quorum` | Lab : un etcd à trois membres, perdre un membre puis le quorum | 25 |
| 🧪 | `lab-etcd-maintenance` | Lab : un etcd plein (alarme NOSPACE, compaction, défragmentation) | 20 |
| 🧪 | `lab-chaos` | Lab : casser l'appli exprès et la rendre résistante | 25 |

## 32 · Projet expert (`32-projet-expert`)

Fil rouge : une plateforme complète, montée et opérée comme en production, avec tout ce que la partie 2 enseigne.

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `cahier-des-charges-expert` | Le projet : une plateforme pour trois équipes | 15 |
| 🧪 | `lab-expert-socle` | Lab 1 : le socle (GitOps, politiques d'admission, garde-fous par équipe) | 45 |
| 🧪 | `lab-expert-production` | Lab 2 : la production (observabilité, alertes, autoscaling, sauvegardes) | 45 |
| 🧪 | `lab-expert-incident` | Lab 3 : la nuit d'astreinte (pannes en cascade, enquête, post-mortem) | 45 |
| ❓ | `qcm-expert` | QCM expert · Toute la partie 2 (20 questions) | 20 |

---

## Règles de rédaction (rappel)

- Une leçon = **une idée, expliquée à fond** : 12 à 25 minutes de lecture. Kubernetes n'est pas facile : on prend le temps.
  - D'abord **le problème** (pourquoi ça existe), puis le concept pas à pas, avec une analogie si elle aide.
  - Des **exemples complets**, avec de vraies sorties de commandes, et au moins une section « Essaie » à faire dans un playground.
  - Les **erreurs fréquentes** (messages réels et leur sens), et un « À retenir » à la fin.
  - On ne suppose rien : chaque terme est expliqué à sa première apparition, avec un renvoi aux leçons précédentes.
- Chaque quiz : 10 à 12 questions, une `explanation` par question.
- Chaque lab : 3 à 7 questions qui montent en difficulté, au moins une tâche réelle dans le cluster.
  Indices et solutions partout, `solve` dès qu'une solution est interactive.
  Il doit passer `pnpm lab:test`.
- Le vocabulaire anglais reste anglais (Pod, Deployment), expliqué à sa première apparition.

### Partie 2 (avancé et expert)

- On écrit pour quelqu'un qui a fini la partie 1 : pas de rappel des bases au-delà d'une phrase et d'un lien.
- On va sous le capot : mécanismes internes, champs exacts, chiffres, compromis, pièges subtils, retours de production.
- Chaque leçon contient au moins une expérience qui montre le mécanisme en action (nœud, API brute, métriques).
- Les labs sont moins guidés : un problème à résoudre ou un système à concevoir, des indices progressifs, des checks qui vérifient le comportement.
- Versions : on vérifie la maturité d'une fonctionnalité (alpha, bêta, GA) en Kubernetes 1.36 et la version courante de chaque outil au moment d'écrire, jamais de mémoire.

## Décisions

1. **Ingress (chapitre 12) — décidé : nginx.** Le contrôleur communautaire *ingress-nginx* est
   arrêté depuis mars 2026 (plus de mises à jour ni de correctifs de sécurité). On utilise donc
   les projets nginx maintenus : **NGINX Ingress Controller** (F5) pour la ressource Ingress, et
   **NGINX Gateway Fabric** pour Gateway API. Installés par le lab qui en a besoin.
2. **Métriques (chapitre 14) — décidé : à la demande.** metrics-server n'est activé que dans les
   labs qui en ont besoin (`kubectl top`, HPA), via une option du lab.
3. **Distribution des clusters — décidé : kubeadm partout.** Les labs tournent sur de vrais
   clusters kubeadm (mis en place le 21/11/2026, cluster prêt en ~25 s) (nœuds en conteneurs, images de nœud du projet kind), comme en entreprise et à
   la CKA : le control plane est visible (Pods `kube-apiserver`, `etcd`, `kube-scheduler`… dans
   `kube-system`), avec ses manifestes statiques, ses certificats et `kubeadm upgrade`.
4. **Vidéos et schémas** : une vidéo **muette** par chapitre, là où le visuel aide le plus (le texte s'affiche à l'image, moins de 2 min 40), faite avec `packages/video`. Des schémas récapitulatifs (`pnpm schema:render`) seulement là où ils aident, dans une leçon ou en fin de chapitre. Pas de vidéo narrée.
   mise à jour progressive, réseau des Pods, RBAC), générées plus tard.
