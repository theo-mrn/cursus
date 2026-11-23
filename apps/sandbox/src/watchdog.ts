import { config } from "./config.ts";
import { docker, imageExists, pullImage } from "./docker.ts";

/**
 * Chien de garde des labs, indépendant de ce service : un petit conteneur (docker:cli) qui
 * tourne tant qu'il existe des ressources de lab, et qui les supprime si :
 * - ce service, vu vivant au moins une fois, ne répond plus pendant WATCHDOG_DOWN_MIN minutes
 *   (plantage, arrêt brutal, kill -9) ;
 * - un lab dépasse son échéance (étiquette cursus.sandbox.deadline : durée de vie max + marge).
 * Il s'arrête de lui-même quand il n'y a plus aucun lab. Rien d'autre que les ressources
 * étiquetées cursus.sandbox.session n'est touché.
 */
const NAME = "cursus-labs-watchdog";
const IMAGE = process.env.WATCHDOG_IMAGE ?? "docker:27-cli";
/** Santé du service vue depuis un conteneur (Docker Desktop : host.docker.internal mène à la machine). */
const HEALTH_URL = process.env.WATCHDOG_HEALTH_URL ?? `http://host.docker.internal:${config.port}/health`;
const DOWN_CHECKS = Math.round((Number(process.env.WATCHDOG_DOWN_MIN ?? 3) * 60) / 20);

export const DEADLINE_LABEL = `${config.label}.deadline`;
const SESSION_FILTER = `label=${config.label}.session`;

const SCRIPT = `
seen=0; down=0; had=0; idle=0
cleanup() {
  ids=$(docker ps -aq --filter "${SESSION_FILTER}")
  [ -n "$ids" ] && docker rm -f -v $ids >/dev/null 2>&1
  nets=$(docker network ls -q --filter "${SESSION_FILTER}")
  [ -n "$nets" ] && docker network rm $nets >/dev/null 2>&1
}
while true; do
  if wget -q -T 5 -O /dev/null "$HEALTH_URL"; then seen=1; down=0
  elif [ "$seen" = 1 ]; then down=$((down + 1)); fi
  if [ "$down" -ge "$DOWN_CHECKS" ]; then echo "service injoignable : suppression des labs"; cleanup; exit 0; fi
  now=$(date +%s)
  for c in $(docker ps -aq --filter "${SESSION_FILTER}"); do
    dl=$(docker inspect -f '{{index .Config.Labels "${DEADLINE_LABEL}"}}' "$c" 2>/dev/null)
    if [ -n "$dl" ] && [ "$now" -gt "$dl" ]; then echo "échéance dépassée : $c"; docker rm -f -v "$c" >/dev/null 2>&1; had=1; fi
  done
  # Fin : plus aucun conteneur de lab depuis deux passages (après en avoir vu un ; ou rien depuis
  # 10 min). On s'arrête SANS rien supprimer : un lab peut être en train de naître (son réseau est
  # créé avant ses conteneurs), et le supprimer ferait échouer son démarrage.
  if [ -n "$(docker ps -aq --filter "${SESSION_FILTER}")" ]; then had=1; idle=0; else idle=$((idle + 1)); fi
  if { [ "$had" = 1 ] && [ "$idle" -ge 2 ]; } || [ "$idle" -ge 30 ]; then exit 0; fi
  sleep 20
done
`;

/** Démarre le chien de garde s'il ne tourne pas déjà. Ne lève jamais : c'est un filet de sécurité. */
export async function ensureWatchdog() {
  try {
    const existing = await docker.getContainer(NAME).inspect().catch(() => undefined);
    if (existing?.State.Running) return;
    if (existing) await docker.getContainer(NAME).remove({ force: true });
    if (!(await imageExists(IMAGE))) await pullImage(IMAGE);
    const container = await docker.createContainer({
      name: NAME,
      Image: IMAGE,
      Entrypoint: ["sh", "-c", SCRIPT],
      Env: [`HEALTH_URL=${HEALTH_URL}`, `DOWN_CHECKS=${DOWN_CHECKS}`],
      Labels: {
        [config.label]: "watchdog",
        "com.docker.compose.project": config.labsProject,
        "com.docker.compose.service": "watchdog",
        "com.docker.compose.container-number": "1",
        "com.docker.compose.oneoff": "False",
      },
      HostConfig: {
        AutoRemove: true,
        Binds: ["/var/run/docker.sock:/var/run/docker.sock"],
        ExtraHosts: ["host.docker.internal:host-gateway"],
        Memory: 32 * 1024 * 1024,
      },
    });
    await container.start();
  } catch (err) {
    console.warn(`chien de garde des labs indisponible : ${(err as Error).message}`);
  }
}
