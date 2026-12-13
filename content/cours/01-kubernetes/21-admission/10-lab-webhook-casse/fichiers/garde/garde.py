import json, ssl, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

def verdict(req):
    pod = req["object"]
    spec = pod.get("spec", {})
    bad = [c["image"] for c in spec.get("containers", []) + spec.get("initContainers", [])
           if ":" not in c["image"].split("/")[-1] or c["image"].endswith(":latest")]
    if bad:
        return False, "image sans tag précis : " + ", ".join(bad)
    return True, ""

class Garde(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200); self.end_headers(); self.wfile.write(b"ok")

    def do_POST(self):
        review = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        req = review["request"]
        if self.path.startswith("/lent"):
            time.sleep(15)
        allowed, msg = verdict(req)
        print(f'{req["operation"]} {req["kind"]["kind"]} {req["namespace"]}/{req.get("name") or req["object"]["metadata"].get("generateName", "")} '
              f'par {req["userInfo"]["username"]} dryRun={req.get("dryRun")} -> {"OK" if allowed else "REFUS"}', flush=True)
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
print("garde écoute sur :8443", flush=True)
srv.serve_forever()
