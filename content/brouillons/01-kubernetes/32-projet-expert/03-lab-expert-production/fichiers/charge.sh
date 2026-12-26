#!/usr/bin/env bash
# Règle la charge sur l'api de paiement : bash charge.sh <n>
# n générateurs (Deployment trafic), environ 8 requêtes/s chacun. 1 = le trafic normal.
set -euo pipefail
n=${1:?usage : bash charge.sh <nombre de générateurs>}
kubectl -n paiement scale deployment trafic --replicas="$n"
kubectl -n paiement rollout status deployment trafic --timeout=60s
