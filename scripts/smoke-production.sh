#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
base=${1:-http://127.0.0.1:${ROOMFRAME_WEB_PORT:-18430}}
base=${base%/}
request=(curl --fail --silent --show-error --location --max-time 20)

health=$("${request[@]}" "$base/healthz")
grep -Eq '"status"[[:space:]]*:[[:space:]]*"ok"' <<<"$health" || {
  echo "Unexpected /healthz response" >&2
  exit 1
}

for route in / /examples /docs; do
  html=$("${request[@]}" "$base$route")
  grep -Fiq 'Roomframe' <<<"$html" && grep -Eiq '<h1([ >])' <<<"$html" || {
    echo "Missing server-rendered content at $route" >&2
    exit 1
  }
done

bundle=$(grep -Eo '/assets/[a-zA-Z0-9_./-]+\.js' <<<"$html" | sed -n '1p') || {
  echo "No client bundle found in the docs HTML" >&2
  exit 1
}
mime=$("${request[@]}" --output /dev/null --write-out '%{content_type}' "$base$bundle")
[[ $mime == *javascript* ]] || { echo "Expected JavaScript at $bundle, got $mime" >&2; exit 1; }

manifest=$("${request[@]}" "$base/downloads/SHA256SUMS")
[[ $manifest == "$(cat public/downloads/SHA256SUMS)" ]] || {
  echo "Published download manifest differs from this checkout" >&2
  exit 1
}
while read -r digest file; do
  actual=$("${request[@]}" "$base/downloads/$file" | sha256sum)
  [[ ${actual%% *} == "$digest" ]] || { echo "Checksum mismatch for $file" >&2; exit 1; }
done < public/downloads/SHA256SUMS

echo "Verified $base health, server-rendered pages, JavaScript and downloads."
