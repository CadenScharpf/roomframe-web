#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
compose=(docker compose -f docker-compose.yml -f docker-compose.dev.yml)
if [[ -n ${ROOMFRAME_WEB_CA_FILE:-} ]]; then
  compose+=(-f docker-compose.ca.yml -f docker-compose.dev-ca.yml)
fi
exec "${compose[@]}" up --build "$@"
