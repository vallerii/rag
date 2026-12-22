// Kundenbereich, Bericht v2 — derselbe Inhalt wie der Brief (CRM, lib/letters/rag-visual.js) und mehr:
// 1) was ein Kunde sieht (Google Maps, Google-Suche, KI-Suche, Social Media), Vergleich mit den ersten drei, alle KI-Fragen;
// 2) alle Prüfpunkte mit Begründung; 3) der persönliche Plan; danach die Einladung zur Beratung.
// Die Daten kommen fertig aus report.v2 (supabase/functions/_shared/report-v2.js), hier wird nur dargestellt.
import { useState } from 'react'
import { dateLocale } from '../i18n'
import type { Report, ReportV2Row } from './data'
import { gradeWord } from './ReportExtras'
import { toast } from './toast'

const card: React.CSSProperties = { backgroundColor: '#fff', borderRadius: 22, border: '1px solid var(--line-soft)', padding: 'clamp(20px, 2.6vw, 28px)' }
const h2: React.CSSProperties = { fontSize: 'clamp(20px, 2.2vw, 26px)', lineHeight: 1.2, margin: '0 0 6px' }
const sub: React.CSSProperties = { fontSize: 14, color: 'var(--muted)', margin: '0 0 16px', lineHeight: 1.6 }
const th: React.CSSProperties = { textAlign: 'left', fontSize: 12, fontWeight: 600, color: 'var(--muted)', padding: '0 10px 8px 0' }
const td: React.CSSProperties = { padding: '10px 10px 10px 0', borderTop: '1px solid var(--line-soft)', fontSize: 14, verticalAlign: 'top' }
const muted: React.CSSProperties = { fontSize: 13, color: 'var(--muted)' }
const AREA = { maps: 'Google-Profil', website: 'Website', social: 'Social Media', ai: 'KI-Suche' } as const
const CHAN = { maps: 'maps', website: 'search', social: 'social', ai: 'ai' } as const
const rating = (r: number | null | undefined) => (r != null ? r.toLocaleString(dateLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '')
const bew = (n: number) => `${n.toLocaleString(dateLocale())} Bewertung${n === 1 ? '' : 'en'}`
const KIND = /gelbeseiten|dasoertliche|11880|goyellow|cylex|yelp|werkenntdenbesten|myhammer|check24|branchenbuch|meinestadt|golocal|maler\.org|elektriker\.(org|biz)|handwerker/i
const kind = (d: string) => (KIND.test(d) ? 'Verzeichnis / Portal' : 'andere Website')

// Plaketten wie im Brief: eckig, Rahmen durchgezogen / gestrichelt, Zeichen davor — Farben des Kundenbereichs.
const TAG: Record<ReportV2Row['mark'], [string, string, string, string, string, string]> = {
  //       Zeichen, Text,           Schrift,   Hintergrund, Rahmenfarbe, Rahmenart
  bad: ['✗', 'Problem', '#fff', '#A21C22', '#A21C22', 'solid'],
  partial: ['~', 'Teilweise', '#7A4B00', '#FFF8E8', '#B7791F', 'dashed'],
  ok: ['✓', 'In Ordnung', '#0B5E30', '#fff', '#9BCFAE', 'solid'],
  info: ['i', 'Zum Vergleich', '#3D3A35', '#fff', '#B9B3AA', 'dotted'],
  skip: ['–', 'Entfällt', '#6B665E', '#F7F5F1', '#D9D5CE', 'solid'],
  open: ['+', 'Auf Anfrage', '#6B665E', '#fff', '#B9B3AA', 'dashed'],
}
function Tag({ m }: { m: ReportV2Row['mark'] }) {
  const [sym, t, c, bg, bc, bs] = TAG[m]
  return (
    <span style={{ display: 'inline-flex', gap: 5, alignItems: 'center', fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', padding: '3px 7px', borderRadius: 3, whiteSpace: 'nowrap', color: c, backgroundColor: bg, border: `1.5px ${bs} ${bc}` }}>
      <span aria-hidden>{sym}</span><span>{t}</span>
    </span>
  )
}
function Stars({ r }: { r: number | null | undefined }) {
  if (r == null) return null
  return <span aria-label={`${rating(r)} Sterne`} style={{ letterSpacing: 1, color: '#E8A317' }}>{'★'.repeat(Math.round(r))}<span style={{ color: '#D9D5CE' }}>{'★'.repeat(5 - Math.round(r))}</span></span>
}
function Pin({ n, dark = true }: { n: string; dark?: boolean }) {
  return <span aria-hidden style={{ flex: 'none', width: 24, height: 24, borderRadius: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: dark ? '#fff' : 'var(--ink)', backgroundColor: dark ? 'var(--ink)' : '#fff', border: dark ? 'none' : '1.5px solid var(--ink)' }}>{n}</span>
}
type Row = { pin: string; title: string; rating?: number | null; sub?: string }
type You = { pin: string; title: string; sub?: string; rating?: number | null; ok?: boolean }
function Pane({ title, bubble, rows, list, label, you, note }: { title: string; bubble?: [string, string]; rows?: Row[]; list?: string[]; label?: string; you?: You; note?: string }) {
  return (
    <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--muted)', margin: 0 }}>{title}</p>
      {bubble && <p style={{ backgroundColor: '#F0EEEA', borderRadius: 18, padding: '8px 14px', fontSize: 14, margin: 0 }}>{bubble[0]}<b>{bubble[1]}</b></p>}
      {label && <p style={{ ...muted, margin: 0 }}>{label}</p>}
      {list && <div style={{ fontSize: 14, lineHeight: 1.7 }}>{list.map((n, k) => <div key={n} style={{ display: 'flex', gap: 8 }}><span style={{ color: 'var(--muted)', minWidth: 18 }}>{`${k + 1}.`}</span><span>{n}</span></div>)}</div>}
      {rows?.map((r, i) => (
        <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <Pin n={r.pin} />
          <div style={{ fontSize: 14, lineHeight: 1.4 }}><b>{r.title}</b>{(r.rating != null || r.sub) && <div style={muted}>{r.rating != null && <>{rating(r.rating)} <Stars r={r.rating} /> · </>}<span>{r.sub}</span></div>}</div>
        </div>
      ))}
      <div style={{ flex: 1 }} />
      {you && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', border: you.ok ? '1.5px solid #9BCFAE' : '1.5px dashed var(--ink)', borderRadius: 0, padding: '10px 12px', backgroundColor: you.ok ? '#F3FBF6' : '#FFFBF7' }}>
          <Pin n={you.pin} dark={false} />
          <div style={{ fontSize: 14, lineHeight: 1.4 }}><b>{you.title}</b>{(you.sub || you.rating != null) && <div style={muted}>{you.rating != null && <>{rating(you.rating)} <Stars r={you.rating} /> · </>}{you.sub}</div>}</div>
        </div>
      )}
      {note && <p style={{ fontSize: 13.5, fontWeight: 600, margin: 0 }}>{note}</p>}
    </div>
  )
}

/** Teilbericht: Bereich, den erst die vollständige Analyse liefert. */
function PendingPane({ title, text }: { title: string; text: string }) {
  return (
    <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--muted)', margin: 0 }}>{title}</p>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, border: '1.5px dashed #B9B3AA', padding: '16px 14px', color: 'var(--muted)', fontSize: 14, lineHeight: 1.5 }}>
        <span className="ck-spin" aria-hidden="true" style={{ flexShrink: 0 }} /><span>{text}</span>
      </div>
    </div>
  )
}
const PENDING = 'Wird gerade geprüft – kommt mit der vollständigen Analyse.'

