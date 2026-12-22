// Bericht v2 (Brief + Kundenbereich): gemeinsame Logik. Zwei identische Kopien halten:
//   leadcrm/lib/letters/report-v2.js  ·  rag/supabase/functions/_shared/report-v2.js
// Eingaben sind nur die Spalten der Analyse (Befund …, Platz …, KI-Antworten, Mitbewerber Maps, Verzeichnisse, Belege).
// Nichts wird erfunden: was die Analyse nicht enthält, steht im Kundenbereich als «auf Anfrage».

// ── Regeln für jede Zeile der Analyse (CRM data.js und RAG grade.ts lesen damit gleich) ──────
/** «… nicht erfasst», «… nicht geprüft»: eine Notiz über unsere Prüfung, kein Mangel der Firma → Zeile entfällt. */
export const isUnchecked = text => /\bnicht (?:erfasst|geprüft|überprüft|prüfbar|überprüfbar|ermittelbar|feststellbar|einsehbar)\b|manuell (?:zu )?prüfen/i.test(String(text))
/** PageSpeed nach den Stufen von Google: ab 90 gut, 50–89 mittel, darunter schwach — egal, welches Zeichen in der Tabelle steht. */
export function markOf(mark, text) {
  const m = /pagespeed\D{0,20}(\d{1,3})(?!\d)/i.exec(String(text))
  if (!m || Number(m[1]) > 100) return mark
  return Number(m[1]) >= 90 ? 'ok' : Number(m[1]) >= 50 ? 'partial' : 'bad'
}
/** Bewertungen und Note der Firma aus der Analyse selbst (Zeilen «Befund Google-Profil», sonst Belege G2) — damit beide Seiten dieselbe Zahl zeigen. */
export function ownNumbers(findings, belege = '') {
  const out = { reviews: null, rating: null }
  for (const f of findings || []) {
    const n = /^(?:Nur )?(\d[\d.]*) Google-Bewertung/i.exec(f.text), r = /Durchschnittliche Bewertung (\d(?:[.,]\d)?) von 5/i.exec(f.text)
    if (n) out.reviews = Number(n[1].replace(/\./g, ''))
    if (r) out.rating = Number(r[1].replace(',', '.'))
  }
  const g = /(?:^|\n)\s*G2\)([^\n]*)/.exec(String(belege ?? ''))
  const own = g && /(\d(?:,\d)?) ★, (\d[\d.]*) Bewertung/.exec(g[1])
  if (own) { out.rating ??= Number(own[1].replace(',', '.')); out.reviews ??= Number(own[2].replace(/\./g, '')) }
  return out
}
/** Jüngstes Datum (TT.MM.JJJJ) in den Belegen: Prüfdatum, wenn die Spalte «Datum der Prüfung» leer ist. */
export function dateFromBelege(text) {
  const all = [...String(text ?? '').matchAll(/\b(\d{2})\.(\d{2})\.(20\d{2})\b/g)].filter(m => +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12)
  return all.sort((a, b) => (a[3] + a[2] + a[1]).localeCompare(b[3] + b[2] + b[1])).at(-1)?.[0] ?? ''
}
/** « – rund 4-mal so viele wie Sie», erst ab etwa dem Doppelten. */
export const timesText = (most, own) => (own && most / own >= 1.95 ? ` – rund ${Math.round(most / own)}-mal so viele wie Sie` : '')
/** Echter Platz unter den ersten n (null und fehlende Plätze zählen nicht). */
export const inTop = (r, n) => !!r?.rank && r.rank <= n

