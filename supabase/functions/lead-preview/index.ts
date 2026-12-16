// POST { cid }  (ohne Anmeldung, mit Bot-Schutz wie die Firmensuche) — QR-Code aus dem Brief der Lead-CRM: /check?cid=…&ref=…
// Sucht die Zeile der Firma (Google-Kartennummer) in den Lead-Tabellen und gibt NUR zurück, was die Seite vor der
// Registrierung braucht: Name, Ort, Datum der Analyse und die Google Place ID (für die Firmenkarte).
// Keine Befunde, keine Kontakte, keine Notizen — die sieht der Kunde erst nach der Registrierung im Kundenbereich.
// Keine Zeile mit Analyse → { found: false }: die Seite zeigt dann die normale Firmensuche.
// POST { code } — Code aus dem Brief (KA-XXXXXX, Seite /bericht): die Lead-CRM nennt die Firma zum Code
// (GET CRM_URL/api/letter-code, Header x-rag-key = RAG_LINK_SECRET), danach wie oben.
//   Unbekannter Code → { found: false, unknown: true }; CRM nicht erreichbar → 502.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { handler, json, placesKey } from '../_shared/http.ts'
import { placeIdByCid, sameCompany, searchPlaces } from '../_shared/google.ts'
import { bestMatch, cidFrom, column, keysOfPlace } from '../_shared/leadkey.ts'
import { sheetRows } from '../_shared/lookup.ts'

const SERVER_KEY = Deno.env.get('SB_SECRET_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const db = createClient(Deno.env.get('SUPABASE_URL')!, SERVER_KEY, { auth: { persistSession: false } })

const CRM_URL = (Deno.env.get('CRM_URL') ?? 'https://lead-crm-campaigns.vercel.app').replace(/\/$/, '')
const LINK_SECRET = Deno.env.get('RAG_LINK_SECRET') ?? ''
type Letter = { code: string; name: string; address?: string; website?: string | null; placeId: string | null; cid: string | null; q: string }

/** Firma zum Code aus dem Brief (nur Name, Kartennummer/Place ID, Suchbegriff). null = unbekannt, 'error' = CRM nicht erreichbar. */
async function letterByCode(raw: string): Promise<Letter | null | 'error'> {
  const code = raw.toUpperCase().replace(/^\s*KA\s*[-–—]?\s*/, '').replace(/[^A-Z0-9]/g, '')
  if (!/^[A-Z0-9]{6}$/.test(code) || !LINK_SECRET) return LINK_SECRET ? null : 'error'
  try {
    const res = await fetch(`${CRM_URL}/api/letter-code?code=${code}`, { headers: { 'x-rag-key': LINK_SECRET }, signal: AbortSignal.timeout(8000) })
    if (res.status === 404 || res.status === 400) return null
    if (!res.ok) { console.error('letter-code', res.status); return 'error' }
    return await res.json() as Letter
  } catch (e) { console.error('letter-code', e); return 'error' }
}

/** Place ID für die Firma aus dem Brief: erst über die Kartennummer, sonst Textsuche — nur ein Treffer mit passendem Namen zählt. */
async function placeForLetter(l: Letter, cid: string): Promise<string | null> {
  if (l.placeId) return l.placeId
  const query = l.q || l.name
  if (!query) return null
  if (/^\d{5,25}$/.test(cid)) {
    const byCid = await placeIdByCid(placesKey(), cid, query).catch(() => null)
    if (byCid) return byCid
  }
  // Name + Adresse aus dem Brief: der Treffer mit derselben PLZ und passendem Namen.
  const plz = /\b(\d{5})\b/.exec(l.address ?? '')?.[1]
  const hits = await searchPlaces(placesKey(), [l.name, l.address].filter(Boolean).join(' ') || query).catch(() => [])
  return hits.find(h => sameCompany(l.name || query, h) && (!plz || h.secondary.includes(plz)))?.id
    ?? hits.find(h => sameCompany(l.name || query, h))?.id ?? null
}

Deno.serve(handler(20, async (req, body) => {
  let cid = String(body.cid ?? '').trim().replace(/^0+/, '')
  let letter: Letter | null = null
  if (typeof body.code === 'string' && body.code.trim()) {
    const l = await letterByCode(body.code)
    if (l === 'error') return json(req, { error: 'crm' }, 502)
    if (!l) return json(req, { found: false, unknown: true })
    letter = l
    cid = (l.cid ?? '').replace(/^0+/, '')
  } else if (!/^\d{5,25}$/.test(cid)) return json(req, { error: 'cid' }, 400)
  const fromLetter = letter ? { code: letter.code, name: letter.name, q: letter.q, placeId: letter.placeId } : {}

  const { list, where, errors } = await sheetRows(db, Deno.env.get('GOOGLE_SERVICE_ACCOUNT_JSON'))
  // Brief: die Zeile über alle Schlüssel suchen (Kartennummer, Place ID, Website, Name + PLZ) — wie die CRM sie im Brief hatte.
  const keys = letter
    ? keysOfPlace({ id: letter.placeId, name: letter.name, address: letter.address, website: letter.website, mapsUrl: /^\d{5,25}$/.test(cid) ? `https://maps.google.com/?cid=${cid}` : '' })
    : [`cid:${cid}`]
  const { best } = bestMatch(keys, list)
  if (!best?.analysed) {
    // Brief ohne fertige Analyse: Firma trotzdem über die Kartennummer laden, damit der Empfänger sich direkt anmelden kann.
    if (letter) return json(req, { found: false, retry: errors.length > 0, ...fromLetter, placeId: await placeForLetter(letter, cid) })
    return json(req, { found: false, retry: errors.length > 0, ...fromLetter })
  }

  const { tab } = where.get(best.ref)!
  const v = (k: Parameters<typeof column>[1]) => { const c = column(tab.headers, k); return c ? (best.row[c] ?? '').trim() : '' }
  const name = v('name')
  const address = v('address')
  const cityCol = tab.headers.find(h => /^(?:location|stadt|ort|city|город)$/i.test(h.trim()))
  const city = (cityCol ? best.row[cityCol]?.trim() : '') || /\b\d{5}\s+([^,]+)/.exec(address)?.[1]?.trim() || ''
  // Google Place ID für die Firmenkarte; fehlt sie, sucht die Seite die Firma ganz normal.
  // Kartennummer aus der Zeile hat Vorrang (der Brief hatte sie evtl. nicht).
  const rowCid = cidFrom(v('maps')) || cid
  let placeId = /^\d{5,25}$/.test(rowCid) ? await placeIdByCid(placesKey(), rowCid, [name, address || city].filter(Boolean).join(' ')).catch(e => { console.error('placeIdByCid', e); return null }) : null
  if (!placeId && letter) placeId = await placeForLetter(letter, cid)
  return json(req, { found: true, name: name || letter?.name || '', city, date: best.date, placeId: placeId ?? null, cid: rowCid, ...(letter ? { code: letter.code, q: letter.q } : {}) })
}, { human: true }))
