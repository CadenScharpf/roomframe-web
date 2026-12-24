import { Link, useLocation, useNavigate } from '@tanstack/react-router'
import { rankItem } from '@tanstack/match-sorter-utils'
import { ArrowDown, ArrowRight, ArrowUp, CornerDownLeft, FileText, Menu, Moon, Search, Sun, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { pages } from '../content.generated.json'

function Brand() {
  return <Link to="/" className="brand"><img src="/mark.svg" width={34} height={34} alt=""/>Roomframe</Link>
}

const items = pages.flatMap(page => [
  { path: page.path, title: page.title, context: page.group, id: '', text: page.lead },
  ...page.sections.map(section => ({
    path: page.path, title: section.title, context: page.title, id: section.id,
    text: page.html.split('id="' + section.id + '"')[1].split('<h2')[0].replace(/<[^>]*>/g, ' '),
  })),
])

function SearchDocs() {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const navigate = useNavigate()
  const q = query.trim()
  const results = !q ? items.filter(i => !i.id) : items.map(item => {
    const match = rankItem(item.title + ' ' + item.context, q)
    return { item, rank: match.rank, exact: item.text.toLowerCase().includes(q.toLowerCase()) }
  }).filter(x => x.rank > 0 || x.exact).sort((a,b) => (b.rank + Number(b.exact)) - (a.rank + Number(a.exact)))
    .map(x => x.item).slice(0, 12)

  function open() {
    setQuery('')
    setIndex(0)
    dialog.current?.showModal()
    input.current?.focus()
  }
  function go(i: number) {
    const item = results[i]
    if (!item) return
    dialog.current?.close()
    void navigate({ to: item.path, hash: item.id })
  }
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        open()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return <>
    <button className="search-trigger" onClick={open} aria-label="Search docs"><Search size={17}/> <span>Search docs</span><kbd>Ctrl K</kbd></button>
    <dialog ref={dialog} className="search-box" aria-label="Search docs"
      onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
      <div className="search-form">
        <Search size={21}/>
        <input ref={input} type="search" placeholder="Search documentation…" autoComplete="off"
          aria-label="Search documentation" role="combobox" aria-expanded aria-controls="results"
          aria-activedescendant={results.length ? 'hit-' + index : undefined} value={query}
          onChange={e => { setQuery(e.target.value); setIndex(0) }}
          onKeyDown={e => {
            if (e.key === 'Enter') go(index)
            if (!results.length || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return
            e.preventDefault()
            const next = (index + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
            setIndex(next)
            document.getElementById('hit-' + next)?.scrollIntoView({ block: 'nearest' })
          }}/>
        <button className="icon-button" aria-label="Close search" onClick={() => dialog.current?.close()}><X size={20}/></button>
      </div>
      <div className="results" id="results" role="listbox" aria-label="Search results">
        {results.length === 0 && <p>No matches. Try “views” or “WebSocket”.</p>}
        {results.map((hit, i) => <button key={hit.path + hit.id} id={'hit-' + i}
          onClick={() => go(i)} onMouseMove={() => setIndex(i)} role="option" aria-selected={i === index}>
          <FileText size={18}/><span>{hit.title}<small>{hit.context}</small></span><ArrowRight size={17}/>
        </button>)}
      </div>
      <div className="search-hint"><ArrowUp/><ArrowDown/> Navigate <CornerDownLeft/> Open <kbd>Esc</kbd> Close</div>
    </dialog>
  </>
}

export function Header() {
  const [menu, setMenu] = useState(false)
  const path = useLocation({ select: location => location.pathname })
  function toggleTheme() {
    const html = document.documentElement
    html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark'
    try { localStorage.setItem('rf-theme', html.dataset.theme) } catch { /* storage can be disabled */ }
  }
  useEffect(() => { setMenu(false) }, [path])
  return <header className="site-header">
    <div className="wrap nav-row">
      <Brand/>
      <nav id="navigation" aria-label="Main navigation" data-open={menu} onClick={() => setMenu(false)}>
        <Link to="/docs" className={path.startsWith('/docs') && path !== '/docs/studio' ? 'chosen' : ''}>Docs</Link>
        <Link to="/examples">Examples</Link>
        <Link to="/docs/$slug" params={{ slug: 'studio' }}>Studio</Link>
        <Link to="/downloads">Downloads</Link>
      </nav>
      <div className="nav-tools">
        <SearchDocs/>
        <button className="icon-button theme-toggle" type="button" aria-label="Toggle light and dark theme" onClick={toggleTheme}>
          <Sun size={21}/><Moon size={20}/>
        </button>
        <button className="icon-button menu-toggle" aria-controls="navigation" aria-expanded={menu} aria-label="Toggle navigation" onClick={() => setMenu(!menu)}>
          {menu ? <X/> : <Menu/>}
        </button>
      </div>
    </div>
  </header>
}

export function Footer() {
  return <footer className="site-footer">
    <div className="wrap"><Brand/><span>v0.1.0-alpha.0</span>
      <nav aria-label="Footer"><Link to="/docs">Docs</Link><Link to="/examples">Examples</Link><Link to="/downloads">Downloads</Link></nav>
    </div>
  </footer>
}
