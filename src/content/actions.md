## Define an action

An action describes a change a member can request. The server checks the input and permissions before handing a mutable draft to `run`.

This scoreboard lets the host adjust the score by one point. A valid deduction still needs permission and a positive score.

```ts
import { createRoom, defineRoom } from "roomframe"
import { z } from "zod"

const scoreboard = defineRoom({
  initial: () => ({ score: 0 }),
  actions: {
    adjust: {
      input: z.strictObject({
        delta: z.union([z.literal(-1), z.literal(1)]),
      }),
      allow: ({ member, state, input }) =>
        member.role === "host" && state.score + input.delta >= 0,
      run({ state, input }) {
        state.score += input.delta
      },
    },
  },
  view: ({ state }) => ({ score: state.score }),
})

const room = createRoom(scoreboard)
const host = room.connect({ id: "jo", role: "host" })
```

## Validate and authorize

The [starter](/docs) uses Zod. Any synchronous parser with a `parse(value: unknown)` method can validate an action. Return JSON data on success and throw on failure. For a custom parser, define it separately or use an arrow function for type inference.

```ts
const playerName = {
  parse: (value: unknown) => {
    if (typeof value !== "string" || !value.trim()) {
      throw new Error("Enter a player name")
    }
    return value.trim()
  },
}
```

Use `input: playerName` to give the handler a trimmed string. Without an input parser, the action accepts no data. A parser failure becomes `INVALID_INPUT`.

`allow` receives the verified member, the frozen current state and the frozen parsed input. Return `true` to permit the action. **Omitting `allow` permits every connected member.** Put role checks here even when the UI hides the button.

## Follow an action through the room

1. Roomframe captures the submitted data and processes requests in order. It checks the connection and looks up any prior outcome for the request ID.
2. For a new request, the server parses the input and evaluates `allow` against the latest committed state.
3. `run` edits a private draft synchronously. Roomframe computes all active [views](/docs/rooms) before committing. A handler or view failure discards the draft.
4. A successful action resolves to `{ revision }`. Listeners receive only changed views. A listener failure cannot roll back the commit.

Keep network calls and database writes outside these callbacks. Discarding a draft cannot undo an external side effect.

## Retry one intent

Give each user intent a fresh request ID. Reuse it with the same arguments if delivery is uncertain.

```ts
const options = { requestId: "scoreboard-click-17" }
const first = await host.actions.adjust({ delta: 1 }, options)
const retry = await host.actions.adjust({ delta: 1 }, options)

console.log(first.revision, retry.revision) // 1 1
console.log(host.payload()) // { score: 1 }
```

For an action with no input, pass `undefined` before the options. Dynamic callers can use `connection.dispatch(name, input, options)`.

The cache keys requests by member ID and request ID within a room. A matching retry returns the previous receipt or rejection, even after reconnecting. Changing the action or submitted input under the same ID produces `REQUEST_ID_CONFLICT`.

By default the room retains 256 outcomes across all members. Configure `retryLimit` on `createRoom` or [the server](/docs/server). Zero disables caching. After eviction, room expiry or a process restart, a retry can run again.

## Handle RoomError codes

Catch rejected promises and inspect `error.code` after checking `error instanceof RoomError`. Import `RoomError` from `roomframe` on the server or `roomframe/client` in a browser.

| Code | Meaning |
| --- | --- |
| `INVALID_MEMBER` | The member ID or role is missing, blank or inconsistent with an active connection. |
| `UNAUTHORIZED` | The server denied admission, or a reconnect returned a different identity. |
| `UNKNOWN_ROOM` | The requested room type is unregistered. |
| `DISCONNECTED` | The connection is offline or closed, or a join was cancelled. |
| `UNKNOWN_ACTION` | The room has no action with this name. |
| `INVALID_INPUT` | The parser rejected the input or a request field is invalid. |
| `FORBIDDEN` | The permission rule denied the request. |
| `REQUEST_ID_CONFLICT` | The same member reused a request ID with different data. |
| `ACTION_FAILED` | A rule threw or the handler produced invalid state. |
| `VIEW_FAILED` | A view threw or returned invalid data. |
| `PROTOCOL_ERROR` | The peer sent an unexpected message or sequence. |
| `TIMEOUT` | A join or action exceeded its deadline. An action may already have committed. |
