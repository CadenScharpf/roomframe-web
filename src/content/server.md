## Attach the WebSocket endpoint

`attachRoomServer` mounts Roomframe on a Node.js HTTP or HTTPS server. Your existing request handler keeps serving pages and assets. The adapter handles WebSocket upgrades at `/roomframe` by default.

The [starter](/docs) registers the poll under `"cover-vote"`. The example below replaces its selectable demo identities with an application-supplied session lookup. Put it beside `src/cover-vote.ts`.

```ts
import type { Server } from "node:http"
import { attachRoomServer } from "roomframe/server"
import { poll, roster } from "./cover-vote.js"

type FindSeat = (
  cookie: string,
  room: string,
  id: string,
) => Promise<keyof typeof roster | null>

export function mountPoll(http: Server, findSeat: FindSeat) {
  return attachRoomServer(http, {
    rooms: { "cover-vote": poll },
    async authenticate({ request, room, id }) {
      const cookie = request.headers.cookie
      if (!cookie) return null
      const seat = await findSeat(cookie, room, id)
      return seat === null ? null : roster[seat]
    },
    onError(error) {
      console.error("Roomframe server error", error)
    },
  })
}
```

Call `mountPoll(http, findSeat)` once and keep its return value for shutdown. Implement `findSeat` in your application. It should verify the signed-in session, check access to that specific room and return the user’s assigned seat. The starter poll expects Jo as host and Mia and Kai as voters. Adapt its roster checks if your app uses different members.

## Route a join

A [client](/docs/client) connects to one endpoint, then sends the room type and ID in the first message. The pair `("cover-vote", "spring")` selects one instance. The same type with ID `"autumn"` gets independent state, revisions and request history.

Roomframe looks up the type in `rooms`, then calls `authenticate({ request, room, id, token })` before allocating a session. The optional `token` comes from the join message. You can verify it in place of a session cookie.

Return a server-verified `{ id, role }` or a promise for that member. Returning `null` or throwing denies entry with `UNAUTHORIZED`. Every reconnect runs the check again. Use [action permissions](/docs/actions) to control what admitted members can do.

## Configure the transport

| Option | Default | Behavior |
| --- | --- | --- |
| `path` | `/roomframe` | Matches the exact upgrade pathname. Use the same path on the client. |
| `allowedOrigins` | Server origin | Accepts exact browser origins, including scheme and any nondefault port. |
| `joinTimeoutMs` | `10000` | Deadline for the first message and authentication, in milliseconds. |
| `idleTimeoutMs` | `60000` | Retains an empty room for reconnects. Zero releases it immediately. |
| `maxPayload` | `65536` | Maximum inbound WebSocket message size in bytes. |
| `retryLimit` | `256` | Maximum cached request outcomes per room. |

With a separate frontend or reverse proxy, set `allowedOrigins` explicitly, for example `["https://app.example.com"]`. An origin is the address of the page opening the connection. Requests without an `Origin` header still pass through `authenticate`.

Use `onError` for server diagnostics. The optional `onEvent` callback receives full state, action inputs and private views for all connections. Keep that stream on the server. Use [Studio](/docs/studio) with development fixtures.

## Self-host a room

Run a long-lived Node.js 22+ process. Use `wss://` for deployed apps and forward WebSocket upgrades through your proxy. If other WebSocket handlers share the HTTP server, give each a distinct path and have them ignore Roomframe’s path.

A process keeps its own rooms in memory. Route everyone in a room to the same process, including reconnects. Restarting the process or expiring an empty room discards its state and retry history. A later join starts a fresh room.

For shutdown, call `await transport.close()` on the value returned by the adapter. This closes Roomframe’s connections, clears timers and detaches its upgrade listener. Your application still owns the HTTP server and can call `http.close()` when ready.
