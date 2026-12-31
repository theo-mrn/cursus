import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { config } from "./config.ts";
import { runScript } from "./docker.ts";
import { writeFile } from "./files.ts";

/**
 * Un vrai Wazuh 5 dans Docker, avec les images officielles : l'indexer (stockage, règles de
 * détection), le manager (réception et normalisation) et une machine surveillée par un agent.
 * Le dashboard complète l'ensemble ; Cursus l'affiche dans un onglet (dashboard.ts).
 *
 * Certificats et mots de passe sont tirés à chaque lab. Les conteneurs démarrent tout de suite mais
 * attendent leurs fichiers (START_FILE) avant de lancer Wazuh : pas de volume partagé à gérer.
 */

export const WAZUH_MACHINES = ["indexer", "manager", "agent", "dashboard"] as const;
type Machine = (typeof WAZUH_MACHINES)[number];

const START_FILE = "/run/cursus-pret";
const TOKEN_FILE = "/run/cursus-enrolement";
const CREDENTIALS_FILE = "/run/secrets/wazuh-credentials";
/** Groupe des services Wazuh dans les images officielles. */
const WAZUH_GID = 101;

/** Attend le feu vert, puis lance le point d'entrée d'origine de l'image. */
const WAIT = `until [ -e ${START_FILE} ]; do sleep 0.2; done
if [ -f ${TOKEN_FILE} ]; then export WAZUH_ENROLLMENT_TOKEN="$(cat ${TOKEN_FILE})"; rm -f ${TOKEN_FILE}; fi
exec "$@"`;

const MACHINES: Record<Machine, { image: string; command: string[]; env: string[] }> = {
  indexer: {
    image: config.wazuh.indexer.name,
    command: ["/entrypoint.sh", "opensearch"],
    env: [
      `OPENSEARCH_JAVA_OPTS=-Xms${config.wazuh.indexerHeap} -Xmx${config.wazuh.indexerHeap}`,
      "bootstrap.memory_lock=true",
      "network.host=0.0.0.0",
      "node.name=indexer",
      "cluster.initial_cluster_manager_nodes=indexer",
      "discovery.seed_hosts=indexer",
      "node.max_local_storage_nodes=1",
      "plugins.security.allow_default_init_securityindex=true",
      "NODES_DN=CN=indexer,OU=Wazuh,O=Wazuh,L=California,C=US",
      // Catalogue en ligne injoignable exprès : l'indexer charge les règles embarquées dans l'image.
      // Un lab donne donc le même résultat aujourd'hui et dans un an.
      "plugins.content_manager.cti.api=https://127.0.0.1:9/api/v1",
      "plugins.content_manager.catalog.update_on_schedule=false",
      "plugins.content_manager.telemetry.enabled=false",
    ],
  },
  manager: {
    image: config.wazuh.manager.name,
    command: ["/usr/local/bin/tini", "--", "/entrypoint.sh"],
    env: ["WAZUH_INDEXER_HOSTS=indexer:9200", "WAZUH_NODE_NAME=manager", "WAZUH_CLUSTER_NODES=manager", "WAZUH_CLUSTER_BIND_ADDR=manager"],
  },
  dashboard: {
    image: config.wazuh.dashboard,
    // `server.basePath` est ajouté à la création du conteneur : il dépend de la session.
    command: ["/entrypoint.sh", "--server.rewriteBasePath=true", "--wazuh_check_updates.ctiRegistrationUiEnabled=false"],
    env: ["SERVER_PORT=5601", "SERVER_SSL_ENABLED=false", "OPENSEARCH_HOSTS=https://indexer:9200", "WAZUH_API_URL=https://manager", "NODE_OPTIONS=--max-old-space-size=640"],
  },
  agent: {
    image: config.wazuh.agent.name,
    command: ["/usr/local/bin/demarrer-machine"],
    env: ["WAZUH_AGENT_NAME=agent"],
  },
};

