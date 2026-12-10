// Kundenbereich, Bericht v2: Plätze, Vergleich mit Wettbewerbern, KI-Antworten, Verzeichnisse, Empfehlungen, Verlauf.
// Fehlen Daten, entfällt die Karte — keine leeren Tabellen, keine Aussagen ohne Grundlage.
import { dateLocale } from '../i18n'
import { reportTotal, type Position, type Report, type ReportVersion } from './data'

const card: React.CSSProperties = { backgroundColor: '#fff', borderRadius: 22, border: '1px solid var(--line-soft)', padding: 'clamp(20px, 2.6vw, 28px)' }
const kick = (t: string) => <p className="kick" style={{ fontSize: 12, color: 'var(--electric)', marginBottom: 10 }}>{t}</p>
const th: React.CSSProperties = { textAlign: 'left', fontSize: 12, fontWeight: 600, color: 'var(--muted)', padding: '0 8px 8px 0' }
const td: React.CSSProperties = { padding: '10px 8px 10px 0', borderTop: '1px solid var(--line-soft)', fontSize: 14 }
const fmtDate = (d: string) => new Date(d).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' })

export function Delta({ d }: { d: number | null }) {
  if (!d) return null
  return <span style={{ fontSize: 12.5, fontWeight: 700, padding: '2px 8px', borderRadius: 999, marginLeft: 8, color: d > 0 ? '#0B5E30' : '#A21C22', backgroundColor: d > 0 ? '#E6F6EC' : '#FDE8E8', letterSpacing: 0, verticalAlign: 'middle' }}>{d > 0 ? '+' : ''}{d}</span>
}

/** Differenz zur vorigen Version je Kanal und gesamt. */
export function deltas(cur: Report | null | undefined, prev: Report | null | undefined) {
  const ch = (k: string) => {
    const a = cur?.channels?.[k as 'ai']?.score, b = prev?.channels?.[k as 'ai']?.score
    return typeof a === 'number' && typeof b === 'number' ? a - b : null
  }
  const t = reportTotal(cur), p = reportTotal(prev)
  return { ch, total: t !== null && p !== null ? t - p : null }
}

const sub: React.CSSProperties = { fontSize: 14, color: 'var(--muted)', margin: '0 0 14px', lineHeight: 1.6 }
const h2: React.CSSProperties = { fontSize: 'clamp(20px, 2.2vw, 26px)', lineHeight: 1.2, margin: '0 0 6px' }
const num = (n: number) => n.toLocaleString(dateLocale())
const stars = (r: number | null) => (r !== null ? `${r.toLocaleString(dateLocale(), { minimumFractionDigits: 1 })} ★` : '—')
const tag = (text: string, tone: 'ok' | 'warn' | 'bad') => (
  <span style={{ fontSize: 12.5, fontWeight: 600, padding: '2px 9px', borderRadius: 999, whiteSpace: 'nowrap',
    color: tone === 'ok' ? '#0B5E30' : tone === 'warn' ? '#7A4B00' : '#A21C22', backgroundColor: tone === 'ok' ? '#E6F6EC' : tone === 'warn' ? '#FFF3D6' : '#FDE8E8' }}>{text}</span>
)

