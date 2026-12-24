## Connect to a room

Use `roomframe/client` in browser code. The generic `typeof poll` gives TypeScript the action inputs and member view. A type-only import keeps the room implementation and validators out of the browser bundle.

This example runs in the [starter](/docs) under `src/ui/`. Open the app with its standalone server running. The server registers the room type `"cover-vote"` and accepts the ID `"spring"`.

```ts
import { connectRoom, RoomError } from "roomframe/client"
import type { poll } from "../cover-vote.js"

const url = new URL("/roomframe", window.location.href)
url.protocol = location.protocol === "https:" ? "wss:" : "ws:"

const controller = new AbortController()
const client = await connectRoom<typeof poll>(url, {
  room: "cover-vote",
  id: "spring",
  token: "mia", // Local starter identity only
  signal: controller.signal,
})
```

`connectRoom` resolves when the server has authenticated the member and sent the first view. An initial join failure rejects the promise. In your own app, omit `token` for cookie-based authentication or supply a credential your [server](/docs/server) can verify. Roomframe sends the token in the join message.

## Subscribe to changes

```ts
const stopStatus = client.onStatusChange(status => {
  console.log("Connection", status)
})

const stopView = client.subscribe((view, revision) => {
  console.log("Votes received", view.voted, "at revision", revision)
  if ("mine" in view) console.log("My vote", view.mine)
})
```

Both listeners receive the current value immediately when connected. After that, the view listener runs when the payload changes or a reconnect supplies a fresh view.

Use `client.member` for the verified identity and `client.payload()` for the latest frozen view. `client.revision` tracks the last delivered view. If Mia changes her vote, Kai may still see the same vote count. His revision can stay behind the room’s revision.

## Send an action

```ts
async function vote(cover: "Orbit" | "Tide") {
  if (client.status !== "connected") return

  const input = { cover, round: client.payload().round }
  const options = { requestId: crypto.randomUUID() }
  try {
    const receipt = await client.actions.vote(input, options)
    console.log("Vote accepted", receipt.revision)
  } catch (error) {
    if (error instanceof RoomError && error.code === "FORBIDDEN") {
      console.warn("Voting is closed or your seat cannot vote.")
      return
    }
    throw error
  }
}
```

Use `client.dispatch(name, input, options)` for dynamic actions or names reserved by the action proxy, including `then`, `toJSON` and methods on `Object.prototype`. Room types, IDs, action names and request IDs must be nonblank strings of at most 256 characters.

A receipt confirms the server accepted the action. Other participants may still be waiting for their updates. If a request times out or disconnects, it may already have committed. Keep the original input and request ID for a [retry](/docs/actions). Calling `vote` again in this example creates a new intent.

## Handle a dropped connection

After an established connection drops, the client enters `reconnecting` and retries with increasing delays. A successful rejoin restores `connected` and sends subscribers a fresh view. A denied rejoin or exhausted retries ends in `disconnected`.

- `reconnectAttempts` defaults to 5. Set it to zero to disable automatic reconnects.
- `timeoutMs` defaults to 10,000 milliseconds for each join and each action.
- Pending actions reject on disconnect. While offline, `payload()` throws and action calls reject with `DISCONNECTED`. Roomframe never queues offline actions.

## Leave the room

Call the unsubscribe functions when the UI stops watching. Call `disconnect()` to permanently close this client and stop retries.

```ts
stopView()
stopStatus()
client.disconnect()
```

If the component can disappear before `connectRoom` resolves, use `controller.abort()` during cleanup. The signal cancels a pending join or closes an established client. The [React provider](/docs/react) handles this lifecycle for you.
