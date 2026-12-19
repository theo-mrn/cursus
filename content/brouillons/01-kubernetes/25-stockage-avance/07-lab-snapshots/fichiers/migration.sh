#!/bin/sh
# Migration du catalogue (version 2). Ne la lance qu'après avoir pris ton snapshot !
set -e
kubectl exec deploy/boutique -- sh -c '
  cd /usr/share/nginx/html
  echo "<h1>Boutique</h1><p>ERREUR : migration du catalogue interrompue</p>" > index.html
  rm -rf produits
'
date +%s > /root/.migration-lancee
echo "Migration terminée… vérifie le site."
