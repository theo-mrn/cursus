#!/usr/bin/env bash
# Accueillir une équipe en une commande : bash nouvelle-equipe.sh <nom> [s|m|l]
# Crée (ou met à jour) le namespace <nom>, étiqueté pour la plateforme. Tes politiques font le reste.
set -euo pipefail
nom=${1:?usage : bash nouvelle-equipe.sh <nom> [s|m|l]}
taille=${2:-s}
kubectl apply -f - <<YAML
apiVersion: v1
kind: Namespace
metadata:
  name: ${nom}
  labels:
    cursus.dev/equipe: ${nom}
    cursus.dev/taille: ${taille}
YAML
