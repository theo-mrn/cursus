#!/usr/bin/env bash
# Démarre une image de Cursus avec les mêmes restrictions que dans deploy/k3s, et vérifie qu'elle répond.
#   .github/scripts/essayer-image.sh <web|migrate|sandbox|docker> <image>
set -euo pipefail

nom=${1:?usage : $0 <web|migrate|sandbox|docker> <image>}
image=${2:?image manquante}
id="cursus-essai-$$"
restreint=(--cap-drop ALL --security-opt no-new-privileges)

nettoyer() {
  code=$?
  if [ "$code" -ne 0 ]; then docker logs --tail 50 "$id" 2>&1 || true; fi
  docker rm -fv "$id" "$id-db" >/dev/null 2>&1 || true
  docker network rm "$id" >/dev/null 2>&1 || true
  exit "$code"
}
trap nettoyer EXIT

# attendre <secondes> <commande…> : réessaie jusqu'à ce que la commande réussisse.
attendre() {
  local fin=$((SECONDS + $1)); shift
  until "$@" >/dev/null 2>&1; do
    if [ "$SECONDS" -ge "$fin" ]; then echo "Pas de réponse : $*" >&2; return 1; fi
    sleep 1
  done
}

adresse() { echo "http://$(docker port "$id" "$1/tcp" | head -1)"; }
sandbox_pret() { grep -q '"ok":true' <<<"$(curl -fsS "$url/health")"; }

case $nom in
  web)
    docker run -d --name "$id" --user 100:101 "${restreint[@]}" -m 512m -p 127.0.0.1::3000 "$image" >/dev/null
    attendre 60 curl -fsS "$(adresse 3000)/icon.svg"
    ;;
  migrate)
    docker network create "$id" >/dev/null
    docker run -d --name "$id-db" --network "$id" -e POSTGRES_PASSWORD=essai postgres:17-alpine >/dev/null
    attendre 60 docker exec "$id-db" pg_isready -h 127.0.0.1 -U postgres
    docker run --name "$id" --network "$id" --user 1000:1000 "${restreint[@]}" -m 512m -w /repo/apps/web \
      -e DATABASE_URL="postgres://postgres:essai@$id-db:5432/postgres" "$image" node_modules/.bin/drizzle-kit push
    tables=$(docker exec "$id-db" psql -U postgres -Atc "select count(*) from pg_tables where schemaname = 'public'")
    if [ "$tables" -eq 0 ]; then echo "La migration n'a créé aucune table." >&2; exit 1; fi
    ;;
  sandbox)
    docker run -d --name "$id" "${restreint[@]}" -m 512m -p 127.0.0.1::4000 \
      -v /var/run/docker.sock:/var/run/docker.sock --group-add "$(stat -c %g /var/run/docker.sock)" "$image" >/dev/null
    url=$(adresse 4000)
    attendre 60 sandbox_pret
    ;;
  docker)
    # Le partage du socket et les limites reprennent labs.yaml.
    docker run -d --name "$id" --privileged -m 4g --cpus 1.8 -e DOCKER_TLS_CERTDIR= -v /shared -v /var/lib/docker "$image" >/dev/null
    attendre 90 docker exec "$id" docker -H unix:///shared/docker.sock info
    docker exec "$id" docker run --rm busybox:1.37 true
    ;;
  *) echo "Image inconnue : $nom" >&2; exit 2 ;;
esac
echo "✓ $nom démarre et répond"
