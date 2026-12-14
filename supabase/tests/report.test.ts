// Полный отчёт в кабинете из колонок анализа: все блоки, без противоречий, при неполных данных — без пустых блоков.
// Start: npm run test:fn
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analysisReport, parseCompetitors, parseDirectories } from '../functions/_shared/analysis-report.ts'
import { mergeColumns } from '../functions/_shared/manual.ts'

const at = '2026-12-10', now = new Date('2026-12-10T12:00:00Z')

// Строка из таблицы «Köln 134» (10.12.2026): ни профиля, ни сайта — самый частый случай в письмах.
const noProfile = {
  'Befund Google-Profil': '– Kein Google-Unternehmensprofil gefunden.\n– Kein Eintrag bei Das Örtliche und Gelbe Seiten gefunden.',
  'Befund Website': '– Keine eigene Website gefunden.',
  'Befund Social Media': '– Kein Instagram- oder Facebook-Auftritt gefunden.',
  'Befund KI-Suche': '– In keiner von 3 Antworten von ChatGPT genannt.',
  'Platz Google Maps': 'nicht unter den ersten 10',
  'Platz Google-Suche': 'nicht unter den ersten 10',
  'KI-Antworten': 'Wen kann ich für Malerarbeiten in Wuppertal beauftragen? — nicht genannt\nBester Maler in Wuppertal? — nicht genannt\nMalerarbeiten Wuppertal Empfehlung — nicht genannt',
  'Mitbewerber Maps': 'Ralf Motte Malerbetrieb — Platz 1 — 5,0 ★ — 84 Bewertungen\nMalerbetrieb Holtmann — Platz 2 — 5,0 ★ — 42 Bewertungen\nMalerbetrieb Max Schmitz — Platz 3 — 5,0 ★ — 67 Bewertungen',
  'Verzeichnisse': 'Gelbe Seiten — fehlt\nDas Örtliche — fehlt\nMyHammer — vorhanden',
  'Empfehlungen': 'Google-Unternehmensprofil anlegen — Firmenname, Leistungen und Einzugsgebiet Wuppertal eintragen und bestätigen lassen.\nEigene Website erstellen — Leistungen, Ort und Kontakt auf einer eigenen Domain zeigen.\nVerzeichnisse ergänzen — Das Örtliche und Gelbe Seiten mit denselben Firmendaten anlegen.',
  'Datum der Prüfung': '10.12.2026',
}

test('kein Profil, keine Website: kein «Platz» in Maps und Google, sondern «kein Profil» / «keine Website»', () => {
  const r = analysisReport(noProfile, at, now, { name: 'Orzeszek Bau', rating: null, reviews: 0 })
  assert.deepEqual(r.positions?.maps, { rank: null, none: 'profile' })
  assert.deepEqual(r.positions?.search, { rank: null, none: 'website' })
  assert.equal(r.competitors?.noProfile, true)
  assert.equal(r.competitors?.rank, null)
  assert.deepEqual(r.competitors?.you, { name: 'Orzeszek Bau', rating: null, reviews: 0, rank: null })
  assert.deepEqual(r.competitors?.list.map(x => [x.name, x.rank, x.rating, x.reviews]), [
    ['Ralf Motte Malerbetrieb', 1, 5, 84], ['Malerbetrieb Holtmann', 2, 5, 42], ['Malerbetrieb Max Schmitz', 3, 5, 67]])
  assert.deepEqual(r.ai?.answers?.map(a => a.named), [false, false, false])
  assert.equal(r.ai?.mentioned, 0)
  assert.deepEqual(r.directories, [{ name: 'Gelbe Seiten', status: 'missing' }, { name: 'Das Örtliche', status: 'missing' }, { name: 'MyHammer', status: 'ok' }])
  assert.equal(r.recommendations[0][1], 'Google-Unternehmensprofil anlegen')
})

test('KI-Block widerspricht der Note nicht: Zahl der Nennungen = Antworten-Liste', () => {
  const r = analysisReport({
    'Befund KI-Suche': '~ In 1 von 3 Antworten von ChatGPT genannt (Platz 5).\n+ ChatGPT nennt die richtige Adresse.',
    'KI-Antworten': 'Frage A? — nicht genannt\nFrage B? — Platz 5\nFrage C? — nicht genannt',
  }, at, now)
  assert.equal(r.ai?.mentioned, r.ai?.answers?.filter(a => a.named).length)
  assert.equal(r.ai?.asked, 3)
})

