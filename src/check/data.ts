// ─────────────────────────────────────────────────────────────────────────────
// SICHTBARKEITS-CHECK — Datenschicht (Stand 25.09.2026: Demo-Modus)
//
// Alles, was später echte Dienste braucht, läuft über diese Datei:
//   • Unternehmenssuche  → Google Places API (New): Text Search + Place Details,
//                          über Supabase Edge Functions (supabase/functions/places-*),
//                          damit der API-Schlüssel nie im Browser landet.
//   • Quellen finden     → Edge Function discover-sources lädt die Website und sucht Social-Links.
//   • Analyse            → Edge Function audit-collect (nach «Analyse starten»): Google-Profil,
//                          Wettbewerber, Website-Prüfung → checks.audit + checks.report_draft.
//   • Anmeldung          → Supabase Auth: E-Mail + Passwort (ohne E-Mail-Bestätigung),
//                          «Passwort vergessen» per Link → /passwort-neu.
//   • Speichern          → Supabase-Tabellen checks + messages (Schema: supabase/schema.sql).
//
// Solange VITE_PLACES_PROXY nicht gesetzt ist, liefert die Unternehmenssuche
// Beispieldaten (DEMO). Wert: https://<projekt>.supabase.co/functions/v1 (siehe .env.example). Konto, Check und Nachrichten laufen bereits über Supabase.
// ─────────────────────────────────────────────────────────────────────────────

import { humanFetch, turnstileToken } from './turnstile'
import type { User } from '@supabase/supabase-js'
import { getLang } from '../i18n'
// Supabase erst bei Bedarf laden — die Startseite (Suchfeld) bleibt so klein.
export const getSupabase = () => import('./supabase').then(m => m.supabase)

export type Suggestion = { id: string; main: string; secondary: string }

export type Place = {
  id: string
  name: string
  address: string
  city: string
  category: string
  rating: number | null
  reviews: number
  website: string | null
  phone: string | null
  mapsUrl: string
  country?: string
  lat?: number
  lng?: number
  /** true = kein Google-Profil gefunden, Angaben hat der Kunde selbst gemacht */
  manual?: boolean
}

// 'other' = weiteres Profil, das der Kunde in Schritt 2 selbst ergänzt (nicht Teil der automatischen Suche).
export type SourceKey = 'website' | 'instagram' | 'facebook' | 'linkedin' | 'tiktok' | 'other'
export type Source = { key: SourceKey; value: string; found: boolean }

export type Contact = { name: string; email: string; phone: string; role?: string; okEmail: boolean; okPhone: boolean }
export type CheckStatus = 'submitted' | 'in_review' | 'ready'


const PROXY = (import.meta.env.VITE_PLACES_PROXY as string | undefined)?.replace(/\/$/, '')

/** true, solange keine echte Google-Anbindung konfiguriert ist. */
export const DEMO = !PROXY

export const SOURCE_LABELS: Record<SourceKey, string> = {
  website: 'Website', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', tiktok: 'TikTok', other: 'Weiteres Profil',
}
export const SOURCE_ORDER: SourceKey[] = ['website', 'instagram', 'facebook', 'linkedin', 'tiktok']
/** Immer sichtbar: das, was die Analyse prüft (Website, Instagram, Facebook). LinkedIn, TikTok und weitere Profile
 *  erscheinen nur, wenn etwas gefunden/eingetragen ist oder der Kunde «+ Weiteres Profil» wählt. */
export const SOURCE_MAIN: SourceKey[] = ['website', 'instagram', 'facebook']
export const sourceShown = (s: Source, more: boolean) => more || SOURCE_MAIN.includes(s.key) || !!s.value.trim()

// ── Beispieldaten (erfundene Betriebe in Deutschland) ─────────────────────────────────
const DEMO_PLACES: Place[] = [
  { id: 'demo-1', name: 'Schneider Dachtechnik GmbH', address: 'Eppendorfer Weg 48, 20259 Hamburg', city: 'Hamburg', category: 'Dachdecker', rating: 4.7, reviews: 38, website: 'schneider-dachtechnik.de', phone: '040 1234500', mapsUrl: '' },
  { id: 'demo-2', name: 'Elektro Becker', address: 'Leopoldstraße 120, 80802 München', city: 'München', category: 'Elektriker', rating: 4.9, reviews: 112, website: 'elektro-becker-muenchen.de', phone: '089 2233440', mapsUrl: '' },
  { id: 'demo-3', name: 'Friseursalon Haarwerk', address: 'Königsbrücker Straße 22, 01099 Dresden', city: 'Dresden', category: 'Friseur', rating: 4.6, reviews: 214, website: 'haarwerk-dresden.de', phone: '0351 9988770', mapsUrl: '' },
  { id: 'demo-4', name: 'Malerbetrieb Klein & Sohn', address: 'Böblinger Straße 70, 70199 Stuttgart', city: 'Stuttgart', category: 'Malerbetrieb', rating: 4.4, reviews: 27, website: null, phone: '0711 4455660', mapsUrl: '' },
  { id: 'demo-5', name: 'Physiotherapie am Ring', address: 'Hohenzollernring 5, 50672 Köln', city: 'Köln', category: 'Physiotherapeut', rating: 4.8, reviews: 96, website: 'physio-am-ring.de', phone: '0221 5566770', mapsUrl: '' },
  { id: 'demo-6', name: 'Autowerkstatt Weber', address: 'Fürther Straße 200, 90429 Nürnberg', city: 'Nürnberg', category: 'Autowerkstatt', rating: 4.3, reviews: 151, website: 'kfz-weber-nuernberg.de', phone: '0911 667788', mapsUrl: '' },
  { id: 'demo-7', name: 'Sanitär Hoffmann', address: 'Lister Meile 30, 30161 Hannover', city: 'Hannover', category: 'Sanitärinstallateur', rating: 4.5, reviews: 64, website: 'sanitaer-hoffmann.de', phone: '0511 7788990', mapsUrl: '' },
  { id: 'demo-8', name: 'Gartenbau Grünwerk', address: 'Wilhelmshöher Allee 15, 34117 Kassel', city: 'Kassel', category: 'Garten- und Landschaftsbau', rating: 4.9, reviews: 41, website: 'gartenbau-gruenwerk.de', phone: '0561 123450', mapsUrl: '' },
]

