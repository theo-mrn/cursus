#!/bin/sh
# Démarre VS Code (port 3000, protégé par un jeton) puis garde le conteneur en vie.
# Le jeton est fourni par le service sandbox (variable VSCODE_TOKEN) ; sans jeton, pas d'éditeur.
if [ -n "$VSCODE_TOKEN" ]; then
  printf '%s' "$VSCODE_TOKEN" > /run/vscode-token
  chmod 600 /run/vscode-token
  unset VSCODE_TOKEN
  /opt/openvscode-server/bin/openvscode-server \
    --host 0.0.0.0 --port 3000 \
    --connection-token-file /run/vscode-token \
    ${VSCODE_BASE_PATH:+--server-base-path "$VSCODE_BASE_PATH"} \
    --server-data-dir "$VSCODE_DATA" \
    --user-data-dir "$VSCODE_DATA/user" \
    --extensions-dir "$VSCODE_DATA/extensions" \
    --default-folder /root \
    --telemetry-level off \
    --disable-workspace-trust \
    > /var/log/vscode.log 2>&1 &
fi
exec sleep infinity