// ── Belege: nur zwei öffentliche Angaben werden daraus gelesen ────────────────────────────
// K1) … F1 «Frage» genannt A, B (3), C; F2 «…» genannt …  → [{question, names}]
export function aiNamesFromBelege(text) {
  const k = /K1\)([\s\S]*?)(?:\n\s*[A-Z]\d+\)|$)/.exec(String(text ?? ''))
  if (!k) return []
  const out = []
  for (const part of k[1].split(/;\s*(?=F\d)/)) {
    const m = /F\d\s*«([^»]+)»\s*genannt\s+([\s\S]+)$/.exec(part)
    if (!m) continue
    // Satzende nach einem Wort mit 3+ Buchstaben oder nach «)» — «W. Gerlach», «Fa. Prox» bleiben ganz
    const list = m[2].split(/(?<=[a-zäöüß]{3}|\))\.(?:\s|$)/)[0]
    const names = list.split(/,\s*/).map(n => n.replace(/\((?:Platz\s*)?\d+\)|\([^)]*abgeschnitten[^)]*\)/gi, '').replace(/\s+/g, ' ').trim()).filter(n => n.length > 1)
    out.push({ question: m[1].trim(), names })
  }
  return out
}
export function queryFromBelege(text) {
  const m = /Suchbegriff\s*«([^»]+)»/.exec(String(text ?? ''))
  return m ? m[1].trim() : ''
}
// W3) Google-Suche …: … Organisch 1 a.de, 2 b.de, 3 c.de …  → ['a.de','b.de','c.de']
export function searchTopFromBelege(text) {
  const w = /W3\)([\s\S]*?)(?:\n\s*[A-Z]\d+\)|$)/.exec(String(text ?? ''))
  if (!w) return []
  const o = /Organisch\s+([\s\S]*?)(?:\(|—|https?:|$)/i.exec(w[1])
  if (!o) return []
  const out = []
  const re = /\b(\d{1,2})\s+((?:[a-z0-9-]+\.)+[a-z]{2,})/gi
  let m
  // Nur lückenlos ab Platz 1: fehlt eine Domain, stünde sonst ein falscher Platz im Bericht.
  while ((m = re.exec(o[1])) && out.length < 3 && Number(m[1]) === out.length + 1) out.push(m[2].toLowerCase())
  return out
}
/** Öffentliche Zusatzspalten aus den Belegen (für den Kundenbereich, ohne Links und Notizen des Teams). */
export function publicFromBelege(text) {
  const ai = aiNamesFromBelege(text), top = searchTopFromBelege(text)
  const out = {}
  if (ai.length) out['KI-Nennungen'] = ai.map(a => `${a.question} — ${a.names.join(', ')}`).join('\n')
  if (top.length) out['Google-Treffer'] = top.join(', ')
  return out
}
export function readAiNames(columns) {
  const col = Object.keys(columns).find(h => /^ki-nennungen$/i.test(h.trim()))
  if (col) return String(columns[col]).split(/\r?\n/).map(l => /^(.+?)\s+—\s+(.+)$/.exec(l)).filter(Boolean).map(m => ({ question: m[1].trim(), names: m[2].split(/,\s*/).filter(Boolean) }))
  const b = Object.keys(columns).find(h => /^belege$/i.test(h.trim()))
  return b ? aiNamesFromBelege(columns[b]) : []
}
export function readSearchTop(columns) {
  const col = Object.keys(columns).find(h => /^google-treffer$/i.test(h.trim()))
  if (col) return String(columns[col]).split(/,\s*/).filter(Boolean).slice(0, 3)
  const b = Object.keys(columns).find(h => /^belege$/i.test(h.trim()))
  return b ? searchTopFromBelege(columns[b]) : []
}
const DIRECTORY_SITES = /gelbeseiten|dasoertliche|11880|goyellow|cylex|yelp|werkenntdenbesten|myhammer|check24|branchenbuch|meinestadt|golocal|11880|firmenwissen|maler\.org|elektriker\.(org|biz)|handwerker/i
export const siteKind = d => (DIRECTORY_SITES.test(d) ? 'Verzeichnis / Portal' : 'andere Website')

// ── Prüfliste (gleiche Punkte wie im Analyse-Prompt) ──────────────────────────────────────
export const CHECKLIST = {
  maps: [
    ['g_exists', 'Google-Profil vorhanden', /kein google-?(?:unternehmens)?profil/i],
    ['g_claim', 'Vom Inhaber bestätigt', /bestätigt/i],
    ['g_hours', 'Öffnungszeiten', /öffnungszeiten/i],
    ['g_photos', 'Fotos', /fotos?\b/i],
    ['g_desc', 'Beschreibung und Leistungen', /beschreibung|leistungen im profil/i],
    ['g_link', 'Link zur Website', /website-?link|ohne website|keine website im profil/i],
    ['g_cat', 'Kategorie', /kategorie/i],
    ['g_cnt', 'Anzahl der Bewertungen', /(?:\d+|keine|nur \d+) google-bewertung/i],
    ['g_rating', 'Durchschnittliche Bewertung', /durchschnittliche bewertung/i],
    ['g_fresh', 'Aktualität der Bewertungen', /(?:letzte|neueste) .*bewertung vor/i],
    ['g_reply', 'Antworten auf Bewertungen', /antwort/i],
    ['g_rank', 'Platz in Google Maps', /google maps/i],
    ['g_vs1', 'Bewertungen im Vergleich zum Erstplatzierten', /weniger bewertungen|mitbewerber/i],
    ['g_top3', 'Die ersten drei in Google Maps', null],
    ['g_nap', 'Name, Adresse, Telefon in Verzeichnissen gleich', /abweichend|veraltete|zweite[sr]? |verzeichnis|gelbe seiten|örtliche|11880/i],
    ['d_gs', 'Gelbe Seiten', null], ['d_do', 'Das Örtliche', null], ['d_118', '11880', null], ['d_goy', 'GoYellow', null], ['d_cyl', 'Cylex', null],
    ['d_bing', 'Bing Places', /bing/i], ['d_apple', 'Apple Maps', /apple maps/i], ['d_pe', 'ProvenExpert', /provenexpert/i], ['d_branch', 'Branchenverzeichnis', null],
  ],
  website: [
    ['w_exists', 'Eigene Website', /keine (?:eigene )?website/i],
    ['w_open', 'Website erreichbar', /erreichbar|nicht öffnen|ließ sich/i],
    ['w_index', 'Seiten bei Google', /indexiert|seiten bei google/i],
    ['w_https', 'Verschlüsselte Verbindung (HTTPS)', /https|nicht sicher/i],
    ['w_speed', 'Ladezeit auf dem Handy (PageSpeed)', /pagespeed|ladezeit/i],
    ['w_mobile', 'Für Smartphones optimiert', /smartphones? optimiert|mobil/i],
    ['w_tel', 'Telefonnummer antippbar', /antippbar|telefonnummer/i],
    ['w_imp', 'Impressum', /impressum/i],
    ['w_ds', 'Datenschutzerklärung', /datenschutz/i],
    ['w_track', 'Tracking erst nach Einwilligung', /tracking|cookie/i],
    ['w_serv', 'Eigene Seiten für einzelne Leistungen', /seiten für (?:einzelne )?leistung|leistungsseiten/i],
    ['w_city', 'Eigene Seiten für Orte', /ortsseiten|seiten für (?:einzelne )?(?:leistungen und )?orte|städte/i],
    ['w_rat', 'Ratgeber für Kunden', /ratgeber/i],
    ['w_faq', 'Antworten auf häufige Fragen (FAQ)', /faq|kundenfragen/i],
    ['w_blog', 'Blog / Neuigkeiten', /blog|neuigkeiten/i],
    ['w_fresh', 'In den letzten 2 Jahren aktualisiert', /aktualisiert/i],
    ['w_meta', 'Seitentitel und Beschreibung für Google', /meta-?description|seitenbeschreibung|seitentitel/i],
    ['w_sitemap', 'sitemap.xml', /sitemap/i],
    ['w_robots', 'robots.txt', /robots/i],
    ['w_ld', 'Strukturierte Daten für Google (LocalBusiness)', /strukturierte daten|json-ld|localbusiness/i],
    ['w_bing', 'Strukturierte Daten für Bing', /für bing/i],
    ['w_ai', 'Angaben für KI-Assistenten', /llms\.txt|für ki-assistenten/i],
    ['w_cms', 'Keine veraltete Software sichtbar', /software|wordpress/i],
    ['w_rank', 'Platz in der Google-Suche', /google-suche/i],
  ],
  social: [
    ['s_exists', 'Instagram oder Facebook vorhanden', /auftritt|kein instagram|kein facebook/i],
    ['s_last', 'Letzter Beitrag', /beitrag vor|letzter beitrag/i],
    ['s_posts', 'Anzahl der Beiträge', /\d+\s*beiträge|beiträge insgesamt/i],
    ['s_nap', 'Kontaktdaten wie bei Google', /abweichend|kontakt|verlinkt/i],
  ],
  ai: [
    ['a_named', 'In typischen Kundenfragen genannt', /antworten/i],
    ['a_pos', 'Platz in jeder Antwort', null],
    ['a_data', 'Richtige Angaben zum Unternehmen', /angaben|adresse|telefon|nennt/i],
    ['a_pplx', 'Perplexity', /perplexity/i],
  ],
}
export const AREA_LABEL = { maps: 'Google-Profil', website: 'Website', social: 'Social Media', ai: 'KI-Suche' }
export const checklistSize = () => Object.values(CHECKLIST).reduce((n, a) => n + a.length, 0)