/** Platzhalter im Layout des Berichts v2, solange Daten laden oder die Analyse läuft. */
export function ReportSkeleton({ text = 'Wird gerade geprüft – Ihr Bericht erscheint hier automatisch.' }: { text?: string }) {
  const bar = (w: string, h = 12, extra: React.CSSProperties = {}) => <span className="cab-skel" style={{ display: 'block', width: w, height: h, ...extra }} />
  return (
    <div aria-busy="true" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{`@keyframes cab-skel { 0%, 100% { opacity: 0.45 } 50% { opacity: 1 } } .cab-skel { animation: cab-skel 1.6s ease-in-out infinite; background-color: #E4E1DB; border-radius: 6px; } @media (prefers-reduced-motion: reduce) { .cab-skel { animation: none; } }`}</style>
      <div style={{ ...card, display: 'flex', justifyContent: 'space-between', alignItems: 'stretch', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <p className="display" style={{ fontSize: 26, margin: '0 0 6px' }}>Sichtbarkeits-Check</p>
            <p style={{ fontSize: 14, color: 'var(--muted)', margin: 0 }}>Detaillierte Auswertung in vier Bereichen.</p>
          </div>
          <p style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--muted)', margin: 0 }}><span className="ck-spin" aria-hidden="true" /><span>{text}</span></p>
        </div>
        <div style={{ backgroundColor: 'var(--electric)', color: '#fff', borderRadius: 20, padding: '16px 24px', minWidth: 190 }}>
          <p style={{ fontSize: 12.5, fontWeight: 600, color: 'rgba(255,255,255,0.7)', margin: 0 }}>Sichtbarkeit gesamt</p>
          <p className="display" style={{ fontSize: 48, lineHeight: 1, margin: '4px 0 0', display: 'flex', alignItems: 'baseline' }}>
            <span className="cab-skel" style={{ display: 'inline-block', width: '1.3em', height: '0.7em', marginRight: 8, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.28)' }} /><span style={{ fontSize: 17, fontWeight: 500, opacity: 0.6, letterSpacing: 0 }}>/ 100</span>
          </p>
          <p style={{ fontSize: 15, fontWeight: 600, margin: '6px 0 0', opacity: 0.8 }}>wird ermittelt</p>
        </div>
      </div>
      <div className="cab-grid-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
        {(Object.keys(AREA) as (keyof typeof AREA)[]).map((key, i) => (
          <div key={key} style={{ ...card, padding: 18 }}>
            <p style={{ fontWeight: 700, fontSize: 14.5, margin: '0 0 10px' }}>{AREA[key]}</p>
            {bar('2.2em', 28, { marginBottom: 12, animationDelay: `${i * 0.15}s` })}
            <div style={{ height: 8, backgroundColor: '#E7E3DC' }}><div className="cab-skel" style={{ width: `${[38, 52, 30, 45][i]}%`, height: '100%', borderRadius: 0, backgroundColor: '#CFCAC1', animationDelay: `${i * 0.2}s` }} /></div>
            <p style={{ fontSize: 13, color: 'var(--muted)', margin: '8px 0 0' }}>wird geprüft</p>
          </div>
        ))}
      </div>
      <div style={{ ...card, backgroundColor: '#F7F5F1', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {bar('72%', 24)}{bar('96%', 12)}{bar('84%', 12)}
      </div>
      <h2 className="display" style={{ ...h2, margin: '44px 4px 0' }}>1. Das sieht ein Kunde, der Sie sucht</h2>
      <div className="cab-grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 18 }}>
        {['GOOGLE MAPS', 'GOOGLE-SUCHE', 'KI-SUCHE · CHATGPT', 'SOCIAL MEDIA'].map(t => (
          <div key={t} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 230 }}>
            <p style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--muted)', margin: 0 }}>{t}</p>
            {bar('100%', 34, { borderRadius: 18 })}
            {[0, 1, 2].map(k => <div key={k} style={{ display: 'flex', gap: 10, alignItems: 'center' }}><span className="cab-skel" style={{ width: 24, height: 24, borderRadius: 12, flex: 'none' }} /><span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>{bar(`${[70, 58, 64][k]}%`, 11)}{bar(`${[40, 34, 46][k]}%`, 9)}</span></div>)}
          </div>
        ))}
      </div>
    </div>
  )
}

export function hasReportV2(r: Report | null | undefined): boolean { return !!r?.v2?.checklist }

/** Thema der Wettbewerber-Analyse im Anfrage-Korb. */
export const COMPETITOR_TOPIC = 'Wettbewerber-Analyse: warum Kunden zu den ersten drei in Google Maps gehen'
export const CONSULT_TOPIC = 'Persönliche Beratung zum Plan'

export function ReportV2({ report, booking, onWrite, phone = '', requested = [], onRequest, onContact }: {
  report: Report; booking: string | null; onWrite: () => void
  /** Telefon aus dem Profil (leer → im Korb abfragen) */
  phone?: string
  /** schon angefragte Themen (aus den Nachrichten) */
  requested?: string[]
  /** Anfrage senden: Themen + Telefon. true = gesendet. */
  onRequest?: (topics: string[], phone: string) => Promise<boolean>
  /** Kontakt-Fenster öffnen (Rückruf oder Termin selbst wählen) zu einem Thema */
  onContact?: (topic: string) => void
}) {
  const v = report.v2!
  const [picked, setPicked] = useState<string[]>([])
  const toggle = (t: string) => setPicked(l => (l.includes(t) ? l.filter(x => x !== t) : [...l, t]))
  const sendRequest = async (topics: string[], tel: string) => {
    if (!onRequest) return false
    const ok = await onRequest(topics, tel)
    toast(ok ? 'Ihre Anfrage ist gesendet – wir rufen Sie innerhalb eines Werktags an.' : 'Das Senden hat nicht geklappt. Bitte versuchen Sie es noch einmal.', ok ? 'ok' : 'error')
    return ok
  }
  const pending = !!report.partial
  const q = v.query
  const comps = report.competitors?.list ?? []
  const you = report.competitors?.you
  const maps = report.positions?.maps, search = report.positions?.search
  const answers = report.ai?.answers ?? []

  // 1) Google Maps
  const most = comps.length ? comps.reduce((a, b) => (b.reviews > a.reviews ? b : a)) : null
  const yr = you?.reviews ?? null
  const mapsYou: You | undefined = v.noProfile ? { pin: '?', title: 'Ihr Unternehmen: nicht sichtbar', sub: 'kein Google-Profil gefunden' }
    : maps?.rank ? { pin: String(maps.rank), title: `Ihr Unternehmen – Platz ${maps.rank}`, rating: you?.rating, sub: yr != null ? bew(yr) : '' }
    : maps || pending ? { pin: '?', title: 'Ihr Unternehmen: nicht sichtbar', sub: 'nicht unter den ersten 10' } : undefined
  const times = most && yr && most.reviews / yr >= 1.95 ? ` – rund ${Math.round(most.reviews / yr)}-mal so viele wie Sie` : ''
  const mapsNote = most && yr != null && most.reviews > yr && !v.noProfile ? `Der Betrieb mit den meisten Bewertungen hat ${most.reviews.toLocaleString(dateLocale())}${times}.` : undefined
  // Google-Suche
  const searchYou: You | undefined = v.noSite ? { pin: '?', title: 'Ihre Website: nicht gefunden', sub: 'keine eigene Website' }
    : search?.rank && search.rank <= 10 ? { pin: String(search.rank), title: `Ihre Website – Platz ${search.rank}` }
    : search ? { pin: '?', title: 'Ihre Website: nicht sichtbar', sub: 'nicht unter den ersten 10' } : undefined
  const searchNote = v.searchTop.length && searchYou && !(search?.rank && search.rank <= 3) ? `Statt zu Ihnen gehen Kunden hierhin: ${[...new Set(v.searchTop.map(kind))].join(', ').replace('andere Website', 'andere Websites')}.` : undefined
  // KI: Frage, in der Sie fehlen und die meisten Betriebe genannt werden
  let pick: { i: number; named: boolean } | null = null
  v.aiNames.forEach((a, i) => { const named = !!answers[i]?.named; if (!pick || (!named && (pick.named || a.names.length > v.aiNames[pick.i].names.length))) pick = { i, named } })
  const p = pick as { i: number; named: boolean } | null
  const named = answers.filter(a => a.named).length, asked = report.ai?.asked ?? answers.length
  const aiYou: You | undefined = report.ai ? (named && named === asked
    ? { pin: '✓', title: `Ihr Unternehmen: in ${named} von ${asked} Antworten`, sub: 'genannt', ok: true }
    : named
    ? { pin: '✗', title: p && !p.named ? 'Ihr Unternehmen: nicht genannt' : `Ihr Unternehmen: in ${named} von ${asked} Antworten`, sub: p && !p.named ? `in dieser Frage; genannt ${named * 2 < asked ? 'nur ' : ''}in ${named} von ${asked}` : 'genannt' }
    : { pin: '✗', title: 'Ihr Unternehmen: nicht genannt', sub: `in keiner von ${asked} Fragen` }) : undefined
  // Social Media
  const sp = report.channels?.social?.points ?? []
  const none = sp.some(([m, t]) => m === 'bad' && /kein (?:instagram|facebook)|keine social-media-profile/i.test(t)) && !sp.some(([m]) => m === 'ok')
  const socialYou: You | undefined = sp.length ? (none ? { pin: '✗', title: 'Sie sind nicht in Social Media', sub: 'Kunden sehen keine Fotos Ihrer Arbeiten' }
    : sp.some(([m]) => m !== 'ok') ? { pin: '✗', title: 'Profil mit Lücken', sub: sp.find(([m]) => m !== 'ok')![1].replace(/\.$/, '') }
    : { pin: '✓', title: 'Sie sind in Social Media vertreten', sub: 'ein starker Kanal', ok: true }) : undefined

  const aiCount = (name: string) => { const k = name.toLowerCase().split(/\s+/).find(w => w.length > 3 && !/^(?:gmbh|elektro|bedachungen|maler|sanitär|heizung|meisterbetrieb)$/.test(w)) ?? name.toLowerCase(); return v.aiNames.filter(a => a.names.some(n => n.toLowerCase().includes(k))).length }
  const scores = report.channels ?? {}

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingBottom: onRequest && picked.length ? 240 : 0 }}>
      <div className="cab-grid-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
        {(Object.keys(AREA) as (keyof typeof AREA)[]).map(key => { const ch = scores[CHAN[key]]; return (
          <div key={key} style={{ ...card, padding: 18 }}>
            <p style={{ fontWeight: 700, fontSize: 14.5, margin: '0 0 6px' }}>{AREA[key]}</p>
            <p className="display" style={{ fontSize: 30, lineHeight: 1, margin: '0 0 10px' }}>{ch?.score ?? '—'}<span style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 500, letterSpacing: 0 }}> / 100</span></p>
            <div style={{ height: 8, backgroundColor: '#E7E3DC' }}><div style={{ width: `${ch?.score ?? 0}%`, height: '100%', backgroundColor: 'var(--ink)' }} /></div>
            <p style={{ fontSize: 13, color: 'var(--muted)', margin: '8px 0 0' }}>{pending && !ch ? 'wird geprüft' : gradeWord(ch?.score, ch?.points.length ?? 0)}</p>
          </div>
        ) })}
      </div>
      <div style={{ ...card, backgroundColor: '#F7F5F1' }}>
        <p className="display" style={{ fontSize: 'clamp(20px, 2.4vw, 28px)', lineHeight: 1.2, margin: '0 0 8px' }}>{v.headline}</p>
        <p style={{ fontSize: 15, lineHeight: 1.65, margin: 0 }}>{v.lead}</p>
      </div>

      {/* 1 — was ein Kunde sieht */}
      <h2 className="display" style={{ ...h2, margin: '44px 4px 0' }}>{q ? `1. Das sieht ein Kunde, der «${q}» sucht` : '1. Das sieht ein Kunde, der Sie sucht'}</h2>
      <div className="cab-grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 18 }}>
        <Pane title="GOOGLE MAPS" bubble={['Suche: ', q]} rows={comps.slice(0, 3).map((c, i) => ({ pin: String(c.rank ?? i + 1), title: c.name, rating: c.rating, sub: bew(c.reviews) }))} you={mapsYou} note={mapsNote} />
        {pending && !searchYou && !v.searchTop.length ? <PendingPane title="GOOGLE-SUCHE" text={PENDING} />
          : <Pane title="GOOGLE-SUCHE" bubble={['Suche: ', q]} rows={v.searchTop.map((d, i) => ({ pin: String(i + 1), title: d, sub: kind(d) }))} you={searchYou} note={searchNote} />}
        {pending && !aiYou && !v.aiNames.length && <PendingPane title="KI-SUCHE · CHATGPT" text={PENDING} />}
        {(v.aiNames.length > 0 || aiYou) && <Pane title="KI-SUCHE · CHATGPT" bubble={p ? ['Frage: ', `«${v.aiNames[p.i].question}»`] : answers[0] ? ['Frage: ', `«${answers[0].question}»`] : undefined} label={p ? 'ChatGPT empfiehlt:' : undefined} list={p ? v.aiNames[p.i].names : undefined} you={aiYou} />}
        {sp.length > 0 && <Pane title="SOCIAL MEDIA" bubble={['Suche: ', 'Instagram und Facebook']} rows={sp.slice(0, 3).map(([, t]) => ({ pin: /instagram/i.test(t) && !/facebook/i.test(t) ? 'IG' : /facebook/i.test(t) && !/instagram/i.test(t) ? 'FB' : 'S', title: t.replace(/\.$/, '') }))} you={socialYou} />}
      </div>

      {comps.length > 0 && (
        <div style={card}>
          <p style={{ fontWeight: 700, fontSize: 17, margin: '0 0 12px' }}>Sie und die ersten drei in Google Maps</p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr><th style={th}>Platz</th><th style={th}>Betrieb</th><th style={th}>Bewertung</th><th style={th}>Bewertungen</th>{v.aiNames.length > 0 && <th style={th}>ChatGPT nennt</th>}</tr></thead>
              <tbody>
                {comps.slice(0, 3).map((c, i) => <tr key={c.name}><td style={td}>{c.rank ?? i + 1}</td><td style={td}>{c.name}</td><td style={td}>{rating(c.rating)} ★</td><td style={td}>{c.reviews.toLocaleString(dateLocale())}</td>{v.aiNames.length > 0 && <td style={td}>{`${aiCount(c.name)} von ${v.aiNames.length}`}</td>}</tr>)}
                <tr style={{ backgroundColor: '#FFFBF7', fontWeight: 700 }}><td style={td}>{v.noProfile ? '—' : maps?.rank ?? '—'}</td><td style={td}>Ihr Unternehmen</td><td style={td}>{you?.rating != null ? `${rating(you.rating)} ★` : '—'}</td><td style={td}>{yr ?? '—'}</td>{v.aiNames.length > 0 && <td style={td}>{`${named} von ${asked}`}</td>}</tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {v.aiNames.length > 0 && (
        <div style={card}>
          <p style={{ fontWeight: 700, fontSize: 17, margin: '0 0 4px' }}>{`Alle ${v.aiNames.length} Fragen an ChatGPT`}</p>
          <p style={sub}>Jede Frage in einem neuen Chat, ohne Anmeldung – so fragen Ihre Kunden.</p>
          <div className="cab-grid-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            {v.aiNames.map((a, i) => { const ans = answers[i]; return (
              <div key={a.question} style={{ border: '1px solid var(--line-soft)', borderRadius: 16, padding: 16 }}>
                <p style={{ fontWeight: 700, fontSize: 14, margin: '0 0 8px' }}>«{a.question}»</p>
                <div style={{ margin: '0 0 10px', fontSize: 14, lineHeight: 1.7 }}>{a.names.map((n, k) => <div key={n} style={{ display: 'flex', gap: 8, fontWeight: ans?.named && ans.rank === k + 1 ? 700 : 400 }}><span style={{ color: 'var(--muted)', minWidth: 18 }}>{`${k + 1}.`}</span><span>{ans?.named && ans.rank === k + 1 ? `${n} ← Sie` : n}</span></div>)}</div>
                {ans?.named ? <span style={{ ...muted }}>{`genannt · Platz ${ans.rank}`}</span> : <span style={{ fontSize: 13, fontWeight: 700, color: '#A21C22' }}>nicht genannt</span>}
              </div>
            ) })}
          </div>
        </div>
      )}

      {comps.length > 0 && (onContact || onRequest) && (
        <CompetitorCta comps={comps.slice(0, 3)} you={v.noProfile ? null : { rank: maps?.rank ?? null, reviews: yr ?? 0, rating: you?.rating ?? null }}
          sent={requested.includes(COMPETITOR_TOPIC)} onPick={() => onContact ? onContact(COMPETITOR_TOPIC) : onWrite()} />
      )}

      {/* 2 — alle Prüfpunkte */}
      <h2 className="display" style={{ ...h2, margin: '44px 4px 0' }}>2. Alle Prüfpunkte</h2>
      <p style={{ ...sub, margin: '0 4px' }}>Was wir geprüft haben, was wir gefunden haben und warum es wichtig ist. Die Punkte je Bereich ergeben sich aus den wichtigsten Prüfpunkten, die übrigen ergänzen das Bild.</p>
      <div className="cab-grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 18, alignItems: 'stretch' }}>
        {(Object.keys(AREA) as (keyof typeof AREA)[]).map(key => {
          const rows = v.checklist[key] ?? [], open = rows.filter(r => r.mark === 'open'), ch = scores[CHAN[key]]
          return (
            <div key={key} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginBottom: 6 }}>
                <p style={{ fontWeight: 700, fontSize: 17, margin: 0 }}>{AREA[key]}</p>
                {ch && <span style={muted}><b style={{ color: 'var(--ink)', fontSize: 15 }}>{ch.score ?? '—'}</b>/100 · {gradeWord(ch.score, ch.points.length)}</span>}
              </div>
              {rows.filter(r => r.mark !== 'open').map((r, i) => (
                <div key={r.id + i} style={{ display: 'grid', gridTemplateColumns: '134px 1fr', gap: 10, padding: '10px 0', borderTop: '1px solid var(--line-soft)' }}>
                  <div><Tag m={r.mark} /></div>
                  <div style={{ fontSize: 14, lineHeight: 1.5 }}>
                    {r.label && <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{r.label}</div>}
                    <div style={{ fontWeight: r.mark === 'bad' ? 600 : 400 }}>{r.text}</div>
                    {r.why && <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>{r.why}</div>}
                  </div>
                </div>
              ))}
              {pending && !rows.length && (
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '12px 0', borderTop: '1px solid var(--line-soft)', color: 'var(--muted)', fontSize: 14 }}>
                  <span className="ck-spin" aria-hidden="true" /><span>{PENDING}</span>
                </div>
              )}
              {open.length > 0 && (
                <div style={{ borderTop: '1px solid var(--line-soft)', paddingTop: 12, marginTop: 2 }}>
                  <p style={{ fontSize: 13, color: 'var(--muted)', margin: '0 0 8px', lineHeight: 1.5 }}>{onRequest ? 'Diese Punkte prüfen wir auf Wunsch persönlich für Sie – kostenlos. Wählen Sie aus, was Sie interessiert:' : 'Prüfen wir ausführlich in der persönlichen Beratung – kostenlos'}</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {open.map(r => { const t = `${AREA[key]}: ${r.label}`; return (
                      <OpenItem key={r.id} label={r.label} why={r.why} state={requested.includes(t) ? 'sent' : picked.includes(t) ? 'picked' : 'none'} onToggle={onRequest ? () => toggle(t) : undefined} />
                    ) })}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {v.plan.length > 0 ? <PlanCard plan={v.plan} numbered /> : pending && (
        <div style={{ ...card, marginTop: 44 }}>
          <h2 className="display" style={h2}>3. Ihr Plan</h2>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'var(--muted)', fontSize: 14.5 }}><span className="ck-spin" aria-hidden="true" /><span>Ihren persönlichen Plan erstellen wir mit der vollständigen Analyse.</span></div>
        </div>
      )}
      <div style={{ height: 26 }} />
      <ConsultCta booking={booking} onWrite={onWrite} onOpen={onContact ? () => onContact(CONSULT_TOPIC) : undefined} />
      {onRequest && picked.length > 0 && <RequestBar topics={picked} phone={phone} booking={booking} onRemove={toggle} onClear={() => setPicked([])} onSend={sendRequest} />}
    </div>
  )
}