const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const norm = (s: string) => s.toLocaleLowerCase('de-DE').replace(/\s+/g, ' ').trim()

/** Ergebnis ohne Treffer in den Beispieldaten: aus der Eingabe gebautes Unternehmen. */
function syntheticPlace(query: string): Place {
  const name = query.trim().replace(/\s+/g, ' ')
  return { id: 'demo-q:' + encodeURIComponent(name), name, address: 'Berlin, Deutschland', city: 'Berlin', category: 'Unternehmen', rating: null, reviews: 0, website: null, phone: null, mapsUrl: '' }
}

function toSuggestion(p: Place): Suggestion {
  return { id: p.id, main: p.name, secondary: `${p.category} · ${p.address}` }
}

/** Unternehmen ohne Google-Profil (nicht in der Trefferliste): Angaben des Kunden. */
export function manualPlace(input: { name: string; category: string; city: string; website: string }): Place {
  const website = input.website.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '') || null
  return {
    id: 'manual:' + newSessionToken(), name: input.name.trim(), address: input.city.trim(), city: input.city.trim(),
    category: input.category.trim() || 'Unternehmen', rating: null, reviews: 0, website, phone: null, mapsUrl: '', manual: true,
  }
}

/** Eine Such-Sitzung (Tippen → Auswahl). Google rechnet Vorschläge + Details pro Sitzung ab. */
export function newSessionToken(): string {
  try { return crypto.randomUUID() } catch { return Math.random().toString(36).slice(2) + Date.now().toString(36) }
}

/** Trefferliste nach Klick auf «Finden» (Places Text Search, nur Deutschland). */
export async function searchCompanies(query: string, _sessionToken?: string): Promise<Suggestion[]> {
  const q = query.trim()
  if (q.length < 2) return []
  if (PROXY) {
    const res = await humanFetch(`${PROXY}/places-search`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: q }),
    })
    if (!res.ok) throw new Error('search failed')
    return (await res.json()) as Suggestion[]
  }
  await wait(220)
  const nq = norm(q)
  const hits = DEMO_PLACES.filter(p => norm(`${p.name} ${p.category} ${p.address}`).includes(nq))
  return (hits.length ? hits : [syntheticPlace(q)]).slice(0, 5).map(toSuggestion)
}

/** Details zum gewählten Unternehmen (Places Details). */
export async function getCompany(id: string, _sessionToken?: string): Promise<Place | null> {
  if (PROXY && !id.startsWith('demo')) {
    const res = await humanFetch(`${PROXY}/places-details`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ placeId: id }),
    })
    if (!res.ok) return null
    return (await res.json()) as Place
  }
  await wait(350)
  if (id.startsWith('demo-q:')) return syntheticPlace(decodeURIComponent(id.slice(7)))
  return DEMO_PLACES.find(p => p.id === id) ?? null
}

/** Website + Social-Profile (Edge Function liest die Website und sucht Links). */
/** QR-Code aus dem Brief der Lead-CRM (/check?cid=…): Firma in den Lead-Tabellen. Nur Name, Ort, Datum der Analyse, Place ID. */
export type LeadPreview = { found: boolean; name?: string; city?: string; date?: string | null; placeId?: string | null; cid?: string; code?: string; q?: string; unknown?: boolean }
export async function leadPreview(cid: string): Promise<LeadPreview | null> {
  if (!PROXY) return null
  try {
    const res = await humanFetch(`${PROXY}/lead-preview`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cid }) })
    return res.ok ? ((await res.json()) as LeadPreview) : null
  } catch { return null }
}
/** Code aus dem Brief (KA-XXXXXX) → Firma. null = Dienst nicht erreichbar; { unknown: true } = Code gibt es nicht. */
export async function letterPreview(code: string): Promise<LeadPreview | null> {
  if (!PROXY) return null
  try {
    const res = await humanFetch(`${PROXY}/lead-preview`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) })
    return res.ok ? ((await res.json()) as LeadPreview) : null
  } catch { return null }
}
/** «ka-ab12 cd» → «AB12CD» (gültig: 6 Zeichen ohne I, O, 0, 1). */
export function normalizeLetterCode(v: string): string {
  return v.toUpperCase().replace(/^\s*KA\s*[-–—]?\s*/, '').replace(/[^A-Z0-9]/g, '').slice(0, 6)
}

