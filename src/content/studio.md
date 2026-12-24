## Open the starter session

From the [generated project](/docs), launch Studio and open the URL printed in the terminal.

```sh
npm run dev
```

Wait for **Live**. Jo, Mia and Kai each have their own WebSocket connection to the same room. A second Studio tab gets an independent session. **New session**, refreshing the page or closing the tab clears the current recording.

## Check who can see a ballot

1. In Mia’s preview, pick **Orbit**.
2. Select **Jo** in the inspector, then choose **Compare**. The server state contains Mia’s choice. Jo’s payload lists her ID under `submitted`.
3. Switch to **Kai**. His `mine` field is `null`. Switch to **Mia** to see `"Orbit"`.
4. Click **Online** on Mia’s card to disconnect her. Pick **Tide** as Kai. Jo still sees two votes because the [room](/docs/rooms) keeps Mia’s ballot.

## Try a forbidden action

Choose **Back to action runner**. Set **Act as** to **Kai**, select `reveal` and use the current round as input. In a fresh session the input is

```json
{ "round": 1 }
```

Click **Run as Kai**. The server returns `FORBIDDEN`. Select **Event** in the inspector to see the actor, request and outcome. The runner lets you exercise permission checks even when the UI hides a control.

Now choose **Reveal results** as Jo and click **Rejoin** on Mia’s card. Mia receives her own choice and the totals. Choose an earlier entry in **Event history** to inspect read-only snapshots from that step. Each client shows its last delivered revision, which can lag the server if its view stayed the same.

Choose **Back to live** to continue. To try a slower interaction, set **Action delay** before sending the next action. The delay applies to outgoing actions from both previews and the runner.

## Save the session as a test

Choose a step and click **Save test** to export everything through that step. While live, the export includes the full recording. Save `roomframe.test.mjs` beside the starter’s `package.json`, then run

```sh
npm test
```

The starter compiles `src/cover-vote.ts` to `./dist/cover-vote.js` before Node runs the downloaded [regression test](/docs/testing). Inspect the file before sharing it. It contains action inputs, member identities and private client payloads.

Studio keeps the latest 100 events by default, including joins and departures. Once the first event expires, export is disabled. Start a new session to capture a shorter sequence or increase `historyLimit` before recording.

## Start Studio programmatically

For a JSON preview, use this in `src/studio.ts` and run the same development command from the project root.

```ts
import { startStudio } from "roomframe/studio"
import { poll, roster } from "./cover-vote.js"

const studio = await startStudio({
  definition: poll,
  room: "cover-vote",
  id: "spring",
  members: Object.values(roster),
  port: 0,
  inputs: ({ round }) => ({
    vote: { round, cover: "Orbit" },
    reveal: { round },
    nextRound: { round },
  }),
  source: { module: "./dist/cover-vote.js", name: "poll" },
})

console.log(studio.url)
process.once("SIGINT", () => void studio.close())
```

- Supply at least one fixture member. Each needs a unique ID and a nonblank role.
- `inputs` builds editable presets from the frozen state. Leave the runner input blank for an action without data.
- `source` enables **Save test**. Its module path resolves relative to the saved test file. `name` identifies the exported room definition.
- The default port is 4312. Use `port: 0` to ask the OS for a free port.

## Render a React preview

Add `preview: "./src/ui/poll.tsx"` to the options to render the starter’s component in each card. Studio bundles that file at startup using React, React DOM and esbuild. Restart Studio after editing it. Set `previewHeight` to change the default height of 234 pixels.

Default-export a component that calls [`useRoom`](/docs/react). Studio supplies the provider and the member’s view. Each preview can issue actions for its own connection while live.

**Use synthetic fixtures only.** Studio binds to `127.0.0.1` and gives the operator access to every private view and the complete server state. Keep it off public networks.
