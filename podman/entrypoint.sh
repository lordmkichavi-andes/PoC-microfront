#!/bin/sh
# entrypoint.sh — Reemplaza los placeholders en federation.manifest.json
# con las URLs reales pasadas como variables de entorno.
#
# Usar con la shell (host):
#   podman run -e MF_CUENTAS_URL=http://192.168.1.100:4201 ...
#   podman run -e MF_GESTION_URL=http://192.168.1.100:4202 ...
#
# Si la variable no está definida, se usa el valor del placeholder original
# (útil para desarrollo local con Compose).

set -e

MANIFEST="/usr/share/nginx/html/assets/federation.manifest.json"

if [ -f "$MANIFEST" ]; then
    # Reemplazar placeholder de mf-cuentas si existe la variable
    if [ -n "$MF_CUENTAS_URL" ]; then
        sed -i "s|http://localhost:4201|${MF_CUENTAS_URL}|g" "$MANIFEST"
        echo "[entrypoint] MF_CUENTAS_URL → ${MF_CUENTAS_URL}"
    fi

    # Reemplazar placeholder de mf-gestion si existe la variable
    if [ -n "$MF_GESTION_URL" ]; then
        sed -i "s|http://localhost:4202|${MF_GESTION_URL}|g" "$MANIFEST"
        echo "[entrypoint] MF_GESTION_URL → ${MF_GESTION_URL}"
    fi

    echo "[entrypoint] Manifest actualizado:"
    cat "$MANIFEST"
fi

# NOTA: nginx -g "daemon off" lo ejecuta el entrypoint oficial de nginx.
# Este script solo modifica el manifest antes de que nginx arranque.
