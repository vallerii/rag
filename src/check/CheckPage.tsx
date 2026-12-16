import LangSwitch from '../LangSwitch'
import { useEffect, useRef, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import CompanySearch from './CompanySearch'
import {
  SOURCE_LABELS, SOURCE_ORDER, sourceShown, createCheck, discoverSources, findMyCheck, getCompany, leadPreview, loadMyChecks, markAuditStarted, runAuditNow, type LeadPreview, manualPlace, newSessionToken, searchCompanies,
  type Contact, type Place, type Source, type SourceKey, type Suggestion,
} from './data'
import AccountStep from './AccountStep'
import { accent } from '../home/accent'

// /check — Onboarding nach der Unternehmenssuche. Drei Schritte:
// 1 Unternehmen suchen (Trefferliste) → 2 Gefundenes prüfen und direkt korrigieren («Vollständige Analyse erhalten»)
// → 3 Konto anlegen oder anmelden (E-Mail oder Google) → Kundenbereich, dort startet die Analyse.
// Treffer wählen führt direkt zu Schritt 2. ?place=<id> öffnet Schritt 2, ?place=<id>&step=3 öffnet Schritt 3
// (Rückkehr von Google). ?manual=1 öffnet Schritt 1 direkt mit dem Formular «nicht in der Liste».
// Seit 19.10.2026 gilt die Anmeldung als Bestätigung (sources_confirmed = true): die Analyse startet sofort.

type Step = 'find' | 'review' | 'account'

const DRAFT_KEY = 'rag-check-draft'
type ReturnDraft = { place: Place; sources: Source[] | null }

/** Rückkehr von Google (?step=3): Firma und Quellen aus Schritt 2 liegen noch im Browser. Wird erst beim Start der Suche verbraucht. */
function readReturnDraft(): ReturnDraft | null {
  try {
    if (new URLSearchParams(window.location.search).get('step') !== '3') return null
    const raw = sessionStorage.getItem(DRAFT_KEY)
    return raw ? (JSON.parse(raw) as ReturnDraft) : null
  } catch {
    return null
  }
}

export function useNoindex(title: string) {
  useEffect(() => {
    document.title = title
    let robots = document.head.querySelector('meta[name="robots"]') as HTMLMetaElement | null
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots) }
    robots.content = 'noindex'
  }, [title])
}

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    // Recto-Wortmarke wie in SiteHeader/Footer: «Orts» Geist 500, «Fuchs» Instrument Serif kursiv orange.
    <a href="/" aria-label="OrtsFuchs Startseite" style={{ display: 'inline-flex', alignItems: 'baseline', whiteSpace: 'nowrap', fontWeight: 500, fontSize: 27, color: dark ? '#fff' : 'var(--ink)', letterSpacing: '-1.4px', lineHeight: 1, textDecoration: 'none' }}>
      <img src="/logo-fox.svg" alt="" width={38} height={37} aria-hidden="true" style={{ height: '1.7em', width: 'auto', alignSelf: 'center', marginRight: '0.32em', flexShrink: 0 }} />
      Orts<em style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontWeight: 400, fontSize: '1.28em', color: 'var(--accent)', letterSpacing: '-0.03em', lineHeight: 1.1, marginLeft: 1, fontSynthesis: 'none' }}>Fuchs</em>
    </a>
  )
}

export function StarsRow({ rating }: { rating: number }) {
  return (
    <span aria-hidden="true" style={{ display: 'inline-flex', gap: 2, color: '#F5B400', fontSize: 15, letterSpacing: 1 }}>
      {[1, 2, 3, 4, 5].map(i => <span key={i} style={{ opacity: rating >= i - 0.25 ? 1 : 0.25 }}>★</span>)}
    </span>
  )
}

export function DemoNote({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 12.5, lineHeight: 1.55, color: '#5B4A00', backgroundColor: '#FFF6D6', border: '1px solid #F2E2A6', borderRadius: 12, padding: '9px 12px' }}>
      <strong style={{ flexShrink: 0 }}>Demo</strong><span>{children}</span>
    </div>
  )
}

function StepHead({ title, sub }: { n?: string; title: string; sub?: string }) {
  return (
    <>
      <h1 className="display" style={{ fontSize: 'clamp(24px, 2.6vw, 32px)', lineHeight: 1.08, margin: sub ? '0 0 10px' : '0 0 18px' }}>{accent(title)}</h1>
      {sub && <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--muted)', margin: '0 0 18px', maxWidth: 900 }}>{sub}</p>}
    </>
  )
}

