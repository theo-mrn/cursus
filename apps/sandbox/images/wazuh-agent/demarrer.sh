#!/bin/bash
# Démarre le journal et SSH, puis l'agent Wazuh (point d'entrée de l'image officielle).
touch /var/log/secure /var/log/messages
chmod 600 /var/log/secure /var/log/messages
rm -f /run/rsyslogd.pid
rsyslogd
/usr/sbin/sshd
/usr/sbin/sshd -f /etc/ssh/sshd-lab.conf
# Activité de fond ajoutée par un lab : elle reprend si la machine redémarre.
[ -x /usr/local/bin/activite-du-lab ] && setsid /usr/local/bin/activite-du-lab >/dev/null 2>&1 &
exec /usr/local/bin/tini -- /entrypoint.sh
