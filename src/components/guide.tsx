import { Link } from '@tanstack/react-router'
import {
  ArrowLeft, ArrowRight, Atom, BookOpen, Boxes, ChevronDown, ChevronRight, FlaskConical,
  List, Monitor, PanelsTopLeft, Rocket, Server, Zap, type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { pages } from '../content.generated.json'
import guideStyles from '../guide.css?url'

type Page = (typeof pages)[number]
const groups = [...new Set(pages.map(item => item.group))]
const icons: Record<string, LucideIcon> = {
  start: Rocket, rooms: Boxes, actions: Zap, server: Server, client: Monitor,
  react: Atom, studio: PanelsTopLeft, testing: FlaskConical,
}

export function guideHead(page: Page) {
  return {
    meta: [
      { title: page.title + ' · Roomframe Docs' },
      { name: 'description', content: page.lead },
    ],
    links: [{ rel: 'stylesheet', href: guideStyles }],
  }
}

function GuideList({ page }: { page: Page }) {
  return <nav className="guide-list" aria-label="Documentation">
    {groups.map(group => <div key={group}>
      <h2>{group}</h2>
      {pages.filter(item => item.group === group).map(item => {
        const Icon = icons[item.slug] ?? BookOpen
        return <Link key={item.slug} to={item.path} activeOptions={{ exact: true }}
          data-current={item.slug === page.slug}>
          <Icon size={16} aria-hidden/>{item.title}
        </Link>
      })}
    </div>)}
  </nav>
}

function Contents({ page }: { page: Page }) {
  const [active, setActive] = useState(page.sections[0]?.id)
  useEffect(() => {
    const headings = page.sections.map(({ id }) => document.getElementById(id))
      .filter((item): item is HTMLElement => item !== null)
    if (!headings.length) return
    let frame = 0
    const update = () => {
      frame = 0
      const threshold = parseFloat(getComputedStyle(headings[0]).getPropertyValue('--guide-anchor')) + 8
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      const current = bottom ? headings.at(-1) : headings.findLast(h => h.getBoundingClientRect().top <= threshold)
      setActive((current ?? headings[0]).id)
    }
    const queue = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [page])

  return <nav className="guide-sections" aria-label="On this page">
    {page.sections.map(section => <a key={section.id} href={'#' + section.id}
      aria-current={section.id === active ? 'location' : undefined}>
      {section.title}
    </a>)}
  </nav>
}

function CompactMenu({ page }: { page: Page }) {
  const menu = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function outside(event: Event) {
      if (event.target instanceof Node && menu.current?.contains(event.target)) return
      menu.current?.querySelector('details[open]')?.removeAttribute('open')
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [])
  return <div ref={menu} className="guide-compact" onKeyDown={event => {
    if (event.key !== 'Escape') return
    const panel = menu.current?.querySelector('details[open]')
    panel?.removeAttribute('open')
    panel?.querySelector('summary')?.focus()
  }} onClick={event => {
    if (event.target instanceof Element) event.target.closest('a')?.closest('details')?.removeAttribute('open')
  }}>
    <details name="guide-menu">
      <summary><BookOpen size={16} aria-hidden/>Guides<ChevronDown size={14} aria-hidden/></summary>
      <GuideList page={page}/>
    </details>
    <details name="guide-menu">
      <summary><List size={16} aria-hidden/>On this page<ChevronDown size={14} aria-hidden/></summary>
      <Contents page={page}/>
    </details>
  </div>
}

async function copySnippet(event: MouseEvent<HTMLDivElement>) {
  const button = event.target instanceof Element && event.target.closest('button[data-copy]')
  if (!(button instanceof HTMLButtonElement) || button.disabled) return
  const code = button.closest('.snippet')?.querySelector('pre code')
  if (!code) return
  button.disabled = true
  button.setAttribute('aria-live', 'polite')
  try {
    await navigator.clipboard.writeText(code.textContent ?? '')
    button.textContent = 'Copied'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(code)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    button.textContent = 'Use copy shortcut'
  }
  window.setTimeout(() => {
    button.textContent = 'Copy'
    button.disabled = false
  }, 1900)
}

export function Guide({ page }: { page: Page }) {
  const index = pages.findIndex(item => item.slug === page.slug)
  const previous = pages[index - 1]
  const next = pages[index + 1]

  return <div className="guide-layout wrap">
    <CompactMenu key={page.slug} page={page}/>
    <aside className="guide-index"><GuideList page={page}/></aside>
    <article className="guide-article">
      <header className="guide-intro">
        <div><Link to="/docs">Docs</Link><ChevronRight size={14} aria-hidden/>{page.group}</div>
        <h1>{page.title}</h1>
        <p>{page.lead}</p>
      </header>
      <div className="guide-prose" onClick={copySnippet} dangerouslySetInnerHTML={{ __html: page.html }}/>
      <nav className="guide-pager" aria-label="Adjacent guides">
        {previous && <Link to={previous.path} rel="prev">
          <ArrowLeft size={18} aria-hidden/><span><small>Previous</small>{previous.title}</span>
        </Link>}
        {next && <Link to={next.path} rel="next">
          <span><small>Next</small>{next.title}</span><ArrowRight size={18} aria-hidden/>
        </Link>}
      </nav>
    </article>
    <aside className="guide-outline">
      <h2><List size={16} aria-hidden/>On this page</h2>
      <Contents page={page}/>
    </aside>
  </div>
}
