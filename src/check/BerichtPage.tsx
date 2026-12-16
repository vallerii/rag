// /bericht und /bericht/KA-XXXXXX — Einstieg für Empfänger unseres Briefs (QR-Code oder Code von Hand).
// Hinten: das Bericht-Layout unscharf als Vorschau. Vorne: Code eingeben bzw. Anmelden (Google oder E-Mail),
// danach sofort in den Kundenbereich mit dem Bericht. Die Firma zum Code nennt die Lead-CRM (Edge Function lead-preview).
import { useEffect, useRef, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import LangSwitch from '../LangSwitch'
import AccountStep from './AccountStep'
import { Logo, useNoindex } from './CheckPage'
import { ReportSkeleton } from './ReportV2'
import {
  SOURCE_ORDER, createCheck, discoverSources, findMyCheck, getCompany, letterPreview, loadMyChecks, normalizeLetterCode, searchCompanies,
  type Contact, type LeadPreview, type Place, type Source, type Suggestion,
} from './data'

const VALID = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/
const deDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }) : '')
const card: React.CSSProperties = { position: 'relative', width: '100%', maxWidth: 520, backgroundColor: '#fff', borderRadius: 26, padding: 'clamp(24px, 3.4vw, 36px)', boxShadow: '0 30px 80px rgba(16,17,20,0.18)' }

type State = { kind: 'enter' } | { kind: 'loading' } | { kind: 'unknown' } | { kind: 'error' } | { kind: 'ready'; lead: LeadPreview }

