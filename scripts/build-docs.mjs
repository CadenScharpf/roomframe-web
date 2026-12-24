import { readFileSync, writeFileSync } from 'node:fs'
import { Marked, Renderer } from 'marked'
import hljs from 'highlight.js/lib/common'

const read = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
const catalog = [
  ['start', 'Getting started', 'Introduction', 'Run a multiplayer poll locally and inspect what each participant receives.'],
  ['rooms', 'Rooms and views', 'Core concepts', 'Define shared state once and give each member their own view of it.'],
  ['actions', 'Actions and permissions', 'Core concepts', 'Validate requests, enforce room rules and handle retries on the server.'],
  ['server', 'WebSocket server', 'Integrations', 'Attach Roomframe to a Node.js server and decide who can join.'],
  ['client', 'Browser client', 'Integrations', 'Connect a browser, subscribe to a view and send typed actions.'],
  ['react', 'React', 'Integrations', 'Connect your components to a room with a provider and typed hooks.'],
  ['studio', 'Roomframe Studio', 'Development', 'Debug one session from several perspectives and keep a recording as a test.'],
  ['testing', 'Testing', 'Development', 'Test permissions and private views in memory with the same room definition you ship.'],
]

const highlight = (text, language = 'ts') =>
  hljs.highlight(text, { language: language === 'tsx' ? 'typescript' : hljs.getLanguage(language) ? language : 'plaintext' }).value

const pages = catalog.map(([slug, title, group, lead]) => {
  const sections = []
  const renderer = {
    heading({ text, depth, tokens }) {
      const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      if (depth === 2) sections.push({ id, title: text })
      return '<h' + depth + ' id="' + id + '"><a href="#' + id + '">' + this.parser.parseInline(tokens) + '</a></h' + depth + '>'
    },
    code({ text, lang }) {
      const type = (lang || 'text').replace(/[^a-z0-9]+/gi, '')
      return '<div class="snippet"><div class="snippet-bar">' + type +
        '<button type="button" data-copy>Copy</button></div><pre tabindex="0"><code>' +
        highlight(text, type) + '</code></pre></div>'
    },
    table(token) {
      return '<div class="table-wrap">' + Renderer.prototype.table.call(this, token) + '</div>'
    },
  }
  const markdown = read('content/' + slug + '.md')
  const html = new Marked({ renderer }).parse(markdown)
  const path = slug === 'start' ? '/docs' : '/docs/' + slug
  return { slug, title, group, path, lead, sections, html }
})
const source = Object.fromEntries(['poll','buzzer'].map(name => {
  const text = read('demo/' + name + '.ts')
  return [name, { text, html: highlight(text) }]
}))
writeFileSync(new URL('../src/content.generated.json', import.meta.url), JSON.stringify({ pages, source }) + '\n')