const DIR_ID = [[/gelbe/i, 'd_gs'], [/örtliche|oertliche/i, 'd_do'], [/11880/, 'd_118'], [/goyellow/i, 'd_goy'], [/cylex/i, 'd_cyl'], [/bing/i, 'd_bing'], [/apple/i, 'd_apple'], [/provenexpert/i, 'd_pe']]
const de = n => (Number.isInteger(Number(n)) ? Number(n).toFixed(1) : String(n)).replace('.', ',')
const bew = n => `${n} Bewertung${n === 1 ? '' : 'en'}`

// Warum ist das wichtig? Allgemein, mit konkreten Zahlen, wo die Analyse sie liefert.
function whyFor(id, mark, ctx) {
  const top = ctx.competitors?.[0], most = ctx.competitors?.length ? ctx.competitors.reduce((a, b) => (b.reviews > a.reviews ? b : a)) : null
  const W = {
    g_exists: 'Ohne Google-Profil erscheinen Sie weder in Google Maps noch in der Kartenansicht der Suche.',
    g_claim: 'Ein nicht bestätigtes Profil kann jeder ändern, und Google zeigt es weiter unten.',
    g_hours: 'Ohne Öffnungszeiten wissen Kunden nicht, wann sie anrufen können.',
    g_photos: 'Profile mit Fotos bekommen mehr Anrufe und Klicks.',
    g_link: 'Ohne Link kommen Kunden aus Google nicht auf Ihre Website.',
    g_cat: 'Mit der falschen Kategorie zeigt Google Sie bei den passenden Suchen nicht.',
    g_cnt: most ? `${most.name} hat ${bew(most.reviews)}. Kunden vergleichen diese Zahl, bevor sie anrufen.` : 'Kunden vergleichen die Zahl der Bewertungen, bevor sie anrufen.',
    g_fresh: 'Neue Bewertungen zeigen Kunden und Google, dass der Betrieb aktiv ist.',
    g_reply: 'Antworten zeigen Kunden und Google, dass Ihnen Ihre Kunden wichtig sind.',
    g_rank: 'Die ersten drei Einträge in der Karte bekommen die meisten Anrufe.',
    g_vs1: 'Kunden vergleichen die Zahl der Bewertungen, bevor sie anrufen.',
    g_nap: 'Google gleicht Adresse und Telefon mit den Verzeichnissen ab. Abweichungen kosten Vertrauen.',
    w_exists: 'Ohne Website finden Kunden Ihr Angebot nur über Verzeichnisse und Mitbewerber.',
    w_open: 'Ein Teil der Besucher sieht statt Ihrer Website eine Fehlermeldung.',
    w_speed: 'Viele Besucher gehen, bevor die Seite geladen ist. Google berücksichtigt die Ladezeit.',
    w_mobile: 'Die meisten Kunden suchen mit dem Handy.',
    w_tel: 'Wer mit dem Handy sucht, muss die Nummer abtippen statt sie anzutippen.',
    w_imp: 'Das Impressum ist Pflicht und schafft Vertrauen.',
    w_ds: 'Die Datenschutzerklärung ist Pflicht. Ohne sie wirkt die Website unseriös.',
    w_track: 'Tracking darf erst nach der Einwilligung der Besucher laden. Das sieht jeder im Quelltext.',
    w_serv: 'Ohne eigene Seite pro Leistung finden Kunden Sie bei Suchen wie «Leistung + Ort» nicht.',
    w_city: 'Ohne Ortsseiten finden Kunden aus Nachbarorten Sie nicht.',
    w_rat: 'Ratgebertexte zitieren Google und KI-Assistenten in ihren Antworten.',
    w_faq: 'KI-Assistenten beantworten Kundenfragen mit Texten von Websites. Ohne solche Texte werden Sie nicht zitiert.',
    w_blog: 'Neue Beiträge zeigen Google, dass die Website lebt.',
    w_fresh: 'Eine veraltete Website wirkt, als sei der Betrieb nicht mehr aktiv.',
    w_meta: 'Ohne Beschreibung setzt Google einen zufälligen Text unter den Link zu Ihrer Website.',
    w_sitemap: 'Die Sitemap hilft Google, alle Seiten zu finden.',
    w_ld: 'Google und KI-Assistenten verstehen schlechter, was Sie anbieten und wo Sie arbeiten.',
    w_cms: 'Eine sichtbar veraltete Software lädt zu Angriffen ein.',
    w_rank: ctx.searchTop?.length ? `Stattdessen zeigt Google ${[...new Set(ctx.searchTop)].join(', ')}.` : 'Kaum ein Kunde blättert über die erste Seite hinaus.',
    s_exists: 'Viele Kunden sehen sich vor einem Anruf Fotos von Arbeiten an.',
    s_last: 'Ein verwaistes Profil wirkt, als sei der Betrieb nicht mehr aktiv.',
    s_posts: 'Mit wenigen Beiträgen sehen Kunden kaum etwas von Ihrer Arbeit.',
    s_nap: 'Kunden aus Google finden Ihr Profil nicht oder sehen andere Kontaktdaten.',
    a_named: ctx.aiTop?.length ? `In den Antworten werden zuerst ${ctx.aiTop.join(', ')} genannt.` : 'Immer mehr Kunden fragen ChatGPT statt Google nach einem Betrieb.',
    a_data: 'Falsche Angaben schicken Kunden an die falsche Adresse.',
  }
  if (mark === 'ok') {
    if (id === 'g_rating' && top?.rating != null && ctx.rating != null && ctx.rating >= Math.max(...ctx.competitors.map(c => c.rating ?? 0))) return 'So gut oder besser als die ersten drei in Google Maps.'
    if (id === 'g_cnt' && most && most.reviews > ctx.reviews) return `${most.name} hat ${bew(most.reviews)}. Kunden vergleichen auch diese Zahl.`
    return null
  }
  return W[id] ?? null
}