export default function BerichtPage({ code: rawCode }: { code?: string }) {
  useNoindex('Ihr Bericht | OrtsFuchs')
  const code = normalizeLetterCode(rawCode ?? '')
  const [state, setState] = useState<State>(code ? { kind: 'loading' } : { kind: 'enter' })
  const [input, setInput] = useState(code)
  const [place, setPlace] = useState<Place | null>(null)
  const [placeBusy, setPlaceBusy] = useState(false)
  const discovery = useRef<Promise<Source[]> | null>(null)
  // Firma zum Brief nicht eindeutig (keine Kartennummer im Brief): hier auf der Seite auswählen, nicht neu suchen lassen.
  const [choices, setChoices] = useState<Suggestion[] | null>(null)
  const pick = (id: string) => {
    setPlaceBusy(true); setChoices(null)
    getCompany(id).then(p => { setPlace(p); if (p) discovery.current = discoverSources(p).catch(() => []) }).finally(() => setPlaceBusy(false))
  }

  const load = () => {
    if (!VALID.test(code)) { setState({ kind: 'unknown' }); return }
    setState({ kind: 'loading' })
    letterPreview(code).then(r => {
      if (!r) { setState({ kind: 'error' }); return }
      if (r.unknown) { setState({ kind: 'unknown' }); return }
      setState({ kind: 'ready', lead: r })
      if (r.placeId) { pick(r.placeId); return }
      // Google-Profil nicht eindeutig: Treffer zum Namen aus dem Brief zur Auswahl (höchstens 3).
      const q = r.q || r.name || ''
      if (q) { setPlaceBusy(true); searchCompanies(q).then(list => setChoices(list.slice(0, 3))).catch(() => setChoices([])).finally(() => setPlaceBusy(false)) }
      else setChoices([])
    })
  }
  useEffect(() => { if (code) load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const open = (e: React.FormEvent) => {
    e.preventDefault()
    const c = normalizeLetterCode(input)
    if (!VALID.test(c)) { setState({ kind: 'unknown' }); return }
    window.location.href = `/bericht/KA-${c}`
  }

  // Nach Anmeldung: Check anlegen (die Analyse liegt meist schon vor) und direkt in den Kundenbereich.
  const createAndGo = async (user: User, contact: Contact): Promise<string | null> => {
    if (!place) return placeBusy ? 'Ihr Unternehmen wird noch geladen, bitte einen Moment.' : 'Ihr Unternehmen konnte nicht geladen werden. Bitte versuchen Sie es noch einmal.'
    const existing = await findMyCheck(place).catch(() => null)
    if (existing) { window.location.href = `/kundenbereich?firma=${existing}&bereits=1`; return null }
    const hadChecks = (await loadMyChecks().catch(() => [])).length > 0
    const empty: Source[] = SOURCE_ORDER.map(key => ({ key, value: '', found: false }))
    const sources = await Promise.race([discovery.current ?? Promise.resolve(empty), new Promise<Source[]>(r => setTimeout(() => r(empty), 1200))])
    const id = await createCheck({ place, region: `${place.city} + 30 km`, sources: sources.length ? sources : empty, contact, confirmed: true, sourcePage: `crm-${code}` })
    if (!id) return 'Das Speichern hat nicht geklappt. Bitte versuchen Sie es noch einmal.'
    const fresh = Date.now() - new Date(user.created_at).getTime() < 15 * 60 * 1000 && !hadChecks
    window.location.href = `/kundenbereich?firma=${id}&${fresh ? 'welcome=1' : 'neu=1'}`
    return null
  }

  const lead = state.kind === 'ready' ? state.lead : null
  const name = lead?.name || place?.name || ''

  return (
    <div style={{ position: 'relative', minHeight: '100vh', backgroundColor: 'var(--bone)', overflow: 'hidden' }}>
      <header style={{ position: 'relative', zIndex: 3, borderBottom: '1px solid var(--line)', backgroundColor: 'rgba(247,246,244,0.92)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 var(--rx-edge)', height: 66, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <Logo />
          <span style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <LangSwitch />
            <a href="/login" className="ul" style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>Anmelden</a>
          </span>
        </div>
      </header>

      {/* Vorschau: das Bericht-Layout unscharf im Hintergrund */}
      <div aria-hidden style={{ position: 'absolute', inset: '66px 0 0', zIndex: 1, pointerEvents: 'none', userSelect: 'none', filter: 'blur(7px)', opacity: 0.75 }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '40px var(--rx-edge)' }}>
          <ReportSkeleton text="" />
        </div>
      </div>

      <main id="inhalt" style={{ position: 'relative', zIndex: 2, minHeight: 'calc(100vh - 66px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 'clamp(40px, 9vh, 110px) 16px 60px', background: 'linear-gradient(rgba(247,246,244,0.35), rgba(247,246,244,0.6))' }}>
        <section style={card} aria-live="polite">
          {(state.kind === 'enter' || state.kind === 'unknown') && (
            <form onSubmit={open}>
              <p className="eyebrow" style={{ color: 'var(--muted)', margin: '0 0 12px' }}>Ihr Sichtbarkeits-Check</p>
              <h1 className="display" style={{ fontSize: 'clamp(26px, 3vw, 34px)', lineHeight: 1.1, margin: '0 0 10px' }}>Ihr Bericht ist fertig</h1>
              <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--muted)', margin: '0 0 20px' }}>Geben Sie den Code aus unserem Brief ein. Sie finden ihn oben rechts auf dem Brief und in der Mitte des QR-Codes.</p>
              <label htmlFor="b-code" style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Code aus dem Brief</label>
              <div style={{ display: 'flex', alignItems: 'center', border: `1px solid ${state.kind === 'unknown' ? '#B3261E' : 'rgba(16,17,20,0.14)'}`, borderRadius: 14, overflow: 'hidden', backgroundColor: '#fff' }}>
                <span style={{ padding: '0 4px 0 16px', fontFamily: 'var(--mono, ui-monospace, monospace)', fontSize: 20, fontWeight: 700, color: 'var(--muted)' }}>KA-</span>
                <input id="b-code" value={input} onChange={e => setInput(normalizeLetterCode(e.target.value))} autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={14}
                  placeholder="XXXXXX" aria-invalid={state.kind === 'unknown'}
                  style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', padding: '14px 12px 14px 0', fontFamily: 'var(--mono, ui-monospace, monospace)', fontSize: 20, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ink)', background: 'transparent' }} />
              </div>
              {state.kind === 'unknown' && <p role="alert" style={{ fontSize: 13.5, color: '#B3261E', margin: '8px 0 0' }}>Diesen Code kennen wir nicht. Bitte prüfen Sie die Eingabe – 6 Zeichen nach «KA-».</p>}
              <button type="submit" className="btn btn-lg btn-electric" disabled={input.length < 6} style={{ width: '100%', marginTop: 16, opacity: input.length < 6 ? 0.45 : 1 }}>Bericht öffnen <span className="arw">→</span></button>
              <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--muted)', margin: '18px 0 0' }}>
                <span>Keinen Brief erhalten?</span> <a href="/check" className="ul" style={{ color: 'var(--ink)', fontWeight: 600 }}>Kostenlosen Check starten →</a>
              </p>
            </form>
          )}

          {state.kind === 'loading' && (
            <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 15, padding: '8px 0' }}>
              <span className="ck-spin" aria-hidden="true" /><span>Wir suchen Ihren Bericht…</span>
            </div>
          )}

          {state.kind === 'error' && (
            <div>
              <p style={{ fontWeight: 700, fontSize: 17, margin: '0 0 8px' }}>Das hat gerade nicht geklappt</p>
              <p style={{ fontSize: 14.5, lineHeight: 1.6, color: 'var(--muted)', margin: '0 0 16px' }}>Bitte versuchen Sie es in einer Minute noch einmal.</p>
              <button type="button" className="btn btn-md btn-electric" onClick={load}>Noch einmal versuchen</button>
            </div>
          )}

          {lead && (
            <>
              <p className="eyebrow" style={{ color: 'var(--muted)', margin: '0 0 12px' }}><span>Check-Code</span> <span style={{ fontFamily: 'var(--mono, ui-monospace, monospace)' }}>KA-{code}</span></p>
              <h1 className="display" style={{ fontSize: 'clamp(26px, 3vw, 34px)', lineHeight: 1.1, margin: '0 0 10px' }}>{lead.found ? 'Ihr Bericht ist fertig' : 'Ihr Bericht wird erstellt'}</h1>
              <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--muted)', margin: '0 0 18px' }}>
                {name && <><strong style={{ color: 'var(--ink)' }}>{name}</strong>{lead.found && lead.date ? <> <span>· Stand</span> <span>{deDate(lead.date)}</span></> : null}<br /></>}
                {lead.found
                  ? <span>Melden Sie sich kostenlos an – Ihr vollständiger Bericht mit allen Prüfpunkten und Ihrem persönlichen Plan öffnet sich sofort.</span>
                  : <span>Melden Sie sich kostenlos an – erste Ergebnisse sehen Sie sofort, den vollständigen Bericht innerhalb von 24 Stunden.</span>}
              </p>
              {choices && (
                <div style={{ margin: '0 0 18px' }}>
                  <p style={{ fontWeight: 700, fontSize: 15, margin: '0 0 8px' }}>Welches ist Ihr Unternehmen?</p>
                  {choices.length ? (
                    <div style={{ border: '1px solid var(--line)', borderRadius: 16, overflow: 'hidden' }}>
                      {choices.map((c, i) => (
                        <button key={c.id} type="button" onClick={() => pick(c.id)} className="ck-result"
                          style={{ display: 'flex', gap: 12, alignItems: 'center', width: '100%', padding: '14px 16px', border: 'none', borderTop: i ? '1px solid var(--line-soft)' : 'none', backgroundColor: '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: 'var(--ink)' }}>
                          <span style={{ flex: 1, minWidth: 0 }}>
                            <span style={{ display: 'block', fontWeight: 600, fontSize: 14.5 }}>{c.main}</span>
                            <span style={{ display: 'block', fontSize: 12.5, color: 'var(--muted)', marginTop: 3 }}>{c.secondary}</span>
                          </span>
                          <span style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}>Das bin ich →</span>
                        </button>
                      ))}
                    </div>
                  ) : <p style={{ fontSize: 14, color: 'var(--muted)', margin: 0 }}><span>Wir konnten Ihr Google-Profil nicht finden.</span> <a href={`/check?${new URLSearchParams({ q: lead.q || name, ref: code })}`} className="ul" style={{ color: 'var(--ink)', fontWeight: 600 }}>Unternehmen suchen →</a></p>}
                </div>
              )}
              {place && !choices && <p style={{ fontSize: 13.5, color: 'var(--muted)', margin: '-6px 0 16px' }}>{place.address}</p>}
              {!choices && <AccountStep compact submitLabel="Bericht öffnen" loggedInLabel="Bericht öffnen" onAuthed={createAndGo}
                googleNext={`/bericht/KA-${code}`} ready={!!place && !placeBusy} />}
            </>
          )}
        </section>
      </main>
    </div>
  )
}
