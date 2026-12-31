// « rejouer-journee » : 24 heures d'activité d'une petite entreprise, enregistrées dans l'indexer d'un lab Wazuh.
// Les événements ont la forme exacte produite par le manager 5.0.0 (relevée avec le test de log) ; les findings, eux,
// viennent des vrais détecteurs, qui analysent tout nouveau document et gardent sa date.
// Tirage fixe : mêmes chiffres à chaque fois, seules les dates suivent l'heure courante.
//
// Ce qui se cache dans la journée (h = heures avant maintenant) :
//   20 h        lea crée le compte « stagiaire » sur web-02 (normal)
//   14 h        203.0.113.12 : 420 mots de passe essayés sur web-01, aucun succès (bruyant)
//   12 h        203.0.113.50 : 60 injections SQL sur web-01, toutes en 404 (gravité haute, sans effet)
//   11 h → 8 h  203.0.113.77 : 30 essais lents sur bastion, trois comptes réels, puis karim ouvre (la vraie attaque)
//   7 h 50      de bastion vers db-01, archive de la base, compte « svc-backup » ajouté à wheel
//   2 h         retour par une autre adresse, 203.0.113.91, puis svc-backup sur db-01
//   toujours    « supervision » échoue toutes les 10 minutes sur db-01 : mot de passe expiré, pas une attaque
import { execFileSync } from "node:child_process";

const NOW = Math.floor(Date.now() / 60_000) * 60_000;
const HOUR = 3_600_000;
const MINUTE = 60_000;
let seed = 20261231;
const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
const int = (min, max) => min + Math.floor(rnd() * (max - min + 1));
const pick = (list) => list[int(0, list.length - 1)];