export async function discoverSources(place: Place): Promise<Source[]> {
  if (PROXY) {
    const res = await humanFetch(`${PROXY}/discover-sources`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ website: place.website }),
    })
    if (res.ok) return (await res.json()) as Source[]
  }
  await wait(900)
  const handle = place.website ? place.website.replace(/^https?:\/\//, '').replace(/^www\./, '').split('.')[0].replace(/-/g, '') : ''
  return SOURCE_ORDER.map(key => {
    if (key === 'website') return { key, value: place.website ?? '', found: !!place.website }
    if (handle && key === 'instagram') return { key, value: '@' + handle, found: true }
    if (handle && key === 'facebook') return { key, value: 'facebook.com/' + handle, found: true }
    return { key, value: '', found: false }
  })
}

// ── Konto (Supabase Auth: E-Mail + Passwort) ─────────────────────────────────
export type AuthError = 'exists' | 'invalid' | 'weak' | 'rate' | 'network' | 'other'

function mapAuthError(e: { code?: string; message?: string; status?: number } | null): AuthError {
  const code = e?.code ?? ''
  const msg = (e?.message ?? '').toLowerCase()
  if (code === 'user_already_exists' || code === 'email_exists' || msg.includes('already registered')) return 'exists'
  if (code === 'invalid_credentials' || msg.includes('invalid login')) return 'invalid'
  if (code === 'weak_password' || msg.includes('password should')) return 'weak'
  if (code.includes('rate_limit') || e?.status === 429) return 'rate'
  if (msg.includes('fetch')) return 'network'
  return 'other'
}

export function authErrorText(e: AuthError): string {
  switch (e) {
    case 'exists': return 'Für diese E-Mail gibt es schon ein Konto. Bitte melden Sie sich an.'
    case 'invalid': return 'E-Mail oder Passwort ist nicht korrekt.'
    case 'weak': return 'Das Passwort ist zu schwach. Bitte mindestens 8 Zeichen verwenden.'
    case 'rate': return 'Zu viele Versuche. Bitte warten Sie einen Moment.'
    case 'network': return 'Keine Verbindung. Bitte prüfen Sie Ihre Internetverbindung.'
    default: return 'Etwas ist schiefgelaufen. Bitte versuchen Sie es noch einmal.'
  }
}

/** Eigene Zeilen ausdrücklich filtern: Für Team-Konten erlaubt RLS alle Zeilen — der Kundenbereich zeigt trotzdem nur die eigenen. */
async function myUid(): Promise<string> {
  const { data } = await (await getSupabase()).auth.getSession()
  return data.session?.user.id ?? '00000000-0000-0000-0000-000000000000'
}

export async function currentUser(): Promise<User | null> {
  const { data } = await (await getSupabase()).auth.getSession()
  return data.session?.user ?? null
}

/** Neues Konto (ohne E-Mail-Bestätigung). Existiert die E-Mail schon → error 'exists'. */
export async function signUp(email: string, password: string, name: string, phone: string, marketingOptIn = false): Promise<{ user: User | null; error?: AuthError }> {
  const { data, error } = await (await getSupabase()).auth.signUp({
    email: email.trim(), password, options: {
      // Werbe-Einwilligung mit Zeitpunkt und Wortlaut speichern (Nachweispflicht Art. 7 Abs. 1 DSGVO).
      data: { name: name.trim(), phone: phone.trim(), privacy_accepted_at: new Date().toISOString(), ...(marketingOptIn ? { marketing_opt_in_at: new Date().toISOString(), marketing_opt_in_text: 'Tipps zur lokalen Sichtbarkeit per E-Mail und Telefon' } : {}) },
      captchaToken: await captcha(),
    },
  })
  if (error) return { user: null, error: mapAuthError(error) }
  // Je nach Supabase-Einstellung kommt bei vorhandener Adresse kein Fehler, aber auch keine Sitzung.
  if (!data.session) return { user: null, error: 'exists' }
  return { user: data.user }
}

export async function signIn(email: string, password: string): Promise<{ user: User | null; error?: AuthError }> {
  const { data, error } = await (await getSupabase()).auth.signInWithPassword({ email: email.trim(), password, options: { captchaToken: await captcha() } })
  return error ? { user: null, error: mapAuthError(error) } : { user: data.user }
}

/** Anmeldung mit Google (Supabase-OAuth). Nach Google kommt der Besucher auf next innerhalb der Website zurück. */
export async function signInWithGoogle(next: string): Promise<AuthError | null> {
  const { error } = await (await getSupabase()).auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}${next}`, queryParams: { prompt: 'select_account' } },
  })
  return error ? mapAuthError(error) : null
}

export async function sendPasswordReset(email: string): Promise<AuthError | null> {
  const { error } = await (await getSupabase()).auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/passwort-neu`, captchaToken: await captcha() })
  return error ? mapAuthError(error) : null
}

