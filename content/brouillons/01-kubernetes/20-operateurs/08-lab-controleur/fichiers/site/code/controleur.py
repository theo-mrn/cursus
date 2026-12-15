"""Contrôleur SiteStatique (web.cursus.dev/v1). Bibliothèque standard Python seulement.

Un SiteStatique produit, dans son namespace :
- une ConfigMap <nom>-html (la page index.html) ;
- un Deployment <nom> (nginx, qui sert la page) ;
- un Service <nom> (port 80).
Il est aussi inscrit dans la ConfigMap « annuaire » du namespace du contrôleur.

Ce code a des bugs. La plomberie (client REST, file de travail, list/watch) est correcte.
"""
import http.client, json, os, signal, ssl, threading, time
from datetime import datetime, timezone

SA = "/var/run/secrets/kubernetes.io/serviceaccount"
HOTE = os.environ["KUBERNETES_SERVICE_HOST"]
PORT = int(os.environ["KUBERNETES_SERVICE_PORT"])
TLS = ssl.create_default_context(cafile=SA + "/ca.crt")
with open(SA + "/namespace") as f:
    MON_NS = f.read().strip()
MOI = os.environ.get("HOSTNAME", "controleur")

GROUPE_VERSION = "web.cursus.dev/v1"
SITES = "/apis/web.cursus.dev/v1/sitestatiques"
ETIQUETTE = "web.cursus.dev/site"
ANNUAIRE = f"/api/v1/namespaces/{MON_NS}/configmaps/annuaire"
NGINX = "nginx:1.27"


def log(*args):
    print(time.strftime("%H:%M:%S"), *args, flush=True)


# ------------------------------------------------------------ client REST

class ErreurApi(Exception):
    def __init__(self, code, corps):
        super().__init__(f"{code} {corps.get('reason', '')} : {corps.get('message', '')}")
        self.code = code


def entetes():
    with open(SA + "/token") as f:
        return {"Authorization": "Bearer " + f.read(), "Accept": "application/json"}


def api(methode, chemin, corps=None, type_corps="application/json"):
    """Une requête. Lève ErreurApi si le code HTTP n'est pas 2xx. Rend le JSON de la réponse."""
    cnx = http.client.HTTPSConnection(HOTE, PORT, context=TLS, timeout=10)
    try:
        h = entetes()
        if corps is not None:
            h["Content-Type"] = type_corps
            corps = json.dumps(corps)
        cnx.request(methode, chemin, body=corps, headers=h)
        rep = cnx.getresponse()
        donnees = json.loads(rep.read() or b"{}")
    finally:
        cnx.close()
    if rep.status >= 300:
        raise ErreurApi(rep.status, donnees)
    return donnees


def patch_fusion(chemin, corps):
    """PATCH « merge patch » (RFC 7386) : seuls les champs envoyés changent ; null supprime une clé."""
    return api("PATCH", chemin, corps, "application/merge-patch+json")


def appliquer(chemin, corps, gestionnaire="site-controleur"):
    """Server-side apply : envoie l'état voulu complet, l'API fusionne et rend l'objet à jour."""
    return api("PATCH", f"{chemin}?fieldManager={gestionnaire}&force=true", corps, "application/apply-patch+yaml")


def collection(objet):
    """Chemin de la collection d'un objet : /api/v1/namespaces/<ns>/configmaps, etc."""
    ns = objet["metadata"]["namespace"]
    return {
        "ConfigMap": f"/api/v1/namespaces/{ns}/configmaps",
        "Service": f"/api/v1/namespaces/{ns}/services",
        "Deployment": f"/apis/apps/v1/namespaces/{ns}/deployments",
    }[objet["kind"]]


# ------------------------------------------------------- file de travail

