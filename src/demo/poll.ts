import { defineRoom } from "roomframe"
import { z } from "zod"

// A server would look up these identities from authenticated sessions.
export const roster = {
  jo: { id: "jo", role: "host" },
  mia: { id: "mia", role: "voter" },
  kai: { id: "kai", role: "voter" },
} as const

// A disconnected voter still has a seat and a ballot.
const voters = Object.values(roster).filter(member => member.role === "voter")
const roundInput = z.strictObject({ round: z.number().int().positive() })
const cover = z.enum(["Orbit", "Tide"])

type PollState = {
  round: number
  revealed: boolean
  ballots: Record<string, z.infer<typeof cover>>
}

export const poll = defineRoom({
  initial: (): PollState => ({ round: 1, revealed: false, ballots: {} }),

  actions: {
    vote: {
      input: roundInput.extend({ cover }),
      allow: ({ state, member, input }) =>
        member.role === "voter" &&
        voters.some(voter => voter.id === member.id) &&
        !state.revealed &&
        input.round === state.round,
      run({ state, member, input }) {
        state.ballots[member.id] = input.cover
      },
    },
    reveal: {
      input: roundInput,
      allow: ({ state, member, input }) =>
        member.role === "host" &&
        !state.revealed &&
        input.round === state.round &&
        voters.every(voter => Object.hasOwn(state.ballots, voter.id)),
      run({ state }) {
        state.revealed = true
      },
    },
    nextRound: {
      input: roundInput,
      allow: ({ state, member, input }) =>
        member.role === "host" && state.revealed && input.round === state.round,
      run({ state }) {
        state.round++
        state.revealed = false
        state.ballots = {}
      },
    },
  },

  view({ state, member }) {
    const votes = Object.values(state.ballots)
    return {
      round: state.round,
      voted: votes.length,
      ...(member.role === "host"
        ? { submitted: Object.keys(state.ballots) }
        : { mine: state.ballots[member.id] ?? null }),
      ...(state.revealed && {
        totals: {
          Orbit: votes.filter(vote => vote === "Orbit").length,
          Tide: votes.filter(vote => vote === "Tide").length,
        },
      }),
    }
  },
})