export async function setNewPassword(password: string): Promise<AuthError | null> {
  const { error } = await (await getSupabase()).auth.updateUser({ password })
  return error ? mapAuthError(error) : null
}

export async function signOut() {
  await (await getSupabase()).auth.signOut()
}

// ── Check + Nachrichten (Supabase-Tabellen) ──────────────────────────────────
export type ReportChannel = { score: number | null; summary: string; points: ['ok' | 'warn' | 'bad', string][] }
export type Report = {
  channels?: Partial<Record<'ai' | 'maps' | 'search' | 'social', ReportChannel>>
  recommendations?: [string, string, string][]
  /** Vom Ansprechpartner gewählter Einstiegs-Baustein (Admin → Bericht veröffentlichen). */
  recommended?: { id: string; name: string; description?: string; price: number; unit: 'einmalig' | 'pro Monat'; why?: string }
  // v2 (Admin-Checkliste): Wettbewerber, Positionen, KI-Antworten, Datum
  version?: number
  /** Google Maps: aus der Autoprüfung (Places) oder aus «Mitbewerber Maps» der Analyse (dann mit Platz je Betrieb). */
  competitors?: { query: string; rank: number | null; beyond?: number; noProfile?: boolean; you: Competitor; list: Competitor[] }
  ranks?: { query: string; rank: number | null; total: number }[]
  /** Analyse: Plätze in Google Maps und in der Google-Suche — dieselben Werte wie in der Note. */
  positions?: { query: string; maps: Position | null; search: Position | null }
  ai?: { asked: number; mentioned: number; named: string; answers?: { question: string; named: boolean; rank: number | null }[] }
  directories?: { name: string; status: 'ok' | 'diff' | 'missing'; note?: string }[]
  /** Bericht v2 wie im Brief: Überschrift, alle Prüfpunkte, Plan (supabase/functions/_shared/report-v2.js). */
  v2?: ReportV2Data
  collected_at?: string
  /** Teilbericht der Autoprüfung: die vollständige Analyse folgt (docs/lead-flow.md, Ablauf 2). */
  partial?: boolean
  /** Das Team hat eine neue Analyse angefordert; bis dahin bleibt dieser Bericht sichtbar. */
  reanalysis?: boolean
  /** 'analysis' = aus fertiger Analyse (Lead-Tabelle / Grok); collected_at ist dann das Datum der Analyse. */
  source?: string
  published_at?: string
}
export type ReportV2Row = { id: string; label: string; mark: 'ok' | 'partial' | 'bad' | 'info' | 'skip' | 'open'; text: string; why: string | null }
export type ReportV2Data = {
  query: string; headline: string; lead: string; noProfile: boolean; noSite: boolean
  aiNames: { question: string; names: string[] }[]; searchTop: string[]
  checklist: Record<'maps' | 'website' | 'social' | 'ai', ReportV2Row[]>
  plan: { id: string; what: string; now: string; effect: string }[]
}
/** website fehlt, wenn unbekannt (Analyse) — dann keine Spalte «Website». */
export type Competitor = { name: string; rating: number | null; reviews: number; website?: boolean; rank?: number | null }
/** none: kein Google-Profil / keine Website — dann gibt es keinen Platz. missing: nicht prüfbar. */
export type Position = { rank: number | null; beyond?: number; missing?: boolean; none?: 'profile' | 'website' }

export type CheckRow = {
  id: string
  email: string | null
  place: Place
  region: string | null
  sources: Source[]
  sources_confirmed: boolean
  contact: Contact
  status: CheckStatus
  report: Report | null
  /** Ansprechpartner im Team; null = noch niemand hat die Anfrage übernommen. */
  assignee_id: string | null
  created_at: string
  /** Stand der Anfrage im Team; 'lost' = abgeschlossen ohne Auftrag */
  stage?: string
  /** Auf /preise gewählte Leistungen */
  wish?: OrderItem[] | null
  /** Start bei null (Quiz: «Noch nichts davon») — keine Analyse, Termin sofort */
  scratch?: boolean
}
export type MessageRow = { id: string; author: 'client' | 'rag'; body: string; created_at: string }

// ── Quiz-Lead mit dem Konto verbinden ────────────────────────────────────────
// Das Quiz merkt sich die Lead-ID im Tab; nach Registrierung/Anmeldung (Check oder Anfrage)
// wird der Lead dem Konto zugeordnet — im Admin erscheint dann ein Kunde statt zwei.
const LEAD_KEY = 'rag-lead'
export function rememberLead(id: string) { try { sessionStorage.setItem(LEAD_KEY, id) } catch { /* privat */ } }
export async function claimRememberedLead() {
  let id: string | null = null
  try { id = sessionStorage.getItem(LEAD_KEY) } catch { /* */ }
  if (!id) return
  const { error } = await (await getSupabase()).rpc('claim_lead', { p_lead: id })
  if (!error) { try { sessionStorage.removeItem(LEAD_KEY) } catch { /* */ } }
}

