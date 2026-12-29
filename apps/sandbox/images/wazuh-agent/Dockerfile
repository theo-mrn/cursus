# Machine surveillée des labs Wazuh : agent officiel (Amazon Linux 2023), plus ce qu'un vrai
# serveur aurait : SSH, sudo et un journal d'authentification (/var/log/secure).
# alice a un mot de passe connu (« cursus ») : la machine n'est joignable que depuis son lab.
FROM wazuh/wazuh-agent:5.0.0
RUN microdnf install -y --setopt=install_weak_deps=0 --nodocs openssh-server openssh-clients rsyslog sudo procps-ng iproute hostname less vim-minimal \
 && microdnf clean all \
 && ssh-keygen -A \
 && useradd -m -s /bin/bash alice \
 && useradd -m -s /bin/bash bob \
 && echo 'alice:cursus' | chpasswd \
 && printf 'PasswordAuthentication yes\nPermitRootLogin prohibit-password\nUseDNS no\nMaxStartups 50\nPerSourcePenalties no\n' > /etc/ssh/sshd_config.d/00-cursus.conf \
 && { /usr/sbin/sshd -t || { sed -i '/PerSourcePenalties/d' /etc/ssh/sshd_config.d/00-cursus.conf && /usr/sbin/sshd -t; }; }
# Second SSH, réservé aux vérifications du lab (clé posée au démarrage) : sans PAM ni journal, il ne crée aucun événement.
COPY sshd-lab.conf /etc/ssh/sshd-lab.conf
COPY rsyslog.conf /etc/rsyslog.conf
# Le journal d'authentification n'est pas surveillé par défaut sur cette image : on l'ajoute, comme sur un vrai serveur.
COPY collecte.xml /tmp/collecte.xml
RUN cat /tmp/collecte.xml >> /var/ossec/etc/ossec.conf && rm /tmp/collecte.xml
COPY demarrer.sh /usr/local/bin/demarrer-machine
RUN chmod +x /usr/local/bin/demarrer-machine