/** «2026-11-11» → «11.11.2026» */
const deDate = (iso: string) => { const [y, m, d] = iso.slice(0, 10).split('-'); return y && m && d ? `${d}.${m}.${y}` : iso }

function Spinner({ label }: { label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '26px 0', color: 'var(--muted)', fontSize: 14.5 }}>
      <span className="ck-spin" aria-hidden="true" />{label}
    </div>
  )
}

function StatusDot({ ok }: { ok: boolean | null }) {
  return (
    <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: '50%', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600,
      backgroundColor: ok === null ? '#EEEDEA' : ok ? '#E3F4EA' : '#FFF1D6', color: ok === null ? 'var(--muted)' : ok ? '#17663A' : '#8A4B00' }}>{ok === null ? '…' : ok ? '✓' : '!'}</span>
  )
}

const fieldStyle: React.CSSProperties = { width: '100%', padding: '11px 14px', border: '1px solid rgba(16,17,20,0.14)', borderRadius: 12, fontSize: 14.5, fontFamily: 'inherit', outline: 'none', color: 'var(--ink)', backgroundColor: '#fff' }

/** Eine Zeile je Feld: Name, Eingabefeld, Status — alles in einer Reihe, damit die Liste kurz bleibt. Umbruch nur auf schmalen Bildschirmen. */
function FieldRow({ id, label, value, original, placeholder, type, inputMode, autoComplete, onChange }: {
  id: string; label: string; value: string; original?: string; placeholder: string; type?: string; inputMode?: 'tel' | 'url'; autoComplete?: string; onChange: (v: string) => void
}) {
  const filled = value.trim().length > 0
  const status = !filled ? 'Nicht gefunden' : value.trim() === (original ?? '').trim() ? 'Gefunden ✓' : 'Ergänzt'
  const chip = status === 'Gefunden ✓'
    ? { color: '#0F7A3E', bg: '#E6F6EC' }
    : status === 'Ergänzt' ? { color: 'var(--electric)', bg: '#F0EEEA' } : { color: 'var(--muted)', bg: 'var(--bone)' }
  return (
    <li style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
      <StatusDot ok={filled} />
      <label htmlFor={id} style={{ fontWeight: 600, fontSize: 14, width: 92, flexShrink: 0 }}>{label}</label>
      <input id={id} type={type ?? 'text'} inputMode={inputMode} autoComplete={autoComplete ?? 'off'} spellCheck={false} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{ ...fieldStyle, width: 'auto', flex: '1 1 200px', minWidth: 0, minHeight: 52, padding: '14px 16px' }} />
      <span style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', padding: '3px 10px', borderRadius: 999, color: chip.color, backgroundColor: chip.bg }}>{status}</span>
    </li>
  )
}

