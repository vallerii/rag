// Datenzugriff für den Admin-Bereich. Rechte regelt die Datenbank (RLS, supabase/admin.sql):
// nur Konten mit Rolle manager/admin sehen fremde Daten.
import { turnstileToken } from '../check/turnstile'
import { getSupabase } from '../check/data'
import type { OfferItem } from './catalog'

// Vertrieb (je Anfrage). Automatisch (supabase/project.sql): Bericht veröffentlicht → «Bericht gesendet»,
// Angebot gesendet → «Angebot gesendet», Kunde nimmt an → «Kunde» + Projekt.
export type Stage = 'new' | 'contacted' | 'report_sent' | 'call_booked' | 'call_done' | 'offer_sent' | 'won' | 'lost'
export const STAGES: [Stage, string][] = [
  ['new', 'Neu'], ['contacted', 'Kontaktiert'], ['report_sent', 'Bericht gesendet'], ['call_booked', 'Gespräch vereinbart'], ['call_done', 'Gespräch geführt'],
  ['offer_sent', 'Angebot gesendet'], ['won', 'Kunde'], ['lost', 'Absage'],
]
export const stageLabel = (s: Stage) => STAGES.find(x => x[0] === s)?.[1] ?? s
export const OPEN: Stage[] = ['new', 'contacted', 'report_sent', 'call_booked', 'call_done', 'offer_sent']

// Projekt (je Kunde, nach angenommenem Angebot): Rechnung → Zahlung → Umsetzung → Ergebnis.
export type ProjectStatus = 'awaiting_payment' | 'paid' | 'in_progress' | 'result' | 'support' | 'done'
export const PROJECT_STEPS: [ProjectStatus, string][] = [
  ['awaiting_payment', 'Rechnung offen'], ['paid', 'Bezahlt'], ['in_progress', 'In Arbeit'], ['result', 'Ergebnis gezeigt'], ['support', 'Betreuung (monatlich)'], ['done', 'Abgeschlossen'],
]
export const projectLabel = (s: ProjectStatus) => PROJECT_STEPS.find(x => x[0] === s)?.[1] ?? s
export type Project = {
  id: string; client_key: string; user_id: string | null; offer_id: string | null; status: ProjectStatus
  invoice_number: string | null; invoice_amount: number | null; invoice_due: string | null; invoice_url: string | null; invoice_sent_at: string | null
  note: string | null; paid_at: string | null; started_at: string | null; result_at: string | null; finished_at: string | null; created_at: string; updated_at: string
  request_kind?: string | null; request_id?: string | null
  /** «Was wir tun» für den Kunden; monatlicher Bericht (supabase/flow.sql) */
  plan?: string | null; updates?: { at: string; text: string }[]; monthly?: boolean; next_report_at?: string | null
}
export type ReportVersionRow = { report: { channels?: Record<string, { score: number | null } | undefined> } | null; created_at: string }
/** Gesamtpunktzahl einer Berichtsversion (Mittel der Kanäle) — wie im Kundenbereich. */
export function versionTotal(v: ReportVersionRow | undefined): number | null {
  const xs = Object.values(v?.report?.channels ?? {}).map(c => c?.score).filter((x): x is number => typeof x === 'number')
  return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null
}
export async function saveProject(id: string, patch: Partial<Project>): Promise<Project | null> {
  const { data, error } = await (await db()).from('projects').update(patch).eq('id', id).select('*').single()
  return error ? null : (data as Project)
}

export type Kind = 'lead' | 'order' | 'check'
export type Profile = { id: string; email: string | null; name: string | null; phone: string | null; role: string; created_at: string; title?: string | null; photo_url?: string | null; booking_url?: string | null }
export type Lead = { id: string; created_at: string; from_page: string | null; answers: Record<string, unknown>; recommendations: string[]; booking_clicked_at: string | null; user_id: string | null; stage: Stage; next_contact_at: string | null; assignee_id: string | null }
export type Order = { id: string; user_id: string; email: string | null; items: OfferItem[]; details: Record<string, unknown> | null; status: string; stage: Stage; next_contact_at: string | null; assignee_id: string | null; source_page: string | null; created_at: string }
export type Check = { analysis_status?: 'lookup' | 'pending' | 'in_progress' | 'done' | 'none'; analysis_source?: 'check' | 'sheet' | 'grok' | 'manual' | null; analysis_at?: string | null; analysis_error?: string | null; wish?: OfferItem[] | null; quiz?: Record<string, unknown> | null; scratch?: boolean; profile_hint?: string | null; id: string; user_id: string; email: string | null; place_id: string | null; place: Record<string, unknown>; sources: { key: string; value: string }[]; sources_confirmed: boolean; contact: Record<string, unknown>; status: string; report: unknown; report_draft: unknown; audit: unknown; audited_at: string | null; stage: Stage; next_contact_at: string | null; assignee_id: string | null; source_page: string | null; created_at: string }
export type Request = { kind: Kind; id: string; clientKey: string; userId: string | null; created_at: string; stage: Stage; next: string | null; assignee: string | null; title: string; sub: string; row: Lead | Order | Check; unanswered?: number; reportDue?: boolean }
export type Message = { id: string; author: 'client' | 'rag'; body: string; created_at: string; read_at?: string | null }
export type Note = { id: string; body: string; author_id: string | null; created_at: string }
export type Activity = { id: string; kind: string; detail: Record<string, unknown>; actor: string | null; created_at: string }
// Angebot gehört zu EINER Anfrage (Unternehmen / Paket-Anfrage / Quiz), nicht zum ganzen Konto.
// Zusatzangebot (supabase/addendum.sql): parent_id = angenommenes Hauptangebot derselben Anfrage.
export type Offer = { id?: string; client_key: string; user_id: string | null; request_kind: Kind; request_id: string; parent_id?: string | null; items: OfferItem[]; note: string | null; status: 'draft' | 'sent' | 'accepted'; sent_at?: string | null; updated_at?: string }
/** Hauptangebot einer Anfrage (ohne parent_id). Funktioniert auch, solange addendum.sql noch nicht ausgeführt ist. */
const mainOffer = (list: Offer[]) => list.find(o => !o.parent_id) ?? null

