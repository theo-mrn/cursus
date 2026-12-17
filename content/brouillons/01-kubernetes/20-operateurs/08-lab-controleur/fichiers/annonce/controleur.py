"""Contrôleur Annonce, version complète. Bibliothèque standard Python seulement.

Une Annonce (demo.cursus.dev/v1) produit :
- une ConfigMap du même nom, dans son namespace, qui lui appartient (ownerReference) ;
- une entrée dans la ConfigMap « registre » du namespace du contrôleur (un « système externe » :
  le garbage collector ne peut pas la nettoyer, d'où le finalizer).
"""
import http.client, json, os, signal, ssl, threading, time, uuid
from datetime import datetime, timezone

SA = "/var/run/secrets/kubernetes.io/serviceaccount"
HOTE = os.environ["KUBERNETES_SERVICE_HOST"]
PORT = int(os.environ["KUBERNETES_SERVICE_PORT"])
TLS = ssl.create_default_context(cafile=SA + "/ca.crt")
with open(SA + "/namespace") as f:
    MON_NS = f.read().strip()
# Identité dans l'élection : le nom du Pod, plus un identifiant propre à ce processus (comme client-go).
MOI = f'{os.environ.get("HOSTNAME", "controleur")}_{uuid.uuid4().hex[:8]}'

ANNONCES = "/apis/demo.cursus.dev/v1/annonces"
ETIQUETTE = "demo.cursus.dev/annonce"
FINALIZER = "demo.cursus.dev/registre"
REGISTRE = f"/api/v1/namespaces/{MON_NS}/configmaps/registre"
BAIL = f"/apis/coordination.k8s.io/v1/namespaces/{MON_NS}/leases/annonces-controleur"
ELECTION = os.environ.get("ELECTION") == "1"
DUREE_BAIL, DELAI_RENOUVELLEMENT, PERIODE = 15, 10, 2  # comme client-go : 15 s, 10 s, 2 s


def log(*args):
    print(time.strftime("%H:%M:%S"), *args, flush=True)


# ---------------------------------------------------------------- client REST

class ErreurApi(Exception):
    def __init__(self, code, corps):
        super().__init__(f"{code} {corps.get('reason', '')} : {corps.get('message', '')}")
        self.code = code


def entetes():
    with open(SA + "/token") as f:  # renouvelé par le kubelet : relu à chaque requête
        return {"Authorization": "Bearer " + f.read(), "Accept": "application/json"}


def api(methode, chemin, corps=None, type_corps="application/json"):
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
    return api("PATCH", chemin, corps, "application/merge-patch+json")


# ---------------------------------------------------------- file de travail

class FileDeTravail:
    """Comme la workqueue de client-go : une clé n'y figure qu'une fois, et deux workers
    ne traitent jamais la même clé en même temps."""

    def __init__(self):
        self.cond = threading.Condition()
        self.file, self.sales, self.en_cours = [], set(), set()
        self.echecs = {}

    def ajouter(self, cle):
        with self.cond:
            if cle in self.sales:
                return  # déjà en attente : les événements fusionnent
            self.sales.add(cle)
            if cle not in self.en_cours:
                self.file.append(cle)
                self.cond.notify()

    def ajouter_plus_tard(self, cle, delai):
        t = threading.Timer(delai, self.ajouter, args=(cle,))
        t.daemon = True
        t.start()

    def reessayer(self, cle):
        """Backoff exponentiel par clé : 0,5 s, 1 s, 2 s… plafonné à 60 s."""
        n = self.echecs.get(cle, 0)
        self.echecs[cle] = n + 1
        delai = min(0.5 * 2 ** n, 60)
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
            if cle in self.sales:  # modifiée pendant le traitement : on repassera
                self.file.append(cle)
                self.cond.notify()


# ------------------------------------------------------- list puis watch

def surveiller(chemin, parametres, vers_cle, file):
    """Comme un informer, sans cache : list, puis watch à partir du resourceVersion de la liste.
    vers_cle(objet) donne la clé « namespace/nom » de l'Annonce à réconcilier (ou None)."""
    rv = None
    while True:
        try:
            if rv is None:
                liste = api("GET", f"{chemin}?{parametres}")
                rv = liste["metadata"]["resourceVersion"]
                log(f"list {chemin} : {len(liste['items'])} objet(s), resourceVersion={rv}")
                for o in liste["items"]:
                    if (cle := vers_cle(o)):
                        file.ajouter(cle)
            rv = regarder(chemin, parametres, rv, vers_cle, file)
        except ErreurApi as e:
            if e.code == 410:
                log(f"watch {chemin} : 410 Gone, resourceVersion {rv} trop ancien, on refait un list")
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