/** Conteneur d'une machine Wazuh ; son nom (indexer, manager, agent) est aussi son nom sur le réseau du lab. */
export function wazuhContainer(opts: { name: string; machine: Machine; network: string; labels: Record<string, string>; basePath: string }) {
  const { image, command, env } = MACHINES[opts.machine];
  const dashboard = opts.machine === "dashboard";
  const ports: Record<string, { HostIp: string; HostPort: string }[]> = dashboard ? { "5601/tcp": [{ HostIp: "127.0.0.1", HostPort: "" }] } : {};
  const unlimited = { Soft: -1, Hard: -1 };
  return {
    name: opts.name,
    Hostname: opts.machine,
    Image: image,
    Entrypoint: ["bash", "-c", WAIT, "cursus", ...command, ...(dashboard ? [`--server.basePath=${opts.basePath}`] : [])],
    Cmd: [],
    Env: env,
    Labels: opts.labels,
    ExposedPorts: Object.fromEntries(Object.keys(ports).map((port) => [port, {}])),
    HostConfig: {
      NetworkMode: opts.network,
      PortBindings: ports,
      // Les images s'arrêtent d'elles-mêmes si un service Wazuh tombe : la machine doit revenir.
      RestartPolicy: { Name: "unless-stopped" },
      Ulimits: [
        { Name: "memlock", ...unlimited },
        { Name: "nofile", Soft: 65536, Hard: 65536 },
      ],
    },
    NetworkingConfig: { EndpointsConfig: { [opts.network]: { Aliases: [opts.machine, `${opts.machine}.lab`] } } },
  };
}

/** Mot de passe accepté par la politique de Wazuh : minuscule, majuscule, chiffre et symbole. */
const password = () => `Cu-${randomBytes(12).toString("hex")}`;

/**
 * Autorité de certification du lab et certificats de chaque service, créés sur le poste (qui a
 * openssl). La clé de l'autorité ne quitte pas ce dossier temporaire. Sortie : un objet JSON.
 */
const CERTIFICATES = `umask 077
d=$(mktemp -d); trap 'rm -rf "$d"' EXIT; cd "$d"
openssl req -x509 -new -nodes -newkey rsa:2048 -sha256 -days 365 -keyout ca.key -out root-ca.pem -subj "/OU=Wazuh/O=Wazuh/L=California/CN=wazuh-root-ca" \\
  -addext "keyUsage=critical,keyCertSign,cRLSign" 2>/dev/null
certificat() { # nom, sujet, usages, noms DNS
  openssl req -new -nodes -newkey rsa:2048 -keyout "$1-key.pem" -out "$1.csr" -subj "$2" 2>/dev/null
  { echo "basicConstraints=critical,CA:FALSE"; echo "keyUsage=critical,digitalSignature,keyEncipherment"; echo "extendedKeyUsage=$3"
    echo "subjectKeyIdentifier=hash"; echo "authorityKeyIdentifier=keyid,issuer"; [ -z "$4" ] || echo "subjectAltName=$4"; } > "$1.ext"
  openssl x509 -req -in "$1.csr" -CA root-ca.pem -CAkey ca.key -CAcreateserial -sha256 -days 365 -out "$1.pem" -extfile "$1.ext" 2>/dev/null
}
sujet=/C=US/L=California/O=Wazuh/OU=Wazuh
certificat admin "/CN=admin/OU=Wazuh/O=Wazuh/L=California/C=US" clientAuth "" &
certificat indexer "$sujet/CN=indexer" serverAuth,clientAuth DNS:indexer,DNS:indexer.lab,DNS:localhost &
wait
certificat remoted "$sujet/CN=manager" serverAuth DNS:manager,DNS:manager.lab,DNS:localhost
certificat apid "$sujet/CN=manager" serverAuth DNS:manager,DNS:manager.lab,DNS:localhost
certificat dashboard "$sujet/CN=dashboard" serverAuth DNS:dashboard,DNS:dashboard.lab,DNS:localhost
for f in *.pem; do jq -n --arg nom "$f" --rawfile contenu "$f" '{($nom): $contenu}'; done | jq -s add`;

