#!/bin/bash
# Met à jour le code du contrôleur dans le cluster, puis le redémarre.
# Usage : bash /root/site/deployer.sh
set -euo pipefail
kubectl -n site-system create configmap site-code --from-file=/root/site/code/ --dry-run=client -o yaml | kubectl apply -f - >/dev/null
kubectl -n site-system rollout restart deployment/site-controleur >/dev/null
kubectl -n site-system rollout status deployment/site-controleur --timeout=90s
