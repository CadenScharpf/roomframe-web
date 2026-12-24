## Define a room

A room definition describes one kind of shared experience. Each call to `createRoom` runs an independent instance of that definition.

Consider a quiz buzzer. The host needs the winner’s ID. Each player only needs to know whether the buzzer is open and whether they won. Save this definition as `src/buzzer.ts`.

```ts
import { defineRoom } from "roomframe"

export const buzzer = defineRoom({
  initial: () => ({ winner: null as string | null }),

  actions: {
    buzz: {
      allow: ({ member, state }) =>
        member.role === "player" && state.winner === null,
      run({ state, member }) {
        state.winner = member.id
      },
    },
    reset: {
      allow: ({ member }) => member.role === "host",
      run({ state }) {
        state.winner = null
      },
    },
  },

  view({ member, state }) {
    if (member.role === "host") return { winner: state.winner }
    return {
      open: state.winner === null,
      won: state.winner === member.id,
    }
  },
})
```

`initial()` runs once per instance. Use a plain object or array with JSON values. Roomframe rejects data that would change in transit, including dates, maps, non-finite numbers, sparse arrays and properties set to `undefined`. Use `null` for an explicit empty value.

## Run two players in memory

Try the room from another module alongside `buzzer.ts`. With both calls submitted together, the room handles Mia’s action first. Kai’s permission check then sees a winner.

```ts
import { createRoom } from "roomframe"
import { buzzer } from "./buzzer.js"

const room = createRoom(buzzer)
const host = room.connect({ id: "jo", role: "host" })
const mia = room.connect({ id: "mia", role: "player" })
const kai = room.connect({ id: "kai", role: "player" })

const results = await Promise.allSettled([
  mia.actions.buzz(),
  kai.actions.buzz(),
])

console.log(results.map(r => r.status)) // ["fulfilled", "rejected"]
console.log(host.payload()) // { winner: "mia" }
console.log(mia.payload())  // { open: false, won: true }
console.log(kai.payload())  // { open: false, won: false }

await host.actions.reset()
console.log(room.revision) // 2
```

The room starts at revision zero. Each successful action advances the revision once. Joins, departures and rejected actions leave it unchanged.

## Choose what each member receives

`view({ state, member })` returns the entire payload for one connection. Roomframe calls it on join and before committing a change. Select fields explicitly. In the buzzer, Kai’s payload never contains Mia’s ID.

The state passed to `view` is frozen. Keep this function synchronous and free of side effects. If any projection throws during an action, the room discards that action for everyone.

Use [Studio](/docs/studio) to compare the state with each payload. A [room test](/docs/testing) can assert the exact keys in each view.

## Manage identities and connections

A member has a stable `id` and a `role`, both nonblank strings. The example uses fixed identities for local testing. In an app, [authenticate each join](/docs/server) on the server.

| API | Behavior |
| --- | --- |
| `room.connect(member)` | Opens one connection and computes its first view. |
| `room.members` | Lists each connected ID once on the server. All active connections for an ID must agree on its role. |
| `connection.payload()` | Returns the current frozen view. |
| `connection.subscribe(fn)` | Calls `fn(view, revision)` immediately and on each changed view. Returns an unsubscribe function. |
| `connection.disconnect()` | Closes that connection and removes its listeners. Other tabs stay connected. |

A member going offline does not undo their actions. If Mia leaves after buzzing, her ID stays in the state until the host resets the room. Connect again with the same verified identity to receive a fresh view.

See [Actions](/docs/actions) for input validation, authorization and retries.
