# Compactage du registre (CronJob compactage, toutes les heures) : on ne garde que la dernière révision
# de chaque clé (compaction), puis on rend la place libérée au disque (défragmentation).
import json, os, sys, urllib.error, urllib.request

REGISTRE = os.environ.get("REGISTRE", "http://registre:2379")

def appel(chemin, corps):
    req = urllib.request.Request(REGISTRE + chemin, data=json.dumps(corps).encode(),
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        sys.exit(f"{chemin} : {json.loads(e.read() or b'{}').get('message', e)}")

avant = appel("/v3/maintenance/status", {})
revision = int(appel("/v3/kv/range", {"key": "AA==", "limit": 1})["header"]["revision"])
appel("/v3/kv/compaction", {"revision": revision, "physical": True})
appel("/v3/maintenance/defragment", {})
apres = appel("/v3/maintenance/status", {})
print(f"compacté jusqu'à la révision {revision}, base défragmentée : "
      f"{int(avant['dbSize']) // 1024} Kio -> {int(apres['dbSize']) // 1024} Kio", flush=True)
