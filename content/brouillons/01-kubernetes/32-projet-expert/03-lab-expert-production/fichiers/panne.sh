#!/usr/bin/env bash
# Panne injectée dans l'api de paiement : bash panne.sh on | off | etat
# « on » fait répondre 500 à toute l'API de chaque Pod api (fault injection de podinfo : POST /fault_injection/enable).
# Les sondes et /metrics ne sont pas touchées : Kubernetes ne voit rien, seuls les utilisateurs (et tes métriques) le voient.
# Les appels partent du Pod trafic (même namespace : la NetworkPolicy de l'équipe les laisse passer).
set -euo pipefail
action=${1:?usage : bash panne.sh on|off|etat}
case $action in
  on) chemin=enable; methode=POST ;;
  off) chemin=disable; methode=POST ;;
  etat) chemin=status; methode=GET ;;
  *) echo "usage : bash panne.sh on|off|etat" >&2; exit 2 ;;
esac
for pod in $(kubectl -n paiement get pods -l app=api --field-selector=status.phase=Running -o jsonpath='{range .items[*]}{.metadata.name}={.status.podIP}{" "}{end}'); do
  ip=${pod#*=}
  if [ "$methode" = POST ]; then
    r=$(kubectl -n paiement exec deploy/trafic -- wget -qO- -T 3 --post-data=x "http://$ip:9898/fault_injection/$chemin" 2>&1 || true)
  else
    r=$(kubectl -n paiement exec deploy/trafic -- wget -qO- -T 3 "http://$ip:9898/fault_injection/$chemin" 2>&1 || true)
  fi
  echo "${pod%%=*} : $r"
done
