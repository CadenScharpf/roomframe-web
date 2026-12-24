## Download the starter

Use **Node.js 22 or newer** and npm or pnpm. This alpha is distributed as a local package. The [starter project](/downloads/roomframe-starter.zip) contains the framework archive, a React poll, a WebSocket server, Studio and two room tests.

Unzip the project, open a terminal in its `cover-vote` folder and run the following commands.

```sh
npm install
npm run dev
```

Open the Studio URL printed in the terminal. The default is `http://127.0.0.1:4312`. If the port is busy, the starter prints an available one.

> Prefer a generator? Download the [create-roomframe CLI](/downloads/create-roomframe.tgz) instead. From the folder containing the archive, run the following commands.

```sh
npm exec --yes --package=./create-roomframe.tgz -- create-roomframe my-room
cd my-room
npm run dev
```

The CLI installs dependencies by default. Pass `--pm pnpm` to choose pnpm, or `--no-install` to install later. Use a new or empty folder.

## Cast your first vote

Studio opens a cover poll with Jo, Mia and Kai. Each preview has its own WebSocket connection.

1. Pick **Orbit** as Mia. Select Jo in the inspector and turn on **Compare**. Jo sees that Mia submitted a vote. Only the server and Mia see the choice.
2. Disconnect Mia, then pick **Tide** as Kai. Try to run `reveal` as Kai in the action runner. The server rejects it with `FORBIDDEN`.
3. Reveal as Jo and rejoin Mia. She sees her choice and the totals. Choose an earlier event to inspect exactly what her client received.

Use **Save test** in [Studio](/docs/studio) to keep a regression test. Save `roomframe.test.mjs` in the project root.

## Run the standalone app

Open a second terminal in the same project and start the server.

```sh
npm start
```

Open the printed address, usually `http://127.0.0.1:4310`. Use the seat links to open Mia, Kai and Jo in separate tabs. They share one room. Studio keeps a separate recording in each of its tabs.

The starter uses local demo identities. Connect [server authentication](/docs/server) to your application's session before exposing a room to other people.

## Explore your project

| File | What to change |
| --- | --- |
| `src/cover-vote.ts` | Initial state, action permissions and per-member views |
| `src/ui/poll.tsx` | The [React component](/docs/react) shared by the app and Studio |
| `src/studio.ts` | Preview, test members and action presets |
| `src/server.ts` | HTTP assets, WebSocket endpoint and authentication |
| `test/poll.test.mjs` | [Tests](/docs/testing) for private votes and reconnects |

Change an action rule, restart the server and run the checks.

```sh
npm run check
npm test
npm run build
```

Commit `vendor/roomframe.tgz` with the project's lockfile so other checkouts can use the same alpha.

## Add to an existing app

Download the [framework archive](/downloads/roomframe.tgz) to `vendor/roomframe.tgz` inside your project and install it directly.

```sh
npm install ./vendor/roomframe.tgz
```

Import `defineRoom` and `createRoom` from `roomframe`. The browser client uses `roomframe/client` and the Node WebSocket adapter uses `roomframe/server`. React and Studio have separate entry points. Start with the [quiz buzzer](/docs/rooms) to test your first room in memory.