export async function createCheck(input: { place: Place; region: string; sources: Source[]; contact: Contact; sourcePage: string | null
  /** Quellen hat der Kunde schon in /check gesehen (Anmeldung = Bestätigung) → Analyse kann sofort starten */
  confirmed?: boolean
  /** Firma im Kundenbereich selbst eingetragen: Quellen gelten als bestätigt */
  manual?: { profileHint: 'yes' | 'no' | 'unknown'; scratch: boolean } }): Promise<string | null> {
  const { data, error } = await (await getSupabase()).from('checks').insert({
    place_id: input.place.id, place: input.place, region: input.region, sources: input.sources,
    contact: input.contact, source_page: input.sourcePage,
    ...(input.confirmed ? { sources_confirmed: true } : {}),
    ...(input.manual ? { sources_confirmed: true, profile_hint: input.manual.profileHint, scratch: input.manual.scratch } : {}),
  }).select('id').single()
  if (error) { console.error(error); return null }
  await claimRememberedLead().catch(() => undefined)
  return data.id as string
}

const CHECK_BASE = 'id, email, place, region, sources, sources_confirmed, contact, status, report, assignee_id, created_at'
// Neue Spalten aus supabase/flow.sql; solange das SQL nicht ausgeführt ist, ohne sie laden.
let CHECK_COLS = CHECK_BASE + ', stage, wish, scratch'
async function selectChecks<T>(run: (cols: string) => PromiseLike<{ data: T; error: { message: string } | null }>): Promise<{ data: T; error: { message: string } | null }> {
  const r = await run(CHECK_COLS)
  if (r.error && CHECK_COLS !== CHECK_BASE && /column/i.test(r.error.message)) { CHECK_COLS = CHECK_BASE; return run(CHECK_COLS) }
  return r
}

export async function loadLatestCheck(): Promise<CheckRow | null> {
  const s = await getSupabase(), uid = await myUid()
  const { data, error } = await selectChecks(cols => s.from('checks').select(cols).eq('user_id', uid).order('created_at', { ascending: false }).limit(1).maybeSingle())
  if (error) { console.error(error); return null }
  return data as unknown as CheckRow | null
}

/** Alle Checks des Kontos (neueste zuerst) — ein Konto kann mehrere Firmen prüfen lassen. */
export async function loadMyChecks(): Promise<CheckRow[]> {
  const s = await getSupabase(), uid = await myUid()
  const { data, error } = await selectChecks(cols => s.from('checks').select(cols).eq('user_id', uid).order('created_at', { ascending: false }))
  if (error) { console.error(error); return [] }
  return (data ?? []) as unknown as CheckRow[]
}

const normName = (s: string | undefined) => (s ?? '').toLowerCase().replace(/[^a-z0-9äöüß]+/g, ' ').trim()
/** Gibt es diese Firma im Konto schon? Google-Profil: gleiche place_id; ohne Profil: gleicher Name + Ort. */
// ── Anmeldung mit Google aus /check oder /bericht ─────────────────────────────
// Google leitet direkt in den Kundenbereich zurück (kein Zwischenbildschirm). Die gewählte Firma liegt bis dahin
// im Browser (sessionStorage, derselbe Tab); der Kundenbereich legt den Check an, bevor er lädt.
const PENDING_KEY = 'rag.pendingCheck'
export type PendingCheck = { place: Place; sources: Source[] | null; sourcePage: string | null; contact?: Contact; at: number }
export function savePendingCheck(p: Omit<PendingCheck, 'at'>) {
  try { sessionStorage.setItem(PENDING_KEY, JSON.stringify({ ...p, at: Date.now() })) } catch { /* gesperrt: dann wie früher über die Seite */ }
}
export function takePendingCheck(): PendingCheck | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY); sessionStorage.removeItem(PENDING_KEY)
    const p = raw ? (JSON.parse(raw) as PendingCheck) : null
    return p?.place && Date.now() - p.at < 30 * 60_000 ? p : null
  } catch { return null }
}
// Paket-Anfrage (/anfrage) mit Google: Pakete merken, der Kundenbereich legt die Anfrage nach der Rückkehr an.
const PENDING_ORDER_KEY = 'rag.pendingOrder'
export function savePendingOrder(items: OrderItem[], sourcePage: string | null) {
  try { sessionStorage.setItem(PENDING_ORDER_KEY, JSON.stringify({ items, sourcePage, at: Date.now() })) } catch { /* gesperrt */ }
}
export async function finishPendingOrder(): Promise<string | null> {
  let p: { items: OrderItem[]; sourcePage: string | null; at: number } | null = null
  try { p = JSON.parse(sessionStorage.getItem(PENDING_ORDER_KEY) ?? 'null'); sessionStorage.removeItem(PENDING_ORDER_KEY) } catch { /* */ }
  if (!p?.items?.length || Date.now() - p.at > 30 * 60_000) return null
  return createOrder(p.items, p.sourcePage)
}

