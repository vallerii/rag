// Отчёт клиента из готового анализа (строка таблицы лидов или анализ Grok) — формат checks.report v2,
// как в src/check/data.ts → Report. Оценки — формула CRM (grade.ts), поэтому отчёт совпадает с письмом.
// Области CRM → каналы OrtsFuchs: maps → maps, website → search, social → social, ai → ai.
import { gradeAnalysis, type Finding, type SectionKey } from './grade.ts'
import { PRIO, RECS, REC_ORDER } from './audit.ts'
import { buildReport } from './report-v2.js'

type Mark = 'ok' | 'warn' | 'bad'
export type AnalysisChannel = { score: number | null; grade: string; summary: string; points: [Mark, string][] }
/** Конкурент из колонки «Mitbewerber Maps» (или из автопроверки Places). website — только если известно. */
export type ReportCompetitor = { name: string; rating: number | null; reviews: number; website?: boolean; rank?: number | null }
/** Место в выдаче. none: у фирмы нет Google-профиля / сайта — тогда места нет, а не «не в первой десятке». */
export type Position = { rank: number | null; beyond?: number; missing?: boolean; none?: 'profile' | 'website' }
export type Directory = { name: string; status: 'ok' | 'diff' | 'missing'; note?: string }
/** Данные самой фирмы для строки «Sie» в сравнении (из checks.place). */
export type ChecklistRow = { id: string; label: string; mark: 'ok' | 'partial' | 'bad' | 'info' | 'skip' | 'open'; text: string; why: string | null }
export type ReportV2 = {
  query: string; headline: string; lead: string; noProfile: boolean; noSite: boolean
  aiNames: { question: string; names: string[] }[]; searchTop: string[]
  checklist: Record<'maps' | 'website' | 'social' | 'ai', ChecklistRow[]>
  plan: { id: string; what: string; now: string; effect: string }[]
}
export type CompanyInfo = { name: string; rating: number | null; reviews: number; website?: string }
export type AnalysisReport = {
  version: 2
  source: 'analysis'
  channels: Partial<Record<'ai' | 'maps' | 'search' | 'social', AnalysisChannel>>
  recommendations: [string, string, string][]
  ai?: { asked: number; mentioned: number; named: string; answers?: { question: string; named: boolean; rank: number | null }[] }
  /** Сравнение в Google Maps: те же данные, что «Platz Google Maps» и «Mitbewerber Maps». */
  competitors?: { query: string; rank: number | null; beyond?: number; noProfile?: boolean; you: ReportCompetitor; list: ReportCompetitor[] }
  /** Места в Google Maps и в Google-поиске — те же значения, что в оценке (grade.ts). */
  positions?: { query: string; maps: Position | null; search: Position | null }
  directories?: Directory[]
  /** Bericht v2 (wie der Brief, report-v2.js): Überschrift, alle Prüfpunkte, Plan, KI-Nennungen, Google-Treffer. */
  v2?: ReportV2
  total: number | null
  grade: string
  /** Дата самого анализа (из таблицы — «Datum der Prüfung» / «Checked On»). */
  collected_at: string | null
  published_at: string
}

const CHANNEL: Record<SectionKey, 'maps' | 'search' | 'social' | 'ai'> = { maps: 'maps', website: 'search', social: 'social', ai: 'ai' }
const mark = (f: Finding): Mark => (f.mark === 'partial' ? 'warn' : f.mark)

// Те же тексты, что у автопроверки (audit.ts), чтобы отчёты выглядели одинаково.
const SUMMARY: Record<SectionKey, [string, string, string]> = {
  maps: ['Das Google-Profil ist stark und gepflegt.', 'Das Profil ist eine gute Basis, hat aber einige offensichtliche Lücken.', 'Das Profil hat deutliche Lücken, hier verlieren Sie die meisten Anfragen.'],
  website: ['Die Website ist technisch solide aufgestellt.', 'Die Website funktioniert, verschenkt aber Sichtbarkeit bei Google.', 'Die Website hilft bei Google und in der KI-Suche kaum weiter.'],
  social: ['Die wichtigsten Profile sind vorhanden.', 'Es gibt Profile, aber noch Lücken.', 'In Social Media sind Sie kaum zu finden.'],
  ai: ['KI-Assistenten nennen Ihr Unternehmen regelmäßig.', 'KI-Assistenten nennen Ihr Unternehmen nur manchmal.', 'KI-Assistenten nennen Ihr Unternehmen kaum.'],
}
const NO_PROFILE = /kein google-?(?:unternehmens)?profil/i
function summary(key: SectionKey, score: number | null, findings: Finding[]): string {
  if (key === 'maps' && findings.some(f => f.mark === 'bad' && NO_PROFILE.test(f.text))) return 'Ihr Unternehmen hat kein Google-Profil, hier verlieren Sie die meisten Anfragen.'
  // Kein Text über «die Website», wenn es keine gibt; keine «Lücken in Profilen», wenn es keine Profile gibt.
  if (key === 'website' && findings.some(f => f.mark === 'bad' && /keine (?:eigene )?website/i.test(f.text))) return 'Ihr Unternehmen hat keine eigene Website, Kunden finden Ihr Angebot nur über Verzeichnisse und Mitbewerber.'
  if (key === 'social' && findings.some(f => f.mark === 'bad' && /kein (?:instagram|facebook|social)/i.test(f.text)) && !findings.some(f => f.mark !== 'bad')) return 'Wir haben keine Social-Media-Profile Ihres Unternehmens gefunden.'
  if (score == null) return 'Zu wenige geprüfte Punkte für eine Bewertung.'
  const [good, mid, weak] = SUMMARY[key]
  return score >= 75 ? good : score >= 50 ? mid : weak
}