# ------------------------------------------------------------ réconcilier

def maintenant():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def condition(ancien, statut, raison, message, generation):
    """La condition Ready. lastTransitionTime ne bouge que si le statut change."""
    precedent = next((c for c in ancien.get("conditions", []) if c["type"] == "Ready"), None)
    quand = precedent["lastTransitionTime"] if precedent and precedent["status"] == statut else maintenant()
    return {"type": "Ready", "status": statut, "reason": raison, "message": message,
            "observedGeneration": generation, "lastTransitionTime": quand}


def ecrire_status(a, statut, raison, message):
    ancien = a.get("status", {})
    nouveau = {"observedGeneration": a["metadata"]["generation"],
               "conditions": [condition(ancien, statut, raison, message, a["metadata"]["generation"])]}
    if ancien == nouveau:
        return  # rien n'a changé : pas d'écriture, donc pas d'événement, donc pas de boucle
    m = a["metadata"]
    patch_fusion(chemin_annonce(m["namespace"], m["name"]) + "/status", {"status": nouveau})


def chemin_annonce(ns, nom):
    return f"/apis/demo.cursus.dev/v1/namespaces/{ns}/annonces/{nom}"


def reconcilier(cle):
    ns, nom = cle.split("/")
    try:
        a = api("GET", chemin_annonce(ns, nom))  # toujours l'état actuel, jamais celui de l'événement
    except ErreurApi as e:
        if e.code == 404:
            return  # déjà partie : rien à faire
        raise
    m = a["metadata"]
    finalizers = m.get("finalizers", [])
    entree = f"{ns}_{nom}"

    # 1. Suppression demandée : nettoyer l'extérieur, puis retirer notre finalizer.
    if m.get("deletionTimestamp"):
        if FINALIZER in finalizers:
            patch_fusion(REGISTRE, {"data": {entree: None}})
            patch_fusion(chemin_annonce(ns, nom), {"metadata": {
                "finalizers": [f for f in finalizers if f != FINALIZER],
                "resourceVersion": m["resourceVersion"]}})  # concurrence optimiste : 409 si l'objet a bougé
            log(f"{cle} : registre nettoyé, finalizer retiré")
        return

    # 2. Poser le finalizer AVANT de créer quoi que ce soit à l'extérieur.
    if FINALIZER not in finalizers:
        a = patch_fusion(chemin_annonce(ns, nom), {"metadata": {
            "finalizers": finalizers + [FINALIZER], "resourceVersion": m["resourceVersion"]}})
        log(f"{cle} : finalizer posé")

    # 3. La ConfigMap enfant : créer, corriger, ou ne rien faire.
    voulu = {"message": a["spec"]["message"]}
    proprio = {"apiVersion": "demo.cursus.dev/v1", "kind": "Annonce", "name": nom,
               "uid": a["metadata"]["uid"], "controller": True, "blockOwnerDeletion": True}
    try:
        cm = api("GET", f"/api/v1/namespaces/{ns}/configmaps/{nom}")
    except ErreurApi as e:
        if e.code != 404:
            raise
        cm = None
    if cm is None:
        api("POST", f"/api/v1/namespaces/{ns}/configmaps", {"metadata": {
            "name": nom, "namespace": ns, "labels": {ETIQUETTE: nom}, "ownerReferences": [proprio]},
            "data": voulu})
        log(f"{cle} : ConfigMap créée")
    else:
        chef = next((o for o in cm["metadata"].get("ownerReferences", []) if o.get("controller")), None)
        a_nous = chef["uid"] == a["metadata"]["uid"] if chef else cm["metadata"].get("labels", {}).get(ETIQUETTE) == nom
        if not a_nous:
            ecrire_status(a, "False", "ConfigMapEtrangere", f"la ConfigMap {nom} existe et ne nous appartient pas")
            return  # on ne vole pas l'objet d'un autre ; pas d'erreur : réessayer ne changerait rien
        if cm.get("data") != voulu or chef is None:
            cm["data"] = voulu
            cm["metadata"]["ownerReferences"] = [proprio]
            api("PUT", f"/api/v1/namespaces/{ns}/configmaps/{nom}", cm)  # resourceVersion inclus : 409 possible
            log(f"{cle} : ConfigMap corrigée")

    # 4. Le système externe : une merge patch d'une seule clé est idempotente.
    registre = api("GET", REGISTRE)
    if registre.get("data", {}).get(entree) != a["spec"]["message"]:
        patch_fusion(REGISTRE, {"data": {entree: a["spec"]["message"]}})
        log(f"{cle} : registre à jour")

    # 5. Le status : ce qu'on a observé.
    ecrire_status(a, "True", "Publiee", "ConfigMap et registre à jour")


