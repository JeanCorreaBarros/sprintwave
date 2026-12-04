#!/bin/sh
# Hostings como Easypanel montan el volumen de datos como root: le damos permiso
# al usuario "node" y luego arrancamos la app sin privilegios.
set -e
mkdir -p "${DATA_DIR:-/app/data}"
chown -R node:node "${DATA_DIR:-/app/data}" 2>/dev/null || true
exec su-exec node "$@"