const db = () => getSupabase()

export async function signInStaff(email: string, password: string): Promise<string | null> {
  const s = await db()
  const { error } = await s.auth.signInWithPassword({ email: email.trim(), password, options: { captchaToken: (await turnstileToken().catch(() => null)) ?? undefined } })
  if (error) return 'E-Mail oder Passwort falsch.'
  if (!(await isStaff())) { await s.auth.signOut(); return 'Dieses Konto hat keinen Zugang.' }
  return null
}

export async function isStaff(): Promise<boolean> {
  const s = await db()
  const { data } = await s.auth.getSession()
  const uid = data.session?.user.id
  if (!uid) return false
  const { data: p } = await s.from('profiles').select('role').eq('id', uid).maybeSingle()
  return p?.role === 'admin' || p?.role === 'manager'
}

export async function signOutStaff() { await (await db()).auth.signOut() }

const place = (c: Check) => c.place as { name?: string; city?: string; category?: string }
const quiz = (l: Lead) => l.answers as { branche?: string; ort?: string; firma?: string }

export async function loadAll(): Promise<{ requests: Request[]; profiles: Profile[] }> {
  const s = await db()
  const checkCols = 'id, user_id, email, place_id, place, sources, sources_confirmed, contact, status, report, report_draft, audited_at, stage, next_contact_at, assignee_id, source_page, created_at, analysis_status, analysis_source, analysis_at, analysis_error'
  const loadChecks = async () => {
    // Spalten aus supabase/flow.sql (Wunschpaket, Quiz, Start bei null) — ohne sie weiter funktionsfähig.
    const r = await s.from('checks').select(checkCols + ', wish, quiz, scratch, profile_hint').order('created_at', { ascending: false }).limit(500)
    return r.error ? s.from('checks').select(checkCols).order('created_at', { ascending: false }).limit(500) : r
  }
  const [L, O, C, P, M, J] = await Promise.all([
    s.from('leads').select('*').order('created_at', { ascending: false }).limit(500),
    s.from('orders').select('*').order('created_at', { ascending: false }).limit(500),
    loadChecks(),
    s.from('profiles').select('*'),
    s.from('messages').select('*').order('created_at', { ascending: false }).limit(3000),
    s.from('projects').select('*'),
  ])
  // Ежемесячный отчёт: проект с включённым напоминанием, срок наступил.
  const due = new Set(((J.data ?? []) as Project[]).filter(p => p.monthly && p.next_report_at && p.next_report_at <= new Date().toISOString().slice(0, 10)).map(p => `${p.request_kind}:${p.request_id}`))
  const profiles = (P.data ?? []) as Profile[]
  // Сообщения клиента после последнего ответа команды — «ждут ответа».
  const unanswered = new Map<string, number>(), answered = new Set<string>()
  // С колонкой read_at: непрочитанные сообщения клиента; без неё (SQL не выполнен) — «ждут ответа».
  const rows = (M.data ?? []) as { user_id: string | null; author: string; read_at?: string | null }[]
  const hasRead = rows.some(m => 'read_at' in m)
  for (const m of rows) {
    if (!m.user_id || m.author === 'rag' && !hasRead) { if (m.user_id) answered.add(m.user_id); continue }
    if (hasRead) { if (m.author !== 'rag' && !m.read_at) unanswered.set(m.user_id, (unanswered.get(m.user_id) ?? 0) + 1); continue }
    if (answered.has(m.user_id)) continue
    unanswered.set(m.user_id, (unanswered.get(m.user_id) ?? 0) + 1)
  }
  const who = (uid: string | null) => profiles.find(p => p.id === uid)
  const requests: Request[] = [
    // Квиз и пакет, перешедшие в карточку компании, отдельной заявкой не показываем.
    ...((L.data ?? []) as (Lead & { merged_into?: string | null })[]).filter(l => !l.merged_into).map(l => ({
      kind: 'lead' as const, id: l.id, clientKey: l.user_id ? `user:${l.user_id}` : `lead:${l.id}`, userId: l.user_id, created_at: l.created_at,
      stage: l.stage, next: l.next_contact_at, assignee: l.assignee_id, row: l,
      title: quiz(l).firma || [quiz(l).branche, quiz(l).ort].filter(Boolean).join(' · ') || 'Quiz',
      sub: [(l as Lead & { email?: string }).email, l.booking_clicked_at ? 'hat «Termin wählen» geklickt' : 'ohne Terminbuchung'].filter(Boolean).join(' · '),
    })),
    ...((O.data ?? []) as (Order & { merged_into?: string | null })[]).filter(o => !o.merged_into).map(o => ({
      kind: 'order' as const, id: o.id, clientKey: `user:${o.user_id}`, userId: o.user_id, created_at: o.created_at,
      stage: o.stage, next: o.next_contact_at, assignee: o.assignee_id, row: o,
      title: String((o.details as { company?: string } | null)?.company || who(o.user_id)?.name || o.email || 'Anfrage'),
      sub: (o.items ?? []).map(i => i.name).join(' + ') + (o.details ? '' : ' · Fragebogen nicht ausgefüllt'),
    })),
    ...((C.data ?? []) as unknown as Check[]).map(c => ({
      kind: 'check' as const, id: c.id, clientKey: `user:${c.user_id}`, userId: c.user_id, created_at: c.created_at,
      stage: c.stage, next: c.next_contact_at, assignee: c.assignee_id, row: c,
      title: place(c).name || 'Check',
      sub: [place(c).category, place(c).city].filter(Boolean).join(' · ') + ' · ' + checkState(c) + (c.wish?.length ? ' · Paket: ' + c.wish.map(i => i.name).join(' + ') : ''),
    })),
  ].map(r => ({ ...r, unanswered: r.userId ? unanswered.get(r.userId) ?? 0 : 0, reportDue: due.has(`${r.kind}:${r.id}`) }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
  return { requests, profiles }
}

export function checkState(c: Check): string {
  if (c.status === 'ready') return 'Bericht veröffentlicht'
  if (c.scratch) return OPEN.includes(c.stage) ? 'Start bei null: Gespräch vereinbaren' : 'Start bei null'
  if (!c.sources_confirmed) return 'Quellen nicht bestätigt: Team kann starten'
  if (c.report_draft) return 'Berichtsentwurf fertig'
  return 'Daten werden gesammelt'
}

const table = (k: Kind) => (k === 'lead' ? 'leads' : k === 'order' ? 'orders' : 'checks')

export async function setStage(k: Kind, id: string, stage: Stage) {
  const { error } = await (await db()).from(table(k)).update({ stage }).eq('id', id)
  return !error
}
export async function setAssignee(k: Kind, id: string, uid: string | null) {
  const { error } = await (await db()).from(table(k)).update({ assignee_id: uid }).eq('id', id)
  return !error
}
/** Nach einem Statuswechsel: wer ist jetzt verantwortlich (Trigger setzt ihn automatisch). */
export async function getAssignee(k: Kind, id: string): Promise<string | null> {
  const { data } = await (await db()).from(table(k)).select('assignee_id').eq('id', id).maybeSingle()
  return (data as { assignee_id: string | null } | null)?.assignee_id ?? null
}
export async function setNextContact(k: Kind, id: string, date: string | null) {
  const { error } = await (await db()).from(table(k)).update({ next_contact_at: date || null }).eq('id', id)
  return !error
}
export type Recommended = { id: string; name: string; description?: string; price: number; unit: 'einmalig' | 'pro Monat'; why?: string }
/** Bericht veröffentlichen — immer mit Empfehlung, womit der Kunde starten soll. Danach kann er einen Termin buchen. */
export async function publishReport(c: Check, recommended: Recommended) {
  const report = { ...((c.report_draft as object | null) ?? {}), recommended }
  // Ohne Ansprechpartner sähe der Kunde den Bericht, könnte aber keinen Termin buchen → wer veröffentlicht, übernimmt.
  const assignee_id = c.assignee_id ?? await myId()
  const { error } = await (await db()).from('checks').update({ report, status: 'ready', assignee_id }).eq('id', c.id)
  return error ? null : report
}
/** Empfehlung im bereits veröffentlichten Bericht ändern. */
export async function setRecommended(c: Check, recommended: Recommended) {
  const report = { ...((c.report as object | null) ?? {}), recommended }
  const { error } = await (await db()).from('checks').update({ report }).eq('id', c.id)
  return error ? null : report
}

/** Daten zur Karte: Verlauf/Notizen/Termine/Nachrichten je Kunde; Angebot, Projekt, Berichte je Anfrage. */
export async function loadClient(clientKey: string, userId: string | null, kind: Kind, requestId: string) {
  const s = await db()
  const [M, N, A, F, T, P, V] = await Promise.all([
    userId ? s.from('messages').select('*').eq('user_id', userId).order('created_at') : Promise.resolve({ data: [] }),
    s.from('notes').select('id, body, author_id, created_at').eq('client_key', clientKey).order('created_at', { ascending: false }),
    s.from('activity').select('id, kind, detail, actor, created_at').eq('client_key', clientKey).order('created_at', { ascending: false }).limit(200),
    s.from('offers').select('*').eq('request_kind', kind).eq('request_id', requestId).order('updated_at', { ascending: true }),
    s.from('appointments').select('*').eq('client_key', clientKey).order('starts_at', { ascending: false }),
    s.from('projects').select('*').eq('request_kind', kind).eq('request_id', requestId).order('created_at', { ascending: true }),
    // Berichte: bei einem Check genau dieses Unternehmen; bei Paket-Anfrage/Quiz die Checks des Kunden (falls vorhanden).
    kind === 'check' ? s.from('check_reports').select('report, created_at').eq('check_id', requestId).order('created_at', { ascending: true })
      : userId ? s.from('check_reports').select('report, created_at').eq('user_id', userId).order('created_at', { ascending: true }) : Promise.resolve({ data: [] }),
  ])
  const offers = (F.data ?? []) as Offer[], projects = (P.data ?? []) as Project[]
  const offer = mainOffer(offers)
  const addenda = offers.filter(o => !!o.parent_id)
  return {
    messages: (M.data ?? []) as Message[], notes: (N.data ?? []) as Note[], activity: (A.data ?? []) as Activity[],
    offer, addenda, appointments: (T.data ?? []) as Appointment[],
    // Projekt des Hauptangebots (Arbeitsplan, Umsetzung, Ergebnis); Zusatzangebote haben nur eine eigene Rechnung.
    project: projects.find(p => p.offer_id === offer?.id) ?? projects.find(p => !addenda.some(a => a.id === p.offer_id)) ?? null,
    addendumProjects: addenda.map(a => ({ offer: a, project: projects.find(p => p.offer_id === a.id) ?? null })).filter((x): x is { offer: Offer; project: Project } => !!x.project),
    versions: (V.data ?? []) as ReportVersionRow[],
  }
}

export async function sendStaffMessage(userId: string, body: string) {
  const { data, error } = await (await db()).from('messages').insert({ user_id: userId, author: 'rag', body }).select('id, author, body, created_at').single()
  return error ? null : (data as Message)
}
export async function addNote(clientKey: string, body: string) {
  const { data, error } = await (await db()).from('notes').insert({ client_key: clientKey, body }).select('id, body, author_id, created_at').single()
  return error ? null : (data as Note)
}
/** Angebot speichern. Ohne id: Hauptangebot der Anfrage aktualisieren bzw. anlegen; mit parent_id: Zusatzangebot anlegen. */
export async function saveOffer(o: Offer) {
  const s = await db()
  const row: Record<string, unknown> = { client_key: o.client_key, user_id: o.user_id, request_kind: o.request_kind, request_id: o.request_id, items: o.items, note: o.note, status: o.status, sent_at: o.status === 'sent' ? new Date().toISOString() : null, updated_at: new Date().toISOString() }
  if (o.parent_id) row.parent_id = o.parent_id
  let id = o.id
  if (!id && !o.parent_id) {
    const { data: list } = await s.from('offers').select('*').eq('request_kind', o.request_kind).eq('request_id', o.request_id)
    id = mainOffer((list ?? []) as Offer[])?.id
  }
  const { data, error } = id
    ? await s.from('offers').update(row).eq('id', id).select('*').single()
    : await s.from('offers').insert(row).select('*').single()
  return error ? null : (data as Offer)
}

// ── Team & Einladungen (ohne E-Mail: Link wird im Admin kopiert und selbst verschickt) ──
export type Invite = { id: string; email: string; role: 'manager' | 'admin'; created_at: string; expires_at: string; used_at: string | null; revoked_at: string | null }

export async function myId(): Promise<string | null> {
  const { data } = await (await db()).auth.getSession()
  return data.session?.user.id ?? null
}
export async function isAdmin(): Promise<boolean> {
  const s = await db(), uid = await myId()
  if (!uid) return false
  const { data } = await s.from('profiles').select('role').eq('id', uid).maybeSingle()
  return data?.role === 'admin'
}
export async function loadTeam(): Promise<{ staff: Profile[]; invites: Invite[] }> {
  const s = await db()
  const [P, I] = await Promise.all([
    s.from('profiles').select('*').in('role', ['manager', 'admin']).order('created_at'),
    s.from('staff_invites').select('id, email, role, created_at, expires_at, used_at, revoked_at').order('created_at', { ascending: false }).limit(50),
  ])
  return { staff: (P.data ?? []) as Profile[], invites: (I.data ?? []) as Invite[] }
}
const ERR: Record<string, string> = {
  not_admin: 'Das kann nur ein Admin.', bad_role: 'Ungültige Rolle.', bad_email: 'Bitte E-Mail prüfen.', self: 'Die eigene Rolle kann nicht geändert werden.',
  invalid: 'Der Link ist ungültig oder wurde widerrufen.', used: 'Dieser Link wurde bereits verwendet.', expired: 'Der Link ist abgelaufen. Bitten Sie um einen neuen.',
  wrong_email: 'Die Einladung gilt für eine andere E-Mail. Melden Sie sich mit dieser Adresse an.', not_signed_in: 'Bitte zuerst anmelden.',
}
const errText = (m?: string) => ERR[Object.keys(ERR).find(k => m?.includes(k)) ?? ''] ?? 'Etwas ist schiefgelaufen. Bitte erneut versuchen.'

export async function createInvite(email: string, role: 'manager' | 'admin'): Promise<{ link?: string; error?: string }> {
  const { data, error } = await (await db()).rpc('create_staff_invite', { p_email: email, p_role: role })
  if (error) return { error: errText(error.message) }
  // Token im #-Teil: wird nicht an Server/Logs übertragen
  return { link: `${window.location.origin}/rag-intern/einladung#t=${data as string}` }
}
export async function revokeInvite(id: string) { return !(await (await db()).rpc('revoke_staff_invite', { p_id: id })).error }
export async function setRole(userId: string, role: 'client' | 'manager' | 'admin') {
  const { error } = await (await db()).rpc('set_staff_role', { p_user: userId, p_role: role })
  return error ? errText(error.message) : null
}
export async function acceptInvite(token: string): Promise<{ role?: string; error?: string }> {
  const { data, error } = await (await db()).rpc('accept_staff_invite', { p_token: token })
  return error ? { error: errText(error.message) } : { role: data as string }
}
export async function currentEmail(): Promise<string | null> {
  const { data } = await (await db()).auth.getSession()
  return data.session?.user.email ?? null
}
export async function signUpStaff(name: string, email: string, password: string): Promise<string | null> {
  const s = await db()
  const { data, error } = await s.auth.signUp({ email: email.trim(), password, options: { data: { name: name.trim() }, captchaToken: (await turnstileToken().catch(() => null)) ?? undefined } })
  if (error) return /already|exists|registered/i.test(error.message) ? 'exists' : /password/i.test(error.message) ? 'Passwort zu einfach: mindestens 8 Zeichen.' : 'Konto konnte nicht angelegt werden.'
  if (!data.session) return 'exists'
  return null
}
export async function signInPlain(email: string, password: string): Promise<string | null> {
  const { error } = await (await db()).auth.signInWithPassword({ email: email.trim(), password, options: { captchaToken: (await turnstileToken().catch(() => null)) ?? undefined } })
  return error ? 'E-Mail oder Passwort falsch.' : null
}

// Eigenes Profil (Name, Position, Foto, Terminlink) — sieht der Kunde in seinem Kundenbereich.
export async function loadMyProfile(): Promise<Profile | null> {
  const s = await db(), uid = await myId()
  if (!uid) return null
  const { data } = await s.from('profiles').select('*').eq('id', uid).maybeSingle()
  return (data as Profile | null) ?? null
}
export async function saveMyProfile(p: { name: string; title: string; photo: string; booking: string }): Promise<string | null> {
  const { error } = await (await db()).rpc('update_my_staff_profile', { p_name: p.name.trim(), p_title: p.title.trim(), p_photo: p.photo.trim(), p_booking: p.booking.trim() })
  return error ? error.message : null
}

// ── Termine mit dem Kunden (sieht er im Kundenbereich unter «Termine») ──────
export type Appointment = { id: string; client_key: string; user_id: string | null; starts_at: string; duration_min: number; title: string; location: string | null; note: string | null; status: 'planned' | 'done' | 'cancelled'; created_by: string | null }
export async function addAppointment(a: { client_key: string; user_id: string | null; starts_at: string; duration_min: number; title: string; location: string; note: string }): Promise<boolean> {
  const { error } = await (await db()).from('appointments').insert({ ...a, location: a.location.trim() || null, note: a.note.trim() || null, title: a.title.trim() || 'Gespräch' })
  return !error
}
export async function setAppointmentStatus(id: string, status: Appointment['status']) {
  return !(await (await db()).from('appointments').update({ status }).eq('id', id)).error
}
export async function deleteAppointment(id: string) {
  return !(await (await db()).from('appointments').delete().eq('id', id)).error
}

// ── Sichtbarkeits-Check v2: Checkliste, Neu-Sammeln, Versionen ──────────────
export type CheckFull = Check & { checklist: Record<string, unknown> | null }
export async function loadCheckFull(id: string): Promise<CheckFull | null> {
  const { data } = await (await db()).from('checks').select('*').eq('id', id).maybeSingle()
  return (data as CheckFull | null) ?? null
}
export async function saveChecklist(id: string, checklist: object): Promise<boolean> {
  return !(await (await db()).from('checks').update({ checklist }).eq('id', id)).error
}
/** Daten neu sammeln (Google, Website, PageSpeed). Läuft bis zu ~1 Minute. */
export async function recollect(checkId: string): Promise<{ ok: boolean; message: string }> {
  const proxy = (import.meta.env.VITE_PLACES_PROXY as string | undefined)?.replace(/\/$/, '')
  if (!proxy) return { ok: false, message: 'VITE_PLACES_PROXY ist nicht gesetzt' }
  const { data } = await (await db()).auth.getSession()
  const token = data.session?.access_token
  if (!token) return { ok: false, message: 'Keine Sitzung' }
  // Ältere Anfragen ohne Bestätigung der Quellen: das Team übernimmt die gefundenen Quellen und startet trotzdem.
  // Der Kunde wartet nicht auf einen Schritt, den er vielleicht nie macht.
  await (await db()).from('checks').update({ sources_confirmed: true }).eq('id', checkId).eq('sources_confirmed', false)
  try {
    const res = await fetch(`${proxy}/audit-collect`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ checkId, force: true }) })
    const j = await res.json().catch(() => ({})) as { status?: string; error?: string; detail?: string; pagespeed?: number | null }
    if (!res.ok) return { ok: false, message: `${j.error ?? res.status}${j.detail ? `: ${j.detail}` : ''}` }
    return { ok: true, message: j.pagespeed == null ? 'Daten erfasst. PageSpeed hat nicht geantwortet, bitte manuell eintragen.' : `Daten erfasst. PageSpeed: ${j.pagespeed}/100` }
  } catch (e) { return { ok: false, message: e instanceof Error ? e.message : 'Netzwerkfehler' } }
}
export type ReportVersion = { id: string; report: Record<string, unknown>; created_at: string; created_by: string | null }
export async function loadVersions(checkId: string): Promise<ReportVersion[]> {
  const { data } = await (await db()).from('check_reports').select('id, report, created_at, created_by').eq('check_id', checkId).order('created_at', { ascending: false })
  return (data ?? []) as ReportVersion[]
}
/** Neue Version veröffentlichen: checks.report + Eintrag im Archiv. Wer veröffentlicht, übernimmt eine freie Anfrage. */
export async function publishVersion(c: Check, report: object): Promise<object | null> {
  const s = await db()
  const assignee_id = c.assignee_id ?? await myId()
  const { error } = await s.from('checks').update({ report, status: 'ready', assignee_id }).eq('id', c.id)
  if (error) return null
  await s.from('check_reports').insert({ check_id: c.id, user_id: c.user_id, report })
  return report
}

