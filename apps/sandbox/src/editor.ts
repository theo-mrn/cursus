import http from "node:http";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import WebSocket from "ws";
import { config } from "./config.ts";
import { HttpError } from "./errors.ts";
import { sessions } from "./sessions.ts";

/**
 * Accès à distance (EDITOR_PROXY=true) : le VS Code du poste passe par ce service, sous
 * /sessions/<id>/editor. En local, le navigateur ouvre directement le port publié sur 127.0.0.1.
 * Le jeton du lab est vérifié par VS Code lui-même, comme en accès direct.
 */
type SessionRequest = FastifyRequest<{ Params: { id: string } }>;

const HOP_BY_HOP = new Set(["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade"]);
const forwardable = (headers: http.IncomingHttpHeaders) => Object.fromEntries(Object.entries(headers).filter(([name]) => !HOP_BY_HOP.has(name)));

function editorPort(id: string) {
  const { editor } = sessions.get(id);
  if (!editor) throw new HttpError(404, "Éditeur indisponible.");
  return editor.port;
}

function proxyHttp(req: SessionRequest, reply: FastifyReply) {
  const port = editorPort(req.params.id);
  reply.hijack();
  const upstream = http.request({ host: "127.0.0.1", port, method: req.method, path: req.raw.url, headers: forwardable(req.headers) }, (res) => {
    reply.raw.writeHead(res.statusCode ?? 502, forwardable(res.headers));
    res.pipe(reply.raw);
    res.on("error", () => reply.raw.destroy());
  });
  upstream.on("error", (err) => {
    req.log.warn(`éditeur injoignable : ${err.message}`);
    if (reply.raw.headersSent) reply.raw.destroy();
    else reply.raw.writeHead(502, { "content-type": "text/plain; charset=utf-8" }).end("Éditeur injoignable.");
  });
  reply.raw.on("close", () => upstream.destroy());
  req.raw.pipe(upstream);
}

function proxyWebSocket(client: WebSocket, req: SessionRequest) {
  if (!config.allowedOrigins.includes(req.headers.origin ?? "")) return client.close(4403, "Origine non autorisée");
  let port;
  try {
    port = editorPort(req.params.id);
  } catch {
    return client.close(4404, "Éditeur indisponible");
  }
  const upstream = new WebSocket(`ws://127.0.0.1:${port}${req.raw.url}`, { headers: { cookie: req.headers.cookie ?? "" }, perMessageDeflate: false });
  // Rien n'est lu côté navigateur tant que VS Code n'a pas répondu.
  client.pause();
  upstream.on("open", () => client.resume());
  client.on("message", (data, binary) => upstream.readyState === WebSocket.OPEN && upstream.send(data, { binary }));
  upstream.on("message", (data, binary) => client.readyState === WebSocket.OPEN && client.send(data, { binary }));
  client.on("close", () => upstream.terminate());
  client.on("error", () => upstream.terminate());
  upstream.on("close", () => {
    client.resume();
    client.close(1000);
  });
  upstream.on("error", (err) => req.log.warn(`éditeur injoignable (WebSocket) : ${err.message}`));
}

export async function editorProxy(app: FastifyInstance) {
  // Corps transmis tel quel, sans interprétation.
  app.removeAllContentTypeParsers();
  app.addContentTypeParser("*", (_req, _body, done) => done(null));

  for (const url of ["/sessions/:id/editor", "/sessions/:id/editor/*"]) {
    // Pas de journal des requêtes : l'URL contient le jeton du lab.
    app.route<{ Params: { id: string } }>({ method: "GET", url, logLevel: "warn", handler: proxyHttp, wsHandler: proxyWebSocket });
    app.route<{ Params: { id: string } }>({ method: "POST", url, logLevel: "warn", handler: proxyHttp });
  }
}
