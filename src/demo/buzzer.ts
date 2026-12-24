import { defineRoom } from 'roomframe'

export const buzzer = defineRoom({
  initial: () => ({ winner: null as string | null }),
  actions: {
    buzz: {
      allow: ({ state, member }) =>
        member.role === 'player' && state.winner === null,
      run({ state, member }) {
        state.winner = member.id
      },
    },
    reset: {
      allow: ({ member }) => member.role === 'host',
      run({ state }) {
        state.winner = null
      },
    },
  },
  view({ member, state }) {
    if (member.role === 'host') return { winner: state.winner }
    return { open: !state.winner, won: state.winner === member.id }
  },
})
