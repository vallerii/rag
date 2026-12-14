// Bericht v2 (report-v2.js): Belege lesen, Prüfliste, Plan, Überschrift. Gleiche Datei in CRM und RAG.
import test from 'node:test'
import assert from 'node:assert/strict'
import { aiNamesFromBelege, searchTopFromBelege, queryFromBelege, buildReport, checklistSize } from '../functions/_shared/report-v2.js'

const belege = 'Suchbegriff «Sanitär Heizung Frechen».\nW3) Google-Suche «Sanitär Heizung Frechen», 11.12.2026: eigene Website nicht unter den ersten 10. Organisch 1 sanitaer-frechen.de, 2 gelbeseiten.de, 3 eberhard-gmbh.de … — https://www.google.de/search?q=x\nK1) ChatGPT ohne Login, 3 Fragen: F1 «Wen kann ich für Heizung in Frechen beauftragen?» genannt Wolter, Frings (Platz 2), W. Gerlach, müller + sohn; F2 «Bester Sanitärbetrieb in Frechen?» genannt Wolter, Gerlach, Fa. Prox (Platz 5). Luhr in keiner Antwort genannt.'

test('Belege: KI-Nennungen mit Abkürzungen, Treffer der Google-Suche, Suchbegriff', () => {
  const ai = aiNamesFromBelege(belege)
  assert.deepEqual(ai.map(a => a.names), [['Wolter', 'Frings', 'W. Gerlach', 'müller + sohn'], ['Wolter', 'Gerlach', 'Fa. Prox']])
  assert.deepEqual(searchTopFromBelege(belege), ['sanitaer-frechen.de', 'gelbeseiten.de', 'eberhard-gmbh.de'])
  assert.equal(queryFromBelege(belege), 'Sanitär Heizung Frechen')
})

test('buildReport: alle Prüfpunkte, Plan aus offenen Punkten, Überschrift aus dem Platz', () => {
  const sections = [
    { key: 'maps', findings: [{ mark: 'partial', text: 'Platz 5 bei «Sanitär Heizung Frechen» in Google Maps.' }, { mark: 'bad', text: 'Nur 17 Google-Bewertungen.' }, { mark: 'bad', text: 'Adresse bei 11880 abweichend (Othmarstr. 15).' }] },
    { key: 'website', findings: [{ mark: 'bad', text: 'Ladezeit auf dem Handy: PageSpeed 46 von 100.' }, { mark: 'ok', text: 'Website mit verschlüsselter Verbindung (HTTPS).' }] },
    { key: 'social', findings: [{ mark: 'bad', text: 'Kein Instagram- oder Facebook-Auftritt gefunden.' }] },
    { key: 'ai', findings: [{ mark: 'bad', text: 'In keiner von 3 Antworten von ChatGPT genannt.' }] },
  ]
  const ranks = { maps: { rank: 5 }, search: { rank: null, beyond: 10 }, ai: { answers: [], named: 0, total: 3 } }
  const columns = { 'Mitbewerber Maps': 'müller + sohn — Platz 1 — 4,5 ★ — 129 Bewertungen', 'Verzeichnisse': 'Gelbe Seiten — vorhanden\n11880 — abweichend (Othmarstr. 15)', Belege: belege }
  const r = buildReport({ sections, ranks, columns, company: { name: 'Lothar Luhr', rating: 4.6, reviews: 17 } })
  assert.equal(r.headline, 'Wer «Sanitär Heizung Frechen» sucht, sieht zuerst vier andere Betriebe.')
  assert.equal(Object.values(r.checklist).flat().length, checklistSize(), 'jeder Punkt der Prüfliste genau einmal')
  const row = id => Object.values(r.checklist).flat().find(x => x.id === id)
  assert.equal(row('g_vs1').mark, 'bad')
  assert.equal(row('d_118').mark, 'bad')
  assert.equal(row('s_last').mark, 'skip', 'kein Profil → entfällt')
  assert.equal(row('w_robots').mark, 'open', 'nicht geprüft → auf Anfrage')
  assert.deepEqual(r.plan.map(t => t.id), ['nap', 'social', 'reviews', 'gprof', 'speed', 'seo', 'ai'])
  assert.equal(r.more, checklistSize() - 7)
})