/** Schritt 2: «Das haben wir schon gefunden» — Google-Profil nur zur Ansicht, Telefon, Website und Profile direkt editierbar. */
function Findings({ place, found, draft, onDraft }: { place: Place; found: Source[] | null; draft: Source[] | null; onDraft: (next: Source[]) => void }) {
  const row = (ok: boolean | null, text: React.ReactNode) => (
    <li style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 13.5, lineHeight: 1.4 }}>
      <StatusDot ok={ok} /><span>{text}</span>
    </li>
  )
  const setValue = (key: SourceKey) => (value: string) => {
    if (draft) onDraft(draft.map(s => (s.key === key ? { ...s, value } : s)))
  }
  // Ausgangswert je Quelle: was wir gefunden haben (Website notfalls aus dem Google-Profil), zum Erkennen von «Ergänzt».
  const originalOf = (key: SourceKey): string | undefined => found?.find(s => s.key === key)?.value ?? (key === 'website' ? place.website ?? '' : undefined)
  const [more, setMore] = useState(false)
  const hidden = draft ? draft.some(s => !sourceShown(s, false)) || !draft.some(s => s.key === 'other') : false
  return (
    <div style={{ border: '1px solid var(--line)', borderRadius: 18, padding: '14px 16px', backgroundColor: '#fff' }}>
      <p style={{ fontWeight: 700, fontSize: 15.5, margin: '0 0 2px' }}>Das haben wir schon gefunden</p>
      <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5, margin: '0 0 12px' }}>Stimmt etwas nicht? Ändern oder ergänzen Sie es direkt hier.</p>
      <ul style={{ listStyle: 'none', margin: '0 0 10px', padding: 0, display: 'grid', gap: 4 }}>
        {place.manual
          ? row(false, 'Kein Google-Unternehmensprofil: bei Google Maps erscheinen Sie nicht.')
          : row(place.reviews >= 20 && (place.rating ?? 0) >= 4.2, <>Google-Profil: {place.rating !== null ? <>★ {place.rating.toLocaleString('de-DE', { minimumFractionDigits: 1 })} · </> : null}{place.reviews} Bewertungen</>)}
        {!place.manual && row(!!place.phone, place.phone ? 'Telefon im Google-Profil angegeben' : 'Kein Telefon im Google-Profil angegeben')}
      </ul>
      <ul style={{ listStyle: 'none', margin: 0, padding: '16px 0 0', display: 'grid', gap: 18 }}>
        {draft === null ? (
          <li style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, color: 'var(--muted)' }}><span className="ck-spin" aria-hidden="true" />Wir suchen Ihre Website und Social-Media-Profile…</li>
        ) : draft.filter(s => sourceShown(s, more)).map(s => (
          <FieldRow key={s.key} id={`src-${s.key}`} label={SOURCE_LABELS[s.key]} value={s.value} original={originalOf(s.key)} placeholder={s.key === 'other' ? 'Link zu einem weiteren Profil' : 'Nicht gefunden, hier eintragen'} onChange={setValue(s.key)} />
        ))}
      </ul>
      {/* Aus codex/rag-style-exploration: ein zusätzliches Profil (z. B. Xing, YouTube) selbst ergänzen. */}
      {draft !== null && !more && hidden && (
        <button type="button" className="ul" onClick={() => { setMore(true); if (!draft.some(s => s.key === 'other')) onDraft([...draft, { key: 'other', value: '', found: false }]) }}
          style={{ marginTop: 18, padding: '6px 0', background: 'none', border: 0, color: 'var(--ink)', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 500, cursor: 'pointer' }}>
          + Weiteres Social-Media-Profil hinzufügen
        </button>
      )}
    </div>
  )
}

/** Gewählte Firma oben — kompakt, mit «Ändern». */
function SelectedCompany({ place, loading, onChange }: { place: Place | null; loading: boolean; onChange: () => void }) {
  return (
    <div style={{ display: 'flex', gap: 18, alignItems: 'center', border: '1px solid var(--line)', borderRadius: 18, padding: '28px 20px', backgroundColor: '#F7F6F4', marginBottom: 22 }}>
      <span style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: 'var(--electric)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        {loading || !place ? (
          <span style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 14 }}><span className="ck-spin" aria-hidden="true" />Wir laden das Profil…</span>
        ) : (
          <>
            <span style={{ display: 'block', fontWeight: 700, fontSize: 15.5, lineHeight: 1.3 }}>{place.name}</span>
            <span style={{ display: 'block', fontSize: 13, color: 'var(--muted)', lineHeight: 1.5 }}>
              {[place.category, place.address || place.city].filter(Boolean).join(' · ')}
              {place.rating !== null && !place.manual ? ` · ★ ${place.rating.toLocaleString('de-DE', { minimumFractionDigits: 1 })} (${place.reviews})` : ''}
            </span>
          </>
        )}
      </div>
      <button type="button" onClick={onChange} className="ul" style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600, color: 'var(--electric)', flexShrink: 0 }}>Ändern</button>
    </div>
  )
}

