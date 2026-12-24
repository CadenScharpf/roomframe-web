import { createRootRoute, HeadContent, Link, Outlet, Scripts } from '@tanstack/react-router'
import { Footer, Header } from '../components/navigation'
import css from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Roomframe — Real-time rooms for TypeScript' },
      { name: 'description', content: 'Build real-time apps with typed actions, server-owned state and a private view for each participant. Explore Roomframe for Node.js and React.' },
      { name: 'theme-color', content: '#6846ed' },
    ],
    links: [
      { rel: 'stylesheet', href: css },
      { rel: 'icon', type: 'image/svg+xml', href: '/mark.svg' },
    ],
  }),
  shellComponent: Shell,
  component: () => <><Header/><main id="content"><Outlet/></main><Footer/></>,
  notFoundComponent: () => <section className="wrap page-intro"><div className="eyebrow">404</div>
    <h1>Page not found</h1><Link className="btn primary" to="/docs">Browse the docs</Link></section>,
  errorComponent: () => <section className="wrap page-intro"><h1>Unable to load this page</h1>
    <a className="btn primary" href="/">Return home</a></section>,
})

function Shell({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning>
    <head><HeadContent/><script dangerouslySetInnerHTML={{ __html:
      "try{document.documentElement.dataset.theme=localStorage.getItem('rf-theme')||'light'}catch{}"
    }} /></head>
    <body>
      <a className="skip-link" href="#content">Skip to content</a>
      {children}
      <Scripts/>
    </body>
  </html>
}
