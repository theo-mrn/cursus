# Cursus sur k3s

| Élément | Où | Remarque |
| --- | --- | --- |
| Site (`cursus-web`) et base (`cursus-db`, CNPG) | `worker`, namespace `cursus` | Pods non privilégiés |
| Labs (`cursus-sandbox` + Docker) | `sgp1`, namespace `cursus-labs` | conteneur Docker **privilégié**, plafonné à 7 Go et 4,5 CPU ; un Wazuh y tourne en réserve (~2,8 Go) |
| Accès privé | `https://cursus.cluster.theomorin.com` | NetBird + SSO (groupe `admins`), certificat wildcard existant |
| Accès public | `https://cursus.theomorin.com` | tunnel Cloudflare + Cloudflare Access (code par e-mail) |

## Avant de déployer

**Risque à accepter** : le terminal d'un lab permet de devenir root sur `sgp1`. Ce nœud est choisi parce
qu'il n'héberge aucune autre appli, mais root y donne aussi accès aux identifiants du nœud dans le cluster.
Les NetworkPolicies ne protègent pas contre un conteneur privilégié. Ne donne l'accès qu'à toi-même, et ne
place rien de sensible sur `sgp1`.

`sgp1` est à Singapour : compter environ 0,3 s d'aller-retour depuis l'Europe, sensible dans le terminal.

Au démarrage, le conteneur Docker relève deux réglages inotify de `sgp1` (jamais à la baisse, remis
à leur valeur d'origine au redémarrage du nœud).

## Déployer

Toutes les commandes partent de la racine du dépôt.

1. Construire et publier les quatre images. GitHub Actions s'en charge (`.github/workflows/ci.yml`) :
   chaque push sur `main` publie `:main` et `:sha-<commit>`, et un tag git publie le même tag d'image :

   ```bash
   git tag v1 && git push origin v1
   ```

   Reporter ce tag dans `kustomization.yaml`. Sans GitHub, `deploy/k3s/build-images.sh v1 --push` fait
   la même chose depuis un poste, plus lentement sur un Mac Apple Silicon (amd64 émulé).

2. Créer les namespaces :

   ```bash
   kubectl --context theomorin apply -f deploy/k3s/namespaces.yaml
   ```

3. Si les images ghcr.io sont privées, créer le secret `ghcr` (type `docker-registry`, droit
   `read:packages`) dans `cursus` **et** `cursus-labs`. Sinon, rien à faire.

4. Facultatif, pour l'assistant : créer le secret `cursus-assistant` (clé `api-key`) dans `cursus`,
   par exemple avec `kubeseal` comme pour les autres applis.

5. Créer `deploy/k3s-local/kustomization.yaml` (ignoré par git), qui interdit aux labs de joindre les
   IP publiques des nœuds. Un bloc `op` par nœud :

   ```yaml
   apiVersion: kustomize.config.k8s.io/v1beta1
   kind: Kustomization
   resources:
     - ../k3s
   patches:
     - target:
         kind: NetworkPolicy
         name: cursus-sandbox
       patch: |-
         - op: add
           path: /spec/egress/1/to/0/ipBlock/except/-
           value: 203.0.113.10/32
   ```

6. Relire puis appliquer, toujours par `k3s-local` :

   ```bash
   kubectl --context theomorin diff -k deploy/k3s-local
   ```

   ```bash
   kubectl --context theomorin apply -k deploy/k3s-local
   ```

7. Vérifier que `cursus.cluster.theomorin.com` se résout via NetBird, comme `argocd.cluster.theomorin.com`.

8. Facultatif, pour l'accès sans NetBird, **dans cet ordre** :
   1. dans Cloudflare Access, créer l'application `cursus.theomorin.com`, avec une règle limitée à ton adresse ;
   2. dans la config de `cloudflared` (dépôt GitOps), ajouter l'hôte avec `access.required: true`, le nom
      d'équipe et l'`audTag` de l'application ;
   3. créer le CNAME vers le tunnel, en dernier : l'adresse n'est ainsi jamais ouverte sans protection.

   La route est dans `ingress-public.yaml`. Sans accès public, la retirer de `kustomization.yaml`.

Le tout premier lab télécharge et construit ses images : compter quelques minutes. Il en va de même
quand le Pod des labs est recréé (mise à jour, `kured` qui vide le nœud), car le stockage est éphémère.

## À savoir

- **Accès public** : il ne passe pas par le SSO. Il est contrôlé deux fois, par Cloudflare Access puis par
  `cloudflared`, qui refuse toute requête sans jeton valide. Ne jamais retirer `access.required`.
- **Sauvegardes** : aucune pour `cursus-db`. À ajouter avec le plugin barman-cloud, comme `whoiam-db`.
- **Migrations** : `drizzle-kit push` tourne au démarrage du site, sans `--force`. Une migration qui
  perdrait des données bloque le nouveau Pod.
- **Nœuds** : si les nœuds du cluster changent, mettre à jour leurs IP dans `deploy/k3s-local`.
- **Onglet « Navigateur » des labs** : côté privé, seule route sans SSO (l'iframe isolée n'envoie pas de
  cookie). Elle reste réservée à NetBird, en lecture seule, et demande l'identifiant de session. Par
  l'adresse publique, l'onglet n'a pas été vérifié et risque d'être bloqué par Cloudflare Access.

## Retirer

```bash
kubectl --context theomorin delete -k deploy/k3s-local
```

Le volume de la base est conservé (`local-path-retain`).