/** Alle Prüfpunkte je Bereich. sections: [{key, findings:[{mark:'ok'|'partial'|'bad', text}]}].
 *  ctx: {competitors, directories, ranks, rating, reviews, website, searchTop, aiNames}
 *  → {maps:[{id,label,mark,text,why}], …}. mark: ok/partial/bad/info/skip/open. */
export function checklist(sections, ctx) {
  const ranks = ctx.ranks || {}
  const by = Object.fromEntries(sections.map(s => [s.key, s.findings || []]))
  const aiTop = topNames(ctx.aiNames || [], 3)
  const c = { ...ctx, aiTop }
  const out = {}
  const noProfile = (by.maps || []).some(f => f.mark === 'bad' && /kein google-?(?:unternehmens)?profil/i.test(f.text))
  const noSite = (by.website || []).some(f => f.mark === 'bad' && /keine (?:eigene )?website/i.test(f.text))
  const noSocial = (by.social || []).some(f => f.mark === 'bad' && /kein (?:instagram|facebook)/i.test(f.text)) && !(by.social || []).some(f => f.mark === 'ok')
  for (const [key, items] of Object.entries(CHECKLIST)) {
    const findings = by[key] || []
    const used = new Set()
    const rows = []
    for (const [id, label, re] of items) {
      let row = null
      const hit = re ? findings.find(f => re.test(f.text)) : null
      if (hit) { used.add(hit); row = { mark: hit.mark, text: hit.text } }
      // aus anderen Spalten
      if (!row && id === 'g_exists' && findings.length && !noProfile) row = { mark: 'ok', text: 'Google-Profil vorhanden.' }
      if (!row && id === 'g_rank' && ranks.maps && !noProfile) row = ranks.maps.rank ? { mark: ranks.maps.rank <= 3 ? 'ok' : 'partial', text: `Platz ${ranks.maps.rank} in Google Maps.` } : { mark: 'bad', text: 'In Google Maps nicht unter den ersten 10.' }
      if (!row && id === 'g_vs1' && ctx.competitors?.length && ctx.reviews != null && !noProfile) {
        const f = ctx.competitors[0]
        row = { mark: f.reviews > ctx.reviews * 1.5 ? 'bad' : f.reviews > ctx.reviews ? 'partial' : 'ok', text: `${bew(ctx.reviews)} gegenüber ${f.reviews} bei ${f.name} (Platz ${f.rank ?? 1}).` }
      }
      if (!row && id === 'g_top3' && ctx.competitors?.length) row = { mark: 'info', text: ctx.competitors.slice(0, 3).map(x => `${x.name} (${x.rating != null ? de(x.rating) + ' ★ · ' : ''}${x.reviews})`).join(', ') }
      if (id.startsWith('d_') && ctx.directories?.length) {
        const d = ctx.directories.find(x => (DIR_ID.find(([r]) => r.test(x.name))?.[1] ?? 'd_branch') === id)
        if (d) row = { mark: d.status === 'ok' ? 'ok' : 'bad', text: d.status === 'ok' ? 'Eintrag stimmt.' : d.status === 'missing' ? 'Kein Eintrag.' : `Abweichend${d.note ? ': ' + d.note : ''}.` }
      }
      if (!row && id === 'g_nap' && ctx.directories?.length) row = ctx.directories.some(d => d.status === 'diff') ? { mark: 'bad', text: 'Abweichende Angaben in Verzeichnissen.' } : ctx.directories.every(d => d.status === 'ok') ? { mark: 'ok', text: 'Angaben in den Verzeichnissen stimmen.' } : null
      if (!row && id === 'w_exists' && findings.length && !noSite) row = { mark: 'ok', text: ctx.website ? `${String(ctx.website).replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '')}` : 'Eigene Website vorhanden.' }
      if (!row && id === 'w_rank' && ranks.search && !noSite) row = ranks.search.rank ? { mark: ranks.search.rank <= 3 ? 'ok' : ranks.search.rank <= 10 ? 'partial' : 'bad', text: `Platz ${ranks.search.rank} in der Google-Suche.` } : { mark: 'bad', text: 'In der Google-Suche nicht unter den ersten 10.' }
      if (!row && id === 'a_named' && ranks.ai) row = { mark: ranks.ai.named >= 2 ? 'ok' : ranks.ai.named === 1 ? 'partial' : 'bad', text: ranks.ai.named ? `In ${ranks.ai.named} von ${ranks.ai.total} Antworten genannt.` : `In keiner von ${ranks.ai.total} Antworten genannt.` }
      if (!row && id === 'a_pos' && ranks.ai?.answers?.length) row = { mark: 'info', text: ranks.ai.answers.map((a, i) => `Frage ${i + 1}: ${a.named ? 'Platz ' + a.rank : 'nicht genannt'}`).join(' · ') }
      // entfällt: kein Profil / keine Website / keine Social-Media-Profile
      if (!row && ((key === 'maps' && noProfile && !id.startsWith('d_')) || (key === 'website' && noSite && id !== 'w_exists') || (key === 'social' && noSocial && id !== 's_exists') || (key === 'ai' && id === 'a_data' && ranks.ai && !ranks.ai.named)))
        row = { mark: 'skip', text: key === 'maps' ? 'Entfällt: kein Google-Profil.' : key === 'website' ? 'Entfällt: keine Website.' : key === 'social' ? 'Entfällt: kein Profil gefunden.' : 'Entfällt: nicht genannt.' }
      if (!row) row = { mark: 'open', text: '' }
      rows.push({ id, label, ...row, why: ['bad', 'partial', 'ok'].includes(row.mark) ? whyFor(id, row.mark, c) : null })
    }
    // Feststellungen, die zu keinem Punkt passen, gehen nicht verloren
    for (const f of findings) if (!used.has(f) && !rows.some(r => r.text === f.text)) {
      const item = items.find(([, , re]) => re && re.test(f.text))
      rows.push({ id: item ? item[0] : 'x', label: item ? item[1] : 'Weiterer Prüfpunkt', mark: f.mark, text: f.text, why: item ? whyFor(item[0], f.mark, c) : null })
    }
    out[key] = rows
  }
  return out
}
const GENERIC = /^(?:bedachungen|dachdecker(?:ei)?|dachservice|elektro|elektrotechnik|elektriker|maler(?:betrieb|meisterbetrieb)?|meisterbetrieb|malerwerkstatt|sanitär|heizung|haustechnik|gebäudetechnik|gmbh|gbr|inh|e\.?k\.?|fa\.?|firma|und|&|\+)$/i
export const nameKey = name => (String(name).split(/\s+/).map(w => w.toLowerCase().replace(/[.,]$/, '')).find(w => w && !GENERIC.test(w) && !/^[a-zäöü]\.?$/.test(w)) || String(name).toLowerCase())
export function topNames(aiNames, n) {
  const count = new Map()
  for (const a of aiNames) a.names.forEach((name, i) => { const k = nameKey(name); const e = count.get(k) || { name, score: 0 }; e.score += 10 - i; if (name.length > e.name.length) e.name = name; count.set(k, e) })
  return [...count.values()].sort((a, b) => b.score - a.score).slice(0, n).map(e => e.name)
}
export function distinctAiNames(aiNames, own = '') {
  const ownWords = new Set(String(own).toLowerCase().split(/[\s,.-]+/)), seen = new Set()
  for (const a of aiNames) for (const n of a.names) { const k = nameKey(n); if (!ownWords.has(k)) seen.add(k) }
  return seen.size
}

