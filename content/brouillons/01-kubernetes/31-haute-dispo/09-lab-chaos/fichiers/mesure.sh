#!/bin/bash
# mesure.sh [secondes] : interroge la vitrine 10 fois par seconde (par le NodePort du control plane)
# et affiche la disponibilité vue par un client. Une requête compte comme réussie si elle reçoit
# un 200 en moins d'une seconde.
duree=${1:-20}
url=${URL:-http://controlplane:30080/}
fin=$(( $(date +%s) + duree ))
ok=0; ko=0
while [ "$(date +%s)" -lt "$fin" ]; do
  code=$(curl -s -o /dev/null -m 1 -w '%{http_code}' "$url" || true)
  if [ "$code" = 200 ]; then ok=$((ok + 1)); printf '.'; else ko=$((ko + 1)); printf 'x'; fi
  sleep 0.1
done
echo
total=$((ok + ko))
echo "requêtes : $total, réussies : $ok, échouées : $ko"
if [ "$total" -gt 0 ]; then echo "disponibilité : $(( ok * 1000 / total / 10 )),$(( ok * 1000 / total % 10 )) %"; fi
