## Start with a fresh room

`testRoom(definition, roster)` connects a set of named members to a new in-memory room. It runs the actual parsers, permission checks, handlers and views. No browser or listening port is required.

In the [starter project](/docs), add `test/ballot.test.mjs`. Import the compiled definition from `../dist/cover-vote.js`.

```js
import assert from "node:assert/strict"
import test from "node:test"
import { testRoom } from "roomframe"
import { poll, roster } from "../dist/cover-vote.js"

test("only Mia receives her choice before the reveal", async () => {
  const { jo, mia, kai } = testRoom(poll, roster)
  await mia.actions.vote({ round: 1, cover: "Orbit" })

  assert.deepEqual(mia.payload(), { round: 1, voted: 1, mine: "Orbit" })
  assert.deepEqual(jo.payload(), { round: 1, voted: 1, submitted: ["mia"] })
  assert.deepEqual(kai.payload(), { round: 1, voted: 1, mine: null })
})
```

Run the tests from the project root. The starter compiles the room before invoking Node’s test runner.

```sh
npm test
```

Check the **entire payload** when testing privacy. Checking only `view.voted` would miss a new field that accidentally exposed someone else’s vote.

## Exercise a disconnect and a denial

Add this test to the same file. Each call to `testRoom` gets independent state, so this scenario can run on its own.

```js
test("a returning voter sees the result after the host reveals", async () => {
  const { jo, mia, kai } = testRoom(poll, roster)
  await mia.actions.vote({ round: 1, cover: "Orbit" })
  mia.disconnect()
  assert.equal(mia.connected, false)

  await kai.actions.vote({ round: 1, cover: "Tide" })
  await assert.rejects(kai.actions.reveal({ round: 1 }), {
    code: "FORBIDDEN",
  })
  assert.equal(jo.payload().totals, undefined)

  await jo.actions.reveal({ round: 1 })
  mia.reconnect()
  assert.deepEqual(mia.payload(), {
    round: 1,
    voted: 2,
    mine: "Orbit",
    totals: { Orbit: 1, Tide: 1 },
  })
})
```

`disconnect()` and `reconnect()` are synchronous. Reconnecting uses the same fixture identity and gets a fresh view. To test a real sign-in or WebSocket reconnect, use the [server](/docs/server) and [client](/docs/client) adapters together.

## Check a delayed retry

A [request ID](/docs/actions) lets a member retry an earlier action without undoing a subsequent change. Check both the returned receipt and the current view.

```js
test("retrying a vote preserves the later choice", async () => {
  const { mia } = testRoom(poll, roster)
  const intent = { requestId: "mia-first-vote" }
  const first = await mia.actions.vote({ round: 1, cover: "Orbit" }, intent)

  await mia.actions.vote({ round: 1, cover: "Tide" })
  const retry = await mia.actions.vote({ round: 1, cover: "Orbit" }, intent)

  assert.deepEqual(retry, first)
  assert.equal(mia.payload().mine, "Tide")
})
```

For finer control, use [`createRoom`](/docs/rooms) directly. It lets you inspect `room.revision`, set `retryLimit`, subscribe to view updates and connect multiple tabs for one member.

## Turn a Studio recording into a regression test

In [Studio](/docs/studio), select the last event you want to reproduce and click **Save test**. Save `roomframe.test.mjs` at the project root. The generated module imports `poll` from `./dist/cover-vote.js`, so moving it into `test/` requires updating that relative path.

Run `npm test`. The exported test recreates the joins, actions and departures, then checks receipts, rejection codes, revisions and each connected member’s payload at every recorded step.

Keep the room deterministic. If a rule reads a clock, uses randomness or performs external I/O, replace that dependency with a fixed fixture for recording and testing. Studio displays stored snapshots when you inspect history. Running the exported test executes your current handlers again.
