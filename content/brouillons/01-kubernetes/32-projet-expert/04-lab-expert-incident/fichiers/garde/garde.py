# garde : le webhook de validation des images de la plateforme (namespace garde).
# Pour chaque Pod d'un namespace d'équipe, il refuse les images sans tag précis, puis « vérifie la signature »
# de chaque image. La vérification est simulée par un calcul coûteux (PBKDF2, TRAVAIL itérations) :
# comme une vraie vérification cryptographique, elle consomme du CPU à chaque requête.
import hashlib, json, os, ssl, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

TRAVAIL = int(os.environ.get("TRAVAIL", "600000"))

def sans_tag(image):
    return "@" not in image and (":" not in image.split("/")[-1] or image.endswith(":latest"))

def verdict(req):
    spec = req["object"].get("spec", {})
    images = [c["image"] for c in spec.get("containers", []) + spec.get("initContainers", [])]
    mauvaises = [i for i in images if sans_tag(i)]
    if mauvaises:
        return False, "image sans tag précis : " + ", ".join(mauvaises)
    for image in images:
        hashlib.pbkdf2_hmac("sha256", image.encode(), b"signature-cursus", TRAVAIL)
    return True, ""

class Garde(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200); self.end_headers(); self.wfile.write(b"ok")

    def do_POST(self):
        debut = time.monotonic()
        review = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        req = review["request"]
        allowed, msg = verdict(req)
        nom = req.get("name") or req["object"]["metadata"].get("generateName", "")
        print(f'{req["operation"]} {req["kind"]["kind"]} {req["namespace"]}/{nom} dryRun={req.get("dryRun")} '
              f'-> {"OK" if allowed else "REFUS"} en {int((time.monotonic() - debut) * 1000)} ms', flush=True)
        resp = {"uid": req["uid"], "allowed": allowed}
        if not allowed:
            resp["status"] = {"code": 403, "message": msg}
        body = json.dumps({"apiVersion": "admission.k8s.io/v1", "kind": "AdmissionReview", "response": resp}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass

ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
ctx.load_cert_chain("/tls/tls.crt", "/tls/tls.key")
srv = ThreadingHTTPServer(("", 8443), Garde)
srv.socket = ctx.wrap_socket(srv.socket, server_side=True)
print(f"garde écoute sur :8443 (TRAVAIL={TRAVAIL})", flush=True)
srv.serve_forever()
