# Programme du cours Wazuh

**Plan validé le 29 décembre 2026, revu le 31 : le dashboard passe en tête (chapitres 2 à 4). Rédigés : chapitres 1 et 2.** Ce fichier n'est pas affiché sur le site.

De l'installation au niveau expert, sur **Wazuh 5.0.0** (sorti le 15 décembre 2026), figé pour tout le cours.
Le lecteur connaît Linux, Docker et les bases de Kubernetes ; il ne connaît pas Wazuh.

Légende : 📖 leçon · 🎬 vidéo muette · ❓ quiz · 🧪 lab

20 chapitres. Le détail des chapitres 2 à 4 sera ajusté après essai de chaque fonction sur la 5.0.0.

## Pourquoi la 5.0 change le plan

La plupart des tutoriels, y compris récents, décrivent la 4.x. Ils ne s'appliquent plus :

| Sujet | Wazuh 4.x | Wazuh 5.0 |
| --- | --- | --- |
| Décodage | `analysisd`, décodeurs XML | moteur de normalisation, décodeurs YAML, champs WCS |
| Détection | règles XML sur le manager | règles de style Sigma, jouées par des détecteurs **dans l'indexer** |
| Résultat | alerte, `alerts.json` | *finding*, index `wazuh-findings-v5-*` |
| Corrélation | règles `frequency` / `timeframe` | aucune : un *monitor* de l'indexer compte les findings |
| Envoi vers l'indexer | Filebeat | connecteur intégré au manager |
| Agents | port 1514, enrôlement 1515 | HTTPS sur 1517, jetons d'enrôlement |
| Mise à jour | sur place | nouvelle installation, puis migration |

Le chapitre 19 traite la 4.x comme un sujet de migration. Le reste du cours ne l'enseigne pas.

---

## 01 · Les fondamentaux (`01-fondamentaux`)

Du journal brut au finding : qui fait quoi, et où regarder quand rien ne sort.

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `pourquoi-un-siem` | Le problème : dix machines, des milliers de lignes, une intrusion (journaux, SIEM, XDR, EDR) | 15 |
| 📖 | `ce-que-wazuh-fait` | Ce que Wazuh fait, et ce qu'il ne fait pas (4.x contre 5.0, vocabulaire) | 15 |
| 🎬 | `architecture` | L'architecture : agent, manager, indexer, dashboard (vidéo, ports, flux) | 18 |
| 📖 | `agent-de-l-interieur` | L'agent vu de l'intérieur : ses démons, ses modules, ses files d'attente | 18 |
| 📖 | `manager-de-l-interieur` | Le manager vu de l'intérieur : remoted, analysisd, modulesd, API, cluster par défaut | 20 |
| 📖 | `indexer-de-l-interieur` | L'indexer : OpenSearch, data streams, index d'état, Content Manager | 20 |
| 📖 | `voyage-d-un-evenement` | Le voyage d'un événement : une ligne SSH suivie de `auth.log` jusqu'au finding | 25 |
| 📖 | `evenement-finding-alerte` | Événement, finding, état, alerte : quatre objets à ne pas confondre | 18 |
| 📖 | `lire-un-document-wcs` | Lire un document : le Wazuh Common Schema, champ par champ | 18 |
| 📖 | `interroger-l-indexer` | Premières requêtes dans l'indexer (`_search`, `term`, champs non indexés, agrégations) | 20 |
| ❓ | `qcm-fondamentaux` | QCM · Les fondamentaux | 8 |
| 🧪 | `lab-explorer-wazuh` | Lab : explorer une plateforme en marche (démons, ports, index, agent) | 20 |
| 🧪 | `lab-suivre-un-evenement` | Lab : suivre un événement et trouver à quelle étape un autre se perd | 25 |

## 02 · Enquêter dans le dashboard (`02-enqueter`)

Le poste de travail de l'analyste : partir d'une question, arriver à une réponse prouvée. Tout se fait à l'écran, sur de vraies attaques.

