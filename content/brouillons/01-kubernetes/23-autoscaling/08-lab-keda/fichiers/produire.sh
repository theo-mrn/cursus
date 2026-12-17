#!/bin/sh
# Dépose des travaux dans une liste Redis du lab.
# Usage : sh ~/produire.sh [nombre] [liste]     (par défaut : 20 travaux dans « travaux »)
n=${1:-20}
liste=${2:-travaux}
kubectl exec deploy/redis -- sh -c "for i in \$(seq 1 $n); do echo \"RPUSH $liste travail-\$i\"; done | redis-cli --no-auth-warning -a \"\$REDIS_PASSWORD\"" >/dev/null || exit 1
echo "$n travaux ajoutés à la liste $liste (longueur : $(kubectl exec deploy/redis -- sh -c "redis-cli --no-auth-warning -a \"\$REDIS_PASSWORD\" LLEN $liste"))"