def worker(file):
    while True:
        cle = file.prendre()
        try:
            reconcilier(cle)
            file.oublier(cle)
        except Exception as e:  # noqa: BLE001 : toute erreur se réessaie
            delai = file.reessayer(cle)
            log(f"{cle} : échec ({e}), nouvel essai dans {delai:g} s")
        finally:
            file.terminer(cle)


# ------------------------------------------------------- élection du leader

def heure_bail():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%fZ")


def essayer_bail(vu):
    """Une tentative de prise ou de renouvellement du Lease. vu = [dernier enregistrement vu, heure locale où on l'a vu]."""
    try:
        bail = api("GET", BAIL)
    except ErreurApi as e:
        if e.code != 404:
            raise
        api("POST", BAIL.rsplit("/", 1)[0], {"metadata": {"name": "annonces-controleur"}, "spec": {
            "holderIdentity": MOI, "leaseDurationSeconds": DUREE_BAIL, "acquireTime": heure_bail(),
            "renewTime": heure_bail(), "leaseTransitions": 0}})
        return True
    spec = bail["spec"]
    detenteur = spec.get("holderIdentity") or ""
    enregistrement = (detenteur, spec.get("renewTime"))
    if enregistrement != vu[0]:
        vu[0], vu[1] = enregistrement, time.monotonic()  # horloge locale seulement : pas de piège de décalage d'horloges
    if detenteur not in ("", MOI) and time.monotonic() - vu[1] < spec.get("leaseDurationSeconds", DUREE_BAIL):
        return False  # un autre le tient, et il l'a renouvelé récemment
    if detenteur != MOI:
        spec["leaseTransitions"] = spec.get("leaseTransitions", 0) + 1
        spec["acquireTime"] = heure_bail()
    spec.update(holderIdentity=MOI, renewTime=heure_bail(), leaseDurationSeconds=DUREE_BAIL)
    api("PUT", BAIL, bail)  # contient metadata.resourceVersion : si un autre a écrit entre-temps, 409
    return True


def devenir_leader():
    vu = [None, 0.0]
    log(f"{MOI} : candidat au Lease annonces-controleur")
    while True:
        try:
            if essayer_bail(vu):
                break
        except ErreurApi as e:
            log("élection :", e)
        time.sleep(PERIODE)
    log(f"{MOI} : je suis le leader")

    def renouveler():
        dernier = time.monotonic()
        while True:
            time.sleep(PERIODE)
            try:
                if essayer_bail(vu):
                    dernier = time.monotonic()
            except Exception as e:  # noqa: BLE001
                log("renouvellement :", e)
            if time.monotonic() - dernier > DELAI_RENOUVELLEMENT:
                log(f"{MOI} : bail perdu, j'arrête tout")  # deux leaders seraient pires qu'aucun
                os._exit(1)

    threading.Thread(target=renouveler, daemon=True).start()

    def ceder(*_):  # arrêt propre : on libère le bail pour que le suivant n'attende pas 15 s
        try:
            bail = api("GET", BAIL)
            if bail["spec"].get("holderIdentity") == MOI:
                bail["spec"]["holderIdentity"] = ""
                api("PUT", BAIL, bail)
                log(f"{MOI} : bail libéré")
        finally:
            os._exit(0)

    signal.signal(signal.SIGTERM, ceder)


# ------------------------------------------------------------------- main

def main():
    # PID 1 dans le conteneur : sans gestionnaire, SIGTERM est ignoré et l'arrêt prend 30 s.
    signal.signal(signal.SIGTERM, lambda *_: os._exit(0))
    if ELECTION:
        devenir_leader()
    file = FileDeTravail()
    threading.Thread(target=surveiller, daemon=True, args=(
        ANNONCES, "", lambda o: f"{o['metadata']['namespace']}/{o['metadata']['name']}", file)).start()
    # Les ConfigMaps enfants : un changement (ou une suppression) réveille leur Annonce.
    threading.Thread(target=surveiller, daemon=True, args=(
        "/api/v1/configmaps", f"labelSelector={ETIQUETTE}",
        lambda o: f"{o['metadata']['namespace']}/{o['metadata']['labels'][ETIQUETTE]}", file)).start()
    worker(file)


if __name__ == "__main__":
    main()