| | Étape | Titre | Durée |
| --- | --- | --- | --- |
| 📖 | `le-tour-du-dashboard` | Le tour : quelle page répond à quelle question, et la journée à rejouer (`rejouer-journee`) | 15 |
| 📖 | `discover-a-fond` | Discover : temps, histogramme, champs, colonnes, document et documents voisins | 20 |
| 📖 | `dql-sans-pieges` | DQL et ses pièges, avec le nombre réel de résultats | 20 |
| 📖 | `filtres-et-epingles` | Filtres, exclusions étroites et épingles | 14 |
| 📖 | `lire-un-pic` | Un pic : cinq questions, puis ce qui n'a pas fait de pic | 16 |
| 📖 | `recherches-enregistrees` | Les vues : ce qu'elles gardent, ce qu'elles oublient, export | 16 |
| 📖 | `threat-hunting-et-mitre` | Threat Hunting et MITRE ATT&CK : ce que veut dire zéro | 17 |
| 📖 | `suivre-une-piste` | Pivoter entre adresse, compte et machine ; chronologie | 18 |
| 📖 | `de-l-alerte-au-verdict` | Du finding au verdict, puis au cas | 17 |
| ❓ | `qcm-enqueter` | QCM · Enquêter dans le dashboard | 10 |
| 🧪 | `lab-trouver-l-attaquant` | Lab : retrouver l'intrusion parmi 840 findings, et ouvrir le cas | 35 |
| 🧪 | `lab-les-vues-de-l-equipe` | Lab : trois vues à créer, une à réparer, l'export | 35 |

## 03 · Construire ses tableaux de bord (`03-tableaux`)

📖 un tableau par question et par lecteur · index patterns et types de champs · agrégations : métriques et regroupements · choisir sa visualisation · tables, courbes, cartes, jauges · contrôles et filtres interactifs · du graphique au détail (drilldown) · tableau du SOC · tableau de conformité · tableau pour la direction · partager, exporter, planifier un rapport
❓ `qcm-tableaux` · 🧪 `lab-tableau-ssh` · 🧪 `lab-tableau-soc` · 🧪 `lab-tableau-qui-ment` (des chiffres faux à corriger)

## 04 · Tableaux de bord, niveau expert (`04-tableaux-expert`)

📖 Vega et Vega-Lite · champs calculés et formats · TSVB et séries temporelles · croiser findings, événements et états · objets enregistrés : JSON, références, API · tableaux de bord dans Git, déployés et testés · droits par équipe et lecture seule · un tableau rapide sur de gros volumes · annoter, comparer deux périodes
❓ `qcm-tableaux-expert` · 🧪 `lab-vega` · 🧪 `lab-dashboards-as-code` · 🧪 `lab-tableau-trop-lent`

## 05 · Déployer la plateforme (`05-deploiement`)

📖 choisir une architecture · dimensionner (CPU, tas Java, disque) · installation assistée, puis ce que l'assistant a fait · pas à pas · la PKI de Wazuh · résolution des identifiants · déployer avec Docker · déployer sur Kubernetes · durcir l'installation
❓ `qcm-deploiement` · 🧪 `lab-installer-a-la-main` · 🧪 `lab-certificats-casses`

## 06 · Les agents (`06-agents`)

📖 cycle de vie d'un agent · jetons d'enrôlement · identité et vérification des deux côtés · le canal HTTPS 1517 · groupes et configuration centralisée · variables de déploiement et parc (Ansible) · anti-altération · mise à jour à distance · agents 4.x sur un manager 5.0
❓ `qcm-agents` · 🧪 `lab-enroler-un-parc` · 🧪 `lab-agents-deconnectes`

## 07 · Collecter les journaux (`07-journaux`)

📖 logcollector · fichiers, jokers et dates · journald · formats JSON, multiligne, audit · syslog et équipements sans agent · sorties de commandes · auditd en profondeur · file d'attente, limites et pertes · mesurer un débit (EPS)
❓ `qcm-journaux` · 🧪 `lab-collecter` · 🧪 `lab-journaux-perdus`

## 08 · Les décodeurs (`08-decodeurs`)

📖 le moteur de normalisation · policy, spaces et promotion · intégrations et catégories · arbre de décodeurs et racine · expressions de parsing · `check`, `map`, `normalize` · fonctions d'aide · KVDB · filtres avant et après décodage · tester avec Log test
❓ `qcm-decodeurs` · 🧪 `lab-premier-decodeur` · 🧪 `lab-decodeur-maison` (application multiformat, sans modèle)

## 09 · Règles et détecteurs (`09-regles`)