type PickState = 'none' | 'picked' | 'sent'

/** Ein Prüfpunkt «Auf Anfrage»: ganze Zeile anklickbar, ausgewählt → kommt in den Anfrage-Korb unten. */
function OpenItem({ label, why, state, onToggle }: { label: string; why: string | null; state: PickState; onToggle?: () => void }) {
  const [hover, setHover] = useState(false)
  const on = state === 'picked', sent = state === 'sent'
  const active = !!onToggle && !sent
  return (
    <button type="button" disabled={!active} onClick={onToggle} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} aria-pressed={on}
      style={{ display: 'grid', gridTemplateColumns: '134px 1fr auto', gap: 10, alignItems: 'center', width: '100%', textAlign: 'left', fontFamily: 'inherit', color: 'var(--ink)',
        padding: '9px 10px', borderRadius: 0, cursor: active ? 'pointer' : 'default', transition: 'background-color .15s, border-color .15s',
        border: on ? '1.5px solid var(--ink)' : `1.5px dashed ${hover && active ? 'var(--ink)' : '#D9D5CE'}`,
        backgroundColor: on ? '#FFF8E8' : hover && active ? '#FBFAF8' : '#fff' }}>
      <span><Tag m="open" /></span>
      <span style={{ fontSize: 14, lineHeight: 1.45 }}>
        <span style={{ display: 'block', fontWeight: on ? 600 : 400 }}>{label}</span>
        {why && <span style={{ display: 'block', fontSize: 12.5, color: 'var(--muted)', marginTop: 1 }}>{why}</span>}
      </span>
      <span style={{ fontSize: 12.5, fontWeight: 700, whiteSpace: 'nowrap', color: sent ? '#0B5E30' : on ? 'var(--ink)' : 'var(--electric)' }}>
        {sent ? '✓ Angefragt' : on ? '✓ Ausgewählt' : onToggle ? '+ Anfragen' : ''}
      </span>
    </button>
  )
}