const MACHINES = { "web-01": "002", "web-02": "003", bastion: "004", "db-01": "005", sauvegarde: "006" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const two = (n) => String(n).padStart(2, "0");
const events = [];
let serial = 0;

function add(at, machine, { index, location, integration, decoders, ...doc }) {
  const start = new Date(at).toISOString();
  const id = `00000000-0000-4000-8000-${String(++serial).padStart(12, "0")}`;
  events.push([
    index,
    {
      ...doc,
      "@timestamp": new Date(at + 1_000).toISOString(),
      event: { kind: "event", start, ...doc.event },
      wazuh: {
        protocol: { queue: 49, location },
        agent: {
          id: MACHINES[machine], name: machine, groups: ["default"], version: "v5.0.0",
          host: { architecture: "x86_64", hostname: machine, os: { name: "Amazon Linux", platform: "amzn", type: "linux", version: "2023" } },
        },
        cluster: { name: "wazuh", node: "manager" },
        event: { id },
        integration: { ...integration, decoders: ["decoder/core-wazuh-message/0", ...decoders] },
        space: { name: "standard" },
      },
    },
  ]);
}

/** Une ligne de /var/log/secure, telle que le décodeur system-auth la rend. */
function auth(at, machine, program, message, { event, users = [], ...doc }) {
  const d = new Date(at);
  const pid = program === "sudo" ? undefined : int(1_000, 60_000);
  const date = `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, " ")} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())}`;
  add(at, machine, {
    index: "wazuh-events-v5-system-activity", location: "/var/log/secure",
    integration: { category: "system-activity", name: "system-auth" }, decoders: ["decoder/syslog/0", "decoder/system-auth/0"],
    message, host: { hostname: machine }, ...doc,
    process: { name: program, ...(pid && { pid }), ...doc.process },
    event: { dataset: "system-auth", original: `${date} ${machine} ${program}${pid ? `[${pid}]` : ""}: ${message}`, ...event },
    related: { hosts: [machine], ...(users.length && { user: users }), ...(doc.source && { ip: [doc.source.ip] }) },
  });
}

const from = (ip) => ({ ip, address: ip, port: int(32_768, 60_999) });

function failed(at, machine, user, ip, known) {
  const source = from(ip);
  auth(at, machine, "sshd", `Failed password for ${known ? "" : "invalid user "}${user} from ${ip} port ${source.port} ssh2`, {
    users: [user], user: { name: user }, source,
    event: { action: "authentication-failure", category: ["authentication"], outcome: "failure", type: ["info"], reason: "Failed password" },
  });
}

function login(at, machine, user, ip, method, uid, minutes) {
  const source = from(ip);
  const key = method === "publickey" ? ": ED25519 SHA256:kH3mPq0vT8" : "";
  auth(at, machine, "sshd", `Accepted ${method} for ${user} from ${ip} port ${source.port} ssh2${key}`, {
    users: [user], user: { name: user }, source,
    event: { action: "logged-in", category: ["authentication", "session"], outcome: "success", type: ["start"], reason: `Accepted ${method}` },
  });
  auth(at + 500, machine, "sshd", `pam_unix(sshd:session): session opened for user ${user}(uid=${uid}) by (uid=0)`, {
    users: [user], user: { id: "0", effective: { name: user, id: String(uid) } },
    event: { action: "session-started", category: ["session"], outcome: "success", type: ["start"] },
  });
  auth(at + minutes * MINUTE, machine, "sshd", `pam_unix(sshd:session): session closed for user ${user}`, {
    users: [user], user: { name: user, effective: { name: user } },
    event: { action: "session-ended", category: ["session"], outcome: "success", type: ["end"] },
  });
}

function sudo(at, machine, user, command) {
  auth(at, machine, "sudo", `${user} : TTY=pts/0 ; PWD=/home/${user} ; USER=root ; COMMAND=${command}`, {
    users: [user, "root"], user: { name: user, effective: { name: "root" } },
    process: { command_line: command, working_directory: `/home/${user}` },
    event: { action: "sudo", category: ["authentication", "process"], outcome: "success", type: ["start"] },
  });
}

function newAccount(at, machine, name, uid) {
  auth(at, machine, "useradd", `new user: name=${name}, UID=${uid}, GID=${uid}, home=/home/${name}, shell=/bin/bash, from=/dev/pts/0`, {
    users: [name], user: { target: { name, id: String(uid) } }, group: { id: String(uid) },
    event: { action: "user-created", category: ["iam"], outcome: "success", type: ["user", "creation"] },
  });
  auth(at + 9_000, machine, "passwd", `pam_unix(passwd:chauthtok): password changed for ${name}`, {
    users: [name], user: { target: { name } },
    event: { action: "password-changed", category: ["iam"], outcome: "success", type: ["user", "change"] },
  });
}

function web(at, ip, path, query, status, bytes, agent) {
  const d = new Date(at);
  const url = query ? `${path}?${query}` : path;
  const date = `${two(d.getUTCDate())}/${MONTHS[d.getUTCMonth()]}/${d.getUTCFullYear()}:${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())} +0000`;
  add(at, "web-01", {
    index: "wazuh-events-v5-applications", location: "/var/log/httpd/access_log",
    integration: { category: "applications", name: "apache-http" }, decoders: ["decoder/apache-access/0"],
    source: { ip, address: ip }, related: { ip: [ip] }, service: { type: "apache" }, user_agent: { original: agent },
    url: { path, original: url, ...(query && { query }) },
    http: { version: "1.1", request: { method: "GET" }, response: { status_code: status, body: { bytes } } },
    event: { action: "http-request", category: ["web"], type: ["access"], dataset: "apache-access", outcome: status < 400 ? "success" : "failure", original: `${ip} - - [${date}] "GET ${url} HTTP/1.1" ${status} ${bytes} "-" "${agent}"` },
  });
}

const ago = (hours, minutes = 0) => NOW - hours * HOUR + minutes * MINUTE;

// La vie normale.
for (let h = 23; h >= 0; h--) {
  for (const machine of Object.keys(MACHINES)) {
    auth(ago(h, 1) - HOUR + int(0, 50) * 1_000, machine, "CRON", "pam_unix(cron:session): session opened for user root(uid=0) by (uid=0)", {
      users: ["root"], user: { id: "0", effective: { id: "0", name: "root" } },
      event: { action: "session-started", category: ["session"], outcome: "success", type: ["start"] },
    });
  }
  for (let i = 0; i < 8; i++) web(ago(h) - int(1, 59) * MINUTE, `198.51.100.${int(60, 240)}`, pick(["/", "/produits", "/panier", "/contact"]), "", 200, int(400, 9_000), "Mozilla/5.0");
}
for (let h = 22; h >= 2; h -= 4) for (const machine of ["web-01", "web-02"]) login(ago(h, int(0, 20)), machine, "deploy", "10.0.0.40", "publickey", 1004, 2);
for (const [h, user, ip, uid] of [[22, "lea", "198.51.100.24", 1002], [21, "karim", "198.51.100.37", 1003], [18, "nadia", "198.51.100.41", 1005], [16, "lea", "198.51.100.24", 1002], [4, "karim", "198.51.100.37", 1003], [3, "lea", "198.51.100.24", 1002]]) {
  login(ago(h), "bastion", user, ip, "publickey", uid, 40);
}
for (const [h, machine, user, command] of [[21.8, "web-01", "lea", "/usr/bin/dnf upgrade -y"], [21.5, "web-02", "lea", "/usr/bin/dnf upgrade -y"], [20.7, "web-01", "karim", "/usr/bin/systemctl restart httpd"], [15.8, "web-02", "lea", "/usr/bin/systemctl reload httpd"], [3.8, "sauvegarde", "karim", "/usr/bin/df -h /srv"], [2.7, "web-01", "lea", "/usr/bin/systemctl status httpd"]]) sudo(ago(h), machine, user, command);
failed(ago(18, -1), "bastion", "nadia", "198.51.100.41", true);
newAccount(ago(20), "web-02", "stagiaire", 1011);

// Le bruit : supervision mal configurée, et le fond permanent d'Internet.
for (let i = 1; i <= 143; i++) failed(NOW - i * 10 * MINUTE, "db-01", "supervision", "10.0.0.9", true);
for (let i = 0; i < 90; i++) failed(NOW - int(5, 1_430) * MINUTE, pick(["web-01", "web-02", "bastion"]), pick(["root", "admin", "test", "ubuntu", "pi", "guest"]), `192.0.2.${int(1, 45)}`, false);

// Deux attaques bruyantes et sans effet.
for (let i = 0; i < 420; i++) failed(ago(14) + i * 6_400 + int(0, 3_000), "web-01", pick(["root", "admin", "oracle", "postgres", "mysql", "test", "ftp", "git", "jenkins", "tomcat"]), "203.0.113.12", false);
for (let i = 0; i < 60; i++) web(ago(12) + i * 11_000, "203.0.113.50", "/produits", `id=${i}%20UNION%20SELECT%20login,mdp%20FROM%20clients--`, 404, 312, "sqlmap/1.8");

// L'intrusion : lente, discrète, réussie.
for (let i = 0; i < 30; i++) failed(ago(11) + i * 6 * MINUTE + int(0, 90_000), "bastion", ["lea", "karim", "nadia"][i % 3], "203.0.113.77", true);
login(ago(8), "bastion", "karim", "203.0.113.77", "password", 1003, 35);
login(ago(8, 10), "db-01", "karim", "10.0.0.5", "password", 1003, 22);
sudo(ago(8, 13), "db-01", "karim", "/usr/bin/tar czf /tmp/.cache.tgz /var/lib/pgsql");
sudo(ago(8, 17), "db-01", "karim", "/usr/sbin/useradd -m svc-backup");
newAccount(ago(8, 17) + 1_000, "db-01", "svc-backup", 1012);
auth(ago(8, 18), "db-01", "usermod", "add 'svc-backup' to group 'wheel'", {
  users: ["svc-backup"], user: { target: { name: "svc-backup" } }, group: { name: "wheel" },
  event: { action: "user-added-to-group", category: ["iam"], outcome: "success", type: ["group", "change"] },
});
login(ago(2), "bastion", "karim", "203.0.113.91", "password", 1003, 25);
login(ago(2, 6), "db-01", "svc-backup", "10.0.0.5", "password", 1012, 15);
sudo(ago(2, 9), "db-01", "svc-backup", "/usr/bin/tar czf /tmp/.cache2.tgz /var/lib/pgsql");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// Un indexer qui vient de démarrer refuse parfois une requête (429) : curl la représente.
const curl = (path, body, type = "application/json") =>
  JSON.parse(
    execFileSync("curl", ["-f", "-m", "60", "--retry", "10", "--retry-delay", "2", "-X", "POST", `https://indexer:9200${path}`, "-H", `content-type: ${type}`, "--data-binary", "@-"], {
      input: body,
      maxBuffer: 64e6,
      stdio: ["pipe", "pipe", "ignore"],
    }).toString() || "{}",
  );
const count = (kind) => curl(`/wazuh-${kind}-v5-*/_count`, JSON.stringify({ query: { prefix: { "wazuh.event.id": "00000000-0000-4000-8000-" } } })).count;

if (count("events") >= events.length) {
  console.log("La journée est déjà dans l'indexer.");
  process.exit(0);
}
events.sort((a, b) => a[1]["@timestamp"].localeCompare(b[1]["@timestamp"]));
// Par paquets, avec un identifiant fixe : un envoi repris ne crée pas de doublon (409).
for (let i = 0; i < events.length; i += 250) {
  const lines = events.slice(i, i + 250).flatMap(([index, doc]) => [JSON.stringify({ create: { _index: index, _id: doc.wazuh.event.id } }), JSON.stringify(doc)]);
  for (let attempt = 1; ; attempt++) {
    const { items } = curl("/_bulk?filter_path=items.*.status,items.*.error", `${lines.join("\n")}\n`, "application/x-ndjson");
    const refused = items.map((item) => item.create).filter(({ status }) => status !== 201 && status !== 409);
    if (!refused.length) break;
    if (attempt === 10) throw new Error(`Enregistrement refusé : ${JSON.stringify(refused[0])}`);
    await sleep(2_000);
  }
}
curl("/wazuh-events-v5-*/_refresh", "");
console.log(`${events.length} événements enregistrés, sur 24 heures et cinq machines.`);

// Les détecteurs concernés passent tout de suite, sans attendre leur tour (toutes les deux minutes).
const detectors = curl("/_plugins/_security_analytics/detectors/_search", JSON.stringify({ size: 100, query: { match_all: {} } })).hits.hits.map((hit) => hit._source);
for (const { name, enabled, workflow_ids: ids = [] } of detectors) {
  if (enabled && (name === "apache-http" || name === "linux" || name.startsWith("normalized-"))) for (const id of ids) curl(`/_plugins/_alerting/workflows/${id}/_execute`, "");
}
// Les findings sont enregistrés par paquets, toutes les cinq secondes.
let previous = -1;
for (let i = 0, stable = 0; i < 75 && stable < 8; i++) {
  await sleep(1_000);
  curl("/wazuh-findings-v5-*/_refresh", "");
  const total = count("findings");
  stable = total > 0 && total === previous ? stable + 1 : 0;
  previous = total;
}
console.log(`${previous} findings produits par les détecteurs.`);