/** Check zur gemerkten Firma anlegen (oder den vorhandenen nehmen). existed = Firma war im Konto schon da. */
export async function finishPendingCheck(p: PendingCheck, u: User): Promise<{ id: string; existed: boolean } | null> {
  const existing = await findMyCheck(p.place).catch(() => null)
  if (existing) return { id: existing, existed: true }
  const meta = u.user_metadata ?? {}
  const contact: Contact = p.contact ?? { name: String(meta.name ?? meta.full_name ?? ''), phone: String(meta.phone ?? ''), email: u.email ?? '', okEmail: true, okPhone: false }
  const empty: Source[] = SOURCE_ORDER.map(key => ({ key, value: '', found: false }))
  const id = await createCheck({ place: p.place, region: `${p.place.city} + 30 km`, sources: p.sources?.length ? p.sources : empty, contact, confirmed: true, sourcePage: p.sourcePage })
  return id ? { id, existed: false } : null
}

export async function findMyCheck(place: Place): Promise<string | null> {
  const list = await loadMyChecks()
  const hit = list.find(c => c.place?.id === place.id
    || (!!place.manual && !!c.place?.manual && normName(c.place.name) === normName(place.name) && normName(c.place.city) === normName(place.city)))
  return hit?.id ?? null
}

/**
 * Startet die automatische Datensammlung (Edge Function audit-collect) für einen bestätigten Check.
 * Läuft im Hintergrund; der Server ignoriert Wiederholungen innerhalb von 30 Minuten.
 */
export async function runAudit(checkId: string): Promise<void> {
  if (!PROXY) return
  const { data } = await (await getSupabase()).auth.getSession()
  const token = data.session?.access_token
  if (!token) return
  await fetch(`${PROXY}/audit-collect`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ checkId }), keepalive: true,
  }).catch(() => undefined)
}

/** Älteren Bericht (vor Bericht v2) neu aufbauen lassen; die neue Fassung kommt über watchMyData. */
export async function upgradeReport(checkId: string): Promise<void> {
  if (!PROXY) return
  const { data } = await (await getSupabase()).auth.getSession()
  const token = data.session?.access_token
  if (!token) return
  await fetch(`${PROXY}/analysis-lookup`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ checkId, upgrade: true }),
  }).catch(() => undefined)
}

/**
 * Wie runAudit, wartet aber auf das Ergebnis (höchstens 45 s). Mit fertiger Analyse aus der Lead-Tabelle
 * veröffentlicht der Server dabei den Bericht («analysis»), ohne Google-Abfragen. Fehler/Zeitüberschreitung → null.
 */
export async function runAuditNow(checkId: string): Promise<string | null> {
  if (!PROXY) return null
  const { data } = await (await getSupabase()).auth.getSession()
  const token = data.session?.access_token
  if (!token) return null
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 45_000)
  try {
    const res = await fetch(`${PROXY}/audit-collect`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ checkId }), signal: ctrl.signal,
    })
    const j = await res.json().catch(() => ({})) as { status?: string }
    return j.status ?? null
  } catch { return null } finally { clearTimeout(t) }
}

/** Analyse gerade gestartet (Seitenwechsel danach) — der Kundenbereich startet sie dann nicht ein zweites Mal. */
const AUDIT_KEY = 'rag-audit-started'
export function markAuditStarted(id: string) { try { sessionStorage.setItem(AUDIT_KEY, JSON.stringify({ id, at: Date.now() })) } catch { /* privat */ } }
export function auditRecentlyStarted(id: string): boolean {
  try { const v = JSON.parse(sessionStorage.getItem(AUDIT_KEY) ?? 'null'); return v?.id === id && Date.now() - v.at < 10 * 60_000 } catch { return false }
}

/** Kunde bestätigt Website + Profile im Kundenbereich → Analyse kann starten. */
export async function confirmSources(checkId: string, sources: Source[]): Promise<boolean> {
  const { error } = await (await getSupabase()).from('checks').update({ sources, sources_confirmed: true }).eq('id', checkId)
  return !error
}

export async function updateSources(checkId: string, sources: Source[]): Promise<boolean> {
  const { error } = await (await getSupabase()).from('checks').update({ sources }).eq('id', checkId)
  return !error
}

// Ein Nachrichtenverlauf pro Kunde (egal ob Check oder Paket-Anfrage).
export async function loadMessages(): Promise<MessageRow[]> {
  const { data } = await (await getSupabase()).from('messages').select('id, author, body, created_at').eq('user_id', await myUid())
    .order('created_at', { ascending: true })
  return (data ?? []) as MessageRow[]
}

export async function sendMessage(body: string): Promise<MessageRow | null> {
  const { data, error } = await (await getSupabase()).from('messages').insert({ body, author: 'client' })
    .select('id, author, body, created_at').single()
  return error ? null : (data as MessageRow)
}

// ── Paket-Anfragen (Tabelle orders) ──────────────────────────────────────────
export type OrderItem = { id: string; name: string; price: number; unit: 'einmalig' | 'pro Monat' }
export type OrderDetails = {
  company: string
  industry: string
  city: string
  website: string
  goals: string[]
  problem: string
  reach: string
  phone: string
}
export type OrderStatus = 'new' | 'contacted' | 'active' | 'closed'
export type OrderRow = {
  id: string
  items: OrderItem[]
  details: OrderDetails | null
  status: OrderStatus
  assignee_id: string | null
  created_at: string
  /** Paket ist in eine Firma (Check) übergegangen */
  merged_into?: string | null
  stage?: string
}