// Невыполненный пункт → рекомендация из общего набора (audit.ts → RECS). Первое подходящее правило.
const RULES: Record<SectionKey, [string, RegExp][]> = {
  maps: [
    ['noprofile', NO_PROFILE],
    ['rating', /durchschnittliche bewertung/i],
    ['fresh', /letzte .*bewertung vor/i],
    ['reviews', /^(?!.*antwort).*bewertung/i],
    ['rank', /google maps|platz \d+ bei|nicht unter den ersten/i],
    ['nap', /abweichend|verzeichnis|örtliche|gelbe seiten|11880|apple maps|bing/i],
    ['hours', /öffnungszeiten/i],
    ['photos', /fotos?\b/i],
    ['website', /website|webseite/i],
  ],
  website: [
    ['nosite', /keine (?:eigene )?website/i],
    ['down', /nicht erreichbar/i],
    ['noindex', /gesperrt|noindex|robots/i],
    ['impressum', /impressum/i],
    ['datenschutz', /datenschutz/i],
    ['https', /https|nicht sicher/i],
    ['mobile', /smartphone|nicht .*mobil|handy nicht/i],
    ['pagespeed', /pagespeed|ladezeit/i],
    ['title', /meta-?description|seitenbeschreibung|seitentitel/i],
    ['schema', /strukturierte daten|json-ld|localbusiness/i],
    ['pages', /seiten für|eigene seiten|unterseiten|indexiert/i],
    ['ai_faq', /kundenfragen|faq|ratgeber/i],
  ],
  social: [['profiles', /.*/]],
  ai: [['ai_faq', /.*/]],
}

/** Рекомендации: колонка «Empfehlungen» (строка «Titel — Text»), иначе из невыполненных пунктов. */
function recommendations(columns: Record<string, string>, sections: { key: SectionKey; findings: Finding[] }[]): [string, string, string][] {
  const col = Object.keys(columns).find(h => /^empfehlungen$/i.test(h.trim()))
  const lines = col ? String(columns[col]).split(/\r?\n/).map(l => l.replace(/^\s*(?:\d+[.)]|[-–•])\s*/, '').trim()).filter(l => l.length > 3) : []
  if (lines.length) return lines.slice(0, 3).map((l, i): [string, string, string] => {
    const m = /^(.+?)\s+[—–-]\s+(.+)$/.exec(l)
    return [PRIO[i], m ? m[1] : l, m ? m[2] : '']
  })
  const open = new Set<string>()
  for (const s of sections) for (const f of s.findings) {
    if (f.mark === 'ok') continue
    const hit = RULES[s.key].find(([, re]) => re.test(f.text))
    if (hit) open.add(hit[0])
  }
  return REC_ORDER.filter(id => open.has(id)).slice(0, 3).map((id, n): [string, string, string] => [PRIO[n], RECS[id][0], RECS[id][1]])
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const NO_SITE = /keine (?:eigene )?website/i

/** «Name — Platz 2 — 4,7 ★ — 120 Bewertungen» построчно. Дубли и сама фирма выкидываются, порядок — по месту. */
export function parseCompetitors(text: unknown, own = ''): ReportCompetitor[] {
  const seen = new Set<string>(own ? [norm(own)] : [])
  const out: ReportCompetitor[] = []
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const parts = raw.replace(/^\s*(?:\d+[.)]|[-–•])\s+/, '').split(/\s+[—–]\s+/).map(x => x.trim()).filter(Boolean)
    if (!parts.length || parts[0].length < 2) continue
    const rest = parts.slice(1).join(' ')
    const rank = /platz\s*(\d{1,3})/i.exec(rest)
    const rating = /(\d(?:[.,]\d)?)\s*★/.exec(rest)
    const reviews = /(\d[\d.]*)\s*Bewertung/i.exec(rest)
    const key = norm(parts[0])
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push({
      name: parts[0],
      rating: rating ? Number(rating[1].replace(',', '.')) : null,
      reviews: reviews ? Number(reviews[1].replace(/\./g, '')) : 0,
      rank: rank ? Number(rank[1]) : null,
    })
  }
  return out.sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99)).slice(0, 5)
}

