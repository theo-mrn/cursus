import { execCapture } from "./docker.ts";
import { HttpError } from "./errors.ts";

/**
 * Onglet « Navigateur » : un navigateur qui tourne sur le poste de travail.
 * Les requêtes partent du poste (curl dans son conteneur) : il voit exactement ce
 * que voit le poste — les NodePorts des nœuds, un `kubectl port-forward` sur
 * localhost — et pas les adresses internes au cluster (ClusterIP, DNS *.svc).
 * Limites : pas de WebSocket, requêtes GET seulement.
 */
const LABEL = "[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?";
const HOST = new RegExp(`^${LABEL}(?:\\.${LABEL})*$`);
const SEPARATOR = "---CURSUS-BODY---";
const MAX_BODY = 5 * 1024 * 1024;

export interface BrowseTarget {
  scheme: "http" | "https";
  /** hôte[:port], tel que saisi */
  authority: string;
  host: string;
}

export function parseTarget(scheme: string, authority: string): BrowseTarget {
  if (scheme !== "http" && scheme !== "https") throw new HttpError(400, "Seuls http et https sont pris en charge.");
  const m = /^([^:]+)(?::(\d{1,5}))?$/.exec(authority);
  if (!m || !HOST.test(m[1])) throw new HttpError(400, `Adresse invalide : ${authority}`);
  if (m[2] !== undefined && (Number(m[2]) < 1 || Number(m[2]) > 65535)) throw new HttpError(400, "Port invalide.");
  return { scheme, authority: authority.toLowerCase(), host: m[1].toLowerCase() };
}

/** Échec réseau, avec la raison donnée par curl (résolution, connexion, délai). */
export class BrowseError extends Error {
  reason: "dns" | "refused" | "timeout" | "other";
  detail: string;
  constructor(reason: BrowseError["reason"], detail: string) {
    super(detail);
    this.reason = reason;
    this.detail = detail;
  }
}

export interface ProxiedResponse {
  status: number;
  contentType: string;
  location?: string;
  body: Buffer;
}

export async function fetchInCluster(containerId: string, url: string, method = "GET"): Promise<ProxiedResponse> {
  // -k : les certificats auto-signés (Ingress de test…) sont acceptés.
  const script = `h=$(mktemp) b=$(mktemp)
curl -sSk --max-time 10 --max-filesize ${MAX_BODY} -X "$2" -D "$h" -o "$b" -- "$1"; c=$?
if [ $c -ne 0 ]; then rm -f "$h" "$b"; exit $((100 + c)); fi
cat "$h"; printf '\\n${SEPARATOR}\\n'; base64 -w0 "$b"; rm -f "$h" "$b"`;
  const res = await execCapture(containerId, ["sh", "-c", script, "_", url, method], { timeoutMs: 15_000 });
  if (res.exitCode > 100) {
    const code = res.exitCode - 100;
    const reason = code === 6 ? "dns" : code === 7 ? "refused" : code === 28 ? "timeout" : "other";
    throw new BrowseError(reason, res.stderr.trim().replace(/^curl: \(\d+\)\s*/, ""));
  }
  if (res.exitCode !== 0) throw new BrowseError("other", res.stderr.trim() || "Requête impossible.");

  const [rawHeaders, rawBody = ""] = res.stdout.split(`\n${SEPARATOR}\n`);
  // Avec des redirections non suivies, il peut y avoir plusieurs blocs : on garde le dernier.
  const blocks = rawHeaders.trim().split(/\r?\n\r?\n/);
  const lines = blocks[blocks.length - 1].split(/\r?\n/);
  const status = Number(lines[0]?.split(" ")[1] ?? 502);
  const header = (name: string) => lines.find((l) => l.toLowerCase().startsWith(`${name}:`))?.slice(name.length + 1).trim();
  return {
    status,
    contentType: header("content-type") ?? "application/octet-stream",
    location: header("location"),
    body: Buffer.from(rawBody.trim(), "base64"),
  };
}

/** Chemin du proxy pour une URL http(s) : /sessions/<id>/browse/<scheme>/<hôte:port>/<chemin>. */
export function proxyPath(sessionId: string, url: URL) {
  return `/sessions/${sessionId}/browse/${url.protocol.slice(0, -1)}/${url.host}${url.pathname}${url.search}`;
}

/**
 * Pages HTML : les liens vers la racine (« /style.css ») ou vers la même adresse
 * passent par le proxy, et un petit script indique l'URL affichée à la barre d'adresse.
 */
