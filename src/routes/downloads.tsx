import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRight, Box, Download, FileArchive, Terminal } from 'lucide-react'

export const Route = createFileRoute('/downloads')({
  head: () => ({ meta: [{ title: 'Downloads · Roomframe' }] }),
  component: Downloads,
})

const builds = [
  { name: 'Starter project', icon: FileArchive, file: 'roomframe-starter.zip', text: 'Unzip the cover poll and open its folder. Install the dependencies and run Studio.', command: 'npm install\nnpm run dev' },
  { name: 'Project generator', icon: Terminal, file: 'create-roomframe.tgz', text: 'Create a new project from the CLI. Run this command from the folder containing the download.', command: 'npm exec --yes --package=./create-roomframe.tgz -- create-roomframe my-room' },
  { name: 'Framework package', icon: Box, file: 'roomframe.tgz', text: 'Add Roomframe to an existing project. Save the archive in the project’s vendor folder.', command: 'npm install ./vendor/roomframe.tgz' },
]

function Downloads() {
  return <section className="wrap subpage">
    <div className="page-intro"><div className="eyebrow">v0.1.0-alpha.0</div><h1>Downloads</h1>
      <p>Try the early release with Node.js 22 or newer. These local archives work before the packages reach npm.</p>
      <Link to="/docs" className="text-link">Read the setup guide <ArrowRight/></Link>
    </div>
    <div className="builds">{builds.map(({ name, file, icon: Icon, text, command }) => <article key={file}>
      <div><div className="feature-icon"><Icon size={24}/></div>
        <h2>{name}</h2><p>{text}</p><pre><code>{command}</code></pre></div>
      <a className="btn" href={'/downloads/' + file} download={file}><Download size={17}/>{file}</a>
    </article>)}</div>
    <p>For reproducible installs, keep the framework archive with your lockfile. <a className="text-link" href="/downloads/SHA256SUMS" download>SHA-256 checksums <Download/></a></p>
  </section>
}