📖 où tourne la détection · anatomie d'une règle · sélections et conditions · modificateurs, casse et pièges face à Sigma · niveaux, MITRE ATT&CK, conformité · détecteurs, planification et délai · règles `normalized-*` ou par produit · importer une règle Sigma · tester une règle comme du code
❓ `qcm-regles` · 🧪 `lab-premiere-regle` · 🧪 `lab-detecter-une-technique` · 🧪 `lab-regle-muette`

## 10 · Régler les faux positifs (`10-reglage`)

📖 mesurer le bruit · filtrer, exclure ou accepter : où agir · remplacer un détecteur standard · exceptions par KVDB · niveaux et priorités · mesurer une règle (précision, couverture) · suivre les mises à jour du contenu CTI · documenter une exception
❓ `qcm-reglage` · 🧪 `lab-trop-de-bruit` · 🧪 `lab-exception-trop-large`

## 11 · Intégrité des fichiers (`11-integrite`)

📖 principe de FIM et état local · planifié, temps réel, whodata · whodata par audit ou eBPF · choisir quoi surveiller · différences de contenu · exclusions et performances · registre Windows · FIM et indicateurs de compromission
❓ `qcm-integrite` · 🧪 `lab-fim` · 🧪 `lab-persistance`

## 12 · Configuration et inventaire (`12-configuration`)

📖 SCA et les benchmarks CIS · anatomie d'une politique · types de contrôles et conditions · écrire sa politique · distribuer des politiques · inventaire (Syscollector) · hygiène informatique · suivre une dérive · conformité (PCI DSS, NIS2, ISO 27001)
❓ `qcm-configuration` · 🧪 `lab-durcir-une-machine` · 🧪 `lab-politique-maison`

## 13 · Vulnérabilités et renseignement (`13-vulnerabilites`)

📖 du paquet à la CVE · le flux CTI et sa synchronisation · premier scan, états et findings · prioriser (CVSS 4.0, EPSS, exposition) · faux positifs et correctifs rétroportés · indicateurs de compromission et enrichissement GeoIP · rootcheck et détection de malwares · fonctionner hors ligne
❓ `qcm-vulnerabilites` · 🧪 `lab-corriger-des-cve` · 🧪 `lab-indicateurs`

## 14 · Alertes et corrélation (`14-alertes`)

📖 pourquoi la 5.0 n'a plus de règle de fréquence · monitors et déclencheurs · compter dans une fenêtre · agréger par source, utilisateur, machine · monitors composites · notifications · éviter la fatigue d'alerte · surveiller le silence (agent muet, source tarie)
❓ `qcm-alertes` · 🧪 `lab-force-brute` · 🧪 `lab-chaine-d-attaque`

## 15 · Réponse active (`15-reponse-active`)

📖 du finding à l'action · réponses fournies (`block-ip`, `disable-account`) · avec ou sans retour arrière · allowlist et risques d'auto-blocage · écrire un script · tester sans danger · isoler une machine · audit des actions
❓ `qcm-reponse-active` · 🧪 `lab-bloquer-une-ip` · 🧪 `lab-reponse-maison`

## 16 · Conteneurs et Kubernetes (`16-kubernetes`)

L'intégration `kubernetes` de la 5.0.0 a des décodeurs, mais aucune règle standard : on les écrit.

📖 que surveiller, à quel niveau · le module Docker · agent en DaemonSet ou sur le nœud · journaux des conteneurs · journal d'audit de l'API : politique et volume · décodeurs `kubernetes-audit` · écrire des règles Kubernetes (exec, RBAC, Secrets, Pods privilégiés) · Falco et autres sources · corréler Pod, nœud et utilisateur
❓ `qcm-kubernetes` · 🧪 `lab-docker` · 🧪 `lab-audit-kubernetes` · 🧪 `lab-intrusion-cluster`

## 17 · L'indexer en profondeur (`17-indexer`)

📖 mappings et templates · requêtes DSL avancées (le module PPL n'est pas livré avec l'indexer 5.0.0) · agrégations imbriquées et pipelines · rétention et ISM · shards, tas et performances · utilisateurs, rôles et SSO · instantanés et restauration
❓ `qcm-indexer` · 🧪 `lab-retention` · 🧪 `lab-disque-plein`