const DASH = `#!/bin/bash
# Usage : dash GET '/api/saved_objects/_find?type=search', ou dash POST /api/… -d '{…}'
methode=$1 chemin=$2; shift 2
exec curl -f -X "$methode" -H 'osd-xsrf: true' "BASE$chemin" "$@"
`;

const JOURNEE = readFileSync(new URL("../scenarios/journee.mjs", import.meta.url), "utf8");

const SUR = `#!/bin/bash
# Usage : sur agent 'commande'. Utilisé par les vérifications des labs.
machine=$1; shift
exec ssh -q -p 2222 -i /root/.lab/cle -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null "root@$machine" "$@"
`;

async function run(id: string, script: string, what: string, timeoutMs = 30_000) {
  const res = await runScript(id, script, { timeoutMs });
  if (res.exitCode !== 0) throw new Error(`${what} : ${(res.stderr || res.stdout).trim().split("\n").slice(-4).join("\n") || "échec"}`);
  return res.stdout;
}

async function until(id: string, script: string, seconds: number, error: string, stopped: () => boolean, attemptMs = 15_000) {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    if (stopped()) return;
    if ((await runScript(id, script, { timeoutMs: attemptMs })).exitCode === 0) return;
    await sleep(1000);
  }
  throw new Error(error);
}