/** Visueller Block vor «2. Alle Prüfpunkte»: Bewertungen der ersten drei gegen Ihre — mit Rückruf-Knopf. */
function CompetitorCta({ comps, you, sent, onPick }: { comps: { name: string; reviews: number; rating: number | null; rank?: number | null }[]; you: { rank: number | null; reviews: number; rating: number | null } | null; sent: boolean; onPick: () => void }) {
  const rows = [...comps.map((c, i) => ({ name: c.name, rank: c.rank ?? i + 1, reviews: c.reviews, rating: c.rating, me: false })),
    ...(you ? [{ name: 'Ihr Unternehmen', rank: you.rank, reviews: you.reviews, rating: you.rating, me: true }] : [])]
  const max = Math.max(1, ...rows.map(r => r.reviews))
  return (
    <div style={{ ...card, backgroundColor: '#F7F5F1', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'clamp(18px, 3vw, 36px)', alignItems: 'center' }}>
      <div>
        <p className="display" style={{ fontSize: 'clamp(20px, 2.2vw, 26px)', lineHeight: 1.2, margin: '0 0 10px' }}>Warum rufen Kunden bei Ihren Wettbewerbern an – und nicht bei Ihnen?</p>
        <p style={{ fontSize: 14.5, lineHeight: 1.6, margin: '0 0 28px' }}>Wir sehen uns die ersten drei in Google Maps genau an: Profil, Bewertungen, Fotos, Website und Nennungen in der KI-Suche. Im Gespräch zeigen wir Ihnen, was sie anders machen und was Sie davon sofort übernehmen können.</p>
        {sent ? <p style={{ fontSize: 14.5, fontWeight: 700, color: '#0B5E30', margin: 0 }}>✓ Angefragt – wir melden uns bei Ihnen</p>
          : <button type="button" onClick={onPick} className="btn btn-md btn-electric">Gespräch vereinbaren <span className="arw">→</span></button>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{ ...muted, margin: 0 }}>Bewertungen in Google Maps</p>
        {rows.map(r => (
          <div key={r.name} style={{ display: 'grid', gridTemplateColumns: '28px minmax(0, 1fr)', gap: 10, alignItems: 'center' }}>
            <Pin n={r.rank != null ? String(r.rank) : '?'} dark={!r.me} />
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13.5, marginBottom: 4 }}>
                <span style={{ fontWeight: r.me ? 700 : 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</span>
                <span style={{ whiteSpace: 'nowrap', color: 'var(--muted)' }}>{r.rating != null && <>{rating(r.rating)} ★ · </>}<b style={{ color: 'var(--ink)' }}>{r.reviews.toLocaleString(dateLocale())}</b></span>
              </div>
              <div style={{ height: 10, backgroundColor: '#E7E3DC' }}>
                <div style={{ width: `${Math.max(2, (r.reviews / max) * 100)}%`, height: '100%', backgroundColor: r.me ? '#A21C22' : 'var(--ink)' }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Anfrage-Korb: schwebt unten, sobald etwas ausgewählt ist. Telefon nur, wenn es im Profil fehlt. */
function RequestBar({ topics, phone, booking, onRemove, onClear, onSend }: { topics: string[]; phone: string; booking: string | null; onRemove: (t: string) => void; onClear: () => void; onSend: (topics: string[], phone: string) => Promise<boolean> }) {
  const [tel, setTel] = useState(phone)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [open, setOpen] = useState(true)
  const needPhone = !phone.trim()
  const ok = !needPhone || tel.replace(/\D/g, '').length >= 6
  const send = async () => {
    if (!ok || busy) return
    setBusy(true); setErr('')
    const done = await onSend(topics, (needPhone ? tel : phone).trim())
    setBusy(false)
    if (done) onClear(); else setErr('Das Senden hat nicht geklappt. Bitte versuchen Sie es noch einmal.')  // Toast kommt zusätzlich aus onSend
  }
  return (
    <div role="region" aria-label="Ihre Anfrage" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 40, padding: '0 12px 12px', pointerEvents: 'none' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', backgroundColor: 'var(--ink)', color: '#fff', padding: '16px 18px', boxShadow: '0 20px 50px rgba(16,17,20,0.28)', pointerEvents: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <button type="button" onClick={() => setOpen(o => !o)} style={{ background: 'none', border: 'none', color: '#fff', padding: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}>
            <span>Ihre Anfrage</span> · <span>{topics.length}</span> <span>{topics.length === 1 ? 'Punkt' : 'Punkte'}</span> <span aria-hidden style={{ opacity: 0.7 }}>{open ? '▾' : '▴'}</span>
          </button>
          <button type="button" onClick={onClear} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.7)', padding: 0, fontFamily: 'inherit', fontSize: 13, cursor: 'pointer' }}>Leeren</button>
        </div>
        {open && (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '10px 0 12px', maxHeight: 120, overflowY: 'auto' }}>
              {topics.map(t => (
                <span key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, padding: '4px 6px 4px 10px', border: '1px solid rgba(255,255,255,0.3)' }}>
                  <span>{t.replace(/^Wettbewerber-Analyse:.*/, 'Wettbewerber-Analyse')}</span>
                  <button type="button" aria-label="Entfernen" onClick={() => onRemove(t)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 14, lineHeight: 1, padding: '0 2px' }}>×</button>
                </span>
              ))}
            </div>
            <p style={{ fontSize: 13.5, lineHeight: 1.55, margin: '0 0 12px', color: 'rgba(255,255,255,0.8)' }}>Wir prüfen diese Punkte für Sie und rufen Sie innerhalb eines Werktags an – kostenlos und unverbindlich.</p>
          </>
        )}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {needPhone && <input type="tel" value={tel} onChange={e => setTel(e.target.value)} placeholder="Ihre Telefonnummer" autoComplete="tel" aria-label="Ihre Telefonnummer"
            style={{ flex: '1 1 200px', padding: '11px 12px', border: '1px solid rgba(255,255,255,0.35)', backgroundColor: '#fff', color: 'var(--ink)', fontSize: 14.5, fontFamily: 'inherit', borderRadius: 0 }} />}
          <button type="button" onClick={send} disabled={!ok || busy} className="btn btn-md" style={{ backgroundColor: '#fff', color: 'var(--ink)', opacity: ok && !busy ? 1 : 0.5 }}>{busy ? 'Einen Moment…' : 'Rückruf anfordern'} <span className="arw">→</span></button>
          {booking && <a href={booking} target="_blank" rel="noreferrer" className="ul" style={{ color: '#fff', fontSize: 14 }}>oder Termin selbst wählen</a>}
        </div>
        {err && <p role="alert" style={{ fontSize: 13.5, color: '#FFB4B4', margin: '10px 0 0' }}>{err}</p>}
      </div>
    </div>
  )
}

