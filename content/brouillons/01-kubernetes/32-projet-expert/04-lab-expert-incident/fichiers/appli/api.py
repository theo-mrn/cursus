# api de paiement (simplifiée) : son état vit dans le registre, un etcd joint par son API JSON (port 2379).
#   GET /       : le nombre de paiements enregistrés (lecture dans le registre)
#   POST /payer : enregistre un paiement (écriture)
#   GET /pret   : sonde de disponibilité. L'api n'est prête que si elle peut ÉCRIRE dans le registre.
# Chaque minute, chaque Pod réécrit l'instantané de ses sessions (64 Kio) : sans compaction, le registre grossit.
import base64, json, os, socket, threading, time, urllib.error, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

REGISTRE = os.environ.get("REGISTRE", "http://registre:2379")
POD = socket.gethostname()
derniere_erreur = None

def b64(s):
    return base64.b64encode(s.encode() if isinstance(s, str) else s).decode()

def appel(chemin, corps):
    req = urllib.request.Request(REGISTRE + chemin, data=json.dumps(corps).encode(),
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=3) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        # etcd répond par une erreur gRPC traduite en JSON : {"error": …, "code": …, "message": …}
        corps = json.loads(e.read() or b"{}")
        raise RuntimeError(corps.get("message") or corps.get("error") or str(e)) from None

def ecrire(cle, valeur):
    appel("/v3/kv/put", {"key": b64(cle), "value": b64(valeur)})

def lire(cle):
    kvs = appel("/v3/kv/range", {"key": b64(cle)}).get("kvs", [])
    return base64.b64decode(kvs[0]["value"]).decode() if kvs else None

def noter(erreur):
    global derniere_erreur
    if erreur != derniere_erreur:
        print(time.strftime("%H:%M:%S"), "registre :", erreur if erreur else "de nouveau joignable en écriture", flush=True)
        derniere_erreur = erreur

def instantanes():
    while True:
        try:
            ecrire(f"/paiement/sessions/{POD}", os.urandom(49152))
        except Exception as e:
            noter(f"instantané des sessions impossible : {e}")
        time.sleep(60)

class Api(BaseHTTPRequestHandler):
    def repondre(self, code, texte):
        self.send_response(code)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.end_headers()
        self.wfile.write((texte + "\n").encode())

    def do_GET(self):
        try:
            if self.path == "/pret":
                ecrire(f"/paiement/battement/{POD}", time.strftime("%H:%M:%S"))
                noter(None)
                return self.repondre(200, "prêt")
            self.repondre(200, f"paiement ok : {lire('/paiement/compteur') or 0} paiements")
        except Exception as e:
            noter(f"{type(e).__name__}: {e}")
            self.repondre(503, f"registre indisponible : {e}")

    def do_POST(self):
        try:
            n = int(lire("/paiement/compteur") or 0) + 1
            ecrire("/paiement/compteur", str(n))
            self.repondre(200, f"paiement {n} enregistré")
        except Exception as e:
            noter(f"{type(e).__name__}: {e}")
            self.repondre(503, f"registre indisponible : {e}")

    def log_message(self, *args):
        pass

threading.Thread(target=instantanes, daemon=True).start()
print(f"api {POD} écoute sur :8080, registre {REGISTRE}", flush=True)
ThreadingHTTPServer(("", 8080), Api).serve_forever()
