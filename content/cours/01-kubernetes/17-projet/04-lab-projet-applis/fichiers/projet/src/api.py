"""API du livre d'or : HTTP sur le port 8080, données dans Redis.

Bibliothèque standard de Python seulement : le protocole de Redis (RESP) est assez
simple pour être parlé directement sur un socket.

Routes :
  GET  /api/sante      vivant ? (ne touche pas à la base)        liveness probe
  GET  /api/pret       la base répond-elle ? (PING)              readiness probe
  GET  /api/infos      titre, version et Pod qui répond
  GET  /api/visites    compteur de visites (+1 à chaque appel)
  GET  /api/messages   les derniers messages du livre d'or
  POST /api/messages   ajoute un message (le corps de la requête, en texte)
"""
import json
import os
import signal
import socket
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB_HOST = os.environ.get("DB_HOST", "db")
DB_PORT = int(os.environ.get("DB_PORT", "6379"))
DB_PASSWORD = os.environ.get("DB_PASSWORD", "")
TITRE = os.environ.get("TITRE", "Livre d'or")
VERSION = os.environ.get("VERSION", "1")
PORT = int(os.environ.get("LISTEN_PORT", "8080"))
POD = socket.gethostname()


def redis(*cmd):
    """Envoie une commande à Redis et renvoie sa réponse (une connexion par appel)."""
    with socket.create_connection((DB_HOST, DB_PORT), timeout=2) as conn:
        reader = conn.makefile("rb")

        def send(*args):
            out = b"*%d\r\n" % len(args)
            for arg in args:
                data = str(arg).encode()
                out += b"$%d\r\n%s\r\n" % (len(data), data)
            conn.sendall(out)

        def read():
            line = reader.readline()
            if not line:
                raise ConnectionError("Redis a fermé la connexion")
            kind, rest = line[:1], line[1:-2].decode()
            if kind == b"+":
                return rest
            if kind == b"-":
                raise RuntimeError(rest)
            if kind == b":":
                return int(rest)
            if kind == b"$":
                size = int(rest)
                return None if size < 0 else reader.read(size + 2)[:-2].decode()
            if kind == b"*":
                return [read() for _ in range(int(rest))]
            raise RuntimeError("réponse inattendue de Redis")

        if DB_PASSWORD:
            send("AUTH", DB_PASSWORD)
            read()
        send(*cmd)
        return read()


class Handler(BaseHTTPRequestHandler):
    server_version = "livredor-api"

    def reply(self, status, body):
        data = (json.dumps(body, ensure_ascii=False) + "\n").encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def base_error(self, err):
        self.reply(503, {"erreur": f"base injoignable : {err}", "pod": POD})

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/sante":
            return self.reply(200, {"etat": "ok"})
        if path == "/api/infos":
            return self.reply(200, {"titre": TITRE, "version": VERSION, "pod": POD})
        try:
            if path == "/api/pret":
                redis("PING")
                return self.reply(200, {"etat": "pret"})
            if path == "/api/visites":
                return self.reply(200, {"visites": redis("INCR", "visites"), "pod": POD})
            if path == "/api/messages":
                return self.reply(200, {"messages": redis("LRANGE", "messages", 0, 19)})
        except Exception as err:  # base absente, mauvais mot de passe…
            return self.base_error(err)
        self.reply(404, {"erreur": f"route inconnue : {path}"})

    def do_POST(self):
        if self.path.split("?")[0] != "/api/messages":
            return self.reply(404, {"erreur": "route inconnue"})
        size = min(int(self.headers.get("Content-Length") or 0), 2000)
        text = self.rfile.read(size).decode(errors="replace").strip()[:280]
        if not text:
            return self.reply(400, {"erreur": "message vide"})
        try:
            redis("LPUSH", "messages", text)
            redis("LTRIM", "messages", 0, 99)
        except Exception as err:
            return self.base_error(err)
        self.reply(201, {"ajoute": text, "pod": POD})

    def log_message(self, fmt, *args):
        # Les probes reviennent toutes les quelques secondes : on ne les journalise pas.
        if "/api/sante" not in self.path and "/api/pret" not in self.path:
            print(f"{self.address_string()} {fmt % args}", flush=True)


if __name__ == "__main__":
    # Dans un conteneur, le programme est le processus 1 : sans ce gestionnaire, il ignore le SIGTERM
    # envoyé à l'arrêt du Pod, et Kubernetes attend 30 s avant de le tuer.
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
    print(f"API du livre d'or v{VERSION} sur le port {PORT}, base {DB_HOST}:{DB_PORT}", flush=True)
    ThreadingHTTPServer(("", PORT), Handler).serve_forever()
