#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

compose=(docker compose)
if [[ -n ${ROOMFRAME_WEB_ENV_FILE:-} ]]; then
  compose+=(--env-file "$ROOMFRAME_WEB_ENV_FILE")
fi
compose+=(-f docker-compose.yml)
if [[ -n ${ROOMFRAME_WEB_CA_FILE:-} ]]; then
  compose+=(-f docker-compose.ca.yml)
fi
if [[ ${1:-} == --ingress ]]; then
  compose+=(-f docker-compose.ingress.yml)
  shift
fi
exec "${compose[@]}" up -d --build --wait "$@"
