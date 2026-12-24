import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { ArrowRight, CircleDot, Radio, RotateCcw } from 'lucide-react'
import { press, type Actor } from '../demo/play'
import { PollCard, Seats, usePoll } from '../components/poll'
import { CodeWindow } from '../components/code'
import { source } from '../content.generated.json'

export const Route = createFileRoute('/examples')({
  head: () => ({ meta: [{ title: 'Interactive examples · Roomframe' }] }),
  component: Examples,
})

function Examples() {
  const [example, choose] = useState<'poll' | 'buzzer'>('poll')
  return <section className="wrap subpage">
    <div className="page-intro">
      <div className="eyebrow">Examples</div>
      <h1>Try a room.</h1>
      <p>Send an action, switch members and inspect their views. Each example runs the real room rules on the server with a private set of demo members.</p>
    </div>
    <div className="example-switch">
      <button aria-pressed={example === 'poll'} onClick={() => choose('poll')}>Cover vote</button>
      <button aria-pressed={example === 'buzzer'} onClick={() => choose('buzzer')}>Quiz buzzer</button>
    </div>
    {example === 'poll' ? <VoteExample/> : <BuzzerExample/>}
    <div className="example-source">
      <div><h2>Room definition</h2><p>This is the TypeScript running behind the example. Copy it into the starter’s <code>src</code> folder.</p>
        <Link className="text-link" to="/docs">Run it locally <ArrowRight/></Link></div>
      <CodeWindow name={example === 'poll' ? 'cover-vote.ts' : 'buzzer.ts'} {...source[example]}/>
    </div>
  </section>
}

function Inspector({ member, view }: { member: Actor; view: unknown }) {
  return <div className="inspect"><div><Radio size={16}/> {member} · client view</div><pre>{JSON.stringify(view,null,2)}</pre></div>
}

function VoteExample() {
  const poll = usePoll()
  return <div className="example-stage">
    <div><h2>Private ballots</h2>
      <p>Vote as Mia and Kai. Switch to Jo to reveal the totals. Try revealing as a voter to see the permission check in action.</p>
      <Seats value={poll.actor} disabled={poll.pending} onChange={poll.setActor}/>
      <Inspector member={poll.actor} view={poll.view}/>
    </div>
    <PollCard poll={poll}/>
  </div>
}

function BuzzerExample() {
  const [actor, setActor] = useState<Actor>('mia')
  const [snapshot, setSnapshot] = useState<Awaited<ReturnType<typeof press>>>()
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const winner = snapshot?.jo.winner as 'mia' | 'kai' | null | undefined
  async function act(action: 'buzz' | 'reset') {
    setBusy(true)
    try {
      const next = await press({ data: { member: actor, winner: winner ?? null, action } })
      setSnapshot(next)
      setFailure(next.error ? 'FORBIDDEN · ' + actor + ' cannot ' + action + ' now.' : '')
    } catch { setFailure('Could not reach the room. Try again.') }
    finally { setBusy(false) }
  }
  return <div className="example-stage">
    <div><h2>First to buzz</h2>
      <p>Buzz in as Mia. Switch to Kai and try to beat her to it. Only Jo can see the winner’s name and reset the buzzer.</p>
      <Seats value={actor} disabled={busy} onChange={id => { setActor(id); setFailure('') }}/>
      <Inspector member={actor} view={snapshot?.[actor] ?? (actor === 'jo' ? { winner: null } : { open: true, won: false })}/>
    </div>
    <div className="poll-card buzzer">
      <h2>{!winner ? 'Buzzer open' : actor === 'jo' ? (winner === 'mia' ? 'Mia' : 'Kai') + ' won' : winner === actor ? 'You won!' : 'Buzzer closed'}</h2>
      <button className="buzz" disabled={busy} onClick={() => void act('buzz')}><CircleDot size={32}/>Buzz</button>
      <button className="btn" disabled={busy} onClick={() => void act('reset')}><RotateCcw size={15}/>Reset</button>
      {failure && <div className="notice" role="alert">{failure}</div>}
    </div>
  </div>
}