// ── Zwei-Faktor-Anmeldung (TOTP, z. B. Google Authenticator / 1Password) ─────
// Pflicht für das Team. Die Datenbank prüft zusätzlich aal2 in is_staff() (supabase/mfa.sql).
export type MfaState = { status: 'ok' } | { status: 'enroll' } | { status: 'verify'; factorId: string }

export async function mfaState(): Promise<MfaState> {
  const s = await db()
  const { data } = await s.auth.mfa.getAuthenticatorAssuranceLevel()
  if (data?.currentLevel === 'aal2') return { status: 'ok' }
  const { data: f } = await s.auth.mfa.listFactors()
  const totp = f?.totp?.find(x => x.status === 'verified')
  return totp ? { status: 'verify', factorId: totp.id } : { status: 'enroll' }
}

// Nur eine Einrichtung gleichzeitig: React (StrictMode) startet Effekte in der Entwicklung doppelt —
// ein zweiter Aufruf würde den eben angezeigten QR-Code wieder löschen.
let enrolling: Promise<{ factorId: string; qr: string; secret: string } | string> | null = null

export function mfaEnroll(): Promise<{ factorId: string; qr: string; secret: string } | string> {
  enrolling ??= (async () => {
    const s = await db()
    const { data: f } = await s.auth.mfa.listFactors()
    for (const x of f?.all ?? []) if (x.status !== 'verified') await s.auth.mfa.unenroll({ factorId: x.id })
    const name = `OrtsFuchs ${new Date().toISOString().slice(0, 10)} ${Math.random().toString(36).slice(2, 6)}`
    const { data, error } = await s.auth.mfa.enroll({ factorType: 'totp', friendlyName: name })
    if (error || !data || data.type !== 'totp') {
      enrolling = null
      return `2FA konnte nicht eingerichtet werden (${error?.message ?? 'unbekannter Fehler'}).`
    }
    return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret }
  })()
  return enrolling
}

