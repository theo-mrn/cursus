#!/bin/bash
# Compte les Secrets d'etcd par préfixe de stockage : « (clair) » ou k8s:enc:<fournisseur>:v1:<clé>.
# Usage : bash ~/etat-chiffrement.sh   (depuis le poste : passe par kubectl exec dans le Pod etcd)
E="kubectl -n kube-system exec etcd-controlplane -- etcdctl --endpoints=https://127.0.0.1:2379 --cacert=/etc/kubernetes/pki/etcd/ca.crt --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key"
for k in $($E get /registry/secrets/ --prefix --keys-only | grep .); do
  $E get "$k" --print-value-only > /tmp/valeur
  if grep -aq '^k8s:enc:' /tmp/valeur; then
    head -c 60 /tmp/valeur | tr -c '[:print:]' '.' | cut -d: -f1-5
  else
    echo "(clair)"
  fi
done | sort | uniq -c
