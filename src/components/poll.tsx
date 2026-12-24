import { useState } from 'react'
import { ChartNoAxesColumn, Check, ChevronDown, RotateCcw } from 'lucide-react'
import { cast, type Actor, type Choice } from '../demo/play'

export function Poster({ name }: { name: Choice }) {
  return name === 'Orbit' ?
    <svg viewBox="0 0 220 224" className="poster" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="220" height="224" fill="#ff6324"/>
      <circle cx="106" cy="123" r="74" fill="#ffe7a9"/>
      <g fill="none" stroke="#271d28" strokeWidth="5.8" transform="rotate(-34 111 133)">
        {Array.from({ length: 16 }, (_, i) => <ellipse key={i} cx={110 - i*1.15} cy={133 + i*4}
          rx={43 + i*7.2} ry={19 + i*11.7}/>)}
      </g>
      <circle cx="161" cy="59" r="12" fill="#271d28"/>
    </svg> :
    <svg viewBox="0 0 220 224" className="poster" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="220" height="224" fill="#bbbfff"/>
      <circle cx="152" cy="62" r="34" fill="#f4ff94"/>
      <path fill="#2939d5" d="M0 27C75 -7 125 182 220 57V224H0Z"/>
      <path fill="#172590" d="M0 140C71 103 135 204 220 140V224H0Z"/>
      <g fill="none" stroke="#bbbfff" strokeWidth="5.7">
        {Array.from({ length: 19 }, (_, i) => <path key={i}
          d={'M-2 ' + (27 + 13.1*i) + 'C75 ' + (-7 + 13.9*i) + ' 125 ' + (182 + 3.25*i) + ' 222 ' + (57 + 13*i)}/>)}
      </g>
    </svg>
}

const names = { mia: 'Mia', kai: 'Kai', jo: 'Jo' }
export function Seats({ value, onChange, disabled }: {
  value: Actor; onChange: (actor: Actor) => void; disabled?: boolean
}) {
  return <div className="seat-switch" role="group" aria-label="Choose a member">
    {(['mia','kai','jo'] as const).map(id => <button key={id} aria-pressed={value === id} disabled={disabled}
      onClick={() => onChange(id)}><span className={'avatar ' + id}>{names[id][0]}</span>{names[id]}</button>)}
  </div>
}

export function usePoll() {
  const [snapshot, setSnapshot] = useState<Awaited<ReturnType<typeof cast>>>()
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState('')
  const [actor, choose] = useState<Actor>('mia')
  function setActor(member: Actor) {
    setFailure('')
    choose(member)
  }
  const votes = {
    mia: snapshot && 'mine' in snapshot.mia ? snapshot.mia.mine : null,
    kai: snapshot && 'mine' in snapshot.kai ? snapshot.kai.mine : null,
  }
  const count = snapshot?.jo.voted ?? 0
  const totals = snapshot?.jo.totals
  const view = snapshot?.[actor] ?? { round: 1, voted: 0, ...(actor === 'jo' ? { submitted: [] } : { mine: null }) }
  function reset() {
    setActor('mia')
    setSnapshot(undefined)
  }
  async function send(action: Choice | 'reveal', advance = false) {
    if (pending || totals) return
    setPending(true)
    setFailure('')
    try {
      const first = snapshot && 'submitted' in snapshot.jo && snapshot.jo.submitted[0] === 'kai' ? 'kai' : 'mia'
      const next = await cast({ data: { votes, first, member: actor, action } })
      setSnapshot(next)
      if (next.error) setFailure(next.error + ' · ' + names[actor] + ' cannot run this action now.')
      else if (advance) setActor(next.jo.voted === 2 ? 'jo' : actor === 'mia' ? 'kai' : 'mia')
    } catch { setFailure('Could not reach the room. Try again.') }
    finally { setPending(false) }
  }
  return { actor, setActor, view, count, votes, totals, send, reset, pending, failure }
}
export type Poll = ReturnType<typeof usePoll>

function Pointer({ name }: { name: 'mia' | 'kai' }) {
  return <div aria-hidden="true" className={'pointer ' + name}>
    <svg viewBox="0 0 33 36" fill="currentColor"><path d="M3 4Q2 1 5 2L30 16Q33 19 29 20L18 22 12 33Q10 35 9 31Z"
      stroke="white" strokeLinejoin="round" strokeWidth="2.1"/></svg>
    <span>{names[name]}</span>
  </div>
}

export function PollCard({ poll, hero = false }: { poll: Poll; hero?: boolean }) {
  const { actor, setActor, count, votes, totals, send, reset, pending, failure } = poll
  const host = actor === 'jo'
  return <div className={'poll-card' + (hero ? ' hero-poll' : '')}>
    <div className="poll-head">
      <span className="mini-logo"><ChartNoAxesColumn size={19} strokeWidth={3}/></span>
      <strong>{totals ? 'Poll results' : 'Cover vote'}</strong>
      <span className="live"><i/> {totals ? 'Revealed' : 'Live'}</span>
    </div>
    <div className="posters">
      {(['Orbit', 'Tide'] as const).map(cover => {
        const selected = !host && votes[actor] === cover
        return <button key={cover} type="button" className="cover-option" data-cover={cover} aria-pressed={selected}
          disabled={pending || !!totals || (hero && host)} aria-label={totals ? cover + ', ' + totals[cover] + ' votes' : 'Vote for ' + cover + ' as ' + names[actor]}
          onClick={() => void send(cover, hero)}>
          <Poster name={cover}/>
          <span className="cover-label">{cover}{totals ?
            <b>{totals[cover]} {totals[cover] === 1 ? 'vote' : 'votes'}</b> :
            <i>{selected && <Check size={12} strokeWidth={3}/>}</i>}</span>
        </button>
      })}
    </div>
    <div className="poll-foot">
      <div className="roster" aria-hidden="true">
        <span className="avatar mia">M</span><span className="avatar kai">K</span><span className="avatar jo">J</span>
      </div>
      <span role="status">{pending ? 'Sending…' : totals ? 'Round complete' : count + ' of 2 voted'}</span>
      {totals ? <button className="small-action" onClick={reset}><RotateCcw size={14}/> Reset</button>
        : host || !hero ? <button className="small-action" onClick={() => void send('reveal')} disabled={pending}>Reveal as {names[actor]}</button>
        : <label className="vote-as">Vote as {names[actor]} <ChevronDown size={14}/>
          <select aria-label="Vote as" disabled={pending} value={actor} onChange={e => setActor(e.target.value as Actor)}>
            <option value="mia">Mia</option><option value="kai">Kai</option>
          </select>
        </label>}
    </div>
    {failure && <div className="notice" role="alert">{failure}</div>}
    {hero && <><Pointer name="mia"/><Pointer name="kai"/></>}
  </div>
}
