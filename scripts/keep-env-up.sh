#!/usr/bin/env bash
# Mantiene la VM Podman y Compose (shell :4200, cuentas :4201, gestion :4202).
set +e
SOCK_PATH="${PODMAN_API_SOCK:-/var/folders/51/mhwp4klx7ks9slymckltr_140000gn/T/podman/podman-machine-default-api.sock}"
SOCK="unix://$SOCK_PATH"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LOG="${SO_ENV_LOG:-/tmp/so-env-up.log}"

log() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*"; }

http_code() {
  curl -s -m 2 -o /dev/null -w "%{http_code}" "$1" 2>/dev/null || printf '000'
}

ensure_machine() {
  unset DOCKER_HOST CONTAINER_HOST
  if [ -S "$SOCK_PATH" ] && DOCKER_HOST="$SOCK" podman info >/dev/null 2>&1; then
    export DOCKER_HOST="$SOCK"
    export CONTAINER_HOST="$SOCK"
    return 0
  fi
  if podman info >/dev/null 2>&1; then
    return 0
  fi
  log "machine down -> start"
  podman machine stop >/dev/null 2>&1
  sleep 2
  podman machine start
  for _ in $(seq 1 40); do
    if [ -S "$SOCK_PATH" ] && DOCKER_HOST="$SOCK" podman info >/dev/null 2>&1; then
      export DOCKER_HOST="$SOCK"
      export CONTAINER_HOST="$SOCK"
      log "machine ready"
      return 0
    fi
    sleep 1
  done
  log "machine FAILED"
  return 1
}

patch_manifest() {
  DOCKER_HOST="$SOCK" podman exec soluciones-oficina-shell-1 sh -c 'cat > /usr/share/nginx/html/assets/federation.manifest.json <<EOF
{
  "mf-cuentas": "http://localhost:4201/remoteEntry.json?v=20260803a",
  "mf-gestion": "http://localhost:4202/remoteEntry.json?v=20260803a"
}
EOF' 2>/dev/null
}

ensure_compose() {
  cd "$ROOT" || return 1
  export DOCKER_HOST="$SOCK"
  export CONTAINER_HOST="$SOCK"
  local code
  code="$(http_code http://127.0.0.1:4200/)"
  if [ "$code" = "200" ]; then
    return 0
  fi
  log "compose up (shell was $code)"
  podman compose up -d --force-recreate
  sleep 3
  patch_manifest
  code="$(http_code http://127.0.0.1:4200/)"
  log "shell HTTP=$code cuentas=$(http_code http://127.0.0.1:4201/) gestion=$(http_code http://127.0.0.1:4202/)"
}

exec > >(tee -a "$LOG") 2>&1
log "supervisor start pid=$$ root=$ROOT"
ensure_machine && ensure_compose

while true; do
  ensure_machine
  DOCKER_HOST="$SOCK" podman info >/dev/null 2>&1 || true
  if [ "$(http_code http://127.0.0.1:4200/)" != "200" ] \
    || [ "$(http_code http://127.0.0.1:4201/)" != "200" ] \
    || [ "$(http_code http://127.0.0.1:4202/)" != "200" ]; then
    log "service lost -> recover"
    ensure_compose
  fi
  sleep 8
done
