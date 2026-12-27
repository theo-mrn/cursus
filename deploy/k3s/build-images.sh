#!/usr/bin/env bash
# Construit les images de Cursus pour les nœuds du cluster (amd64).
#   deploy/k3s/build-images.sh v1          construit seulement
#   deploy/k3s/build-images.sh v1 --push   construit puis publie sur ghcr.io (docker login ghcr.io avant)
# Mettre ensuite le même tag dans kustomization.yaml.
set -euo pipefail
cd "$(dirname "$0")/../.."

tag=${1:?usage : $0 <tag> [--push]}
registry=${REGISTRY:-ghcr.io/theo-mrn}

build() {
  local name=$1; shift
  echo "→ $registry/$name:$tag"
  docker build --platform linux/amd64 -t "$registry/$name:$tag" "$@"
}

build cursus-docker deploy/k3s/docker
build cursus-sandbox -f apps/sandbox/Dockerfile .
build cursus-migrate -f apps/web/Dockerfile --target deps .
# URL vide : le navigateur joint les labs sur la même origine que le site (voir ingress.yaml).
build cursus-web -f apps/web/Dockerfile --build-arg NEXT_PUBLIC_SANDBOX_URL= .

if [ "${2:-}" = --push ]; then
  for name in cursus-docker cursus-sandbox cursus-migrate cursus-web; do docker push "$registry/$name:$tag"; done
fi