export async function mfaVerify(factorId: string, code: string): Promise<string | null> {
  const { error } = await (await db()).auth.mfa.challengeAndVerify({ factorId, code: code.replace(/\s/g, '') })
  if (!error) enrolling = null
  return error ? 'Falscher Code. Prüfen Sie die Uhrzeit auf dem Handy und versuchen Sie es erneut.' : null
}

// ── Собственные доступы: e-mail и пароль ────────────────────────────────────
export async function myAccount(): Promise<{ email: string | null; pending: string | null }> {
  const { data } = await (await db()).auth.getUser()
  return { email: data.user?.email ?? null, pending: data.user?.new_email ?? null }
}
/** Sofort, ohne Bestätigungs-E-Mail (alter Posteingang evtl. nicht mehr da). Schutz: aktuelles Passwort + Team-Sitzung (RPC change_my_email). */
export async function changeMyEmail(email: string, password: string): Promise<string | null> {
  const s = await db()
  const { error } = await s.rpc('change_my_email', { p_email: email.trim(), p_password: password })
  if (!error) { await s.auth.refreshSession(); return null }
  if (/wrong_password/.test(error.message)) return 'Aktuelles Passwort ist falsch.'
  if (/email_taken/.test(error.message)) return 'Diese E-Mail ist bereits vergeben.'
  if (/bad_email/.test(error.message)) return 'Ungültige E-Mail-Adresse.'
  if (/forbidden/.test(error.message)) return 'Kein Zugriff.'
  if (/PGRST202|change_my_email|function/i.test(error.message)) return 'Funktion fehlt in der Datenbank: supabase/admin-live.sql ausführen.'
  return error.message
}
/** Nur mit dem aktuellen Passwort, ohne E-Mail (RPC change_my_password). Andere Sitzungen werden beendet. */
export async function changeMyPassword(current: string, next: string): Promise<string | null> {
  const { error } = await (await db()).rpc('change_my_password', { p_current: current, p_new: next })
  if (!error) return null
  if (/wrong_password/.test(error.message)) return 'Aktuelles Passwort ist falsch.'
  if (/same_password/.test(error.message)) return 'Das neue Passwort muss sich vom alten unterscheiden.'
  if (/weak_password/.test(error.message)) return 'Passwort zu einfach: mindestens 8 Zeichen.'
  if (/forbidden/.test(error.message)) return 'Kein Zugriff.'
  if (/PGRST202|change_my_password|function/i.test(error.message)) return 'Funktion fehlt in der Datenbank: supabase/admin-live.sql ausführen.'
  return error.message
}

