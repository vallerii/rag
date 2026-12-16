import { useId, useRef, useState } from 'react'
import { searchCompanies, type Suggestion } from './data'

// Suchfeld «Unternehmen in Google finden» — Startseite (BusinessCheck), Leistungsseiten und /check.
// Keine Vorschläge beim Tippen: erst «Finden» klicken → eine Google-Anfrage pro Suche.
// Startseite/Leistungsseiten (06.10.2026): Treffer erscheinen direkt unter dem Feld.
//   Treffer wählen → /check?place=<id> → sofort Schritt 2 (Kundenbereich).
//   «Mein Unternehmen ist nicht in der Liste» → /check?q=<text>&manual=1 → Formular ohne Google-Profil.

export function goToCheck(params: { place?: string; q?: string; manual?: boolean; from?: string }) {
  const sp = new URLSearchParams()
  if (params.place) sp.set('place', params.place)
  if (params.q) sp.set('q', params.q)
  if (params.manual) sp.set('manual', '1')
  // Woher kam die Anfrage (Startseite oder eine Leistungsseite)? Wird im Check gespeichert.
  // `from` überschreibt die Herkunft, z. B. '/#ki-check' für den KI-Check auf der Startseite.
  const from = params.from ?? window.location.pathname
  if (from !== '/check') sp.set('from', from)
  window.location.href = `/check?${sp.toString()}`
}

const PinIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
)

export default function CompanySearch({ variant = 'hero', initial = '', autoFocus = false, onSubmitQuery, buttonLabel = 'Mein Unternehmen finden', placeholder = 'Unternehmen in Google finden', inputLabel = 'Unternehmen in Google finden', sourcePage }: {
  variant?: 'hero' | 'plain'
  /** Platzhalter im Eingabefeld */
  placeholder?: string
  /** Text des Buttons, z. B. je Leistungsseite anders */
  buttonLabel?: string
  initial?: string
  autoFocus?: boolean
  /** Unsichtbare Beschriftung des Eingabefelds (Screenreader) */
  inputLabel?: string
  /** Herkunft für /check?from=… (Standard: aktueller Pfad) */
  sourcePage?: string
  /** Ohne Angabe: Treffer als Liste unter dem Feld (Startseite, Leistungsseiten) */
  onSubmitQuery?: (q: string) => void
}) {
  const [query, setQuery] = useState(initial)
  const [results, setResults] = useState<Suggestion[] | null>(null)
  const [searched, setSearched] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const run = useRef(0)
  const hero = variant === 'hero'
  // Mehrere Suchfelder auf einer Seite (Startseite: KI-Check + Sichtbarkeitsindex) → eindeutige IDs.
  const uid = useId()
  const inputId = `cs-${variant}-${uid}`
  const listId = `${inputId}-list`

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (q.length < 2) return
    if (onSubmitQuery) { onSubmitQuery(q); return }
    if (q === searched && results) return
    const id = ++run.current
    setBusy(true); setError(false)
    searchCompanies(q)
      .then(r => { if (id === run.current) { setResults(r); setSearched(q) } })
      .catch(err => { console.error('places-search', err); if (id === run.current) { setResults(null); setError(true) } })
      .finally(() => { if (id === run.current) setBusy(false) })
  }

  const notListed = () => goToCheck({ q: searched || query.trim(), manual: true, from: sourcePage })
  const linkBtn: React.CSSProperties = { background: 'none', border: 0, padding: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 600, color: 'var(--electric)', textAlign: 'left' }

  return (
    <div className="cs-wrap" style={{ maxWidth: hero ? 580 : undefined }}>
      <form onSubmit={submit} className="bc-form" role="search"
        style={{ display: 'flex', gap: 8, backgroundColor: '#fff', borderRadius: 16, padding: 6, border: hero ? 'none' : '1px solid var(--border)', boxShadow: hero ? '0 12px 30px rgba(16,17,20,.18)' : 'var(--shadow-float)' }}>
        <label htmlFor={inputId} style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{inputLabel}</label>
        <input id={inputId} value={query} autoFocus={autoFocus} onChange={e => setQuery(e.target.value)}
          placeholder={placeholder} autoComplete="organization" enterKeyHint="search"
          aria-controls={onSubmitQuery ? undefined : listId} aria-expanded={onSubmitQuery ? undefined : !!results}
          style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', background: 'transparent', fontSize: 15, fontFamily: 'inherit', color: 'var(--ink)', padding: '0 18px' }} />
        <button type="submit" disabled={busy} className={`btn btn-md ${hero ? 'btn-ink' : 'btn-electric'}`} style={{ flexShrink: 0 }}>
          {busy ? 'Wir suchen…' : buttonLabel}
        </button>
      </form>

      {!onSubmitQuery && (error || results) && (
        <div id={listId} role="region" aria-live="polite"
          style={{ marginTop: 16, backgroundColor: '#fff', color: 'var(--ink)', borderRadius: 16, border: hero ? 'none' : '1px solid var(--border)', boxShadow: '0 18px 40px rgba(16,17,20,.18)', overflow: 'hidden', textAlign: 'left' }}>
          {error && (
            <p role="alert" style={{ fontSize: 14, lineHeight: 1.6, margin: 0, padding: '14px 18px', color: '#B3261E' }}>Die Suche ist gerade nicht erreichbar. Bitte versuchen Sie es in einer Minute noch einmal.</p>
          )}
          {!error && results && results.length === 0 && (
            <p style={{ fontSize: 14, lineHeight: 1.6, margin: 0, padding: '14px 18px 4px', color: 'var(--muted)' }}>Dazu haben wir bei Google nichts gefunden.</p>
          )}
          {/* Höchstens ~2,5 Treffer sichtbar, der Rest scrollt — sonst springt der Kopfbereich bei langen Listen. */}
          {!error && results && results.length > 0 && <div className="ck-results-scroll" style={{ maxHeight: 236, overflowY: 'auto', overscrollBehavior: 'contain' }}>
          {results.map((r, i) => (
            <button key={r.id} type="button" onClick={() => goToCheck({ place: r.id, from: sourcePage })} className="ck-result"
              style={{ display: 'flex', gap: 16, alignItems: 'center', width: '100%', padding: '24px 20px', border: 'none', borderTop: i ? '1px solid var(--line-soft)' : 'none', backgroundColor: '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: 'var(--ink)' }}>
              <span style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: '#F0EEEA', color: 'var(--electric)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><PinIcon /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontWeight: 600, fontSize: 14.5, lineHeight: 1.35, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.main}</span>
                <span style={{ display: 'block', fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.45, marginTop: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.secondary}</span>
              </span>
              <span className="ck-hide-sm" style={{ fontSize: 13, fontWeight: 600, color: 'var(--electric)', whiteSpace: 'nowrap' }}>Auswählen →</span>
            </button>
          ))}
          </div>}
          {!error && results && (
            <div style={{ padding: '12px 16px 14px', borderTop: results.length ? '1px solid var(--line-soft)' : 'none', backgroundColor: results.length ? '#F7F6F4' : '#fff' }}>
              <button type="button" onClick={notListed} className="ul" style={linkBtn}>Mein Unternehmen ist nicht in der Liste</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