class FileDeTravail:
    """Une clé n'y figure qu'une fois ; deux workers ne traitent jamais la même clé en même temps."""

    def __init__(self):
        self.cond = threading.Condition()
        self.file, self.sales, self.en_cours = [], set(), set()
        self.echecs = {}

    def ajouter(self, cle):
        with self.cond:
            if cle in self.sales:
                return
            self.sales.add(cle)
            if cle not in self.en_cours:
                self.file.append(cle)
                self.cond.notify()

    def ajouter_plus_tard(self, cle, delai):
        t = threading.Timer(delai, self.ajouter, args=(cle,))
        t.daemon = True
        t.start()

    def reessayer(self, cle):
        n = self.echecs.get(cle, 0)
        self.echecs[cle] = n + 1
        delai = min(0.5 * 2 ** n, 30)
        self.ajouter_plus_tard(cle, delai)
        return delai

    def oublier(self, cle):
        self.echecs.pop(cle, None)

    def prendre(self):
        with self.cond:
            while not self.file:
                self.cond.wait()
            cle = self.file.pop(0)
            self.sales.discard(cle)
            self.en_cours.add(cle)
            return cle

    def terminer(self, cle):
        with self.cond:
            self.en_cours.discard(cle)
            if cle in self.sales:
                self.file.append(cle)
                self.cond.notify()


# ------------------------------------------------------ list puis watch

def surveiller(chemin, parametres, vers_cle, file):
    """list, puis watch à partir du resourceVersion de la liste, pour toujours.
    vers_cle(objet) rend la clé « namespace/nom » du SiteStatique à réconcilier, ou None."""
    rv = None
    while True:
        try:
            if rv is None:
                liste = api("GET", f"{chemin}?{parametres}")
                rv = liste["metadata"]["resourceVersion"]
                log(f"list {chemin} : {len(liste['items'])} objet(s)")
                for o in liste["items"]:
                    if (cle := vers_cle(o)):
                        file.ajouter(cle)
            rv = regarder(chemin, parametres, rv, vers_cle, file)
        except ErreurApi as e:
            if e.code == 410:
                rv = None
            else:
                log(f"watch {chemin} :", e)
                time.sleep(2)
        except (OSError, http.client.HTTPException, ValueError) as e:
            log(f"watch {chemin} interrompu :", e)
            time.sleep(1)


def regarder(chemin, parametres, rv, vers_cle, file):
    cnx = http.client.HTTPSConnection(HOTE, PORT, context=TLS, timeout=330)
    q = f"watch=1&allowWatchBookmarks=true&timeoutSeconds=300&resourceVersion={rv}"
    cnx.request("GET", f"{chemin}?{q}&{parametres}", headers=entetes())
    rep = cnx.getresponse()
    if rep.status != 200:
        raise ErreurApi(rep.status, json.loads(rep.read() or b"{}"))
    for ligne in rep:
        ev = json.loads(ligne)
        if ev["type"] == "ERROR":
            raise ErreurApi(ev["object"].get("code", 500), ev["object"])
        rv = ev["object"]["metadata"]["resourceVersion"]
        if ev["type"] != "BOOKMARK" and (cle := vers_cle(ev["object"])):
            file.ajouter(cle)
    cnx.close()
    return rv


def cle_du_site(o):
    return f"{o['metadata']['namespace']}/{o['metadata']['name']}"


def cle_du_parent(o):
    """Pour un enfant (ConfigMap, Deployment, Service) : la clé du SiteStatique, lue dans son étiquette."""
    nom = o["metadata"].get("labels", {}).get(ETIQUETTE)
    return f"{o['metadata']['namespace']}/{nom}" if nom else None


# ------------------------------------------------------- l'état voulu

def proprietaire(site):
    return {"apiVersion": GROUPE_VERSION, "kind": "SiteStatique", "name": site["metadata"]["name"],
            "uid": site["metadata"]["uid"], "controller": True, "blockOwnerDeletion": True}


def configmap_voulue(site):
    nom, ns = site["metadata"]["name"], site["metadata"]["namespace"]
    return {"apiVersion": "v1", "kind": "ConfigMap",
            "metadata": {"name": f"{nom}-html", "namespace": ns, "labels": {ETIQUETTE: nom},
                         "ownerReferences": [proprietaire(site)]},
            "data": {"index.html": site["spec"]["html"]}}