// ── Passwort vergessen (Team): Link per E-Mail → /rag-intern/passwort-neu ────
export async function sendStaffPasswordReset(email: string): Promise<string | null> {
  const { error } = await (await db()).auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/rag-intern/passwort-neu`,
    captchaToken: (await turnstileToken().catch(() => null)) ?? undefined,
  })
  if (!error) return null
  if (/rate|seconds|security purposes/i.test(error.message)) return 'Zu viele Versuche. Bitte in einer Minute erneut.'
  return 'Link konnte nicht gesendet werden. Bitte später erneut versuchen.'
}
export async function hasRecoverySession(): Promise<boolean> {
  const { data } = await (await db()).auth.getSession()
  return !!data.session
}
/** Nach dem Link aus der E-Mail. Mit 2FA verlangt Supabase vorher den Code (aal2). */
export async function setStaffNewPassword(password: string, totp?: string): Promise<string | null> {
  const s = await db()
  if (totp) {
    const m = await mfaState()
    if (m.status === 'verify') { const e = await mfaVerify(m.factorId, totp); if (e) return e }
  }
  const { error } = await s.auth.updateUser({ password })
  if (!error) return null
  if (error.code === 'insufficient_aal' || /aal2|AAL/i.test(error.message)) return 'mfa'
  if (error.code === 'same_password') return 'Das neue Passwort muss sich vom alten unterscheiden.'
  if (error.code === 'weak_password') return 'Passwort zu einfach: mindestens 8 Zeichen.'
  return 'Link abgelaufen oder ungültig. Fordern Sie einen neuen an.'
}

// ── Tabellen der Leads (docs/lead-flow.md): Registerkarten, in denen OrtsFuchs bei der Registrierung die Analyse sucht ──
export type LeadSheet = { id: string; spreadsheet_id: string; gid: number; url: string; title: string | null; tab_title: string | null; active: boolean; row_count: number | null; last_read_at: string | null; last_error: string | null; created_at: string }
export type SheetStats = { rows: number; analysed: number; analysed_without_key: number }
export type SheetScan = { sheets: ((SheetStats & { id: string }) | { id: string; error: string })[]; duplicates: { sheet: string; tab: string; n: number; name: string; analysed: boolean }[][] }
export type DuplicateCheck = { check_id: string; name: string; sheet: string; row_number: number | null; duplicates: { sheet: string; tab: string; row_number: number }[] }

export async function loadLeadSheets(): Promise<LeadSheet[] | null> {
  const { data, error } = await (await db()).from('lead_sheets').select('*').order('created_at')
  return error ? null : (data as LeadSheet[])
}
export async function setLeadSheetActive(id: string, active: boolean): Promise<boolean> {
  return !(await (await db()).from('lead_sheets').update({ active }).eq('id', id)).error
}
export async function deleteLeadSheet(id: string): Promise<boolean> {
  return !(await (await db()).from('lead_sheets').delete().eq('id', id)).error
}
/** Registrierte Firmen, die bei der Übernahme in mehreren Zeilen der Tabellen standen. */
export async function loadDuplicateChecks(): Promise<DuplicateCheck[]> {
  const { data } = await (await db()).from('check_analysis_private').select('check_id, sheet, row_number, duplicates, checks(place)')
    .neq('duplicates', '[]').order('created_at', { ascending: false }).limit(100)
  return ((data ?? []) as unknown as { check_id: string; sheet: { title?: string; tab_title?: string } | null; row_number: number | null; duplicates: DuplicateCheck['duplicates']; checks: { place?: { name?: string } } | null }[])
    .map(r => ({ check_id: r.check_id, name: r.checks?.place?.name ?? '—', sheet: [r.sheet?.title, r.sheet?.tab_title].filter(Boolean).join(' / '), row_number: r.row_number, duplicates: r.duplicates ?? [] }))
}
async function leadSheetsCall(body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const proxy = (import.meta.env.VITE_PLACES_PROXY as string | undefined)?.replace(/\/$/, '')
  if (!proxy) return { error: 'VITE_PLACES_PROXY ist nicht gesetzt' }
  const { data } = await (await db()).auth.getSession()
  const token = data.session?.access_token
  if (!token) return { error: 'Keine Sitzung' }
  try {
    const res = await fetch(`${proxy}/lead-sheets`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
    const j = await res.json().catch(() => ({})) as Record<string, unknown>
    if (res.ok) return j
    if (res.status === 404 || res.status === 503 && !j.detail) return { error: 'Funktion «lead-sheets» ist nicht deployt.' }
    return { error: String(j.detail ?? j.error ?? `HTTP ${res.status}`) }
  } catch { return { error: 'Funktion «lead-sheets» ist nicht erreichbar.' } }
}
/** E-Mail des Dienstkontos, für das die Tabellen freigegeben werden; null = Secret fehlt. */
export async function leadSheetsInfo(): Promise<string | null> {
  const r = await leadSheetsCall({ action: 'info' })
  return typeof r.email === 'string' ? r.email : null
}
type SheetResult = (SheetStats & { id: string; title: string; tab: string }) | { error: string }
export async function addLeadSheet(url: string): Promise<SheetResult> {
  const r = await leadSheetsCall({ action: 'add', url })
  return r.error ? { error: String(r.error) } : (r as unknown as SheetResult)
}
export async function refreshLeadSheet(id: string): Promise<SheetResult> {
  const r = await leadSheetsCall({ action: 'refresh', id })
  return r.error ? { error: String(r.error) } : (r as unknown as SheetResult)
}
export async function scanLeadSheets(): Promise<SheetScan | { error: string }> {
  const r = await leadSheetsCall({ action: 'scan' })
  return r.error ? { error: String(r.error) } : (r as unknown as SheetScan)
}
export type AnalysisInfo = { source: string; sheet: { title?: string; tab_title?: string } | null; row_number: number | null; matched_by: string | null; row: Record<string, string> | null; duplicates: DuplicateCheck['duplicates']; from_check: string | null }
/** Woher die Analyse einer Prüfung stammt (Tabelle, Zeile, Belege) — nur für das Team. */
export async function loadAnalysisInfo(checkId: string): Promise<AnalysisInfo | null> {
  const { data } = await (await db()).from('check_analysis_private').select('source, sheet, row_number, matched_by, row, duplicates, from_check').eq('check_id', checkId).maybeSingle()
  return (data as AnalysisInfo | null) ?? null
}
// ── Analysen ohne fertige Zeile in den Lead-Tabellen (Plan B, Stichprobe) ──
export type QueueRow = { id: string; name: string; city: string; created_at: string; analysis_status: string; analysis_source: string | null; analysis_error: string | null; analysis_at: string | null; analysis_taken_at: string | null; reviewed_at: string | null }
export async function loadAnalysisQueue(): Promise<{ open: QueueRow[]; done: QueueRow[] }> {
  const s = await db()
  const cols = 'id, place, created_at, analysis_status, analysis_source, analysis_error, analysis_at, analysis_taken_at, reviewed_at'
  const [o, d] = await Promise.all([
    s.from('checks').select(cols).in('analysis_status', ['lookup', 'pending', 'in_progress']).order('created_at').limit(200),
    s.from('checks').select(cols).eq('analysis_status', 'done').in('analysis_source', ['sheet', 'check', 'manual', 'grok']).order('analysis_tried_at', { ascending: false, nullsFirst: false }).limit(50),
  ])
  const map = (r: Record<string, unknown>): QueueRow => {
    const p = (r.place ?? {}) as { name?: string; city?: string }
    return { ...(r as unknown as QueueRow), name: p.name ?? '—', city: p.city ?? '' }
  }
  return { open: (o.data ?? []).map(map), done: (d.data ?? []).map(map) }
}
async function fnCall(name: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const proxy = (import.meta.env.VITE_PLACES_PROXY as string | undefined)?.replace(/\/$/, '')
  if (!proxy) return { error: 'VITE_PLACES_PROXY ist nicht gesetzt' }
  const { data } = await (await db()).auth.getSession()
  const token = data.session?.access_token
  if (!token) return { error: 'Keine Sitzung' }
  try {
    const res = await fetch(`${proxy}/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
    const j = await res.json().catch(() => ({})) as Record<string, unknown>
    if (res.ok) return j
    if (res.status === 404 && !j.error) return { error: `Funktion «${name}» ist nicht deployt.` }
    return { error: String(j.detail ?? j.error ?? `HTTP ${res.status}`) }
  } catch { return { error: `Funktion «${name}» ist nicht erreichbar.` } }
}
export async function analysisTask(ids: string[]): Promise<{ text: string } | { error: string }> {
  const r = await fnCall('analysis-queue', { action: 'task', ids })
  return r.error ? { error: String(r.error) } : { text: String(r.text ?? '') }
}
export async function saveAnalysisAnswer(text: string): Promise<{ saved: { id: string; ok: boolean; reason?: string }[]; errors: string[] } | { error: string }> {
  const r = await fnCall('analysis-queue', { action: 'save', text })
  return r.error ? { error: String(r.error) } : { saved: (r.saved ?? []) as { id: string; ok: boolean; reason?: string }[], errors: (r.errors ?? []) as string[] }
}
export async function releaseAnalyses(ids: string[]): Promise<boolean> { return !(await fnCall('analysis-queue', { action: 'release', ids })).error }
/** Fertige Analyse erneut in den Lead-Tabellen suchen (z. B. nachdem eine Tabelle freigegeben wurde). */
export async function retryLookup(checkId: string): Promise<string> {
  const r = await fnCall('analysis-lookup', { checkId, force: true })
  if (r.error) return String(r.error)
  return r.status === 'done' ? 'Analyse gefunden, Bericht veröffentlicht.' : r.status === 'retry' ? `Google Sheets antwortet nicht: ${r.detail ?? ''}` : 'Keine Zeile mit Analyse gefunden.'
}
/** Neue Analyse: Firma zurück in die Warteschlange (Grok / manuell); Daten der Autoprüfung werden aufgefrischt.
 *  Der Kunde sieht bis zur neuen Analyse den bisherigen Bericht; die alte Version bleibt im Verlauf. */
