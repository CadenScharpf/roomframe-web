import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { RoomError, testRoom } from 'roomframe'
import { buzzer } from './buzzer'
import { poll, roster } from './poll'

// One server call rebuilds a tiny, bounded fixture. No cross-visitor rooms,
// long-lived sessions or Studio privileges are required by the public site.
const actor = z.enum(['mia', 'kai', 'jo'])
const choice = z.enum(['Orbit', 'Tide'])
const ballot = z.object({ mia: choice.nullable(), kai: choice.nullable() })
const voter = z.enum(['mia', 'kai'])
export type Actor = z.infer<typeof actor>
export type Choice = z.infer<typeof choice>

export const cast = createServerFn({ method: 'POST' })
  .validator(z.object({ votes: ballot, first: voter, member: actor, action: z.union([choice, z.literal('reveal')]) }))
  .handler(async ({ data }) => {
    const room = testRoom(poll, roster)
    // Preserve the order of submissions in the host's view, including after edits.
    const order = data.first === 'mia' ? ['mia', 'kai'] as const : ['kai', 'mia'] as const
    for (const player of order) {
      const cover = data.votes[player]
      if (cover) await room[player].actions.vote({ cover, round: 1 })
    }
    let error: string | null = null
    try {
      const actions = room[data.member].actions
      if (data.action === 'reveal') await actions.reveal({ round: 1 })
      else await actions.vote({ round: 1, cover: data.action })
    } catch (cause) {
      if (!(cause instanceof RoomError)) throw cause
      error = cause.code
    }
    return { error, mia: room.mia.payload(), kai: room.kai.payload(), jo: room.jo.payload() }
  })

export const press = createServerFn({ method: 'POST' })
  .validator(z.object({ winner: voter.nullable(), member: actor, action: z.enum(['buzz', 'reset']) }))
  .handler(async ({ data }) => {
    const room = testRoom(buzzer, {
      jo: roster.jo,
      mia: { id: 'mia', role: 'player' },
      kai: { id: 'kai', role: 'player' },
    })
    if (data.winner) await room[data.winner].actions.buzz()
    let error: string | null = null
    try {
      await room[data.member].actions[data.action]()
    } catch (cause) {
      if (!(cause instanceof RoomError)) throw cause
      error = cause.code
    }
    return { error, mia: room.mia.payload(), kai: room.kai.payload(), jo: room.jo.payload() }
  })
