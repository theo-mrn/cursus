"""Webhook de conversion des objets Site (web.cursus.dev) : v1alpha1 <-> v1.

Seule différence entre les deux versions : le champ spec.domain (v1alpha1)
s'appelle spec.hostname en v1. La bibliothèque standard de Python suffit.
"""
import json
import signal
import ssl
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


def convertir(obj, cible):
    """Renvoie l'objet converti vers l'apiVersion cible (web.cursus.dev/v1 ou /v1alpha1)."""
    source = obj["apiVersion"].split("/")[1]
    version = cible.split("/")[1]
    spec = obj.get("spec", {})
    if source == "v1alpha1" and version == "v1" and "domain" in spec:
        spec["hostname"] = spec.pop("domain")
    elif source == "v1" and version == "v1alpha1" and "hostname" in spec:
        spec["domain"] = spec.pop("hostname")
    obj["apiVersion"] = cible
    return obj


class Webhook(BaseHTTPRequestHandler):
    def do_POST(self):
        review = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        requete = review["request"]
        cible = requete["desiredAPIVersion"]
        objets = requete["objects"]
        noms = ", ".join(f'{o["metadata"]["name"]} ({o["apiVersion"].split("/")[1]})' for o in objets)
        print(f"{len(objets)} objet(s) vers {cible} : {noms}", flush=True)
        review.pop("request")
        review["response"] = {
            "uid": requete["uid"],
            "result": {"status": "Success"},
            "convertedObjects": [convertir(o, cible) for o in objets],
        }
        corps = json.dumps(review).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(corps)))
        self.end_headers()
        self.wfile.write(corps)

    def do_GET(self):  # sonde de disponibilité (readinessProbe)
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, *args):  # pas de ligne de log par requête HTTP
        pass


# PID 1 d'un conteneur : sans gestionnaire, SIGTERM serait ignoré et l'arrêt prendrait 30 s.
signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))

contexte = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
contexte.load_cert_chain("/tls/tls.crt", "/tls/tls.key")
serveur = ThreadingHTTPServer(("", 8443), Webhook)
serveur.socket = contexte.wrap_socket(serveur.socket, server_side=True)
print("webhook de conversion prêt sur :8443", flush=True)
serveur.serve_forever()
