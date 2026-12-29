#!/bin/sh
set -eu
# Un conteneur privilégié voit les cgroups de l'hôte : sans ceci, Docker rangerait les labs hors du Pod,
# sans limite de mémoire ni de CPU. On isole la vue des cgroups avant de lancer Docker.
if [ "${1:-}" != isolated ]; then
  exec unshare --cgroup sh "$0" isolated
fi
umount /sys/fs/cgroup
mount -t cgroup2 cgroup2 /sys/fs/cgroup
if [ "$(cat /sys/fs/cgroup/memory.max)" = max ]; then
  echo "Limite mémoire du Pod introuvable : Docker n'est pas démarré." >&2
  exit 1
fi

# Kubernetes dans Docker ouvre beaucoup de watchers inotify. Réglage de l'hôte,
# seulement relevé, jamais baissé ; il revient à sa valeur d'origine au redémarrage du nœud.
raise() {
  if [ "$(cat "$1")" -lt "$2" ]; then echo "$2" > "$1"; fi
}
raise /proc/sys/fs/inotify/max_user_instances 512
raise /proc/sys/fs/inotify/max_user_watches 524288
# L'indexer Wazuh (OpenSearch) refuse de démarrer en dessous.
raise /proc/sys/vm/max_map_count 262144

# Le réseau des Pods (WireGuard) a une MTU inférieure à 1500 : les réseaux Docker doivent la suivre,
# sinon les téléchargements des labs se figent.
mtu=$(cat /sys/class/net/eth0/mtu)

# Second socket dans un volume partagé avec le service ; le chien de garde utilise celui par défaut.
exec dockerd-entrypoint.sh dockerd \
  --host=unix:///var/run/docker.sock \
  --host=unix:///shared/docker.sock \
  --mtu="$mtu" \
  --default-network-opt=bridge=com.docker.network.driver.mtu="$mtu" \
  --log-opt=max-size=10m --log-opt=max-file=2