/** «Mein Unternehmen ist nicht dabei»: genauer suchen oder ohne Google-Profil prüfen lassen. */
function NotListed({ query, nothingFound, startOpen = false, onManual }: { query: string; nothingFound: boolean; startOpen?: boolean; onManual: (p: Place) => void }) {
  const [open, setOpen] = useState(nothingFound || startOpen)
  const [f, setF] = useState({ name: query, category: '', city: '', website: '' })
  useEffect(() => { setOpen(nothingFound || startOpen); setF(x => ({ ...x, name: query })) }, [query, nothingFound, startOpen])
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF(x => ({ ...x, [k]: e.target.value }))
  // Den Namen gibt es schon im Suchfeld oben — eigenes Feld nur, wenn dort nichts steht.
  const askName = query.trim().length < 2
  const ok = f.name.trim().length > 1 && f.city.trim().length > 1
  const [tried, setTried] = useState(false)
  const missing = [f.name.trim().length > 1 ? '' : 'Firmenname', f.city.trim().length > 1 ? '' : 'Ort'].filter(Boolean)
  if (!open) return (
    <button type="button" onClick={() => setOpen(true)} className="ul"
      style={{ marginTop: 14, background: 'none', border: 0, padding: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14.5, fontWeight: 600, color: 'var(--electric)' }}>
      Mein Unternehmen ist nicht in der Liste
    </button>
  )
  return (
    <div style={{ marginTop: 18, border: '1px solid var(--line)', borderRadius: 20, padding: 'clamp(18px, 2.4vw, 24px)', backgroundColor: '#fff' }}>
      <p style={{ fontWeight: 700, fontSize: 16, margin: '0 0 6px' }}>{nothingFound ? 'Dazu haben wir bei Google nichts gefunden.' : 'Nicht dabei?'}</p>
      <p style={{ fontSize: 14, lineHeight: 1.65, color: 'var(--muted)', margin: '0 0 16px' }}>
        Suchen Sie genauer, mit Ort oder Straße im Suchfeld oben. Ist Ihr Unternehmen nicht bei Google eingetragen, prüfen wir Website und Social Media trotzdem und zeigen, was ein Google-Profil bringen würde.
      </p>
      <form onSubmit={e => { e.preventDefault(); setTried(true); if (ok) onManual(manualPlace(f)) }} noValidate style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
        {askName
          ? <label style={{ fontSize: 13, fontWeight: 600 }}>Firmenname<input value={f.name} onChange={set('name')} autoComplete="organization" style={{ ...fieldStyle, marginTop: 6 }} /></label>
          : <p style={{ gridColumn: '1 / -1', fontSize: 14, margin: '0 0 2px' }}><span style={{ color: 'var(--muted)' }}>Firma:</span> <strong>{f.name}</strong></p>}
        <label style={{ fontSize: 13, fontWeight: 600 }}>Branche<input value={f.category} onChange={set('category')} placeholder="z. B. Elektriker" style={{ ...fieldStyle, marginTop: 6 }} /></label>
        <label style={{ fontSize: 13, fontWeight: 600 }}>Ort *<input value={f.city} onChange={set('city')} aria-invalid={tried && f.city.trim().length < 2} placeholder="z. B. München" autoComplete="address-level2" style={{ ...fieldStyle, marginTop: 6 }} /></label>
        <label style={{ fontSize: 13, fontWeight: 600 }}>Website (falls vorhanden)<input value={f.website} onChange={set('website')} placeholder="beispiel.de" inputMode="url" style={{ ...fieldStyle, marginTop: 6 }} /></label>
        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 }}>
          <button type="submit" className="btn btn-md btn-electric" style={{ opacity: ok ? 1 : 0.55 }}>Ohne Google-Profil prüfen <span className="arw">→</span></button>
          <a href="/fragebogen?from=check" className="ul" style={{ fontSize: 14, color: 'var(--electric)', fontWeight: 600 }}>Oder: 4 kurze Fragen statt Check →</a>
        </div>
        {tried && !ok && <p role="alert" style={{ gridColumn: '1 / -1', fontSize: 13.5, color: '#B3261E', margin: 0 }}><span>Bitte ergänzen Sie:</span> <span>{missing.join(', ')}</span></p>}
      </form>
    </div>
  )
}

