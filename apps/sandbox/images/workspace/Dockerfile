# Poste de travail de l'apprenant : terminal web + VS Code (openvscode-server),
# relié au cluster kubeadm (ou aux machines Wazuh) du lab par un réseau Docker dédié.
# Base Debian : les serveurs VS Code ont besoin de la glibc (pas d'Alpine).
FROM debian:trixie-slim

ARG KUBECTL_VERSION=v1.36.5
ARG OPENVSCODE_VERSION=v1.109.5
ARG HELM_VERSION=v4.3.2

RUN apt-get update \
 && apt-get install -y --no-install-recommends bash-completion ca-certificates curl git jq less nano openssh-client openssl procps sshpass tini vim-tiny \
 && rm -rf /var/lib/apt/lists/* \
 && ARCH="$(dpkg --print-architecture)" \
 && case "$ARCH" in arm64) VS_ARCH=arm64 ;; amd64) VS_ARCH=x64 ;; *) echo "arch non supportée : $ARCH" && exit 1 ;; esac \
 && curl -fsSL -o /usr/local/bin/kubectl "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/${ARCH}/kubectl" \
 && chmod +x /usr/local/bin/kubectl \
 && kubectl completion bash > /usr/share/bash-completion/completions/kubectl \
 && ln -sf /usr/bin/vim.tiny /usr/local/bin/vim \
 && curl -fsSL "https://get.helm.sh/helm-${HELM_VERSION}-linux-${ARCH}.tar.gz" | tar -xz -C /usr/local/bin --strip-components=1 "linux-${ARCH}/helm" \
 && helm completion bash > /usr/share/bash-completion/completions/helm \
 && curl -fsSL "https://github.com/gitpod-io/openvscode-server/releases/download/openvscode-server-${OPENVSCODE_VERSION}/openvscode-server-${OPENVSCODE_VERSION}-linux-${VS_ARCH}.tar.gz" \
    | tar -xz -C /opt \
 && mv /opt/openvscode-server-* /opt/openvscode-server

# Données de VS Code hors de /root : le dossier de l'apprenant reste propre.
ENV VSCODE_DATA=/opt/vscode
RUN /opt/openvscode-server/bin/openvscode-server --extensions-dir $VSCODE_DATA/extensions \
      --install-extension redhat.vscode-yaml \
      --install-extension ms-kubernetes-tools.vscode-kubernetes-tools \
 || /opt/openvscode-server/bin/openvscode-server --extensions-dir $VSCODE_DATA/extensions --install-extension redhat.vscode-yaml

# Réglages par défaut (thème, YAML Kubernetes, pas d'IA ni de télémétrie ni de page d'accueil),
# injectés dans la page web de VS Code : ils s'appliquent dès le premier affichage.
COPY vscode-defaults.json patch-defaults.mjs /tmp/
RUN /opt/openvscode-server/node /tmp/patch-defaults.mjs /opt/openvscode-server/out/server-main.js /tmp/vscode-defaults.json \
 && rm /tmp/vscode-defaults.json /tmp/patch-defaults.mjs
# Réglages « machine » lus côté serveur (certaines extensions ne regardent que ceux-là).
COPY machine-settings.json $VSCODE_DATA/user/Machine/settings.json
COPY start.sh /usr/local/bin/start-workspace
COPY bashrc /root/.bashrc
COPY vimrc /root/.vimrc
RUN chmod +x /usr/local/bin/start-workspace

WORKDIR /root
EXPOSE 3000
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["start-workspace"]