/** Der persönliche Plan — einzeln ausgeschrieben, der wichtigste Teil des Berichts (auch in der Übersicht). */
export function PlanCard({ plan, numbered = false }: { plan: NonNullable<Report['v2']>['plan']; numbered?: boolean }) {
  // Im Bericht (numbered): keine weiße Unterlage, nur die Aufgaben als Karten — wie die Abschnitte 1 und 2.
  return (
    <div style={numbered ? { marginTop: 44 } : card}>
      <h2 className="display" style={numbered ? { ...h2, margin: '0 4px 6px' } : h2}>{`${numbered ? '3. ' : ''}Ihr Plan: ${plan.length} Aufgabe${plan.length === 1 ? '' : 'n'} speziell für Sie`}</h2>
      <p style={numbered ? { ...sub, margin: '0 4px 16px' } : sub}>Aus den Ergebnissen der Prüfung, in sinnvoller Reihenfolge: zuerst, was am schnellsten wirkt.</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {plan.map((t, i) => (
          <div key={t.id} style={{ display: 'grid', gridTemplateColumns: '44px minmax(0, 1fr)', gap: 16, padding: numbered ? 'clamp(18px, 2.2vw, 24px)' : '18px 18px 18px 16px', border: '1px solid var(--line-soft)', borderRadius: numbered ? 22 : 16, backgroundColor: !numbered && i === 0 ? '#FBFAF8' : '#fff' }}>
            <span className="display" aria-hidden style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'var(--ink)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{i + 1}</span>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontWeight: 700, fontSize: 16.5, lineHeight: 1.35, margin: '2px 0 10px' }}>{t.what}</p>
              <div className="cab-grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                <div style={{ borderLeft: '3px solid #A21C22', padding: '2px 0 2px 10px' }}>
                  <p style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--muted)', margin: '0 0 3px' }}>Bei Ihnen jetzt</p>
                  <p style={{ fontSize: 14, lineHeight: 1.5, margin: 0 }}>{t.now}</p>
                </div>
                <div style={{ borderLeft: '3px solid #0B5E30', padding: '2px 0 2px 10px' }}>
                  <p style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--muted)', margin: '0 0 3px' }}>Was es bringt</p>
                  <p style={{ fontSize: 14, lineHeight: 1.5, margin: 0 }}>{t.effect}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Einladung zur persönlichen Beratung (Bericht und Übersicht). */
/** Kontakt-Fenster: Rückruf (Telefon nur, wenn es im Profil fehlt — wird dort gespeichert) oder Termin selbst wählen.
 *  Benutzt von der Kopfzeile des Kundenbereichs, dem Wettbewerber-Block und der Beratungs-Einladung. */
export function ContactModal({ phone, booking, onClose, onCallback, onWrite }: {
  phone: string; booking: string | null; onClose: () => void
  /** Rückruf senden; true = gesendet (Toast zeigt der Aufrufer) */
  onCallback: (tel: string) => Promise<boolean>
  /** ohne Buchungslink: Termin per Nachricht */
  onWrite: () => void
}) {
  const [tel, setTel] = useState(phone)
  const [busy, setBusy] = useState(false)
  const need = !phone.trim()
  const ok = !need || tel.replace(/\D/g, '').length >= 6
  const call = async (e: React.FormEvent) => { e.preventDefault(); if (!ok || busy) return; setBusy(true); const done = await onCallback((need ? tel : phone).trim()); setBusy(false); if (done) onClose() }
  const opt: React.CSSProperties = { border: '1px solid var(--line-soft)', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="cm-title" onClick={e => { if (e.target === e.currentTarget) onClose() }}
      onKeyDown={e => { if (e.key === 'Escape') onClose() }}
      style={{ position: 'fixed', inset: 0, zIndex: 50, backgroundColor: 'rgba(16,17,20,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ ...card, width: '100%', maxWidth: 520, boxShadow: '0 30px 70px rgba(16,17,20,0.25)', position: 'relative' }}>
        <button type="button" aria-label="Schließen" onClick={onClose} style={{ position: 'absolute', top: 14, right: 16, background: 'none', border: 'none', fontSize: 22, lineHeight: 1, cursor: 'pointer', color: 'var(--muted)' }}>×</button>
        <p id="cm-title" className="display" style={{ fontSize: 24, lineHeight: 1.2, margin: '0 0 6px' }}>Kostenlose Beratung</p>
        <p style={{ ...sub, margin: '0 0 18px' }}>Wie möchten Sie mit uns sprechen?</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <form onSubmit={call} style={opt}>
            <div>
              <p style={{ fontWeight: 700, fontSize: 16, margin: '0 0 2px' }}>Rückruf anfordern</p>
              <p style={{ ...muted, margin: 0 }}>Wir rufen Sie innerhalb eines Werktags an.</p>
            </div>
            {need && <input type="tel" autoFocus value={tel} onChange={e => setTel(e.target.value)} placeholder="Ihre Telefonnummer" autoComplete="tel" aria-label="Ihre Telefonnummer"
              style={{ width: '100%', padding: '12px 14px', border: '1px solid rgba(16,17,20,0.14)', borderRadius: 12, fontSize: 15, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }} />}
            <button type="submit" className="btn btn-md btn-electric" disabled={!ok || busy} style={{ opacity: ok && !busy ? 1 : 0.45 }}>{busy ? 'Einen Moment…' : 'Rückruf anfordern'} <span className="arw">→</span></button>
          </form>
          <div style={opt}>
            <div>
              <p style={{ fontWeight: 700, fontSize: 16, margin: '0 0 2px' }}>Termin selbst wählen</p>
              <p style={{ ...muted, margin: 0 }}>{booking ? 'Freien Termin im Kalender aussuchen – 20 Minuten per Telefon oder Video.' : 'Schreiben Sie uns, wann es Ihnen passt – wir bestätigen den Termin.'}</p>
            </div>
            {booking
              ? <a href={booking} target="_blank" rel="noreferrer" className="btn btn-md btn-outline-light" onClick={onClose}>Kalender öffnen <span className="arw">→</span></a>
              : <button type="button" className="btn btn-md btn-outline-light" onClick={() => { onClose(); onWrite() }}>Nachricht schreiben <span className="arw">→</span></button>}
          </div>
        </div>
      </div>
    </div>
  )
}

export function ConsultCta({ booking, onWrite, onOpen }: { booking: string | null; onWrite: () => void; onOpen?: () => void }) {
  return (
    <div style={{ ...card, backgroundColor: 'var(--ink)', color: '#fff', border: 'none', display: 'flex', gap: 20, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
      <div style={{ maxWidth: 620 }}>
        <p style={{ fontWeight: 700, fontSize: 18, margin: '0 0 6px' }}>Fragen zu Ihrem Plan?</p>
        <p style={{ fontSize: 14.5, lineHeight: 1.6, margin: 0, color: 'rgba(255,255,255,0.8)' }}>Vereinbaren Sie eine kostenlose persönliche Beratung: In 20 Minuten gehen wir Ihren Plan durch, beantworten Ihre Fragen und sagen Ihnen, was am schnellsten wirkt. Wenn Sie möchten, erklären wir auch, wie wir Ihnen helfen können.</p>
      </div>
      {onOpen
        ? <button type="button" onClick={onOpen} className="btn btn-md" style={{ backgroundColor: '#fff', color: 'var(--ink)' }}>Beratung vereinbaren <span className="arw">→</span></button>
        : booking
          ? <a href={booking} target="_blank" rel="noreferrer" className="btn btn-md" style={{ backgroundColor: '#fff', color: 'var(--ink)' }}>Beratung vereinbaren <span className="arw">→</span></a>
          : <button type="button" onClick={onWrite} className="btn btn-md" style={{ backgroundColor: '#fff', color: 'var(--ink)' }}>Beratung vereinbaren <span className="arw">→</span></button>}
    </div>
  )
}