// ── Plan: jeder offene Punkt → Aufgabe nach Vorlage (mehrere Punkte → eine Aufgabe) ────────
// who/hours nur intern (Konsultation), im Bericht nicht gezeigt.
export const TASKS = {
  profile: ['Google-Unternehmensprofil anlegen', 'Sie erscheinen in Google Maps und in der Kartenansicht'],
  claim: ['Google-Profil als Inhaber bestätigen', 'Das Profil steigt, niemand Fremdes kann Ihre Daten ändern'],
  nap: ['Adresse und Telefon in Google und allen Verzeichnissen vereinheitlichen', 'Google zweifelt nicht mehr an Ihren Angaben'],
  dirmiss: ['Einträge in den Verzeichnissen anlegen, in denen Sie fehlen', 'Mehr Stellen, an denen Kunden Sie finden'],
  link: ['Website im Google-Profil verlinken', 'Kunden kommen direkt aus Google auf Ihre Website'],
  hours: ['Öffnungszeiten im Google-Profil eintragen', 'Kunden wissen, wann sie anrufen können'],
  photos: ['Fotos von Arbeiten und Team ins Google-Profil laden', 'Profile mit Fotos bekommen mehr Anrufe'],
  cat: ['Passende Google-Kategorie wählen', 'Google zeigt Sie bei den richtigen Suchen'],
  social: ['Instagram oder Facebook anlegen und 10 Arbeiten zeigen', 'Kunden sehen Ihre Arbeit vor dem Anruf'],
  slink: ['Social-Media-Profile mit Google-Profil und Website verbinden', 'Kunden aus Google finden Ihre Profile'],
  reply: ['Auf alle Bewertungen antworten, auch auf ältere', 'Vertrauen bei Kunden und ein Aktivitätssignal für Google'],
  post: ['Regelmäßig Arbeiten zeigen: zwei Beiträge im Monat', 'Das Profil wirkt lebendig'],
  reviews: ['Bewertungen systematisch sammeln: QR-Code und Link nach jedem Auftrag', 'Mehr Bewertungen, höherer Platz in Google Maps'],
  gprof: ['Google-Profil ausbauen: Leistungen, Beschreibung, Beiträge', 'Aufstieg unter die ersten drei in Google Maps'],
  site: ['Eigene Website erstellen', 'Kunden finden Ihr Angebot direkt bei Ihnen statt bei Mitbewerbern'],
  open: ['Erreichbarkeit der Website beheben', 'Alle Kunden können Ihre Website öffnen'],
  speed: ['Website auf dem Handy beschleunigen', 'Besucher bleiben, Google stuft die Seite höher ein'],
  mobile: ['Website für Smartphones optimieren', 'Gut lesbar für alle, die mit dem Handy suchen'],
  track: ['Cookie-Einwilligung einrichten (DSGVO)', 'Rechtliches Risiko beseitigen'],
  legal: ['Impressum und Datenschutzerklärung vervollständigen', 'Die Website erfüllt die Pflichtangaben und wirkt seriös'],
  tel: ['Telefonnummer antippbar machen', 'Anruf von der Website mit einem Fingertipp'],
  https: ['Verschlüsselte Verbindung (HTTPS) einrichten', 'Browser warnen nicht mehr vor Ihrer Website'],
  serv: ['Eigene Seite für jede Leistung anlegen', 'Kunden finden Sie bei Suchen nach einzelnen Leistungen'],
  city: ['Seiten für die Orte anlegen, in denen Sie arbeiten', 'Kunden aus Nachbarorten finden Sie'],
  faq: ['Häufige Fragen beantworten: Preise, Dauer, Ablauf (FAQ)', 'Kunden erhalten Antworten vor dem Anruf, KI-Assistenten übernehmen sie'],
  rat: ['Ratgeber für Kunden schreiben', 'Google und KI-Assistenten zitieren Ihre Website'],
  blog: ['Blog oder Neuigkeiten pflegen: 1–2 Beiträge im Monat', 'Google sieht, dass die Website lebt'],
  meta: ['Seitentitel und Beschreibungen für Google schreiben', 'Ein klarer Text unter dem Link zu Ihrer Website'],
  tech: ['Sitemap, robots.txt und aktuelle Software prüfen', 'Google findet alle Seiten, keine sichtbaren Schwachstellen'],
  ld: ['Strukturierte Daten (LocalBusiness) für Google und KI ergänzen', 'Google und KI wissen genau, wer Sie sind und wo Sie arbeiten'],
  seo: ['Website auf die Suche «Leistung + Ort» optimieren', 'Ihre Website steigt unter die ersten 10 bei Google'],
  ai: ['Texte vorbereiten, die KI-Assistenten zitieren', 'ChatGPT nennt Ihr Unternehmen'],
  aidata: ['Falsche Angaben über Ihr Unternehmen im Netz korrigieren', 'KI-Assistenten nennen die richtigen Daten'],
}
const TASK_OF = {
  g_exists: 'profile', g_claim: 'claim', g_nap: 'nap', g_link: 'link', g_hours: 'hours', g_photos: 'photos', g_desc: 'gprof', g_cat: 'cat',
  g_reply: 'reply', g_cnt: 'reviews', g_vs1: 'reviews', g_fresh: 'reviews', g_rating: 'reviews', g_rank: 'gprof',
  d_bing: 'dirmiss', d_apple: 'dirmiss',
  w_exists: 'site', w_open: 'open', w_index: 'seo', w_https: 'https', w_speed: 'speed', w_mobile: 'mobile', w_tel: 'tel', w_imp: 'legal', w_ds: 'legal',
  w_track: 'track', w_serv: 'serv', w_city: 'city', w_rat: 'rat', w_faq: 'faq', w_blog: 'blog', w_fresh: 'blog', w_meta: 'meta',
  w_sitemap: 'tech', w_robots: 'tech', w_cms: 'tech', w_ld: 'ld', w_bing: 'ld', w_ai: 'ld', w_rank: 'seo',
  s_exists: 'social', s_last: 'post', s_posts: 'post', s_nap: 'slink', a_named: 'ai', a_data: 'aidata',
}
// Reihenfolge: zuerst schnelle Schritte, dann die Arbeit für Fachleute
const TASK_ORDER = ['profile', 'claim', 'nap', 'dirmiss', 'link', 'hours', 'photos', 'cat', 'social', 'slink', 'reply', 'post',
  'reviews', 'gprof', 'site', 'open', 'https', 'speed', 'mobile', 'track', 'legal', 'tel', 'serv', 'city', 'faq', 'rat', 'blog', 'meta', 'tech', 'ld', 'seo', 'ai', 'aidata']