def deployment_voulu(site):
    nom, ns = site["metadata"]["name"], site["metadata"]["namespace"]
    return {"apiVersion": "apps/v1", "kind": "Deployment",
            "metadata": {"name": nom, "namespace": ns, "labels": {ETIQUETTE: nom},
                         "ownerReferences": [proprietaire(site)]},
            "spec": {"replicas": site["spec"].get("replicas", 1),
                     "selector": {"matchLabels": {ETIQUETTE: nom}},
                     "template": {"metadata": {"labels": {ETIQUETTE: nom}}, "spec": {
                         "containers": [{"name": "web", "image": NGINX, "ports": [{"containerPort": 80}],
                                         "volumeMounts": [{"name": "html", "mountPath": "/usr/share/nginx/html"}]}],
                         "volumes": [{"name": "html", "configMap": {"name": f"{nom}-html"}}]}}}}


def service_voulu(site):
    nom, ns = site["metadata"]["name"], site["metadata"]["namespace"]
    return {"apiVersion": "v1", "kind": "Service",
            "metadata": {"name": nom, "namespace": ns, "labels": {ETIQUETTE: nom}},
            "spec": {"selector": {ETIQUETTE: nom}, "ports": [{"port": 80, "targetPort": 80}]}}


# -------------------------------------------------------- réconcilier

def assurer(voulu):
    """Fait exister l'objet voulu. Rend l'objet tel qu'il est dans le cluster."""
    chemin = collection(voulu)
    try:
        return api("GET", f"{chemin}/{voulu['metadata']['name']}")
    except ErreurApi as e:
        if e.code != 404:
            raise
    log(f"création {voulu['kind']} {voulu['metadata']['namespace']}/{voulu['metadata']['name']}")
    return api("POST", chemin, voulu)


def maintenant():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def ecrire_status(site, deployment):
    voulus = site["spec"].get("replicas", 1)
    prets = deployment.get("status", {}).get("readyReplicas", 0)
    dispo = "True" if prets == voulus else "False"
    status = {
        "observedGeneration": site["metadata"]["generation"],
        "readyReplicas": prets,
        "derniereSynchro": datetime.now(timezone.utc).isoformat(),
        "conditions": [{"type": "Available", "status": dispo,
                        "reason": "PodsPrets" if dispo == "True" else "PodsEnAttente",
                        "message": f"{prets}/{voulus} Pods prêts",
                        "lastTransitionTime": maintenant()}],
    }
    m = site["metadata"]
    patch_fusion(f"/apis/web.cursus.dev/v1/namespaces/{m['namespace']}/sitestatiques/{m['name']}/status",
                 {"status": status})
    log(f"status de {m['namespace']}/{m['name']} écrit : {prets}/{voulus} prêts")


def reconcilier(cle):
    ns, nom = cle.split("/")
    try:
        site = api("GET", f"/apis/web.cursus.dev/v1/namespaces/{ns}/sitestatiques/{nom}")
    except ErreurApi as e:
        if e.code == 404:
            return
        raise

    assurer(configmap_voulue(site))
    deployment = assurer(deployment_voulu(site))
    assurer(service_voulu(site))

    # L'annuaire (dans le namespace du contrôleur) : une entrée par site.
    entree = f"{ns}_{nom}"
    annuaire = api("GET", ANNUAIRE)
    if annuaire.get("data", {}).get(entree) != f"{nom}.{ns}.svc":
        patch_fusion(ANNUAIRE, {"data": {entree: f"{nom}.{ns}.svc"}})

    ecrire_status(site, deployment)


def worker(file):
    while True:
        cle = file.prendre()
        try:
            reconcilier(cle)
            file.oublier(cle)
        except Exception as e:  # noqa: BLE001
            delai = file.reessayer(cle)
            log(f"{cle} : échec ({e}), nouvel essai dans {delai:g} s")
        finally:
            file.terminer(cle)
        time.sleep(0.2)  # au plus 5 réconciliations par seconde


# ------------------------------------------------------------------- main

def main():
    signal.signal(signal.SIGTERM, lambda *_: os._exit(0))
    log(f"{MOI} démarre")
    file = FileDeTravail()
    threading.Thread(target=surveiller, daemon=True, args=(SITES, "", cle_du_site, file)).start()
    worker(file)


if __name__ == "__main__":
    main()
