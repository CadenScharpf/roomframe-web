# Deploy Roomframe Web

The site runs as one TanStack Start application behind a small nginx gateway. Vite builds the application with Nitro's Node preset. The runtime image runs `node .output/server/index.mjs` as the unprivileged `node` user. The Docker build installs the committed Roomframe archive from `public/downloads/roomframe.tgz`, so it also works in a checkout without the library source.

## Choose a mode

| Mode | Browser address | Traffic path |
| --- | --- | --- |
| Native development | http://127.0.0.1:3000 | Vite |
| Local Compose, development or production | http://127.0.0.1:18430 | Gateway on loopback → `web:3000` |
| Proposed HomeLab route | https://roomframe.cadenscharpf.com | Shared edge → `roomframe-web-gateway:80` → `web:3000` |

The site expects the root path of its own hostname. The Compose services use the project network `appnet`. The ingress override removes the local port and connects only the gateway to the external `homelab-ingress` network. Nitro listens on `0.0.0.0:3000` inside the web container. Its port stays private in every Compose mode.

## Develop and verify locally

Run shell commands from the repository root. For Windows with Docker Desktop, use Linux containers and Git Bash. Use Docker Compose with support for the `!reset` tag and `up --wait`. The smoke script uses Bash, curl, grep, sed and sha256sum.

For native development use Node 24 and pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

For container development, run `bash docker.workspace.sh`. This starts Vite and nginx in the foreground. The VS Code Dev Container uses the same development services and opens `/app`. Source changes pass through the bind mount. The project keeps Linux dependencies and the pnpm store in separate named volumes. If file events are unreliable under Docker Desktop, set `CHOKIDAR_USEPOLLING=true` in the local `.env` and restart development. Stop the foreground stack with Ctrl+C before switching modes.

To check the production image locally, run the following commands.

```sh
bash build.prod.sh
bash scripts/smoke-production.sh http://127.0.0.1:18430
docker compose ps
docker compose logs --tail 100 web gateway
```

The default local configuration requires no environment file. For concurrent checkouts give each one a distinct `COMPOSE_PROJECT_NAME` and `ROOMFRAME_WEB_PORT` in its own `.env` using [the local example](.env.example). Pass the matching URL to the smoke script. Use `docker compose down` in that checkout to remove its local production stack. For development, use `docker compose -f docker-compose.yml -f docker-compose.dev.yml down`.

## Prepare HomeLab ingress

Use the shared HomeLab tunnel and registry. The hosting operator manages publication, DNS and the production checkout. The [proposed registry entry](homelab/roomframe-web.json) starts with both routing and automatic deployment disabled. Review the repository and hostname before registering.

| Setting | Value |
| --- | --- |
| Production Compose project | `roomframe-web-v1` |
| `INGRESS_NETWORK` | `homelab-ingress` |
| `ROOMFRAME_WEB_INGRESS_ALIAS` | `roomframe-web-gateway` |
| Health endpoint | `/healthz` returning HTTP 200 and `{"status":"ok"}` |
| Public smoke command | `bash scripts/smoke-production.sh https://roomframe.cadenscharpf.com` |

1. From the HomeLab development checkout, follow its `docs/application-registry.md`. Preview the app entry with `scripts\Register-HomeLabApp.ps1 -EntryFile <path-to-roomframe-web.json> -WhatIf`. Submit the disabled registration through normal HomeLab review and promotion. Keep the registered project and alias consistent with [.env.production.example](.env.production.example).
2. Prepare a dedicated production clone at `$env:USERPROFILE\HomeLab\roomframe-web` with the registered Git remote. Copy the example to `.env.production` on first setup only. Check the merged configuration and existing shared network without starting any services.

   ```sh
   docker network inspect homelab-ingress
   docker compose --env-file .env.production -f docker-compose.yml -f docker-compose.ingress.yml config
   ```

3. From the WindowsHomeLab production clone, follow `docs/central-deployment.md` and run `scripts\Initialize-HomeLabApp.ps1 -App roomframe-web` for initial private preparation. The central engine uses the registered Compose files and the production branch. Reserve `bash build.prod.sh --ingress` for isolated operator testing outside the central deployment clone.
4. After private readiness, enable only the route through HomeLab review. On the existing Cloudflare tunnel route the exact hostname to `http://homelab-edge:8082` and preserve its Host header. Use an explicit proxied DNS record pointing to the shared tunnel. The shared edge terminates the forwarding chain. Only the [application gateway](nginx/default.conf) joins ingress. The examples use short TanStack Start requests, so the proposed edge policy leaves WebSockets off. The downloaded starter runs its own sockets locally.
5. Run `scripts\Deploy-HomeLab.ps1 -App roomframe-web -Verify` from the HomeLab platform clone and check the public smoke command externally from the matching revision. It verifies health, server-rendered pages, JavaScript and all three downloads against the committed hashes. Check the poll and buzzer interactively. Enable deployment through a separate review only after the public checks pass. The single HomeLab scheduler owns polling and recovery.

If public verification fails, keep deployment disabled, withdraw the staged public route and investigate the tunnel, Host header and upstream alias. Use the central rollback procedure for a managed deployment.

## Local registry trust

If a trusted network filter re-signs npm traffic, set `ROOMFRAME_WEB_CA_FILE` in the calling shell to an absolute path to its public PEM CA certificate before running `bash build.prod.sh` or `bash docker.workspace.sh`. The optional Compose override mounts this file as a BuildKit secret for npm and pnpm during the build. The workspace script also mounts it while installing development modules. The production runtime image receives no extra trust material. Keep the certificate outside this repository. For native Node development on a host with the CA already trusted, set `NODE_USE_SYSTEM_CA=1`.

## Continuous integration

[Production smoke](.github/workflows/production-smoke.yml) installs locked dependencies, type-checks, runs tests, validates the Compose overrides and smoke-tests a local production stack on GitHub's runner. The smoke job has read-only repository access.

After a successful push to `main`, the [pinned reusable workflow](https://github.com/CadenScharpf/monorepo-example-project/blob/3f286efa68bff989d0b0a88afb4e6a57b8d4fc45/.github/workflows/promote-production.yml) checks that the tested SHA is still the remote main tip and attempts a fast-forward push to `production`. Only this job requests repository write access. Pull requests skip promotion. The repository must allow that workflow and branch update. Host-side rollout requires separate registration with the HomeLab deployment engine.
