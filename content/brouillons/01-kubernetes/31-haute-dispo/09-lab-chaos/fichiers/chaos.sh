#!/bin/bash
# chaos.sh : quelques pannes, sans outil à installer.
#   ./chaos.sh pod                 supprime un Pod de la vitrine, tiré au hasard (arrêt « poli », SIGTERM)
#   ./chaos.sh crash               arrête net le nginx d'un Pod de la vitrine (le conteneur meurt et redémarre,
#                                  sans preStop ni retrait préalable du Service)
#   ./chaos.sh zone <zone>         panne de zone : tous ses nœuds reçoivent la taint chaos=panne:NoExecute,
#                                  leurs Pods sont évincés et ne peuvent plus y revenir
#   ./chaos.sh drain <nœud>        maintenance : kubectl drain (respecte les PodDisruptionBudgets)
#   ./chaos.sh retablir            retire les taints chaos, rouvre tous les nœuds
# À lancer pendant ./mesure.sh, dans un autre terminal.
set -e
ns=boutique
case "$1" in
  pod)
    p=$(kubectl -n $ns get pods -l app=vitrine -o name | shuf -n 1)
    echo "suppression de $p"
    kubectl -n $ns delete "$p" --wait=false
    ;;
  crash)
    p=$(kubectl -n $ns get pods -l app=vitrine --field-selector=status.phase=Running -o name | shuf -n 1)
    echo "plantage de $p"
    # kill -9 1 serait ignoré : le noyau protège le PID 1 de son propre namespace contre SIGKILL.
    # nginx, lui, gère SIGTERM : il s'arrête aussitôt, le conteneur se termine.
    kubectl -n $ns exec "$p" -- sh -c 'kill 1' || true
    ;;
  zone)
    z=${2:?zone manquante (zone-a ou zone-b)}
    for n in $(kubectl get nodes -l topology.kubernetes.io/zone="$z" -o name); do
      kubectl taint node "${n#node/}" chaos=panne:NoExecute --overwrite
    done
    ;;
  drain)
    n=${2:?nœud manquant}
    kubectl drain "$n" --ignore-daemonsets --delete-emptydir-data --timeout=60s
    ;;
  retablir)
    kubectl taint nodes --all chaos- >/dev/null 2>&1 || true
    for n in $(kubectl get nodes -o name); do kubectl uncordon "$n" >/dev/null; done
    echo "nœuds rétablis"
    ;;
  *)
    sed -n '2,11p' "$0"; exit 1
    ;;
esac
