// Kundenbereich, Bericht v2 — derselbe Inhalt wie der Brief (CRM, lib/letters/rag-visual.js) und mehr:
// 1) was ein Kunde sieht (Google Maps, Google-Suche, KI-Suche, Social Media), Vergleich mit den ersten drei, alle KI-Fragen;
// 2) alle Prüfpunkte mit Begründung; 3) der persönliche Plan; danach die Einladung zur Beratung.
// Die Daten kommen fertig aus report.v2 (supabase/functions/_shared/report-v2.js), hier wird nur dargestellt.
import { dateLocale } from '../i18n'
import type { Report, ReportV2Row } from './data'
import { gradeWord } from './ReportExtras'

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

const TAG: Record<ReportV2Row['mark'], [string, string, string]> = {
  bad: ['Problem', '#A21C22', '#FDE8E8'], partial: ['Teilweise', '#7A4B00', '#FFF3D6'], ok: ['In Ordnung', '#0B5E30', '#E6F6EC'],
  info: ['Zum Vergleich', '#3D3A35', '#F0EEEA'], skip: ['Entfällt', '#6B665E', '#F0EEEA'], open: ['Auf Anfrage', '#6B665E', '#F7F5F1'],
}
function Tag({ m }: { m: ReportV2Row['mark'] }) {
  const [t, c, b] = TAG[m]
  return <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 9px', borderRadius: 999, whiteSpace: 'nowrap', color: c, backgroundColor: b }}>{t}</span>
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
      {list && <ol style={{ margin: 0, paddingLeft: 22, fontSize: 14, lineHeight: 1.7 }}>{list.map(n => <li key={n}>{n}</li>)}</ol>}
      {rows?.map((r, i) => (
        <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <Pin n={r.pin} />
          <div style={{ fontSize: 14, lineHeight: 1.4 }}><b>{r.title}</b>{(r.rating != null || r.sub) && <div style={muted}>{r.rating != null && <>{rating(r.rating)} <Stars r={r.rating} /> · </>}<span>{r.sub}</span></div>}</div>
        </div>
      ))}
      <div style={{ flex: 1 }} />
      {you && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', border: you.ok ? '1.5px solid #BFE3CC' : '1.5px dashed var(--ink)', borderRadius: 12, padding: '10px 12px', backgroundColor: you.ok ? '#F3FBF6' : '#FFFBF7' }}>
          <Pin n={you.pin} dark={false} />
          <div style={{ fontSize: 14, lineHeight: 1.4 }}><b>{you.title}</b>{(you.sub || you.rating != null) && <div style={muted}>{you.rating != null && <>{rating(you.rating)} <Stars r={you.rating} /> · </>}{you.sub}</div>}</div>
        </div>
      )}
      {note && <p style={{ fontSize: 13.5, fontWeight: 600, margin: 0 }}>{note}</p>}
    </div>
  )
}

export function hasReportV2(r: Report | null | undefined): boolean { return !!r?.v2?.checklist }