export async function createOrder(items: OrderItem[], sourcePage: string | null): Promise<string | null> {
  const { data, error } = await (await getSupabase()).from('orders').insert({ items, source_page: sourcePage }).select('id').single()
  if (error) { console.error(error); return null }
  await claimRememberedLead().catch(() => undefined)
  return data.id as string
}

export async function loadLatestOrder(): Promise<OrderRow | null> {
  const { data, error } = await (await getSupabase()).from('orders')
    .select('*').eq('user_id', await myUid())
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (error) { console.error(error); return null }
  return data as OrderRow | null
}

/** Offenes Quiz des Kontos (noch keiner Firma zugeordnet). */
export type QuizLead = { id: string; answers: { have?: string[]; branche?: string; ort?: string; firma?: string; goal?: string } }
export async function loadMyQuiz(): Promise<QuizLead | null> {
  const { data, error } = await (await getSupabase()).rpc('my_quiz')
  if (error || !data) return null
  return data as QuizLead
}
/** Paket-Anfrage und Quiz an die Firma hängen — im Admin eine Anfrage statt mehrerer. */
export async function attachRequests(checkId: string, orderId: string | null): Promise<boolean> {
  const { error } = await (await getSupabase()).rpc('attach_requests', { p_check: checkId, p_order: orderId })
  if (error) console.error(error)
  return !error
}

export async function saveOrderDetails(orderId: string, details: OrderDetails): Promise<boolean> {
  const { error } = await (await getSupabase()).from('orders').update({ details }).eq('id', orderId)
  return !error
}

/** Summe getrennt nach einmalig / monatlich, z. B. «149 € einmalig + 199 € pro Monat». */
export function orderTotal(items: OrderItem[]): string {
  const once = items.filter(i => i.unit === 'einmalig').reduce((a, i) => a + i.price, 0)
  const monthly = items.filter(i => i.unit === 'pro Monat').reduce((a, i) => a + i.price, 0)
  const ru = getLang() === 'ru'
  return [once ? `${once} € ${ru ? 'разово' : 'einmalig'}` : '', monthly ? `${monthly} € ${ru ? 'в месяц' : 'pro Monat'}` : ''].filter(Boolean).join(' + ')
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || 'R'
}

// ── Ansprechpartner & Angebot (Kundenbereich) ────────────────────────────────
export type Manager = { name: string | null; title: string | null; photo_url: string | null; booking_url: string | null }
export type OfferLine = { id: string; name: string; description?: string; price: number; unit: 'einmalig' | 'pro Monat' }
/** parent_id: Zusatzangebot zu einem angenommenen Angebot (supabase/addendum.sql). */
export type ClientOffer = { id: string; request_kind: 'check' | 'order' | 'lead' | null; request_id: string | null; parent_id?: string | null; items: OfferLine[]; note: string | null; status: 'sent' | 'accepted'; sent_at: string | null; updated_at: string }

/** Wer betreut den Kunden (Verantwortlicher im Admin). null = noch niemand zugeteilt. */
export async function loadMyManager(): Promise<Manager | null> {
  const { data, error } = await (await getSupabase()).rpc('my_manager')
  if (error || !Array.isArray(data) || !data.length) return null
  return data[0] as Manager
}
/** Vom Team gesendete Angebote — eins je Unternehmen/Anfrage (Entwürfe sieht der Kunde nicht). */
export async function loadMyOffers(): Promise<ClientOffer[]> {
  const { data, error } = await (await getSupabase()).from('offers').select('*').eq('user_id', await myUid())
    .neq('status', 'draft').order('updated_at', { ascending: false })
  return error ? [] : (data as ClientOffer[])
}
export async function acceptOffer(id: string): Promise<boolean> {
  const { error } = await (await getSupabase()).rpc('accept_offer', { p_id: id })
  return !error
}

// ── Termine & Konto (Kundenbereich) ─────────────────────────────────────────
export type Appointment = { id: string; starts_at: string; duration_min: number; title: string; location: string | null; note: string | null; status: 'planned' | 'done' | 'cancelled' }
export async function loadMyAppointments(): Promise<Appointment[]> {
  const { data, error } = await (await getSupabase()).from('appointments')
    .select('id, starts_at, duration_min, title, location, note, status').eq('user_id', await myUid()).order('starts_at', { ascending: true })
  return error ? [] : (data as Appointment[])
}