export async function requestReanalysis(checkId: string): Promise<string> {
  const { data, error } = await (await db()).rpc('request_reanalysis', { p_check: checkId })
  if (error) return error.message
  if (data !== true) return 'Nur für fertige Berichte möglich.'
  const r = await recollect(checkId)
  return r.ok ? 'In der Warteschlange. Grok analysiert beim nächsten Durchlauf neu.' : `In der Warteschlange. Autoprüfung: ${r.message}`
}
/** Bericht aus den (bearbeiteten) Analyse-Spalten neu aufbauen und veröffentlichen, ohne E-Mail an den Kunden. */
export async function republishReport(checkId: string): Promise<string> {
  const r = await fnCall('analysis-lookup', { checkId, republish: true })
  if (r.error) return String(r.error)
  return r.republished ? 'Neu veröffentlicht.' : 'Nicht veröffentlicht (Bericht vom Team oder keine Analyse).'
}
export async function loadAnalysisColumns(checkId: string): Promise<Record<string, string>> {
  const { data } = await (await db()).from('checks').select('analysis').eq('id', checkId).maybeSingle()
  return ((data?.analysis as { columns?: Record<string, string> } | null)?.columns) ?? {}
}
export async function saveAnalysisColumns(checkId: string, columns: Record<string, string>): Promise<boolean> {
  const s = await db()
  const { data } = await s.from('checks').select('analysis').eq('id', checkId).maybeSingle()
  return !(await s.from('checks').update({ analysis: { ...((data?.analysis as object | null) ?? {}), columns } }).eq('id', checkId)).error
}
export async function markReviewed(checkId: string, reviewed: boolean): Promise<boolean> {
  return !(await (await db()).rpc('mark_analysis_reviewed', { p_check: checkId, p_reviewed: reviewed })).error
}
/** Angebot einer Anfrage (oder null). */
export async function loadOfferFor(kind: Kind, id: string): Promise<Offer | null> {
  const { data } = await (await db()).from('offers').select('*').eq('request_kind', kind).eq('request_id', id)
  return mainOffer((data ?? []) as Offer[])
}

/** Сообщения клиента отмечаются прочитанными (при открытии переписки). */
export async function markMessagesRead(userId: string): Promise<boolean> {
  return !(await (await db()).from('messages').update({ read_at: new Date().toISOString() }).eq('user_id', userId).neq('author', 'rag').is('read_at', null)).error
}