## 18 · API et automatisation (`18-api`)

📖 les deux API (manager, indexer) · jetons et RBAC · WQL · piloter les agents · l'API du Content Manager · détection en tant que code : Git, tests, promotion · intégrations sortantes · scripts robustes (limites, erreurs)
❓ `qcm-api` · 🧪 `lab-api` · 🧪 `lab-detection-as-code`

## 19 · Exploiter en production (`19-exploitation`)

📖 cluster de managers et répartiteur · cluster d'indexers · dimensionner par l'EPS mesuré · superviser Wazuh lui-même · sauvegarder : quoi et dans quel ordre · restaurer et le prouver · mises à jour · migrer de 4.x à 5.0 · rotation des certificats et mots de passe · méthode de dépannage
❓ `qcm-exploitation` · 🧪 `lab-sauvegarde-restauration` · 🧪 `lab-tout-est-casse`

## 20 · Investigation et projet expert (`20-investigation`)

📖 méthode d'enquête (hypothèses, chronologie, périmètre) · pivoter d'un finding au contexte · chasse aux menaces avec ATT&CK · gestion de cas · préserver les preuves · rapport et retour d'expérience
❓ `qcm-expert` (20 questions) · 🧪 `lab-enquete-web` · 🧪 `lab-projet-socle` · 🧪 `lab-projet-detection` · 🧪 `lab-projet-nuit-d-astreinte`

---

## Règles de rédaction

Celles du cours Kubernetes : 12 à 25 minutes par leçon, le problème d'abord, de vraies sorties, une section « Essaie »,
les erreurs fréquentes, « À retenir » ; 10 à 12 questions par quiz ; 2 ou 3 labs par chapitre. En plus :

- Toute commande et toute sortie viennent d'une exécution sur 5.0.0. Rien n'est repris d'un tutoriel 4.x.
- À partir du chapitre 2, les labs sont peu guidés et vérifient un comportement (un finding est sorti), pas un fichier.
- Adresses d'exemple prises dans les plages de documentation (`203.0.113.0/24`, `198.51.100.0/24`).

## Environnement des labs : ce qui a été mesuré

Images officielles 5.0.0 (arm64), dans le Docker de production (`deploy/k3s/docker`) plafonné à 4 Go et 1,8 CPU.
« Mémoire » = mémoire non récupérable (`anon`) ; le reste est du cache que le noyau peut reprendre.

| Montage | Mémoire | Démarrage | Remarque |
| --- | --- | --- | --- |
| Complet, contenu en ligne, tas 1 Go, 1 agent | 2,7 Go | conteneurs prêts en 50 s | 1,17 million d'IOC à charger : 1 à 1,8 CPU pendant plus de 4 min |
| **Allégé** : manager, indexer (tas 768 Mo), 1 agent, règles embarquées | 2,3 à 2,7 Go | utilisable en 2 min environ | indexer à 2 % de CPU au repos, 619 règles, 31 détecteurs |
| Allégé + flux CVE embarqué | 3,4 Go | plus de 8 min, non terminé | aucun arrêt par manque de mémoire ; à précharger dans une image |

Le dashboard ajoute 230 à 360 Mo. Vérifié de bout en bout en mode allégé : 6 échecs SSH, 6 findings.
Les détecteurs standard passent toutes les 2 minutes : une vérification de lab doit attendre au moins 150 s.

Le mode allégé utilise le fonctionnement hors ligne documenté (instantanés livrés dans l'image de l'indexer), sans les archives
IOC et CVE. Le contenu est donc figé : un lab donnera le même résultat dans six mois.

## Ce que la plateforme doit apprendre

- `packages/content` : un champ d'environnement dans `lab.yaml` (`kubeadm` par défaut, `wazuh`), et les machines qu'il ouvre.
- `apps/sandbox` : un démarrage propre à Wazuh, à côté de celui de kubeadm ; l'instantané de l'assistant adapté.
- Onglet « Dashboard » : fait, par un relais propre (`apps/sandbox/src/dashboard.ts`).
- `apps/web` : « Kubernetes 1.36 », prérequis, environnement et prompt de l'assistant sont écrits en dur ; à lire depuis `cours.yaml`.
- Rien à changer pour la navigation ni la progression : elles dépendent des identifiants `cours/chapitre/étape`.
