import http from "node:http";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { config } from "./config.ts";
import { docker, runScript } from "./docker.ts";
import { HttpError } from "./errors.ts";
import { sessions } from "./sessions.ts";

/**
 * Onglet « Dashboard » des labs Wazuh : le vrai dashboard, relayé sous /sessions/<id>/dashboard
 * (son `server.basePath`). Le relais ajoute les identifiants du lab à chaque requête : pas de page de
 * connexion. L'accès est protégé comme le reste du service, par l'identifiant de session et ce qui le précède.
 */
export interface DashboardAccess {
  port: number;
  /** En-tête Authorization de l'administrateur du lab. */
  authorization: string;
}

export const dashboardPath = (sessionId: string) => `/sessions/${sessionId}/dashboard`;

/** Port publié du dashboard, et mot de passe lu sur le poste (~/.netrc) : rien d'autre à retenir si le service redémarre. */
export async function dashboardOf(containerId: string, workspaceId: string): Promise<DashboardAccess | undefined> {
  const info = await docker.getContainer(containerId).inspect();
  const port = Number(info.NetworkSettings.Ports?.["5601/tcp"]?.[0]?.HostPort);
  const { stdout } = await runScript(workspaceId, `awk '$2 == "indexer" { print $4 ":" $6 }' /root/.netrc`);
  return port && stdout.trim() ? { port, authorization: `Basic ${Buffer.from(stdout.trim()).toString("base64")}` } : undefined;
}

const HOP_BY_HOP = ["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade"];
const without = (headers: http.IncomingHttpHeaders, names: string[]) => Object.fromEntries(Object.entries(headers).filter(([name]) => !names.includes(name)));

const originOf = (url = "") => (URL.canParse(url) ? new URL(url).origin : "");

function proxy(req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
  const session = sessions.get(req.params.id);
  if (!session.dashboard) throw new HttpError(404, "Dashboard indisponible.");
  // Une recherche ou un enregistrement dans le dashboard est une activité, comme une frappe au terminal.
  if (req.method !== "GET") sessions.touch(session);
  const { port, authorization } = session.dashboard;
  const headers: http.OutgoingHttpHeaders = { ...without(req.headers, HOP_BY_HOP), authorization };
  // Le dashboard refuse les chargements venus d'un autre site. En local, Cursus (:3000) et ce service (:4000)
  // n'ont pas la même origine : seule la page affichée par Cursus passe, le reste garde la protection.
  if (req.method === "GET" && req.headers["sec-fetch-site"] === "same-site" && config.allowedOrigins.includes(originOf(req.headers.referer))) {
    headers["sec-fetch-site"] = "same-origin";
  }

  reply.hijack();
  const upstream = http.request(
    { host: "127.0.0.1", port, method: req.method, path: req.raw.url, headers },
    (res) => {
      // Affiché dans une iframe de Cursus, et seulement là.
      const headers = without(res.headers, [...HOP_BY_HOP, "x-frame-options"]);
      const csp = [res.headers["content-security-policy"] ?? []].flat().join("; ").replace(/;?\s*frame-ancestors[^;]*/g, "");
      headers["content-security-policy"] = [csp, `frame-ancestors 'self' ${config.allowedOrigins.join(" ")}`].filter(Boolean).join("; ");
      reply.raw.writeHead(res.statusCode ?? 502, headers);
      res.pipe(reply.raw);
      res.on("error", () => reply.raw.destroy());
    },
  );
  upstream.on("error", (err) => {
    req.log.warn(`dashboard injoignable : ${err.message}`);
    if (reply.raw.headersSent) reply.raw.destroy();
    else reply.raw.writeHead(502, { "content-type": "text/plain; charset=utf-8" }).end("Dashboard injoignable.");
  });
  reply.raw.on("close", () => upstream.destroy());
  req.raw.pipe(upstream);
}

export async function dashboardProxy(app: FastifyInstance) {
  // Corps transmis tel quel, sans interprétation.
  app.removeAllContentTypeParsers();
  app.addContentTypeParser("*", (_req, _body, done) => done(null));
  for (const url of ["/sessions/:id/dashboard", "/sessions/:id/dashboard/*"]) {
    app.route<{ Params: { id: string } }>({ method: ["GET", "HEAD", "POST", "PUT", "DELETE"], url, logLevel: "warn", handler: proxy });
  }
}
