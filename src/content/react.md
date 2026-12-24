## Share a connection with RoomProvider

The optional React adapter supports React 18.2 and 19. One provider manages a connection for all its descendants. Each hook reads the nearest provider.

In the [starter](/docs), save a component under `src/ui/` beside `poll.tsx`. Pass the WebSocket URL and a credential from your app. For the local demo, the token `"mia"` selects a voter.

```tsx
"use client"

import { useState } from "react"
import { RoomProvider, useRoom } from "roomframe/react"
import type { poll } from "../cover-vote.js"

export function Poll({ url, token }: { url: string; token: string }) {
  return (
    <RoomProvider url={url} room="cover-vote" id="spring" token={token}>
      <Ballot />
    </RoomProvider>
  )
}

function Ballot() {
  const room = useRoom<typeof poll>()
  const [failure, setFailure] = useState("")

  if (room.status !== "connected") {
    return <p role="status">{room.error?.message ?? room.status}</p>
  }

  const { view, actions } = room
  if (view.totals) {
    return <p>Orbit {view.totals.Orbit} · Tide {view.totals.Tide}</p>
  }
  if (!("mine" in view)) return <p>{view.voted} votes received</p>

  return (
    <fieldset>
      <legend>Choose a cover</legend>
      {(["Orbit", "Tide"] as const).map(cover => (
        <button key={cover} type="button" aria-pressed={view.mine === cover}
          onClick={() => {
            setFailure("")
            actions.vote({ round: view.round, cover })
              .catch(error => setFailure(error.message))
          }}>
          {cover}
        </button>
      ))}
      {failure && <p role="alert">{failure}</p>}
    </fieldset>
  )
}
```

The server gives voters a `mine` field and the host a `submitted` list. The component narrows the view with `"mine" in view`. The [room definition](/docs/rooms) controls which fields each browser receives.

## Choose a hook

| Hook | When to use it |
| --- | --- |
| `useRoom<typeof poll>()` | Render the latest view, verified member, revision, status or initial join error. Includes typed actions. |
| `useActions<typeof poll>()` | Send actions without subscribing to view changes. Methods stay stable for the current provider connection. |
| `useConnectionStatus()` | Render a connection indicator that updates only when status changes. |

Check `status` before reading the payload. Only `connected` supplies `view`, `member` and `revision`. In `connecting`, `reconnecting` and `disconnected` those fields are `undefined`.

A failed initial join appears in `room.error`. An [action failure](/docs/actions) rejects its own promise, so catch it in the event handler. Calls made while offline reject with `DISCONNECTED`.

## Manage the connection lifecycle

A provider with `url`, `room` and `id` opens its socket after mounting. Server rendering starts in `connecting` and opens no socket. The provider also accepts `token`, `timeoutMs` and `reconnectAttempts` from the [browser client](/docs/client).

Changing the room, token or connection settings clears the previous snapshot immediately. Unmounting cancels a pending join or closes the active connection. To retry a failed initial join with the same settings, change the provider’s React `key` to remount it.

## Use an existing client

If your application already owns a [RoomClient](/docs/client), pass it as the provider’s only connection prop. This example reuses `Ballot` from above.

```tsx
import type { RoomClient } from "roomframe/client"

export function ExistingPoll({ client }: { client: RoomClient<typeof poll> }) {
  return (
    <RoomProvider client={client}>
      <Ballot />
    </RoomProvider>
  )
}
```

Unmounting this provider removes its subscriptions. The caller decides when to run `client.disconnect()`.

[Studio](/docs/studio) supplies a provider for each React preview. Export the inner component that calls `useRoom` so it follows the selected fixture and recorded step.