export type MyContact = { name: string; phone: string }
/** Name und Telefon aus profiles (Fallback: Angaben aus der Registrierung). */
export async function loadMyContact(u: User): Promise<MyContact> {
  const { data } = await (await getSupabase()).from('profiles').select('name, phone').eq('id', u.id).maybeSingle()
  return {
    name: (data?.name as string | null) ?? (u.user_metadata?.name as string | undefined) ?? '',
    phone: (data?.phone as string | null) ?? (u.user_metadata?.phone as string | undefined) ?? '',
  }
}
export async function saveMyContact(c: MyContact): Promise<boolean> {
  const s = await getSupabase()
  const { error } = await s.rpc('update_my_contact', { p_name: c.name, p_phone: c.phone })
  if (error) return false
  await s.auth.updateUser({ data: { name: c.name.trim(), phone: c.phone.trim() } })
  return true
}
/** Neues Passwort — vorher das aktuelle prüfen. */
export async function changePassword(email: string, current: string, next: string): Promise<'ok' | 'wrong' | 'error'> {
  const s = await getSupabase()
  const check = await s.auth.signInWithPassword({ email, password: current, options: { captchaToken: await captcha() } })
  if (check.error) return 'wrong'
  const { error } = await s.auth.updateUser({ password: next })
  return error ? 'error' : 'ok'
}
/** Konto nur mit Google: Passwort zusätzlich festlegen (dann geht auch die Anmeldung mit E-Mail + Passwort). */
export async function setFirstPassword(next: string): Promise<'ok' | 'error'> {
  const { error } = await (await getSupabase()).auth.updateUser({ password: next })
  return error ? 'error' : 'ok'
}
export async function deleteMyAccount(): Promise<boolean> {
  const s = await getSupabase()
  const { error } = await s.rpc('delete_my_account')
  if (error) return false
  await s.auth.signOut()
  return true
}

/** Firma (Check + Bericht) aus dem Kundenbereich entfernen. Nachrichten bleiben. */
export async function deleteMyCheck(id: string): Promise<boolean> {
  const { error } = await (await getSupabase()).rpc('delete_my_check', { p_id: id })
  return !error
}

// ── Projekt nach angenommenem Angebot (supabase/project.sql) ─────────────────
export type ProjectStatus = 'awaiting_payment' | 'paid' | 'in_progress' | 'result' | 'support' | 'done'
export type ClientProject = {
  id: string; offer_id: string | null; status: ProjectStatus
  invoice_number: string | null; invoice_amount: number | null; invoice_due: string | null; invoice_url: string | null; invoice_sent_at: string | null
  note: string | null; paid_at: string | null; started_at: string | null; result_at: string | null
  /** «Was wir tun»: Arbeitsplan und Neuigkeiten vom Ansprechpartner */
  plan?: string | null; updates?: { at: string; text: string }[]
}
/** Projekte des Kunden — eins je angenommenem Angebot (also je Unternehmen/Anfrage). */
export async function loadMyProjects(): Promise<ClientProject[]> {
  const { data, error } = await (await getSupabase()).from('projects')
    .select('*')
    .eq('user_id', await myUid())
  return error ? [] : (data as ClientProject[])
}
/**
 * Kundenbereich aktuell halten: Änderungen des Teams (Arbeitsplan, Neuigkeiten, Rechnung, Angebot, Bericht, Nachrichten)
 * erscheinen ohne Neuladen. Supabase Realtime mit denselben Rechten wie normale Abfragen (RLS);
 * zusätzlich beim Zurückkehren auf den Tab und alle 60 s, falls Realtime nicht verbunden ist.
 */
export async function watchMyData(onChange: () => void): Promise<() => void> {
  const s = await getSupabase(), uid = await myUid()
  let timer: number | undefined, live = false
  const ping = () => { window.clearTimeout(timer); timer = window.setTimeout(onChange, 400) }
  let ch = s.channel(`kabinett-${uid}`)
  for (const table of ['projects', 'offers', 'messages', 'checks', 'check_reports', 'appointments', 'orders']) {
    ch = ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `user_id=eq.${uid}` }, ping)
  }
  ch.subscribe(st => { live = st === 'SUBSCRIBED' })
  const onVisible = () => { if (document.visibilityState === 'visible') ping() }
  document.addEventListener('visibilitychange', onVisible)
  const poll = window.setInterval(() => { if (!live && document.visibilityState === 'visible') ping() }, 60_000)
  return () => {
    window.clearTimeout(timer); window.clearInterval(poll)
    document.removeEventListener('visibilitychange', onVisible)
    void s.removeChannel(ch)
  }
}
export const resultVisible = (p: ClientProject | null) => !!p && ['result', 'support', 'done'].includes(p.status)

/** Veröffentlichte Versionen des Berichts (neueste zuerst) — für Verlauf und Vergleich. */
export type ReportVersion = { id: string; report: Report; created_at: string }
export async function loadReportVersions(checkId: string): Promise<ReportVersion[]> {
  const { data, error } = await (await getSupabase()).from('check_reports').select('id, report, created_at')
    .eq('check_id', checkId).eq('user_id', await myUid()).order('created_at', { ascending: false })
  return error ? [] : (data as ReportVersion[])
}
export function reportTotal(r: Report | null | undefined): number | null {
  const v = Object.values(r?.channels ?? {}).map(c => c?.score).filter((x): x is number => typeof x === 'number')
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null
}

/** Turnstile-Token für Supabase Auth (Registrierung, Login, Passwort vergessen); undefined, wenn aus. */
async function captcha(): Promise<string | undefined> {
  return (await turnstileToken().catch(() => null)) ?? undefined
}
