# Indexer Wazuh des labs : image officielle, sans les bases de CVE et d'IOC (220 Mo, 1,6 million de
# documents à indexer au démarrage). Les règles et décodeurs embarqués restent.
FROM wazuh/wazuh-indexer:5.0.0
RUN microdnf install -y --setopt=install_weak_deps=0 --nodocs procps-ng iproute less \
 && microdnf clean all \
 && cd /usr/share/wazuh-indexer/plugins/wazuh-indexer-content-manager/snapshots && rm vulnerabilities.zip iocs.zip
