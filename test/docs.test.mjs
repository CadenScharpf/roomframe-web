import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import test from "node:test"
import { marked } from "marked"
import docs from "../src/content.generated.json" with { type: "json" }

const content = new URL("../src/content/", import.meta.url)
const ids = html => [...html.matchAll(/<[^>]+\bid="([^"]*)"/g)].map(match => match[1])

test("every guide has a unique route and its contents menu matches the rendered sections", () => {
  const files = readdirSync(content).filter(name => name.endsWith(".md"))
  assert.deepEqual(docs.pages.map(page => page.slug + ".md").sort(), files.sort())
  for (const field of ["path", "slug", "title"]) {
    assert.equal(new Set(docs.pages.map(page => page[field])).size, docs.pages.length, field)
  }
  for (const page of docs.pages) {
    assert.equal(page.path, page.slug === "start" ? "/docs" : "/docs/" + page.slug)
    const anchors = ids(page.html)
    assert.equal(new Set(anchors).size, anchors.length, page.path)
    assert.ok(anchors.every(id => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)), page.path)
    assert.ok(page.sections.length > 0, page.path)
    const headings = [...page.html.matchAll(/<h2 id="([^"]+)"><a href="#\1">/g)]
    assert.deepEqual(headings.map(match => match[1]), page.sections.map(s => s.id), page.path)
  }
})

test("guide links resolve to a route, section or downloadable file", () => {
  const origin = "https://roomframe.test"
  const routes = new Set(["/", "/examples", "/downloads", ...docs.pages.map(page => page.path)])
  const anchors = new Map(docs.pages.map(page => [page.path, ids(page.html)]))
  for (const file of readdirSync(new URL("../public/downloads/", import.meta.url), { withFileTypes: true })) {
    if (file.isFile()) routes.add("/downloads/" + file.name)
  }
  for (const { path, html } of docs.pages) {
    for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)) {
      const message = path + " links to " + href
      const url = new URL(href, origin + path)
      assert.ok(["http:", "https:", "mailto:"].includes(url.protocol), message)
      if (url.origin !== origin) continue
      assert.ok(routes.has(url.pathname), message)
      if (url.hash && anchors.has(url.pathname)) {
        assert.ok(anchors.get(url.pathname).includes(decodeURIComponent(url.hash.slice(1))), message)
      }
    }
  }
})

// Strip only the highlighter's spans. Any other raw markup in a code block is a bug.
function codeText(html) {
  const text = html.replace(/<span class="[\w -]+">|<\/span>/g, "")
  assert.doesNotMatch(text, /[<>]/)
  return text.replaceAll("&lt;", "<").replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&amp;", "&")
}

test("rendered snippets preserve the Markdown code and supply one copy control each", () => {
  for (const { slug, html } of docs.pages) {
    const markdown = readFileSync(new URL(slug + ".md", content), "utf8")
    const snippets = []
    marked.walkTokens(marked.lexer(markdown), token => {
      assert.notEqual(token.type, "html", slug + " contains raw HTML")
      if (token.type === "code") snippets.push(token.text)
    })
    const blocks = [...html.matchAll(/<pre\b[^>]*><code>([\s\S]*?)<\/code><\/pre>/g)]
    assert.deepEqual(blocks.map(match => codeText(match[1])), snippets, slug)
    assert.equal([...html.matchAll(/<button\b[^>]*\bdata-copy\b/g)].length, snippets.length, slug)
  }
})

test("highlighted examples match the source files used by the demos", () => {
  for (const name of ["poll", "buzzer"]) {
    const example = docs.source[name]
    assert.equal(example.text, readFileSync(new URL("../src/demo/" + name + ".ts", import.meta.url), "utf8"))
    assert.match(example.html, /class="hljs-/)
    assert.equal(codeText(example.html), example.text, name)
  }
})
