import assert from 'node:assert/strict'
import test from 'node:test'
import { testRoom } from 'roomframe'
import { poll, roster } from '../src/demo/poll.ts'
import { buzzer } from '../src/demo/buzzer.ts'

test('cover votes stay private and only Jo can reveal totals', async () => {
  const { jo, mia, kai } = testRoom(poll, roster)
  await mia.actions.vote({ round: 1, cover: 'Orbit' })
  assert.deepEqual(jo.payload(), { round: 1, voted: 1, submitted: ['mia'] })
  assert.deepEqual(kai.payload(), { round: 1, voted: 1, mine: null })
  await kai.actions.vote({ round: 1, cover: 'Tide' })
  await assert.rejects(kai.actions.reveal({ round: 1 }), { code: 'FORBIDDEN' })
  await jo.actions.reveal({ round: 1 })
  assert.deepEqual(mia.payload(), {
    round: 1, voted: 2, mine: 'Orbit', totals: { Orbit: 1, Tide: 1 },
  })
})

test('a buzzer race has one winner, a private result and a host-only reset', async () => {
  const { jo, mia, kai } = testRoom(buzzer, {
    jo: roster.jo,
    mia: { id: 'mia', role: 'player' },
    kai: { id: 'kai', role: 'player' },
  })
  await Promise.all([
    mia.actions.buzz(),
    assert.rejects(kai.actions.buzz(), { code: 'FORBIDDEN' }),
  ])
  assert.deepEqual(jo.payload(), { winner: 'mia' })
  assert.deepEqual(kai.payload(), { open: false, won: false })
  await assert.rejects(mia.actions.reset(), { code: 'FORBIDDEN' })
  await jo.actions.reset()
  assert.deepEqual(mia.payload(), { open: true, won: false })
})