export function rewriteHtml(html: string, sessionId: string, target: BrowseTarget) {
  const base = `/sessions/${sessionId}/browse/${target.scheme}/${target.authority}`;
  const sameOrigin = new RegExp(`^(?:${target.scheme}:)?//${target.authority.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=/|$)`, "i");
  const rewritten = html.replace(/\b(href|src|action)=(["'])([^"']*)\2/gi, (all, attr: string, q: string, value: string) => {
    if (sameOrigin.test(value)) return `${attr}=${q}${base}${value.replace(sameOrigin, "") || "/"}${q}`;
    if (value.startsWith("/") && !value.startsWith("//")) return `${attr}=${q}${base}${value}${q}`;
    return all;
  });
  const script = `<script>(function(){var m=location.pathname.match(/^\\/sessions\\/[^/]+\\/browse\\/(https?)\\/([^/]+)(\\/.*)?$/);if(m)parent.postMessage({cursusBrowser:m[1]+"://"+m[2]+(m[3]||"/")+location.search},"*")})()</script>`;
  return /<head[^>]*>/i.test(rewritten) ? rewritten.replace(/<head[^>]*>/i, (h) => h + script) : script + rewritten;
}

/**
 * L'adresse saisie désigne-t-elle un Service exposé en NodePort (par sa ClusterIP
 * ou son nom DNS) ? Si oui, on propose l'adresse qui marche depuis le poste.
 */
export function matchService(target: BrowseTarget, port: number, services: ExposedService[]) {
  const [name, namespace = "default"] = target.host.replace(/\.svc(\.cluster\.local)?$/, "").split(".");
  return services.find(
    (s) => s.port === port && (s.clusterIP === target.host || (s.name === name && s.namespace === namespace && !/^\d/.test(target.host))),
  );
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Page d'erreur du navigateur, avec une explication adaptée à l'adresse saisie. */
export function errorPage(url: string, target: BrowseTarget, error: BrowseError, node: string, suggestion?: { service: string; url: string; href: string }) {
  const internal = /\.svc(\.cluster\.local)?$|\.cluster\.local$/.test(target.host) || /^10\.4[23]\./.test(target.host);
  const local = target.host === "localhost" || target.host === "127.0.0.1";
  const title = { dns: "Adresse introuvable", refused: "Connexion refusée", timeout: "Délai dépassé", other: "Page inaccessible" }[error.reason];
  const tips: string[] = [];
  if (suggestion) {
    tips.push(
      `C'est l'adresse <b>interne</b> du Service « ${esc(suggestion.service)} » : elle ne répond qu'aux Pods. Depuis le poste, passe par son NodePort :`,
      `<a class="go" href="${esc(suggestion.href)}">${esc(suggestion.url)} →</a>`,
    );
  } else if (internal) {
    tips.push(
      "Cette adresse n'existe qu'<b>à l'intérieur du cluster</b> (ClusterIP, nom DNS <code>*.svc.cluster.local</code>) : elle répond aux Pods, pas au poste. C'est pareil avec un vrai cluster depuis ton ordinateur.",
      `Pour l'ouvrir ici : expose le Service en <b>NodePort</b> puis va sur <code>http://${node}:&lt;NodePort&gt;</code>, ou lance <code>kubectl port-forward svc/&lt;nom&gt; 8080:80</code> dans le terminal et ouvre <code>http://localhost:8080</code>.`,
    );
  } else if (local) {
    tips.push(
      "<code>localhost</code>, c'est le poste lui-même. Rien n'y écoute sur ce port pour l'instant.",
      "Lance par exemple <code>kubectl port-forward svc/&lt;nom&gt; 8080:80</code> dans le terminal (et laisse-le tourner), puis recharge.",
    );
  } else if (error.reason === "dns") {
    tips.push(`Le poste ne connaît pas ce nom. Utilise le nom d'un nœud (par exemple <code>${node}</code>) ou son IP (<code>kubectl get nodes -o wide</code>).`);
  } else {
    tips.push(
      "Rien n'écoute à cette adresse. Vérifie le port du Service : <code>kubectl get svc</code> (colonne PORT(S), le NodePort est après les deux-points, entre 30000 et 32767).",
      "Vérifie aussi que le Pod derrière le Service tourne : <code>kubectl get pods</code>, <code>kubectl get endpoints</code>.",
    );
  }
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0c0f;color:#e8eaed;font:15px/1.6 ui-sans-serif,system-ui,sans-serif}
main{max-width:560px;padding:32px}h1{font-size:20px;margin:0 0 4px}p{color:#9097a3;margin:10px 0}
code{font:13px ui-monospace,monospace;background:#181c22;border:1px solid #232830;border-radius:4px;padding:1px 5px;color:#e8eaed}
.url{font:13px ui-monospace,monospace;color:#ff6b6b;word-break:break-all}
.go{display:inline-block;font:14px ui-monospace,monospace;color:#0a0c0f;background:#ffb224;border-radius:6px;padding:8px 14px;text-decoration:none;font-weight:600}.detail{font:12px ui-monospace,monospace;color:#5a6270}b{color:#e8eaed}
</style></head><body><main><h1>${esc(title)}</h1><p class="url">${esc(url)}</p>${tips.map((t) => `<p>${t}</p>`).join("")}<p class="detail">${esc(error.detail)}</p></main></body></html>`;
}

export interface ExposedService {
  namespace: string;
  name: string;
  clusterIP?: string;
  port: number;
  nodePort: number;
}

/** Services de type NodePort ou LoadBalancer, pour les proposer en un clic. */
export async function listNodePorts(containerId: string): Promise<ExposedService[]> {
  const json = await execCapture(containerId, ["kubectl", "get", "svc", "-A", "-o", "json"]);
  try {
    const data = JSON.parse(json.stdout) as {
      items: { metadata: { namespace: string; name: string }; spec: { clusterIP?: string; ports?: { port: number; nodePort?: number }[] } }[];
    };
    return data.items.flatMap((s) =>
      (s.spec.ports ?? [])
        .filter((p) => p.nodePort)
        .map((p) => ({ namespace: s.metadata.namespace, name: s.metadata.name, clusterIP: s.spec.clusterIP, port: p.port, nodePort: p.nodePort! })),
    );
  } catch {
    return [];
  }
}
