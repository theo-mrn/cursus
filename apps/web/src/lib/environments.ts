import type { LabEnvironment } from "@cursus/content";

/**
 * Tout ce que l'interface dit d'un environnement de lab. Le service des labs, lui, sait le démarrer
 * (apps/sandbox/src/sessions.ts). Importable côté navigateur.
 */
export interface EnvironmentInfo {
  /** Logiciel et version, en court */
  label: string;
  /** Version affichée sur la carte d'un playground */
  version: string;
  /** « ton cluster », « un cluster »… dans les phrases de l'interface */
  yours: string;
  noun: string;
  /** Une machine de l'environnement, au singulier et au pluriel */
  machine: [string, string];
  /** Sous-titre de l'écran de démarrage */
  startup: string;
  /** Info-bulle du shell principal */
  workspaceHint: string;
  tools: string;
  /** L'onglet « Navigateur » atteint les applis exposées par les nœuds (NodePort) */
  browser: boolean;
}

export const ENVIRONMENTS: Record<LabEnvironment, EnvironmentInfo> = {
  kubernetes: {
    label: "Kubernetes 1.36",
    version: "v1.36 (kubeadm)",
    yours: "ton cluster",
    noun: "cluster",
    machine: ["nœud", "nœuds"],
    startup: "Un vrai cluster Kubernetes, prêt en une vingtaine de secondes.",
    workspaceHint: "Poste de travail : kubectl déjà configuré",
    tools: "kubectl, vim, bash",
    browser: true,
  },
  wazuh: {
    label: "Wazuh 5.0.0",
    version: "5.0.0",
    yours: "ton Wazuh",
    noun: "Wazuh",
    machine: ["machine", "machines"],
    startup: "Un vrai Wazuh : indexer, manager et une machine surveillée. Compte environ trois minutes.",
    workspaceHint: "Poste de travail : curl déjà configuré pour l'indexer et l'API",
    tools: "curl, jq, ssh, vim, bash",
    browser: false,
  },
};

/** « 1 nœud », « 3 machines »… */
export const machineCount = (environment: LabEnvironment, count: number) => `${count} ${ENVIRONMENTS[environment].machine[count > 1 ? 1 : 0]}`;