/** «Gelbe Seiten — vorhanden», «Das Örtliche — abweichend (Hauptstr. 184)», «11880 — fehlt». */
export function parseDirectories(text: unknown): Directory[] {
  const out: Directory[] = [], seen = new Set<string>()
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const m = /^\s*(?:[-–•]\s+)?(.+?)(?:\s+[—–-]|\s*:)\s+(vorhanden|fehlt|abweichend)\b\s*(?:\((.+)\))?/i.exec(raw)
    if (!m || seen.has(norm(m[1]))) continue
    seen.add(norm(m[1]))
    const st = m[2].toLowerCase()
    out.push({ name: m[1].trim(), status: st === 'vorhanden' ? 'ok' : st === 'fehlt' ? 'missing' : 'diff', ...(m[3] ? { note: m[3].trim() } : {}) })
  }
  return out
}

const colValue = (columns: Record<string, string>, re: RegExp) => {
  const k = Object.keys(columns).find(h => re.test(h.trim()))
  return k ? columns[k] : ''
}

export function analysisReport(columns: Record<string, string>, at: string | null, now = new Date(), company?: CompanyInfo | null): AnalysisReport {
  const g = gradeAnalysis(columns)
  const channels: AnalysisReport['channels'] = {}
  for (const s of g.sections) {
    if (!s.findings.length) continue
    channels[CHANNEL[s.key]] = { score: s.score, grade: s.grade, summary: summary(s.key, s.score, s.findings), points: s.findings.map(f => [mark(f), f.text]) }
  }
  const report: AnalysisReport = {
    version: 2, source: 'analysis', channels, recommendations: recommendations(columns, g.sections),
    total: g.total, grade: g.totalGrade, collected_at: at, published_at: now.toISOString(),
  }
  if (g.ranks.ai) {
    report.ai = { asked: g.ranks.ai.total, mentioned: g.ranks.ai.named, named: '' }
    if (g.ranks.ai.answers.length) report.ai.answers = g.ranks.ai.answers.map(a => ({ question: a.question, named: a.named, rank: a.rank }))
  }

  // Согласованность: нет Google-профиля → места в Maps нет (не «не в первой десятке»); нет сайта → места в Google-поиске нет.
  const find = (key: SectionKey) => g.sections.find(s => s.key === key)?.findings ?? []
  const noProfile = find('maps').some(f => f.mark === 'bad' && NO_PROFILE.test(f.text))
  const noSite = find('website').some(f => f.mark === 'bad' && NO_SITE.test(f.text))
  const maps: Position | null = noProfile ? { rank: null, none: 'profile' } : g.ranks.maps
  const search: Position | null = noSite ? { rank: null, none: 'website' } : g.ranks.search
  if (maps || search) report.positions = { query: g.query, maps, search }

  const list = parseCompetitors(colValue(columns, /^mitbewerber/i), company?.name)
  if (list.length) {
    report.competitors = {
      query: g.query,
      rank: noProfile ? null : g.ranks.maps?.rank ?? null,
      ...(noProfile ? { noProfile: true } : g.ranks.maps?.beyond ? { beyond: g.ranks.maps.beyond } : {}),
      you: { name: company?.name || 'Ihr Unternehmen', rating: noProfile ? null : company?.rating ?? null, reviews: noProfile ? 0 : company?.reviews ?? 0, rank: noProfile ? null : g.ranks.maps?.rank ?? null },
      list,
    }
  }
  const dirs = parseDirectories(colValue(columns, /^verzeichnisse$/i))
  if (dirs.length) report.directories = dirs
  const v2 = buildReport({ sections: g.sections, ranks: g.ranks, columns, company: { name: company?.name ?? '', rating: noProfile ? null : company?.rating ?? null, reviews: noProfile ? null : company?.reviews ?? null, website: company?.website ?? '' }, query: g.query })
  report.v2 = { query: v2.query, headline: v2.headline, lead: v2.lead, noProfile: v2.noProfile, noSite: v2.noSite, aiNames: v2.aiNames, searchTop: v2.searchTop, checklist: v2.checklist, plan: v2.plan }
  return report
}
