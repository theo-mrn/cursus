# Docker des labs (conteneur privilégié du Pod cursus-sandbox).
FROM docker:29.10.2-dind
# Le unshare de BusyBox ne sait pas isoler les cgroups.
RUN apk add --no-cache util-linux-misc && unshare --help | grep -q -- --cgroup
COPY start.sh /usr/local/bin/cursus-docker
ENTRYPOINT ["sh", "/usr/local/bin/cursus-docker"]
