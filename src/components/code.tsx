import { Check, Copy } from 'lucide-react'
import { useState } from 'react'

export function CopyButton({ text, label = 'Copy code' }: { text: string; label?: string }) {
  const [status, set] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      set('Copied')
    } catch { set('Select to copy') }
    window.setTimeout(() => set(''), 1900)
  }
  return <button className="icon-button copy" type="button" onClick={copy} aria-label={label} title={label}>
    {status && <span role="status">{status}</span>}
    {status === 'Copied' ? <Check size={16}/> : <Copy size={16}/>}
  </button>
}

export function CodeWindow({ name, html, text }: { name: string, html: string, text: string }) {
  return <div className="code-window">
    <div className="code-bar"><span className="ts">TS</span>{name}<CopyButton text={text}/></div>
    <pre tabIndex={0}><code dangerouslySetInnerHTML={{ __html: html }} /></pre>
  </div>
}