/** Note in Worten — dieselbe Skala wie im Brief der Lead-CRM (ab 75 «gut»). */
export function gradeWord(score: number | null | undefined, points = 0): string {
  if (typeof score !== 'number') return points ? 'nicht bewertet' : 'nicht geprüft'
  return score >= 90 ? 'sehr gut' : score >= 75 ? 'gut' : score >= 60 ? 'befriedigend' : score >= 45 ? 'ausreichend' : score >= 25 ? 'mangelhaft' : 'ungenügend'
}
/** Warum der Bereich zählt — dieselben Sätze wie im Brief. */
export const WHY: Record<'ai' | 'maps' | 'search' | 'social', string> = {
  maps: 'Bei Suchen wie «Leistung + Ort» zeigt Google zuerst eine Karte mit drei Einträgen. Diese Einträge bekommen die meisten Anrufe.',
  search: 'Google und KI-Assistenten lesen Ihre Website, um zu verstehen, was Sie anbieten und wo Sie arbeiten.',
  social: 'Viele Kunden sehen sich vor einer Anfrage Fotos und aktuelle Arbeiten in sozialen Netzwerken an.',
  ai: 'KI-Assistenten nennen nur wenige Unternehmen pro Antwort. Wer nicht genannt wird, wird nicht gefragt.',
}
/** Platz 1–10 als Leiste, wie im Brief («Top 3» markiert). */
function RankScale({ rank }: { rank: number | null }) {
  return (
    <span aria-hidden="true" style={{ display: 'flex', gap: 3, marginTop: 8 }}>
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} style={{ width: 18, height: 8, borderRadius: 2, backgroundColor: rank === i + 1 ? 'var(--ink)' : i < 3 ? '#E4E2DD' : '#F1F0EC', border: '1px solid #DAD8D2' }} />
      ))}
    </span>
  )
}

/** «Platz 4» / «nicht unter den ersten 10» / «kein Google-Profil» / «nicht geprüft» — Wortlaut wie im Brief. */
function placeText(p: Position | null | undefined): [string, 'ok' | 'warn' | 'bad' | null] {
  if (!p) return ['nicht geprüft', null]
  if (p.none === 'profile') return ['kein Google-Profil', 'bad']
  if (p.none === 'website') return ['keine eigene Website', 'bad']
  if (p.rank) return [`Platz ${p.rank}`, p.rank <= 3 ? 'ok' : p.rank <= 10 ? 'warn' : 'bad']
  if (p.beyond) return [`nicht unter den ersten ${p.beyond}`, 'bad']
  return ['nicht geprüft', null]
}

/** Plätze in Google Maps und in der Google-Suche (Analyse). Ohne Daten: keine Karte. */
export function PositionsCard({ report }: { report: Report }) {
  const p = report.positions
  if (!p || (!p.maps && !p.search)) return null
  const rows: [string, string, Position | null][] = [
    ['Google Maps', 'Karte mit Firmenprofilen, die Google bei der Suche zuerst zeigt', p.maps],
    ['Google-Suche', 'Ihre eigene Website in den normalen Suchergebnissen (ohne Anzeigen und Verzeichnisse)', p.search],
  ]
  return (
    <section style={card}>
      {kick('Wo Kunden Sie finden')}
      <p className="display" style={h2}>{p.query ? <><span>Ihre Plätze bei der Suche</span> «{p.query}»</> : <span>Ihre Plätze bei Google</span>}</p>
      <p style={sub}>Die ersten drei Einträge erhalten die meisten Anfragen.</p>
      {rows.map(([title, desc, pos]) => {
        const [text, tone] = placeText(pos)
        return (
          <div key={title} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, padding: '12px 0', borderTop: '1px solid var(--line-soft)' }}>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>{title}</span>
              <span style={{ display: 'block', fontSize: 13, color: 'var(--muted)', lineHeight: 1.5 }}>{desc}</span>
              {(pos?.rank || pos?.beyond) ? <RankScale rank={pos.rank && pos.rank <= 10 ? pos.rank : null} /> : null}
            </span>
            {tone ? tag(text, tone) : <span style={{ fontSize: 13.5, color: 'var(--muted)' }}>{text}</span>}
          </div>
        )
      })}
    </section>
  )
}

