// Kleine Rückmeldungen im Kundenbereich (Erfolg / Fehler): toast('…') von überall, <Toaster /> einmal auf der Seite.
import { useEffect, useState } from 'react'

type Kind = 'ok' | 'error'
type Item = { id: number; text: string; kind: Kind }
const EVENT = 'rag-toast'
let seq = 0

export function toast(text: string, kind: Kind = 'ok') {
  window.dispatchEvent(new CustomEvent<Item>(EVENT, { detail: { id: ++seq, text, kind } }))
}

export function Toaster() {
  const [items, setItems] = useState<Item[]>([])
  useEffect(() => {
    const on = (e: Event) => {
      const it = (e as CustomEvent<Item>).detail
      setItems(l => [...l, it])
      setTimeout(() => setItems(l => l.filter(x => x.id !== it.id)), it.kind === 'error' ? 7000 : 4500)
    }
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  }, [])
  return (
    <div aria-live="polite" style={{ position: 'fixed', top: 18, left: 0, right: 0, zIndex: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, pointerEvents: 'none', padding: '0 12px' }}>
      {items.map(it => (
        <div key={it.id} role={it.kind === 'error' ? 'alert' : 'status'}
          style={{ pointerEvents: 'auto', maxWidth: 520, display: 'flex', gap: 10, alignItems: 'flex-start', padding: '12px 16px', fontSize: 14.5, lineHeight: 1.5, color: '#fff', backgroundColor: it.kind === 'error' ? '#A21C22' : 'var(--ink)', boxShadow: '0 14px 36px rgba(16,17,20,0.25)', animation: 'rag-toast-in .2s ease-out' }}>
          <span aria-hidden style={{ fontWeight: 700 }}>{it.kind === 'error' ? '!' : '✓'}</span>
          <span>{it.text}</span>
          <button type="button" aria-label="Schließen" onClick={() => setItems(l => l.filter(x => x.id !== it.id))}
            style={{ marginLeft: 6, background: 'none', border: 'none', color: 'rgba(255,255,255,0.75)', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: 0 }}>×</button>
        </div>
      ))}
      <style>{'@keyframes rag-toast-in { from { opacity: 0; transform: translateY(-6px) } to { opacity: 1; transform: none } } @media (prefers-reduced-motion: reduce) { [role=status], [role=alert] { animation: none !important } }'}</style>
    </div>
  )
}