/** Pose certificats et mots de passe, règle le poste (curl sans options), puis lance indexer et manager. */
export async function startWazuh(ids: Record<Machine, string>, workspaceId: string, basePath: string) {
  const certs = JSON.parse(await run(workspaceId, CERTIFICATES, "Création des certificats")) as Record<string, string>;
  const secrets = { admin: password(), kibanaserver: password(), managerIndexer: password(), api: password(), wui: password() };

  const write = async (id: string, files: Record<string, string>) => {
    for (const [file, content] of Object.entries(files)) await writeFile(id, file, content, "640");
    await run(id, `chown 0:${WAZUH_GID} ${Object.keys(files).join(" ")}`, "Droits des certificats");
  };

  const indexerCerts = "/usr/share/wazuh-indexer/config/certs";
  const managerCerts = "/etc/wazuh-manager/certs";
  await Promise.all([
    (async () => {
      await write(ids.indexer, {
        [`${indexerCerts}/root-ca.pem`]: certs["root-ca.pem"],
        [`${indexerCerts}/indexer.pem`]: certs["indexer.pem"],
        [`${indexerCerts}/indexer-key.pem`]: certs["indexer-key.pem"],
      });
      // Le certificat d'administration n'est lisible que par root (exigé par l'image).
      await writeFile(ids.indexer, `${indexerCerts}/admin.pem`, certs["admin.pem"], "600");
      await writeFile(ids.indexer, `${indexerCerts}/admin-key.pem`, certs["admin-key.pem"], "600");
      await writeFile(
        ids.indexer,
        CREDENTIALS_FILE,
        `WAZUH_INDEXER_ADMIN_PASSWORD=${secrets.admin}\nWAZUH_INDEXER_KIBANASERVER_PASSWORD=${secrets.kibanaserver}\nWAZUH_INDEXER_MANAGER_PASSWORD=${secrets.managerIndexer}\n`,
        "600",
      );
      await run(ids.indexer, `touch ${START_FILE}`, "Démarrage de l'indexer");
    })(),
    (async () => {
      await write(ids.manager, {
        "/etc/wazuh-manager/ca/root-ca.pem": certs["root-ca.pem"],
        [`${managerCerts}/root-ca.pem`]: certs["root-ca.pem"],
        [`${managerCerts}/indexer-ca.pem`]: certs["root-ca.pem"],
        [`${managerCerts}/remoted.pem`]: certs["remoted.pem"],
        [`${managerCerts}/remoted-key.pem`]: certs["remoted-key.pem"],
        [`${managerCerts}/apid.pem`]: certs["apid.pem"],
        [`${managerCerts}/apid-key.pem`]: certs["apid-key.pem"],
      });
      await writeFile(
        ids.manager,
        CREDENTIALS_FILE,
        `WAZUH_INDEXER_MANAGER_PASSWORD=${secrets.managerIndexer}\nWAZUH_MANAGER_API_PASSWORD=${secrets.api}\nWAZUH_MANAGER_WUI_PASSWORD=${secrets.wui}\n`,
        "600",
      );
    })(),
    (async () => {
      const dir = "/usr/share/wazuh-dashboard/config/certs";
      for (const name of ["indexer-ca", "manager-ca"]) await writeFile(ids.dashboard, `${dir}/${name}.pem`, certs["root-ca.pem"], "640");
      // Exigés au démarrage, même si le dashboard est servi en HTTP derrière le relais.
      for (const name of ["dashboard", "dashboard-key"]) await writeFile(ids.dashboard, `${dir}/${name}.pem`, certs[`${name}.pem`], "640");
      await run(ids.dashboard, `chown root:wazuh-dashboard ${dir}/*.pem`, "Certificats du dashboard");
      await writeFile(ids.dashboard, CREDENTIALS_FILE, `WAZUH_INDEXER_KIBANASERVER_PASSWORD=${secrets.kibanaserver}\nWAZUH_MANAGER_WUI_PASSWORD=${secrets.wui}\n`, "600");
    })(),
    (async () => {
      // curl reconnaît l'autorité du lab et trouve les identifiants dans ~/.netrc.
      await writeFile(workspaceId, "/usr/local/share/ca-certificates/wazuh-root-ca.crt", certs["root-ca.pem"], "644");
      await writeFile(workspaceId, "/root/.netrc", `machine indexer login admin password ${secrets.admin}\nmachine manager login wazuh password ${secrets.api}\nmachine dashboard login admin password ${secrets.admin}\n`, "600");
      await writeFile(workspaceId, "/root/.curlrc", "netrc\nsilent\nshow-error\n", "644");
      // « sur agent '<commande>' » : exécute une commande sur la machine surveillée, sans laisser d'événement.
      await writeFile(workspaceId, "/usr/local/bin/sur", SUR, "755");
      // « dash GET /api/… » : appelle l'API du dashboard, dont l'adresse dépend de la session.
      await writeFile(workspaceId, "/usr/local/bin/dash", DASH.replace("BASE", `http://dashboard:5601${basePath}`), "755");
      // « rejouer-journee » : 24 heures d'activité avec de vraies détections, pour les leçons et les labs du dashboard.
      await writeFile(workspaceId, "/usr/local/lib/journee.mjs", JOURNEE, "644");
      await writeFile(workspaceId, "/usr/local/bin/rejouer-journee", "#!/bin/sh\nexec /opt/openvscode-server/node /usr/local/lib/journee.mjs\n", "755");
      const key = await run(workspaceId, "mkdir -p /root/.lab && ssh-keygen -q -t ed25519 -N '' -C lab -f /root/.lab/cle && cat /root/.lab/cle.pub", "Clé des vérifications");
      await writeFile(ids.agent, "/etc/ssh/cle-du-lab", key, "644");
      await run(workspaceId, "update-ca-certificates >/dev/null 2>&1", "Autorité de certification du poste");
    })(),
  ]);
}

/** L'indexer répond, avec ses utilisateurs créés. */
export async function waitForIndexer(workspaceId: string, stopped: () => boolean) {
  await until(workspaceId, "curl -f -m 10 https://indexer:9200/_cluster/health >/dev/null", 180, "L'indexer Wazuh n'a pas démarré en 3 minutes.", stopped);
}