export function CompetitorsCard({ report }: { report: Report }) {
  const c = report.competitors
  if (!c || !c.list.length) return null
  const ranked = c.list.some(x => typeof x.rank === 'number')
  // Analyse: Reihenfolge wie bei Google (Platz); eigener Betrieb an seinem Platz oder am Ende. Autoprüfung: nach Bewertungen.
  const rows = ranked
    ? [...c.list.map(x => ({ ...x, me: false })), { ...c.you, rank: c.rank, me: true }].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
    : [...c.list.map(x => ({ ...x, me: false })), { ...c.you, me: true }].sort((a, b) => (b.reviews - a.reviews) || ((b.rating ?? 0) - (a.rating ?? 0)))
  const showSite = rows.every(r => typeof r.website === 'boolean')
  const where = c.query ? <> «{c.query}»</> : null
  // Platz steht schon in «Wo Kunden Sie finden» — hier nur, wenn es diese Karte nicht gibt (Autoprüfung).
  const head = c.noProfile
    ? <><span>Bei Google Maps</span>{where}<span>: Kunden sehen diese Betriebe, Ihren nicht</span></>
    : report.positions?.maps
      ? <><span>Diese Betriebe sehen Kunden bei Google Maps</span>{where}</>
      : <><span>Bei Google Maps</span>{where}: {c.rank ? <span>Platz {c.rank}</span> : <span>nicht unter den ersten Treffern</span>}</>
  return (
    <section style={card}>
      {kick('Sie im Vergleich')}
      <p className="display" style={h2}>{head}</p>
      <p style={sub}>{c.noProfile ? 'Ohne Google-Profil erscheinen Sie bei dieser Suche nicht in der Karte.' : 'So stehen Sie im Vergleich zu den Betrieben, die Kunden bei dieser Suche zuerst sehen.'}</p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 420 }}>
          <thead><tr>{ranked && <th style={th}>Platz</th>}<th style={th}>Unternehmen</th><th style={th}>Bewertung</th><th style={th}>Bewertungen</th>{showSite && <th style={th}>Website</th>}</tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} style={{ backgroundColor: r.me ? '#F0EEEA' : undefined }}>
                {ranked && <td style={{ ...td, paddingLeft: r.me ? 8 : 0 }}>{r.rank ?? '—'}</td>}
                <td style={{ ...td, fontWeight: r.me ? 700 : 500, paddingLeft: r.me && !ranked ? 8 : 0 }}>{r.name}{r.me && <span style={{ fontSize: 12, color: 'var(--electric)', marginLeft: 6 }}>Sie</span>}</td>
                {r.me && c.noProfile
                  ? <td style={{ ...td, color: 'var(--muted)' }} colSpan={2}>kein Google-Profil</td>
                  : <><td style={td}>{stars(r.rating)}</td><td style={td}>{num(r.reviews)}</td></>}
                {showSite && <td style={td}>{r.website ? '✓' : '—'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(report.ranks ?? []).length > 1 && (
        <div style={{ marginTop: 14 }}>
          {report.ranks!.map(r => (
            <p key={r.query} style={{ fontSize: 14, margin: '6px 0 0' }}>«{r.query}»: <strong>{r.rank ? <span>Platz {r.rank}</span> : <span>nicht unter den ersten Treffern</span>}</strong></p>
          ))}
        </div>
      )}
    </section>
  )
}

export function AiCard({ report }: { report: Report }) {
  const a = report.ai
  if (!a || !a.asked) return null
  return (
    <section style={card}>
      {kick('Was KI-Assistenten antworten')}
      <p className="display" style={{ ...h2, margin: '0 0 8px' }}>
        <span>{a.mentioned}</span> <span>von</span> <span>{a.asked}</span> <span>Antworten nennen Ihr Unternehmen</span>
      </p>
      <p style={{ ...sub, margin: a.answers?.length ? sub.margin : 0 }}>Wir haben KI-Assistenten die Fragen gestellt, die Ihre Kunden stellen würden.</p>
      {a.answers?.map(q => (
        <div key={q.question} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, padding: '10px 0', borderTop: '1px solid var(--line-soft)', fontSize: 14 }}>
          <span style={{ minWidth: 0 }}>«{q.question}»</span>
          {q.named ? tag(q.rank ? `genannt, Platz ${q.rank}` : 'genannt', q.rank && q.rank > 3 ? 'warn' : 'ok') : tag('nicht genannt', 'bad')}
        </div>
      ))}
      {a.named && <p style={{ fontSize: 14, margin: '12px 0 0' }}><span style={{ color: 'var(--muted)' }}>Stattdessen empfohlen:</span> <strong>{a.named}</strong></p>}
    </section>
  )
}

