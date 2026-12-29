# Manager Wazuh des labs : image officielle, plus les outils de base pour regarder ce qui tourne.
# La recherche de vulnérabilités est coupée : elle attendrait sans fin une base de CVE que l'indexer
# des labs n'a pas, et retiendrait l'inventaire des paquets.
FROM wazuh/wazuh-manager:5.0.0
RUN microdnf install -y --setopt=install_weak_deps=0 --nodocs procps-ng iproute less vim-minimal \
 && microdnf clean all \
 && sed -i '/<vulnerability-detection>/,/<\/vulnerability-detection>/ s#<enabled>yes#<enabled>no#' /etc/wazuh-manager/wazuh-manager.conf \
 && grep -A1 '<vulnerability-detection>' /etc/wazuh-manager/wazuh-manager.conf | grep -q '<enabled>no'