/** Lance le manager ; prêt quand son API authentifie et que l'enrôlement répond. */
export async function startManager(ids: Record<Machine, string>, workspaceId: string, stopped: () => boolean) {
  await run(ids.manager, `touch ${START_FILE}`, "Démarrage du manager");
  await until(workspaceId, "curl -f -m 10 -X POST https://manager:55000/security/user/authenticate >/dev/null", 180, "Le manager Wazuh n'a pas démarré en 3 minutes.", stopped);
}

/**
 * Lancé une fois l'API du manager en marche : le dashboard la contrôle à son démarrage, puis seulement toutes les
 * 15 minutes. Il démarre pendant l'enrôlement et le chargement des règles ; on l'attend à la fin.
 */
export async function startDashboard(id: string) {
  await run(id, `touch ${START_FILE}`, "Démarrage du dashboard");
}

export async function waitForDashboard(workspaceId: string, basePath: string, stopped: () => boolean) {
  await until(workspaceId, `curl -f -m 10 http://dashboard:5601${basePath}/api/status | jq -e '.status.overall.state == "green"' >/dev/null`, 180, "Le dashboard Wazuh n'a pas démarré en 3 minutes.", stopped);
}

/** Crée un jeton d'enrôlement, démarre la machine surveillée et attend que l'agent soit actif. */
export async function enrollAgent(ids: Record<Machine, string>, workspaceId: string, stopped: () => boolean) {
  const out = await run(ids.manager, "/var/wazuh-manager/bin/wazuh-manager-authd --create-enrollment-token --address manager --max-uses 1 --ttl 2h", "Jeton d'enrôlement");
  await writeFile(ids.agent, TOKEN_FILE, out.trim().split("\n")[0].trim(), "600");
  await run(ids.agent, `touch ${START_FILE}`, "Démarrage de l'agent");
  const active = `token=$(curl -f -m 10 -X POST 'https://manager:55000/security/user/authenticate?raw=true')
test "$(curl -f -m 10 -H "Authorization: Bearer $token" 'https://manager:55000/agents?status=active' | jq .data.total_affected_items)" -ge 1`;
  await until(workspaceId, active, 120, "L'agent ne s'est pas connecté au manager.", stopped);
}

/** Avant ce point, un événement reçu serait perdu, ou ne serait examiné par aucune règle. */
export async function waitForDetection(ids: Record<Machine, string>, workspaceId: string, stopped: () => boolean) {
  await until(ids.manager, "grep -q 'Event processing is now active' /var/wazuh-manager/logs/wazuh-manager.log", 180, "Le moteur d'analyse du manager n'est pas devenu actif.", stopped);
  await until(workspaceId, DETECTORS_READY, 240, "Les détecteurs de l'indexer ne sont pas prêts.", stopped, 90_000);
}

/**
 * Un détecteur neuf ignore ce qui a été indexé avant son premier passage (deux minutes après sa création).
 * On attend que tous existent, puis on déclenche ce premier passage : rien de ce que fait l'élève n'est perdu.
 * Quatre à la fois : à la suite, cela prend plus de 15 s sur un nœud au processeur limité.
 * C'est le workflow qu'il faut exécuter, pas le monitor : lui seul est planifié, et chacun a sa propre position de lecture.
 */
const DETECTORS_READY = `set -e
api=https://indexer:9200/_plugins
list() { curl -f -m 10 "$api/_security_analytics/detectors/_search" -H 'content-type: application/json' -d '{"size":100,"query":{"match_all":{}}}'; }
before=$(list | jq .hits.total.value); sleep 3; all=$(list)
test "$before" -ge 20; test "$before" = "$(jq .hits.total.value <<<"$all")"
jq -r '.hits.hits[]._source | select(.enabled) | .workflow_ids[]' <<<"$all" |
  xargs -P 4 -I{} curl -f -m 40 -o /dev/null -X POST "$api/_alerting/workflows/{}/_execute"`;