/** Plan aus der Prüfliste → [{id, what, now, effect}] */
export function plan(list) {
  const found = new Map()
  for (const rows of Object.values(list)) for (const r of rows) {
    if (r.mark !== 'bad' && r.mark !== 'partial') continue
    let t = TASK_OF[r.id]
    if (r.id.startsWith('d_')) t = /kein eintrag/i.test(r.text) ? 'dirmiss' : 'nap'
    if (!t || !TASKS[t]) continue
    if (!found.has(t)) found.set(t, r.id.startsWith('d_') ? `${r.label}: ${r.text}` : r.text)
  }
  return TASK_ORDER.filter(t => found.has(t)).map(t => ({ id: t, what: TASKS[t][0], now: found.get(t), effect: TASKS[t][1] }))
}

// ── Texte für Seite 1 ──────────────────────────────────────────────────────────────────
const NUM = ['null', 'einen', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf']
/** ctx: {query, ranks, rating, noProfile, noSite} */
export function headline(ctx) {
  const q = ctx.query ? `«${ctx.query}»` : 'nach Ihrer Leistung'
  const m = ctx.ranks?.maps
  if (ctx.noProfile || (m && !m.rank)) return `Wer ${q} sucht, findet andere Betriebe – aber nicht Sie.`
  if (m?.rank > 3) return `Wer ${q} sucht, sieht zuerst ${NUM[m.rank - 1] ?? m.rank - 1} andere Betriebe.`
  const s = ctx.ranks?.search, ai = ctx.ranks?.ai
  if (m?.rank && (ctx.noSite || (s && !inTop(s, 10)))) return 'In Google Maps finden Kunden Sie – in der Google-Suche nicht.'
  if (ai && ai.named * 2 < ai.total) return 'Bei Google gut sichtbar – ChatGPT nennt Sie kaum.'
  return 'Sie sind gut sichtbar – mit einigen Lücken.'
}
export function leadText(ctx) {
  const out = [], m = ctx.ranks?.maps, s = ctx.ranks?.search, ai = ctx.ranks?.ai
  if (ctx.noProfile) out.push('Wir haben kein Google-Profil Ihres Unternehmens gefunden.')
  else if (m?.rank) out.push(`Ihr Betrieb steht in Google Maps auf Platz ${m.rank}${ctx.rating >= 4.5 && m.rank > 3 ? `, obwohl Sie mit ${de(ctx.rating)} bewertet sind` : ''}.`)
  else if (m) out.push('In Google Maps sind Sie nicht unter den ersten 10.')
  if (ctx.noSite) out.push('Eine eigene Website haben wir nicht gefunden.')
  else if (s?.rank) out.push(`Ihre Website steht in der Google-Suche auf Platz ${s.rank}.`)
  else if (s) out.push('Ihre Website ist in der Google-Suche nicht unter den ersten 10.')
  if (ai) out.push(!ai.named ? `ChatGPT nennt Sie in keiner von ${ai.total} Antworten.` : ai.named === ai.total ? `ChatGPT nennt Sie in allen ${ai.total} Antworten.` : `ChatGPT nennt Sie ${ai.named * 2 < ai.total ? 'nur ' : ''}in ${ai.named} von ${ai.total} Antworten.`)
  return out.join(' ')
}
export const intro = date => `Am ${date} haben wir geprüft, wie Kunden Ihr Unternehmen finden: in Google Maps, in der Google-Suche, bei KI-Assistenten und in Social Media. Grundlage sind nur öffentlich sichtbare Angaben – das, was jeder Ihrer Kunden sieht.`

// ── Spalten «Mitbewerber Maps» und «Verzeichnisse» (wie rag/_shared/analysis-report.ts) ─────
const normName = s => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
/** «Name — Platz 2 — 4,7 ★ — 120 Bewertungen» je Zeile → [{name, rank, rating, reviews}] */
export function parseCompetitors(text, own = '') {
  const seen = new Set(own ? [normName(own)] : []), out = []
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const parts = raw.replace(/^\s*(?:\d+[.)]|[-–•])\s+/, '').split(/\s+[—–]\s+/).map(x => x.trim()).filter(Boolean)
    if (!parts.length || parts[0].length < 2) continue
    const rest = parts.slice(1).join(' ')
    const rank = /platz\s*(\d{1,3})/i.exec(rest), rating = /(\d(?:[.,]\d)?)\s*★/.exec(rest), reviews = /(\d[\d.]*)\s*Bewertung/i.exec(rest)
    const key = normName(parts[0])
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push({ name: parts[0], rating: rating ? Number(rating[1].replace(',', '.')) : null, reviews: reviews ? Number(reviews[1].replace(/\./g, '')) : 0, rank: rank ? Number(rank[1]) : null })
  }
  return out.sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99)).slice(0, 5)
}
/** «Gelbe Seiten — vorhanden», «Das Örtliche — abweichend (Hauptstr. 184)», «11880 — fehlt» */
export function parseDirectories(text) {
  const out = [], seen = new Set()
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const m = /^\s*(?:[-–•]\s+)?(.+?)(?:\s+[—–-]|\s*:)\s+(vorhanden|fehlt|abweichend)\b\s*(?:\((.+)\))?/i.exec(raw)
    if (!m || seen.has(normName(m[1]))) continue
    seen.add(normName(m[1]))
    const st = m[2].toLowerCase()
    out.push({ name: m[1].trim(), status: st === 'vorhanden' ? 'ok' : st === 'fehlt' ? 'missing' : 'diff', ...(m[3] ? { note: m[3].trim() } : {}) })
  }
  return out
}

