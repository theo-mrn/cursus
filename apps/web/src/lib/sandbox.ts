/** URL du service sandbox vue depuis le serveur Next.js (dans Docker : http://sandbox:4000). */
export const SANDBOX_URL = process.env.SANDBOX_URL ?? "http://localhost:4000";

/**
 * URL du service sandbox vue depuis le navigateur, figée au build. Vide : même origine que l'app
 * (déploiement derrière un reverse proxy qui envoie /sessions au service sandbox).
 */
export const PUBLIC_SANDBOX_URL = process.env.NEXT_PUBLIC_SANDBOX_URL ?? "http://localhost:4000";

export type StepState = "pending" | "running" | "done" | "error";

export type SandboxEditor = { token: string } & ({ port: number } | { path: string });

export interface SandboxSession {
  id: string;
  labId: string;
  status: "provisioning" | "ready" | "error";
  steps: { id: string; label: string; state: StepState }[];
  error?: string;
  results: boolean[];
  /** VS Code du poste : port publié sur 127.0.0.1, ou chemin du service sandbox (accès à distance). */
  editor?: SandboxEditor;
  /** Dashboard Wazuh : chemin du relais dans le service sandbox. */
  dashboard?: string;
  createdAt: string;
  expiresAt: string;
}

/** Format des identifiants de session générés par le service sandbox. */
export const SESSION_ID = /^[a-f0-9]{8}$/;

/** Service exposé en NodePort dans le cluster d'un lab. */
export interface ExposedService {
  namespace: string;
  name: string;
  port: number;
  nodePort: number;
}

/** Connexion au site expirée (accès en ligne) : l'appel est renvoyé vers la page de connexion. */
export class SignedOutError extends Error {}

/**
 * Le service sandbox ne redirige jamais ces appels : une redirection vient de la protection placée devant
 * le site. Suivie, elle échouerait comme une panne réseau ; on la reconnaît donc sans la suivre.
 */
export async function sandboxFetch(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(`${PUBLIC_SANDBOX_URL}${path}`, { ...init, redirect: "manual" });
  if (res.type === "opaqueredirect") throw new SignedOutError("Connexion expirée");
  return res;
}

/** Appel JSON au service sandbox depuis le navigateur ; lève une erreur lisible en cas d'échec. */
export async function sandboxApi<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await sandboxFetch(path, {
    ...init,
    headers: init?.body ? { "content-type": "application/json", ...init.headers } : init?.headers,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error ?? `Erreur ${res.status}`), { status: res.status });
  return data as T;
}

/** WebSocket du terminal : poste de travail, ou shell direct sur un nœud. */
export function terminalUrl(sessionId: string, node?: string) {
  const base = `${(PUBLIC_SANDBOX_URL || window.location.origin).replace(/^http/, "ws")}/sessions/${sessionId}/terminal`;
  return node ? `${base}?node=${encodeURIComponent(node)}` : base;
}

/** Dashboard Wazuh du lab ; `route` : page à ouvrir (« /app/data-explorer/discover »). */
export const dashboardUrl = (path: string, route = "/app/wz-home") => `${PUBLIC_SANDBOX_URL}${path}${route}`;

/** Page vue depuis le poste, via le proxy du navigateur intégré. */
export function browseUrl(sessionId: string, url: URL) {
  return `${PUBLIC_SANDBOX_URL}/sessions/${sessionId}/browse/${url.protocol.slice(0, -1)}/${url.host}${url.pathname}${url.search}`;
}

/** VS Code du poste, protégé par jeton. */
export function editorUrl(editor: SandboxEditor) {
  const base = "path" in editor ? `${PUBLIC_SANDBOX_URL}${editor.path}` : `http://${new URL(PUBLIC_SANDBOX_URL).hostname}:${editor.port}`;
  return `${base}/?tkn=${editor.token}&folder=/root`;
}
