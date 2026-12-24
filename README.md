# Roomframe Web

The public website, interactive examples, documentation and alpha downloads for Roomframe. The app uses TanStack Start and Router with React 19, TypeScript, Vite, Tailwind CSS and Nitro's Node server. It follows the portfolio stack in a single package. A clean checkout includes the exact Roomframe release it runs.

## Develop

Use Node 24 and pnpm 11.25.0 from this directory.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Vite defaults to loopback port 3000. To choose another, run `pnpm dev --port 4321`. Use `pnpm typecheck`, `pnpm test` and `pnpm build` before submitting a change. Run the built server with `pnpm start`. For production Compose, ingress and promotion, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Edit the site

| Path | Purpose |
| --- | --- |
| `src/routes/` | File-based routes for the homepage, examples, downloads, guides and health check |
| `src/content/` | Markdown guides, starting with `start.md` at `/docs` |
| `scripts/build-docs.mjs` | Ordered guide metadata, syntax highlighting, section IDs and source listings |
| `src/components/` | Navigation, search, code blocks, shared voting UI and documentation layout |
| `src/demo/` | The actual poll and buzzer definitions and their server functions |
| `public/downloads/` | Public archives and their SHA-256 manifest |

Add a guide to the catalog and supply its Markdown file. Use level-two headings for the contents menu, fenced blocks with language identifiers for copyable examples, and absolute internal links. Vite rebuilds content on Markdown and example edits. Restart Vite after changing the catalog. Keep the generated TanStack route tree in source control. The build regenerates the content JSON.

Search runs locally with TanStack Match Sorter. Open it with Ctrl+K or Command+K. The examples let a single visitor act as several synthetic members. A validated TanStack Start server function recreates the small fixture with Roomframe's `testRoom` for each action and returns the demo views. The public site exposes no Studio instance, persistent session or production membership. The standalone starter demonstrates real WebSocket connections.

## Update the release

The public downloads are the same builds used by the docs and examples. Rebuild the framework and CLI in the sibling Roomframe checkout and prepare the matching starter ZIP. Review the contents, versions and digests before changing the release pins in [scripts/sync-downloads.mjs](scripts/sync-downloads.mjs). Then run `pnpm sync:downloads` or pass a path to the prepared `create-roomframe` directory. Update the release labels and dependency lockfile for the new tarball. Commit all three archives, checksums and lockfile together.

The test suite checks the docs links, anchors and copy controls, verifies release integrity and compares the nested framework packages. The production smoke test checks the site through nginx. HomeLab registration remains a separate operator action.