// ── Inhalt des Berichts v2 aus den Bereichen und Spalten (Brief und Kundenbereich gleich) ────
/** sections: [{key, findings}], ranks: {maps, search, ai}, columns: Analyse-Spalten (mit Belege oder KI-Nennungen/Google-Treffer),
 *  company: {name, rating, reviews, website}, query */
export function buildReport({ sections, ranks, columns, company = {}, query = '' }) {
  const col = re => { const k = Object.keys(columns || {}).find(h => re.test(h.trim())); return k ? columns[k] : '' }
  const competitors = parseCompetitors(col(/^mitbewerber/i), company.name)
  const directories = parseDirectories(col(/^verzeichnisse$/i))
  const aiNames = readAiNames(columns || {})
  const searchTop = readSearchTop(columns || {})
  const q = query || col(/^suchbegriff$/i) || queryFromBelege(col(/^belege$/i))
  const by = Object.fromEntries(sections.map(s => [s.key, s.findings || []]))
  const noProfile = (by.maps || []).some(f => f.mark === 'bad' && /kein google-?(?:unternehmens)?profil/i.test(f.text))
  const noSite = (by.website || []).some(f => f.mark === 'bad' && /keine (?:eigene )?website/i.test(f.text))
  const ctx = { competitors, directories, ranks, rating: company.rating ?? null, reviews: company.reviews ?? null, website: company.website || '', searchTop, aiNames }
  const list = checklist(sections, ctx)
  const tasks = plan(list)
  const shown = sections.reduce((n, s) => n + (s.findings || []).length, 0)
  const total = Object.values(list).reduce((n, rows) => n + rows.length, 0)
  const head = { query: q, ranks, rating: company.rating ?? null, noProfile, noSite }
  return {
    query: q, competitors, directories, aiNames, searchTop, noProfile, noSite,
    headline: headline(head), lead: leadText(head),
    checklist: list, plan: tasks, more: Math.max(total - shown, 0), aiDistinct: distinctAiNames(aiNames, company.name),
  }
}

// ── Teilbericht der Autoprüfung (noch keine Analyse): gleiche Form wie Bericht v2, nur Erstdaten ─────
/** channels: {maps, search, social} mit points [['ok'|'warn'|'bad', text]] (audit.ts); rank: Platz in Google Maps oder null.
 *  Ohne Plan, ohne KI-Nennungen — das liefert erst die vollständige Analyse. */
export function partialReportV2({ channels = {}, query = '', rank = null, noProfile = false, noSite = false, rating = null }) {
  const rows = ch => (ch?.points ?? []).map(([m, text]) => ({ id: 'x', label: '', mark: m === 'warn' ? 'partial' : m, text, why: null }))
  const ranks = { maps: noProfile ? null : rank ? { rank } : { rank: null, beyond: 10 }, search: null, ai: null }
  const head = { query, ranks, rating, noProfile, noSite }
  return {
    query, headline: headline(head), lead: leadText(head), noProfile, noSite, aiNames: [], searchTop: [],
    checklist: { maps: rows(channels.maps), website: rows(channels.search), social: rows(channels.social), ai: [] },
    plan: [],
  }
}