test('unvollständige Daten: nur vorhandene Blöcke, nichts Leeres', () => {
  const r = analysisReport({ 'Befund Website': '+ Website mit verschlüsselter Verbindung (HTTPS).\n– Kein Impressum auffindbar.' }, null, now)
  assert.deepEqual(Object.keys(r.channels), ['search'])
  assert.equal(r.competitors, undefined)
  assert.equal(r.directories, undefined)
  assert.equal(r.ai, undefined)
  assert.equal(r.positions, undefined)
  assert.ok(r.recommendations.length > 0)
})

test('Platz «–» (nicht prüfbar) bleibt «missing», Konkurrenten ohne Platz-Angabe des eigenen Betriebs', () => {
  const r = analysisReport({
    'Befund Google-Profil': '+ 30 Google-Bewertungen.\n+ Durchschnittliche Bewertung 4,8 von 5.',
    'Platz Google Maps': '–', 'Platz Google-Suche': '7', Suchbegriff: 'Elektriker Hürth',
    'Mitbewerber Maps': 'Elektro A — Platz 1 — 4,9 ★ — 50 Bewertungen',
  }, at, now, { name: 'Elektro B', rating: 4.8, reviews: 30 })
  assert.deepEqual(r.positions, { query: 'Elektriker Hürth', maps: { rank: null, missing: true }, search: { rank: 7 } })
  assert.equal(r.competitors?.rank, null)
  assert.equal(r.competitors?.noProfile, undefined)
  assert.deepEqual(r.competitors?.you, { name: 'Elektro B', rating: 4.8, reviews: 30, rank: null })
})

test('Konkurrenten: Dubletten, eigene Firma und Formatvarianten', () => {
  const list = parseCompetitors('Wohnen mit Energie — Platz 1 — 5,0 ★ — 1 Bewertung\nPV-Angebotscheck — Platz 2 — keine Bewertungen\nWohnen mit Energie — Platz 3 — 4,9 ★ — 20 Bewertungen\nTobias Ajdarovic — Platz 4 — 4,0 ★ — 3 Bewertungen\nElektriker Düren - Elektro Aslanbay — Platz 5 — 5,0 ★ — 1.234 Bewertungen', 'Tobias ajdarovic')
  assert.deepEqual(list.map(x => [x.name, x.rank, x.rating, x.reviews]), [
    ['Wohnen mit Energie', 1, 5, 1], ['PV-Angebotscheck', 2, null, 0], ['Elektriker Düren - Elektro Aslanbay', 5, 5, 1234]])
})

test('Verzeichnisse: abweichend mit Detail, unbekannte Zeilen werden ignoriert', () => {
  assert.deepEqual(parseDirectories('Das Örtliche — abweichend (Hauptstr. 184)\n11880 — fehlt\nirgendein Text\nCylex: vorhanden'), [
    { name: 'Das Örtliche', status: 'diff', note: 'Hauptstr. 184' }, { name: '11880', status: 'missing' }, { name: 'Cylex', status: 'ok' }])
})

test('Grok-Analyse (Ablauf 2): Konkurrenten aus Places, eigener Betrieb übersprungen, Plätze echt', () => {
  const check = {
    report_draft: null, audit: {
      competitors: { query: 'Maler Siegen', rank: 2, list: [
        { id: 'a', name: 'Maler A', rating: 4.9, reviews: 80, website: true },
        { id: 'me', name: 'Wir', rating: 4.1, reviews: 9, website: false },
        { id: 'c', name: 'Maler C', rating: null, reviews: 0, website: false },
        { id: 'd', name: 'Maler D', rating: 4.5, reviews: 12, website: true }] },
      keywords: ['Maler Siegen'],
    },
  }
  const cols = mergeColumns(check as never, { 'Mitbewerber Maps': 'Grok-Liste — Platz 1 — 5,0 ★ — 1 Bewertungen' }, '2026-12-10')
  assert.equal(cols['Mitbewerber Maps'], 'Maler A — Platz 1 — 4,9 ★ — 80 Bewertungen\nMaler C — Platz 3 — keine Bewertungen — 0 Bewertungen\nMaler D — Platz 4 — 4,5 ★ — 12 Bewertungen')
  assert.equal(cols['Platz Google Maps'], '2')
  const r = analysisReport(cols, at, now, { name: 'Wir', rating: 4.1, reviews: 9 })
  assert.equal(r.competitors?.rank, 2)
  assert.deepEqual(r.competitors?.list.map(x => x.rank), [1, 3, 4])
})

test('Texte passen zum Befund: keine Website / keine Profile', () => {
  const r = analysisReport(noProfile, at, now)
  assert.match(r.channels.search!.summary, /keine eigene Website/)
  assert.match(r.channels.social!.summary, /keine Social-Media-Profile/)
})