export default function CheckPage() {
  useNoindex('Kostenloser Sichtbarkeits-Check | OrtsFuchs')
  const params = new URLSearchParams(window.location.search)
  const initialPlace = params.get('place')
  // Brief aus der Lead-CRM: /check?place=<place_id>&ref=<Code> → Herkunft «crm-<Code>» in der Anfrage.
  const crmRef = (params.get('ref') ?? '').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64)
  // QR-Code aus dem Brief: /check?cid=<Google-Kartennummer>&ref=<Code> → fertige Analyse liegt vor, kurzer Zugang (docs/lead-flow.md).
  const leadCid = (params.get('cid') ?? '').replace(/\D/g, '').slice(0, 25)
  const initialQ = params.get('q') ?? ''
  const returning = params.get('step') === '3'
  // Von der Startseite über «Mein Unternehmen ist nicht in der Liste»: Formular sofort offen, keine neue Google-Suche.
  const [manualMode, setManualMode] = useState(params.get('manual') === '1')

  const [step, setStep] = useState<Step>(leadCid ? 'account' : initialPlace ? (returning ? 'account' : 'review') : 'find')
  const [place, setPlace] = useState<Place | null>(null)
  const [loadingPlace, setLoadingPlace] = useState(!!initialPlace || !!leadCid)
  const [notFound, setNotFound] = useState(false)
  // Firma aus der Lead-Tabelle (QR-Code). null = normaler Ablauf.
  const [lead, setLead] = useState<LeadPreview | null>(null)
  // Nach der Registrierung: Bericht wird geladen (aus der vorhandenen Analyse, nicht neu geprüft).
  const [loadingReport, setLoadingReport] = useState(false)
  // Website + Social-Profile werden im Hintergrund gesucht. Bestätigt werden sie in Schritt 2.
  const discovery = useRef<Promise<Source[]> | null>(null)
  const [found, setFound] = useState<Source[] | null>(null)
  // Vom Kunden korrigierte Quellen (Schritt 2). touched = Kunde hat etwas geändert → genau so übernehmen.
  const [srcDraft, setSrcDraft] = useState<Source[] | null>(null)
  const touched = useRef(false)
  const restoreRef = useRef<ReturnDraft | null>(readReturnDraft())

  const startDiscovery = (p: Place) => {
    // Rückkehr von Google: die Korrekturen aus Schritt 2 bleiben erhalten.
    const keep = restoreRef.current?.sources ?? null
    if (restoreRef.current) { restoreRef.current = null; try { sessionStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ } }
    setFound(null); setSrcDraft(keep); touched.current = !!keep
    const job = discoverSources(p).catch(() => [] as Source[])
    discovery.current = job
    job.then(r => {
      if (discovery.current !== job) return
      setFound(r)
      if (!touched.current) setSrcDraft(SOURCE_ORDER.map(key => r.find(s => s.key === key) ?? { key, value: key === 'website' ? p.website ?? '' : '', found: false }))
    })
  }
  const editSources = (next: Source[]) => { touched.current = true; setSrcDraft(next) }
  const [query, setQuery] = useState(initialQ)
  const [results, setResults] = useState<Suggestion[] | null>(null)
  const [searching, setSearching] = useState(false)
  // Suche technisch fehlgeschlagen (z. B. Edge Function nicht deployt) — nicht als «nichts gefunden» anzeigen.
  const [searchError, setSearchError] = useState(false)
  const token = useRef(newSessionToken())
  const topRef = useRef<HTMLDivElement>(null)

  // Suche erst nach Klick auf «Finden» (keine Vorschläge beim Tippen): eine Anfrage pro Suche.
  useEffect(() => {
    const q = query.trim()
    if (q.length < 2 || manualMode) { setResults(null); return }
    let alive = true
    setSearching(true); setSearchError(false)
    searchCompanies(q, token.current)
      .then(r => { if (alive) setResults(r) })
      .catch(e => { console.error('places-search', e); if (alive) { setResults(null); setSearchError(true) } })
      .finally(() => { if (alive) setSearching(false) })
    return () => { alive = false }
  }, [query, manualMode]) // eslint-disable-line react-hooks/exhaustive-deps

  const newSearch = (q: string) => {
    const sp = new URLSearchParams(window.location.search)
    sp.set('q', q); sp.delete('place'); sp.delete('manual')
    history.replaceState(null, '', `/check?${sp.toString()}`)
    setManualMode(false); setStep('find'); setQuery(q)
  }

  // Treffer gewählt → sofort Schritt 2; das Profil lädt dort oben, die Quellensuche startet, sobald es da ist.
  const loadPlace = (id: string, next: Step = 'review') => {
    setPlace(null); setStep(next); setLoadingPlace(true); setNotFound(false)
    // Telefon der vorherigen Firma nicht übernehmen; bei der Rückkehr von Google bleibt es erhalten.
    discovery.current = null; setFound(null)
    getCompany(id, token.current)
      .then(p => {
        setPlace(p); setNotFound(!p)
        if (p) {
          // Telefon aus dem Profil vorbelegen; bei der Rückkehr von Google gilt die Eingabe von vorher.
          startDiscovery(p)
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoadingPlace(false))
  }

  // Zurück zur Suche (z. B. «Ändern» oder «Zurück» in Schritt 2).
  const backToFind = () => {
    const sp = new URLSearchParams(window.location.search)
    sp.delete('place'); sp.delete('step'); sp.delete('cid'); setLead(null)
    if (query) sp.set('q', query)
    history.replaceState(null, '', `/check?${sp.toString()}`)
    setStep('find')
  }

  useEffect(() => {
    if (leadCid) {
      // Zeile in den Lead-Tabellen suchen. Gefunden → Firmenkarte + kurzer Zugang. Sonst normale Suche nach Name und Ort.
      leadPreview(leadCid).then(p => {
        const id = initialPlace || p?.placeId
        if (p?.found) setLead(p)
        if (p?.found && id) { loadPlace(id, 'account'); return }
        setLoadingPlace(false)
        const q = p?.found ? [p.name, p.city].filter(Boolean).join(' ') : initialQ
        if (q) newSearch(q); else setStep('find')
      })
      return
    }
    if (initialPlace) {
      // Manuell eingetragene Firma (ohne Google-Profil) lässt sich nicht von Google neu laden → aus dem Browser übernehmen.
      const kept = restoreRef.current?.place
      if (returning && kept?.manual && kept.id === initialPlace) {
        setPlace(kept); setLoadingPlace(false); startDiscovery(kept); setStep('account')
      } else {
        loadPlace(initialPlace, returning ? 'account' : 'review')
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { topRef.current?.scrollIntoView({ block: 'start' }) }, [step])

  // Ohne Google-Profil: Angaben des Kunden übernehmen und direkt zu Schritt 2.
  const goManual = (p: Place) => {
    setPlace(p); setStep('review'); setLoadingPlace(false); setNotFound(false)
    startDiscovery(p)
  }

  // Ergänztes Telefon ins Firmenprofil übernehmen (landet mit dem Check in der Datenbank).
  const withPhone = (p: Place): Place => p

  // Nach Registrierung/Anmeldung: Check anlegen und in den Kundenbereich weiter.
  const createAndGo = async (user: User, contact: Contact): Promise<string | null> => {
    if (!place) return loadingPlace ? 'Das Profil lädt noch, bitte einen Moment.' : 'Bitte wählen Sie zuerst Ihr Unternehmen.'
    // Diese Firma ist im Konto schon geprüft → keinen zweiten Check anlegen, den vorhandenen öffnen.
    const existing = await findMyCheck(place).catch(() => null)
    if (existing) { window.location.href = `/kundenbereich?firma=${existing}&bereits=1`; return null }
    const hadChecks = (await loadMyChecks().catch(() => [])).length > 0
    // Nicht länger als 4 s auf die Quellen warten — sonst leer anlegen und im Kundenbereich ergänzen.
    const empty: Source[] = SOURCE_ORDER.map(key => ({ key, value: '', found: false }))
    // QR-Code aus dem Brief: die Analyse liegt schon vor → kaum warten.
    const found = touched.current && srcDraft ? srcDraft
      : await Promise.race([discovery.current ?? Promise.resolve(empty), new Promise<Source[]>(r => setTimeout(() => r(empty), lead ? 1200 : 4000))])
    // Anmeldung = Bestätigung der Quellen: die Analyse startet sofort (Kundenbereich ruft audit-collect auf).
    const id = await createCheck({
      place: withPhone(place), region: `${place.city} + 30 km`, sources: found.length ? found : empty, contact, confirmed: true,
      sourcePage: params.get('from') ?? (crmRef ? `crm-${crmRef}` : null),
    })
    if (!id) return 'Das Speichern hat nicht geklappt. Bitte versuchen Sie es noch einmal.'
    // Sofort in den Kundenbereich: dort startet die Datensammlung (audit-collect), der Bericht erscheint live
    // über watchMyData; bis dahin zeigt der Kundenbereich das Bericht-Layout als Platzhalter. Kein Zwischenbildschirm.
    // Neues Konto (gerade angelegt) → Begrüßung; bestehendes Konto → Hinweis «weitere Firma hinzugefügt».
    const fresh = Date.now() - new Date(user.created_at).getTime() < 15 * 60 * 1000 && !hadChecks
    window.location.href = `/kundenbereich?firma=${id}&${fresh ? 'welcome=1' : 'neu=1'}`
    return null
  }

  // Adresse, zu der Google nach der Anmeldung zurückleitet: dieselbe Firma, Schritt 3.
  const googleNext = place ? (() => {
    const sp = new URLSearchParams(window.location.search)
    sp.set('place', place.id); sp.set('step', '3'); sp.delete('c'); sp.delete('manual'); sp.delete('q')
    return `/check?${sp.toString()}`
  })() : undefined
  const keepDraftForGoogle = () => {
    if (!place) return
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ place, sources: srcDraft } satisfies ReturnDraft)) } catch { /* Speicher gesperrt: Korrekturen gehen verloren, Analyse läuft trotzdem */ }
  }

  const stepIdx = step === 'find' ? 0 : step === 'review' ? 1 : 2

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bone)' }}>
      <header style={{ borderBottom: '1px solid var(--line)', backgroundColor: 'rgba(247,246,244,0.9)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 var(--rx-edge)', height: 66, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <Logo />
          <p className="eyebrow ck-hide-sm" style={{ color: 'var(--muted)' }}>Kostenloser Sichtbarkeits-Check</p>
          <span style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <LangSwitch />
            <a href="/" className="ul" style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>Abbrechen</a>
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 4, height: 4 }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{ backgroundColor: i <= stepIdx ? 'var(--electric)' : 'var(--line-soft)', transition: 'background-color 0.4s var(--ease)' }} />
          ))}
        </div>
      </header>

      <div ref={topRef} style={{ scrollMarginTop: 80 }} />
      <main id="inhalt" style={{ maxWidth: 1280, margin: '0 auto', padding: '20px var(--rx-edge) 40px' }}>
        <nav aria-label="Breadcrumb" style={{ maxWidth: step !== 'find' ? 680 : undefined, margin: '0 auto 14px' }}>
          <ol style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 9, listStyle: 'none', margin: 0, padding: 0, fontSize: 13.5, fontWeight: 600 }}>
            <li><a href="/" className="ul" style={{ color: 'var(--muted)' }}>Startseite</a></li>
            <li aria-hidden style={{ color: 'var(--muted)', opacity: 0.55 }}>/</li>
            <li aria-current="page">Sichtbarkeits-Check</li>
          </ol>
        </nav>
        <section className="ck-card" style={{ backgroundColor: '#fff', borderRadius: 26, padding: 'clamp(20px, 2.6vw, 30px)', boxShadow: '0 30px 70px rgba(16,17,20,0.06)', minWidth: 0, maxWidth: step !== 'find' ? 680 : undefined, margin: '0 auto' }}>

          {step === 'find' && (
            <>
              <StepHead n="Schritt 1 von 3" title="Welches Unternehmen sollen wir prüfen?" sub="Geben Sie den Namen oder die Adresse ein und klicken Sie auf «Mein Unternehmen finden». Danach wählen Sie Ihr Unternehmen aus der Liste." />
              <CompanySearch variant="plain" initial={initialQ} autoFocus={!initialQ} onSubmitQuery={newSearch} />
              <div style={{ marginTop: 22 }}>
                {manualMode && <NotListed query={query} nothingFound={false} startOpen onManual={goManual} />}
                {searching && <Spinner label="Wir suchen bei Google…" />}
                {!searching && results && results.length > 0 && (
                  <>
                    <p style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--muted)', margin: '0 0 10px' }}>Treffer</p>
                    <div style={{ border: '1px solid var(--line)', borderRadius: 20, overflow: 'hidden' }}>
                      {results.map((r, i) => (
                        <button key={r.id} type="button" onClick={() => loadPlace(r.id)} className="ck-result"
                          style={{ display: 'flex', gap: 18, alignItems: 'center', width: '100%', padding: '24px 20px', border: 'none', borderTop: i ? '1px solid var(--line-soft)' : 'none', backgroundColor: '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: 'var(--ink)' }}>
                          <span style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: '#F0EEEA', color: 'var(--electric)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
                          </span>
                          <span style={{ flex: 1, minWidth: 0 }}>
                            <span style={{ display: 'block', fontWeight: 600, fontSize: 15, lineHeight: 1.35 }}>{r.main}</span>
                            <span style={{ display: 'block', fontSize: 13, color: 'var(--muted)', lineHeight: 1.5, marginTop: 6 }}>{r.secondary}</span>
                          </span>
                          <span className="ck-hide-sm" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--electric)', whiteSpace: 'nowrap' }}>Auswählen →</span>
                        </button>
                      ))}
                    </div>
                    <NotListed query={query} nothingFound={false} onManual={goManual} />
                  </>
                )}
                {!searching && searchError && (
                  <p role="alert" style={{ fontSize: 15, lineHeight: 1.7, margin: 0, color: '#B3261E' }}>Die Suche ist gerade nicht erreichbar. Bitte versuchen Sie es in einer Minute noch einmal.</p>
                )}
                {!searching && results && results.length === 0 && (
                  <NotListed query={query} nothingFound onManual={goManual} />
                )}
              </div>
              <p style={{ fontSize: 14, lineHeight: 1.65, color: 'var(--muted)', margin: '26px 0 0' }}>
                Ihr Unternehmen ist noch nicht bei Google?{' '}
                <a href="/fragebogen?from=check" className="ul" style={{ color: 'var(--electric)', fontWeight: 600 }}>Beantworten Sie 4 kurze Fragen →</a>
              </p>
              <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--muted)', margin: '18px 0 0' }}>Kostenlos und unverbindlich. Erste Ergebnisse sehen Sie sofort, den vollständigen Bericht erhalten Sie innerhalb von 24 Stunden.</p>
            </>
          )}

          {step !== 'find' && !loadingPlace && notFound ? (
            <>
              <p style={{ fontSize: 15, lineHeight: 1.7, margin: '0 0 18px' }}>Dieses Profil konnten wir nicht laden. Bitte suchen Sie noch einmal.</p>
              <button type="button" className="btn btn-md btn-ink" onClick={backToFind}>Neu suchen</button>
            </>
          ) : step === 'review' ? (
            <>
              <StepHead n="Schritt 2 von 3" title="Prüfen Sie, was wir gefunden haben" />
              <SelectedCompany place={place} loading={loadingPlace} onChange={backToFind} />
              {place && !loadingPlace && <Findings place={place} found={found} draft={srcDraft} onDraft={editSources} />}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 20 }}>
                <button type="button" className="btn btn-lg btn-electric" disabled={!place || loadingPlace} onClick={() => setStep('account')}
                  style={{ opacity: place && !loadingPlace ? 1 : 0.45, cursor: place && !loadingPlace ? 'pointer' : 'default' }}>
                  Vollständige Analyse erhalten <span className="arw">→</span>
                </button>
                <button type="button" className="btn btn-lg btn-outline-light" onClick={backToFind}>Zurück</button>
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.55, margin: '12px 0 0' }}>Die vollständige Prüfung zeigt: Ihren Platz bei Google Maps im Vergleich zu Wettbewerbern, ob ChatGPT, Perplexity und Gemini Sie empfehlen, die Technik und Smartphone-Geschwindigkeit Ihrer Website sowie Ihre Bewertungen und Einträge in wichtigen Verzeichnissen.</p>
            </>
          ) : step === 'account' && lead ? (
            loadingReport ? (
              <div role="status">
                <h1 className="display" style={{ fontSize: 'clamp(24px, 2.6vw, 32px)', lineHeight: 1.08, margin: '0 0 14px' }}>Ihr Bericht wird geladen</h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0 6px', fontSize: 15 }}>
                  <span className="ck-spin" aria-hidden="true" />
                  {lead.date ? <span><span>Wir laden Ihre Analyse vom</span> <span>{deDate(lead.date)}</span>.</span> : <span>Wir laden Ihre Analyse.</span>}
                </div>
                <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--muted)', margin: '8px 0 0' }}>Ihr Unternehmen wurde bereits geprüft. Das dauert nur einen Moment.</p>
              </div>
            ) : (
              <>
                <h1 className="display" style={{ fontSize: 'clamp(24px, 2.6vw, 32px)', lineHeight: 1.08, margin: '0 0 10px' }}>Ihre Analyse ist fertig</h1>
                <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--muted)', margin: '0 0 18px' }}>
                  <span>Diese Firma haben wir bereits geprüft:</span> <strong style={{ color: 'var(--ink)' }}>{lead.name}</strong>
                  {lead.date && <> <span>(Stand:</span> <span>{deDate(lead.date)})</span></>}. <span>Legen Sie Ihren Zugang an, dann sehen Sie den vollständigen Bericht sofort.</span>
                </p>
                <SelectedCompany place={place} loading={loadingPlace} onChange={backToFind} />
                <AccountStep compact submitLabel="Bericht ansehen" loggedInLabel="Bericht ansehen" onAuthed={createAndGo}
                  googleNext={googleNext} onBeforeGoogle={keepDraftForGoogle} ready={!!place && !loadingPlace} />
              </>
            )
          ) : step === 'account' ? (
            <>
              <StepHead n="Schritt 3 von 3" title="Ihr Kundenbereich" sub="In Ihrem Kundenbereich sehen Sie den Stand der Analyse und Ihren Bericht: wo Sie bei Google Maps stehen, wie Sie im Vergleich zu Wettbewerbern dastehen und was Sie an Ihrer Website verbessern können. Erste Ergebnisse sehen Sie sofort, den vollständigen Bericht innerhalb von 24 Stunden." />
              <AccountStep submitLabel="Analyse starten" loggedInLabel="Analyse starten" onAuthed={createAndGo} onBack={() => setStep('review')}
                googleNext={googleNext} onBeforeGoogle={keepDraftForGoogle} ready={!!place && !loadingPlace} />
            </>
          ) : null}
        </section>
      </main>
    </div>
  )
}