export function ReportV2({ report, booking, onWrite }: { report: Report; booking: string | null; onWrite: () => void }) {
  const v = report.v2!
  const q = v.query
  const comps = report.competitors?.list ?? []
  const you = report.competitors?.you
  const maps = report.positions?.maps, search = report.positions?.search
  const answers = report.ai?.answers ?? []

  // 1) Google Maps
  const most = comps.length ? comps.reduce((a, b) => (b.reviews > a.reviews ? b : a)) : null
  const yr = you?.reviews ?? null
  const mapsYou: You = v.noProfile ? { pin: '?', title: 'Ihr Unternehmen: nicht sichtbar', sub: 'kein Google-Profil gefunden' }
    : maps?.rank ? { pin: String(maps.rank), title: `Ihr Unternehmen – Platz ${maps.rank}`, rating: you?.rating, sub: yr != null ? bew(yr) : '' }
    : { pin: '?', title: 'Ihr Unternehmen: nicht sichtbar', sub: 'nicht unter den ersten 10' }
  const x = most && yr ? Math.round(most.reviews / yr) : 0
  const mapsNote = most && yr != null && most.reviews > yr && !v.noProfile ? `Der Betrieb mit den meisten Bewertungen hat ${most.reviews.toLocaleString(dateLocale())}${x >= 2 ? ` – ${x}-mal so viele wie Sie` : ''}.` : undefined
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
  const aiYou: You | undefined = report.ai ? (named
    ? { pin: '×', title: p && !p.named ? 'Ihr Unternehmen: nicht genannt' : `Ihr Unternehmen: in ${named} von ${asked} Antworten`, sub: p && !p.named ? `in dieser Frage; genannt nur in ${named} von ${asked}` : 'genannt' }
    : { pin: '×', title: 'Ihr Unternehmen: nicht genannt', sub: `in keiner von ${asked} Fragen` }) : undefined
  // Social Media
  const sp = report.channels?.social?.points ?? []
  const none = sp.some(([m, t]) => m === 'bad' && /kein (?:instagram|facebook)/i.test(t)) && !sp.some(([m]) => m === 'ok')
  const socialYou: You | undefined = sp.length ? (none ? { pin: '×', title: 'Sie sind nicht in Social Media', sub: 'Kunden sehen keine Fotos Ihrer Arbeiten' }
    : sp.some(([m]) => m !== 'ok') ? { pin: '×', title: 'Profil mit Lücken', sub: sp.find(([m]) => m !== 'ok')![1].replace(/\.$/, '') }
    : { pin: '✓', title: 'Sie sind in Social Media vertreten', sub: 'ein starker Kanal', ok: true }) : undefined

  const aiCount = (name: string) => { const k = name.toLowerCase().split(/\s+/).find(w => w.length > 3 && !/^(?:gmbh|elektro|bedachungen|maler|sanitär|heizung|meisterbetrieb)$/.test(w)) ?? name.toLowerCase(); return v.aiNames.filter(a => a.names.some(n => n.toLowerCase().includes(k))).length }
  const scores = report.channels ?? {}

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ ...card, backgroundColor: '#F7F5F1' }}>
        <p className="display" style={{ fontSize: 'clamp(20px, 2.4vw, 28px)', lineHeight: 1.2, margin: '0 0 8px' }}>{v.headline}</p>
        <p style={{ fontSize: 15, lineHeight: 1.65, margin: 0 }}>{v.lead}</p>
      </div>

      {/* 1 — was ein Kunde sieht */}
      <h2 className="display" style={{ ...h2, margin: '12px 4px 0' }}>1. {q ? `Das sieht ein Kunde, der «${q}» sucht` : 'Das sieht ein Kunde, der Sie sucht'}</h2>
      <div className="cab-grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 18 }}>
        <Pane title="GOOGLE MAPS" bubble={['Suche: ', q]} rows={comps.slice(0, 3).map((c, i) => ({ pin: String(c.rank ?? i + 1), title: c.name, rating: c.rating, sub: bew(c.reviews) }))} you={mapsYou} note={mapsNote} />
        <Pane title="GOOGLE-SUCHE" bubble={['Suche: ', q]} rows={v.searchTop.map((d, i) => ({ pin: String(i + 1), title: d, sub: kind(d) }))} you={searchYou} note={searchNote} />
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
                <ol style={{ margin: '0 0 10px', paddingLeft: 22, fontSize: 14, lineHeight: 1.6 }}>{a.names.map((n, k) => <li key={n} style={{ fontWeight: ans?.named && ans.rank === k + 1 ? 700 : 400 }}>{ans?.named && ans.rank === k + 1 ? `${n} ← Sie` : n}</li>)}</ol>
                {ans?.named ? <span style={{ ...muted }}>{`genannt · Platz ${ans.rank}`}</span> : <span style={{ fontSize: 13, fontWeight: 700, color: '#A21C22' }}>nicht genannt</span>}
              </div>
            ) })}
          </div>
        </div>
      )}

      {/* 2 — alle Prüfpunkte */}
      <h2 className="display" style={{ ...h2, margin: '12px 4px 0' }}>2. Alle Prüfpunkte</h2>
      <p style={{ ...sub, margin: '0 4px' }}>Was wir geprüft haben, was wir gefunden haben und warum es wichtig ist. Die Punkte je Bereich ergeben sich aus den wichtigsten Prüfpunkten, die übrigen ergänzen das Bild.</p>
      <div className="cab-grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 18, alignItems: 'start' }}>
        {(Object.keys(AREA) as (keyof typeof AREA)[]).map(key => {
          const rows = v.checklist[key] ?? [], open = rows.filter(r => r.mark === 'open'), ch = scores[CHAN[key]]
          return (
            <div key={key} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginBottom: 6 }}>
                <p style={{ fontWeight: 700, fontSize: 17, margin: 0 }}>{AREA[key]}</p>
                {ch && <span style={muted}><b style={{ color: 'var(--ink)', fontSize: 15 }}>{ch.score ?? '—'}</b>/100 · {gradeWord(ch.score, ch.points.length)}</span>}
              </div>
              {rows.filter(r => r.mark !== 'open').map((r, i) => (
                <div key={r.id + i} style={{ display: 'grid', gridTemplateColumns: '118px 1fr', gap: 10, padding: '10px 0', borderTop: '1px solid var(--line-soft)' }}>
                  <div><Tag m={r.mark} /></div>
                  <div style={{ fontSize: 14, lineHeight: 1.5 }}>
                    <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{r.label}</div>
                    <div style={{ fontWeight: r.mark === 'bad' ? 600 : 400 }}>{r.text}</div>
                    {r.why && <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>{r.why}</div>}
                  </div>
                </div>
              ))}
              {open.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: '118px 1fr', gap: 10, padding: '10px 0', borderTop: '1px solid var(--line-soft)' }}>
                  <div><Tag m="open" /></div>
                  <div style={{ fontSize: 14, lineHeight: 1.5 }}>
                    <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>Prüfen wir ausführlich in der persönlichen Beratung – kostenlos</div>
                    <div style={{ color: 'var(--muted)' }}>{open.map(r => r.label).join(', ')}</div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* 3 — Plan */}
      {v.plan.length > 0 && (
        <div style={card}>
          <h2 className="display" style={h2}>{`3. Ihr Plan: ${v.plan.length} Aufgabe${v.plan.length === 1 ? '' : 'n'} speziell für Sie`}</h2>
          <p style={sub}>Aus den Ergebnissen der Prüfung, in sinnvoller Reihenfolge: zuerst, was am schnellsten wirkt.</p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr><th style={th}>#</th><th style={th}>Was zu tun ist</th><th style={th}>Bei Ihnen jetzt</th><th style={th}>Was es bringt</th></tr></thead>
              <tbody>{v.plan.map((t, i) => <tr key={t.id}><td style={td}>{i + 1}</td><td style={{ ...td, fontWeight: 600 }}>{t.what}</td><td style={{ ...td, color: 'var(--muted)' }}>{t.now}</td><td style={td}>{t.effect}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}

      <div style={{ ...card, backgroundColor: 'var(--ink)', color: '#fff', border: 'none', display: 'flex', gap: 20, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ maxWidth: 620 }}>
          <p style={{ fontWeight: 700, fontSize: 18, margin: '0 0 6px' }}>Fragen zu Ihrem Plan?</p>
          <p style={{ fontSize: 14.5, lineHeight: 1.6, margin: 0, color: 'rgba(255,255,255,0.8)' }}>Vereinbaren Sie eine kostenlose persönliche Beratung: In 20 Minuten gehen wir Ihren Plan durch, beantworten Ihre Fragen und sagen Ihnen, was am schnellsten wirkt. Wenn Sie möchten, erklären wir auch, wie wir Ihnen helfen können.</p>
        </div>
        {booking
          ? <a href={booking} target="_blank" rel="noreferrer" className="btn btn-md" style={{ backgroundColor: '#fff', color: 'var(--ink)' }}>Beratung vereinbaren <span className="arw">→</span></a>
          : <button type="button" onClick={onWrite} className="btn btn-md" style={{ backgroundColor: '#fff', color: 'var(--ink)' }}>Beratung anfragen <span className="arw">→</span></button>}
      </div>
    </div>
  )
}
