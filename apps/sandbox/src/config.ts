import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
/** Image construite par le service à partir d'un dossier de images/. */
export interface BuiltImage {
  name: string;
  dir: string;
  /** Tout le dossier sert de contexte de construction. */
  files: string[];
}

/** Tag dérivé du contenu : modifier bashrc, les réglages VS Code… reconstruit l'image automatiquement. */
function builtImage(repository: string, folder: string, override?: string): BuiltImage {
  const dir = path.join(root, "images", folder);
  const files = fs.readdirSync(dir).filter((f) => fs.statSync(path.join(dir, f)).isFile()).sort();
  const hash = createHash("sha256");
  for (const f of files) hash.update(f).update(fs.readFileSync(path.join(dir, f)));
  return { name: override ?? `${repository}:${hash.digest("hex").slice(0, 10)}`, dir, files };
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  /** 127.0.0.1 par défaut : ce service pilote Docker, il ne doit pas être exposé. */
  host: process.env.HOST ?? "127.0.0.1",
  /** Origine autorisée (l'app web) pour CORS et WebSocket. */
  allowedOrigins: (process.env.ALLOWED_ORIGINS ?? "http://localhost:3000,http://127.0.0.1:3000").split(",").map((s) => s.trim()),
  /** Accès à distance : l'éditeur passe par ce service (editor.ts) au lieu d'un port de la machine. */
  editorProxy: process.env.EDITOR_PROXY === "true",
  contentDir: process.env.CONTENT_DIR ?? path.resolve(root, "..", "..", "content"),
  /** Image des nœuds : cluster kubeadm (image de nœud du projet kind, Kubernetes v1.36). */
  nodeImage: process.env.NODE_IMAGE ?? "kindest/node:v1.36.4",
  /** Poste de travail (terminal + VS Code), commun à tous les environnements. */
  workspace: builtImage("cursus/workspace", "workspace", process.env.WORKSPACE_IMAGE),
  /** Labs Wazuh : images officielles, adaptées (voir chaque Dockerfile) : pas de base de CVE, une machine surveillée avec SSH. */
  wazuh: {
    manager: builtImage("cursus/wazuh-manager", "wazuh-manager", process.env.WAZUH_MANAGER_IMAGE),
    indexer: builtImage("cursus/wazuh-indexer", "wazuh-indexer", process.env.WAZUH_INDEXER_IMAGE),
    agent: builtImage("cursus/wazuh-agent", "wazuh-agent", process.env.WAZUH_AGENT_IMAGE),
    /** Officielle, sans adaptation. */
    dashboard: process.env.WAZUH_DASHBOARD_IMAGE ?? "wazuh/wazuh-dashboard:5.0.0",
    /** Mémoire Java de l'indexer : assez pour les règles de détection, sous le plafond de mémoire des labs. */
    indexerHeap: process.env.WAZUH_INDEXER_HEAP ?? "768m",
  },
  /** Un lab inactif (ni frappe au terminal ni vérification) est détruit après ce délai. */
  idleTimeoutMs: Number(process.env.IDLE_TIMEOUT_MIN ?? 30) * 60_000,
  /**
   * Bail de présence : la page du lab envoie un signe de vie toutes les 20 s. Sans signe de vie
   * pendant ce délai (onglet fermé, navigateur planté, réseau coupé, ordinateur en veille), le lab est détruit.
   * Plus long qu'une minute : un onglet en arrière-plan ne réveille ses minuteries qu'une fois par minute.
   */
  leaseMs: Number(process.env.LEASE_SEC ?? 150) * 1000,
  /** Après un « je pars » de la page, délai avant destruction (laisse le temps à un rechargement de reprendre le lab). */
  releaseGraceMs: Number(process.env.RELEASE_GRACE_SEC ?? 15) * 1000,
  /** Durée de vie maximale d'un lab, même actif. */
  maxLifetimeMs: Number(process.env.MAX_LIFETIME_MIN ?? 180) * 60_000,
  /** Nombre maximal de labs simultanés (un cluster consomme ~0,6 à 1 Go de RAM, un lab Wazuh ~2,5 Go). */
  maxSessions: Number(process.env.MAX_SESSIONS ?? 1),
  /** Prépare les images de tous les labs dès le démarrage du service, plutôt qu'au premier lab ouvert. */
  prepareImages: process.env.PREPARE_IMAGES === "true",
  /** Garde un Wazuh démarré d'avance (~2,3 Go de mémoire en permanence) : un lab Wazuh s'ouvre alors en quelques secondes. */
  reserve: process.env.WAZUH_RESERVE === "true",
  /** Au-delà, la réserve est refaite : ses index et journaux ne grossissent pas sans fin. */
  reserveMaxAgeMs: Number(process.env.WAZUH_RESERVE_MAX_AGE_H ?? 12) * 3_600_000,
  /** Étiquette posée sur toutes les ressources Docker créées, pour pouvoir les retrouver. */
  label: "cursus.sandbox",
  /** Projet Compose sous lequel Docker Desktop regroupe les conteneurs des labs. */
  labsProject: "cursus-labs",
};