export function DirectoriesCard({ report }: { report: Report }) {
  const d = report.directories
  if (!d?.length) return null
  const ok = d.filter(x => x.status === 'ok').length
  return (
    <section style={card}>
      {kick('Branchenverzeichnisse')}
      <p className="display" style={h2}><span>In</span> <span>{ok}</span> <span>von</span> <span>{d.length}</span> <span>geprüften Verzeichnissen korrekt eingetragen</span></p>
      <p style={sub}>Google und KI-Assistenten gleichen Ihre Angaben mit diesen Verzeichnissen ab. Name, Adresse und Telefon sollten überall gleich sein.</p>
      {d.map(x => (
        <div key={x.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, padding: '10px 0', borderTop: '1px solid var(--line-soft)', fontSize: 14 }}>
          <span style={{ fontWeight: 500 }}>{x.name}</span>
          {x.status === 'ok' ? tag('eingetragen', 'ok') : x.status === 'missing' ? tag('fehlt', 'bad') : tag(x.note ? `abweichend: ${x.note}` : 'abweichende Angaben', 'warn')}
        </div>
      ))}
    </section>
  )
}

/** «Was wir zuerst empfehlen» — Übersicht und Bericht zeigen dieselben drei Schritte. */
export function RecommendationsCard({ recs }: { recs: [string, string, string][] }) {
  if (!recs.length) return null
  return (
    <section style={card}>
      <p style={{ fontWeight: 700, fontSize: 16, margin: '0 0 18px' }}>Was wir zuerst empfehlen</p>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 18 }}>
        {recs.map(([p, t, d], i) => (
          <li key={t} style={{ display: 'flex', gap: 14 }}>
            <span style={{ fontWeight: 700, fontSize: 15, color: i === 0 ? 'var(--electric)' : 'var(--muted)', minWidth: 18 }}>{i + 1}.</span>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 13, color: 'var(--muted)', marginBottom: 2 }}>{p}</span>
              <span style={{ display: 'block', fontWeight: 700, fontSize: 16, lineHeight: 1.4, marginBottom: 4 }}>{t}</span>
              {d && <span style={{ display: 'block', fontSize: 14, lineHeight: 1.65, color: 'var(--muted)' }}>{d}</span>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function HistoryCard({ versions }: { versions: ReportVersion[] }) {
  if (versions.length < 2) return null
  return (
    <section style={card}>
      {kick('Verlauf')}
      <p style={{ fontSize: 14, color: 'var(--muted)', margin: '0 0 12px', lineHeight: 1.6 }}>Nach jeder Arbeitsphase prüfen wir erneut, so sehen Sie, was sich verbessert hat.</p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 520 }}>
          <thead><tr><th style={th}>Datum</th><th style={th}>Gesamt</th><th style={th}>KI-Suche</th><th style={th}>Google Maps</th><th style={th}>Website</th><th style={th}>Social Media</th></tr></thead>
          <tbody>
            {versions.map((v, i) => {
              const d = deltas(v.report, versions[i + 1]?.report)
              const cell = (k: string) => <td style={td}>{v.report.channels?.[k as 'ai']?.score ?? '—'}<Delta d={d.ch(k)} /></td>
              return (
                <tr key={v.id}>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}>{fmtDate(v.created_at)}</td>
                  <td style={{ ...td, fontWeight: 700 }}>{reportTotal(v.report) ?? '—'}<Delta d={d.total} /></td>
                  {cell('ai')}{cell('maps')}{cell('search')}{cell('social')}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
