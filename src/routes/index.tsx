import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRight, Box, ChevronRight, Code2, Eye, Layers3, MousePointerClick, Radio, ShieldCheck, Users } from 'lucide-react'
import { useState } from 'react'
import { PollCard, usePoll } from '../components/poll'
import { CodeWindow } from '../components/code'
import { source } from '../content.generated.json'

export const Route = createFileRoute('/')({ component: Home })

const features = [
  { title: 'One shared state', description: 'Keep the source of truth on your Node.js server. Every action runs in order.', Icon: Layers3 },
  { title: 'Per-member views', description: 'Decide exactly what each person receives. Private data stays off their connection.', Icon: Eye },
  { title: 'Typed actions', description: 'Validate inputs and enforce permissions with types that flow from server to client.', Icon: ShieldCheck },
]

const steps = [
  { label: 'Define the room', Icon: Box, description: 'Give each new session its own state. A quiz starts with an open buzzer and no winner.', range: [0, 5] },
  { label: 'Handle actions', Icon: MousePointerClick, description: 'Only a player can buzz in. Once someone wins, the server rejects later attempts until the host resets.', range: [4, 18] },
  { label: 'Shape the view', Icon: Users, description: 'The host gets the winner’s identity. Each player sees whether the buzzer is open and whether they won.', range: [18, 25] },
]

function Home() {
  const poll = usePoll()
  const [step, setStep] = useState(0)
  return <>
    <section className="hero">
      <div className="wrap hero-layout">
        <div className="hero-copy">
          <Link to="/downloads" className="release"><i/> v0.1.0-alpha.0 <span/><strong>Early access</strong><ChevronRight size={14}/></Link>
          <h1>Real-time apps,<br/><em>room by room.</em></h1>
          <p>A TypeScript framework for multiplayer apps. Define shared state, control who can act, and give each member their own live view.</p>
          <div className="hero-actions">
            <Link to="/docs" className="btn primary">Get started <ArrowRight size={18}/></Link>
            <Link to="/examples" className="btn"><Code2 size={18}/> View examples</Link>
          </div>
        </div>
        <div className="demo-stage">
          <PollCard poll={poll} hero/>
        </div>
      </div>
    </section>
    <section className="features" aria-label="Framework features"><div className="wrap">
      {features.map(({ title, description, Icon }) => <article key={title}>
        <div className="feature-icon"><Icon strokeWidth={1.85} size={24}/></div>
        <h2>{title}</h2><p>{description}</p>
      </article>)}
    </div></section>
    <section className="wrap walkthrough">
      <div>
        <div className="eyebrow"><Code2/>How it works</div>
        <h2>Start with a room.</h2>
        <div className="steps">
          {steps.map(({ label, Icon, description }, i) => <button key={label} onClick={() => setStep(i)} aria-pressed={step === i}>
            <Icon size={19}/><span>{label}{step === i && <small>{description}</small>}</span>
          </button>)}
        </div>
        <Link className="text-link" to="/docs/$slug" params={{slug: 'rooms'}}>Learn about rooms <ArrowRight/></Link>
      </div>
      <div className="walk-code">
        <CodeWindow name="buzzer.ts" text={source.buzzer.text} html={source.buzzer.html.split('\n').map((line,i) =>
          i >= steps[step].range[0] && i < steps[step].range[1] ? '<span class="spot">' + line + '</span>' : line).join('\n')}/>
      </div>
    </section>
    <section className="studio-link"><div className="wrap">
      <div><div className="eyebrow"><Radio/>Roomframe Studio</div>
        <h2>See what each client sees.</h2>
        <p>Switch perspectives, inspect payloads and save the session as a test.</p>
      </div>
      <Link to="/docs/$slug" params={{slug:'studio'}} className="btn primary">Explore Studio <ArrowRight size={18}/></Link>
    </div></section>
  </>
}
