// ─────────────────────────────────────────────────────────────────────────────
// I18N — DE / RU language switch without separate URLs.
//
// The site copy lives in German inside App.tsx. When the visitor picks
// Russian, a MutationObserver swaps every German text node and a few
// attributes (placeholder, aria-label, title, alt) for its entry in ru.json.
// React keeps working with the German source, so logic that compares labels
// is untouched, and new German copy simply stays German until it is added to
// ru.json (key = German text with collapsed whitespace, value = Russian).
//
// The choice is stored in localStorage; ?lang=ru / ?lang=de sets it too.
// ─────────────────────────────────────────────────────────────────────────────
export type Lang = 'de' | 'ru'
const STORAGE_KEY = 'rag-lang'

export function getLang(): Lang {
  if (typeof window === 'undefined') return 'de'
  try {
    const q = new URLSearchParams(window.location.search).get('lang')
    if (q === 'ru' || q === 'de') {
      localStorage.setItem(STORAGE_KEY, q)
      return q
    }
    const v = localStorage.getItem(STORAGE_KEY)
    if (v === 'ru' || v === 'de') return v
  } catch {
    /* storage blocked — fall back to German */
  }
  return 'de'
}

export function setLang(lang: Lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    /* ignore */
  }
  // Drop a ?lang= override so the stored choice wins, then re-render cleanly.
  const url = new URL(window.location.href)
  url.searchParams.delete('lang')
  window.location.replace(url.toString())
}

/** Date locale for Intl formatting (booking calendar etc.). */
export function dateLocale(): string {
  return getLang() === 'ru' ? 'ru-RU' : 'de-DE'
}

// ── translator ───────────────────────────────────────────────────────────────
let dict = new Map<string, string>()
const missing = new Set<string>()

const norm = (s: string) => s.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()

// Admin (/rag-intern): Quelltext ist Deutsch wie auf der ganzen Website. Russisch (admin-ru.json)
// ist nur eine Übersetzung für das Team während der Entwicklung und wird vor dem Release entfernt.
// Dort werden auch zusammengesetzte Texte übersetzt: bekannte Teile werden ersetzt (längste zuerst).
let adminMode = false
let partsRe: RegExp | null = null
const SRC_LETTERS = () => /[A-Za-zÄÖÜäöüß]/
/** Für Texte außerhalb des DOM (confirm/alert): übersetzt, wenn Russisch aktiv ist. */
export function tr(s: string): string { return (dict.size && translateString(s)) || s }
export const isAdminPath = () => typeof window !== 'undefined' && window.location.pathname.startsWith('/rag-intern')

// Admin: Texte des Prüfberichts mit Zahlen/Suchbegriffen (supabase/functions/_shared/audit.ts, admin/checklist.ts).
const PS = ' — auf dem Smartphone spürbar langsam', VS = ' — sehr langsam, Besucher springen ab'
const adminPatterns: [RegExp, (m: RegExpMatchArray, t: (x: string) => string) => string][] = [
  [/^Bei «(.+)» zeigt Google (\d+) andere Betriebe — Sie nicht$/, m => `По запросу «${m[1]}» Google показывает ${m[2]} других компаний — вас нет`],
  [/^Bei «(.+)» unter den ersten 3 \(Platz (\d+)\)$/, m => `По запросу «${m[1]}» — в топ-3 (${m[2]} место)`],
  [/^Bei «(.+)» auf Platz (\d+) — die ersten 3 bekommen die meisten Anrufe$/, m => `По запросу «${m[1]}» — ${m[2]} место, а больше всего звонков получают первые 3`],
  [/^Bei «(.+)» auf Platz (\d+)$/, m => `По запросу «${m[1]}» — ${m[2]} место`],
  [/^Bei «(.+)» erst auf Platz (\d+)$/, m => `По запросу «${m[1]}» — только ${m[2]} место`],
  [/^Bei «(.+)» nicht unter den ersten (\d+) Treffern$/, m => `По запросу «${m[1]}» — нет в первых ${m[2]} результатах`],
  [/^Sehr gute Bewertung: (.+) ★$/, m => `Очень высокий рейтинг: ${m[1]} ★`],
  [/^Gute Bewertung: (.+) ★$/, m => `Хороший рейтинг: ${m[1]} ★`],
  [/^Bewertung (.+) ★ — unter dem, was Kunden bei der Auswahl erwarten$/, m => `Рейтинг ${m[1]} ★ — ниже, чем ожидают клиенты при выборе`],
  [/^Niedrige Bewertung: (.+) ★$/, m => `Низкий рейтинг: ${m[1]} ★`],
  [/^(\d+) Bewertungen — mehr als die meisten Wettbewerber \(Median (\d+)\)$/, m => `${m[1]} отзывов — больше, чем у большинства конкурентов (медиана ${m[2]})`],
  [/^(?:Nur )?(\d+) Bewertungen — Wettbewerber in der Nähe haben im Schnitt (\d+)$/, m => `${m[0].startsWith('Nur') ? 'Всего ' : ''}${m[1]} отзывов — у конкурентов рядом в среднем ${m[2]}`],
  [/^Erst (\d+) Bewertungen$/, m => `Пока только ${m[1]} отзывов`],
  [/^(\d+) Bewertungen$/, m => `${m[1]} отзывов`],
  [/^Nur (\d+) Fotos im Profil$/, m => `Всего ${m[1]} фото в профиле`],
  [/^Die Website antwortet mit einem Fehler \(HTTP (\d+)\)$/, m => `Сайт отвечает ошибкой (HTTP ${m[1]})`],
  [/^Sitemap für Google vorhanden \((\d+) Seiten\)$/, m => `Sitemap для Google есть (${m[1]} страниц)`],
  [/^Mehrere Unterseiten \((\d+)\) — Platz für einzelne Leistungen$/, m => `Несколько подстраниц (${m[1]}) — есть место для отдельных услуг`],
  [/^Nur (\d+) Unterseiten — eigene Seiten je Leistung fehlen$/, m => `Всего ${m[1]} подстраниц — нет отдельных страниц под услуги`],
  [/^Google PageSpeed \(mobil\): (\d+)\/100(.*)$/, m => `Google PageSpeed (мобильный): ${m[1]}/100${m[2] === PS ? ' — на смартфоне заметно медленно' : m[2] === VS ? ' — очень медленно, посетители уходят' : m[2]}`],
  [/^Angaben auf der Website weichen von Google ab \((.+)\) — verwirrt Google und KI$/, (m, t) => `Данные на сайте расходятся с Google (${m[1].split(', ').map(t).join(', ')}) — это путает Google и ИИ`],
  [/^Profile gefunden: (.+)$/, m => `Найдены профили: ${m[1]}`],
  [/^Nur ein Profil gefunden: (.+)$/, m => `Найден только один профиль: ${m[1]}`],
  [/^In (\d+) von (\d+) Antworten von ChatGPT, Perplexity und Gemini genannt$/, m => `Назван в ${m[1]} из ${m[2]} ответов ChatGPT, Perplexity и Gemini`],
  [/^In (\d+) von (\d+) wichtigen Verzeichnissen eingetragen(?:, davon (\d+) mit abweichenden Daten)?$/, m => `Есть в ${m[1]} из ${m[2]} важных каталогов${m[3] ? `, из них в ${m[3]} с расхождениями в данных` : ''}`],
  [/^2FA konnte nicht eingerichtet werden \((.+)\)\.$/, m => `Не удалось включить 2FA (${m[1]}).`],
  [/^Zugang sperren für (.+)\?$/, m => `Закрыть доступ для ${m[1]}?`],
  [/^Neu geladen: (\d+) \(aus (\d+) Zeilen, Dubletten übersprungen\)\.$/, m => `Загружено новых: ${m[1]} (из ${m[2]} строк, повторы пропущены).`],
  [/^Keine neuen Unternehmen \((\d+) Zeilen, alle schon vorhanden\)\.$/, m => `Новых компаний нет (${m[1]} строк, все уже есть).`],
  [/^Briefe vorbereitet: (\d+)\. Nach dem Drucken «Als gedruckt markieren»\.$/, m => `Писем подготовлено: ${m[1]}. После печати нажмите «Отметить напечатанными».`],
  [/^Kunde hat ein anderes Paket gewählt \((.*)\): (.*)$/, m => `Клиент выбрал другой пакет (${m[1]}): ${m[2]}`],
  [/^Geprüft: (\d+)(.*)$/, m => `Проверено: ${m[1]}${m[2].replace('Fehler:', 'ошибок:').replace('Dubletten ausgeblendet:', 'повторы скрыты:').replace('angehalten', 'остановлено').replace('schon Kunden (Anfrage vorhanden):', 'уже клиенты (есть заявка):').replace('bei Google nicht gefunden:', 'не найдены в Google:')}`],
  [/^Briefe drucken \((\d+)\)$/, m => `Печать писем (${m[1]})`],
  [/^Ausgewählt: (\d+)$/, m => `Выбрано: ${m[1]}`],
  [/^Rechnung (.*) für den Kunden freigegeben(?: \((.+) €\))?$/, m => `Счёт ${m[1]} открыт клиенту${m[2] ? ` (${m[2]} €)` : ''}`],
]

function lookup(key: string): string | undefined {
  const direct = dict.get(key)
  if (direct !== undefined) return direct
  if (adminMode) {
    for (const [re, fn] of adminPatterns) {
      const m = key.match(re)
      if (m) return fn(m, x => lookup(x) ?? x)
    }
  }
  if (adminMode && partsRe) {
    const out = key
      .replace(/Kunde auf Platz (\d+)/g, 'клиент на $1 месте')
      .replace(/nicht in den Top (\d+)/g, 'нет в топ-$1')
      .replace(/Platz (\d+)/g, '$1 место')
      .replace(partsRe, m => dict.get(m) ?? m)
    return out !== key ? out : undefined
  }
  for (const [re, fn] of patterns) {
    const m = key.match(re)
    if (m) {
      const out = fn(m)
      if (out !== undefined) return out
    }
  }
  return undefined
}

// Bericht v2: Hilfen für russische Zahlenformen und die Zusammenfassung (report-v2.js → leadText).
const RU_FIRMS: Record<string, string> = { drei: 'три другие фирмы', vier: 'четыре другие фирмы', 'fünf': 'пять других фирм', sechs: 'шесть других фирм', sieben: 'семь других фирм', acht: 'восемь других фирм', neun: 'девять других фирм', zehn: 'десять других фирм' }
function ruPlural(n: number, one: string, few: string, many: string): string {
  const a = n % 10, b = n % 100
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many
}
const ruReviews = (s: string) => { const n = Number(s.replace(/\./g, '')); return `${s} ${ruPlural(n, 'отзыв', 'отзыва', 'отзывов')}` }
const ruTasks = (n: number) => ruPlural(n, 'задача', 'задачи', 'задач')
const RU_LEAD: [RegExp, string][] = [
  [/Ihr Betrieb steht in Google Maps auf Platz (\d+), obwohl Sie mit (\S+) bewertet sind\./g, 'Ваша фирма — на $1-м месте в Google Maps, хотя у вас оценка $2.'],
  [/Ihr Betrieb steht in Google Maps auf Platz (\d+)\./g, 'Ваша фирма — на $1-м месте в Google Maps.'],
  [/In Google Maps sind Sie nicht unter den ersten 10\./g, 'В Google Maps вас нет в первой десятке.'],
  [/Wir haben kein Google-Profil Ihres Unternehmens gefunden\./g, 'Мы не нашли Google-профиль вашей фирмы.'],
  [/Eine eigene Website haben wir nicht gefunden\./g, 'Своего сайта мы не нашли.'],
  [/Ihre Website steht in der Google-Suche auf Platz (\d+)\./g, 'Ваш сайт — на $1-м месте в поиске Google.'],
  [/Ihre Website ist in der Google-Suche nicht unter den ersten 10\./g, 'Вашего сайта нет в первой десятке поиска Google.'],
  [/ChatGPT nennt Sie nur in (\d+) von (\d+) Antworten\./g, 'ChatGPT называет вас только в $1 из $2 ответов.'],
  [/ChatGPT nennt Sie in (\d+) von (\d+) Antworten\./g, 'ChatGPT называет вас в $1 из $2 ответов.'],
  [/ChatGPT nennt Sie in allen (\d+) Antworten\./g, 'ChatGPT называет вас во всех $1 ответах.'],
  [/ChatGPT nennt Sie in keiner von (\d+) Antworten\./g, 'ChatGPT не называет вас ни в одном из $1 ответов.'],
]
const ruLead = (s: string) => RU_LEAD.reduce((t, [re, to]) => t.replace(re, to), s)

// Strings assembled at runtime from template literals.
const patterns: [RegExp, (m: RegExpMatchArray) => string | undefined][] = [
  // Kundenbereich, Bericht v2 (ReportV2.tsx, supabase/functions/_shared/report-v2.js): Texte mit Zahlen und Namen.
  [/^1\. Das sieht ein Kunde, der «(.+)» sucht$/, m => `1. Что видит клиент, который ищет «${m[1]}»`],
  [/^1\. Das sieht ein Kunde, der Sie sucht$/, () => '1. Что видит клиент, который ищет вас'],
  [/^Wer «(.+)» sucht, sieht zuerst (\S+) andere Betriebe\.$/, m => `Кто ищет «${m[1]}», сначала видит ${RU_FIRMS[m[2]] ?? `${m[2]} других фирм`}.`],
  [/^Wer «(.+)» sucht, findet andere Betriebe – aber nicht Sie\.$/, m => `Кто ищет «${m[1]}», находит другие фирмы — но не вас.`],
  [/^(?:(?:Ihr Betrieb|In Google Maps|Wir haben|Eine eigene|Ihre Website|ChatGPT nennt)[^]*?\.\s?)+$/, m => { const out = ruLead(m[0]); return out === m[0] ? undefined : out }],
  [/^Ihr Unternehmen – Platz (\d+)$/, m => `Ваша фирма — место ${m[1]}`],
  [/^Ihre Website – Platz (\d+)$/, m => `Ваш сайт — место ${m[1]}`],
  [/^([\d.]+) Bewertung(?:en)?$/, m => ruReviews(m[1])],
  [/^Der Betrieb mit den meisten Bewertungen hat ([\d.]+)(?: – (?:rund )?(\d+)-mal so viele wie Sie)?\.$/, m => `У лидера по отзывам — ${ruReviews(m[1])}${m[2] ? ` — в ${m[2]} раз${['2', '3', '4'].includes(m[2]) ? 'а' : ''} больше, чем у вас` : ''}.`],
  [/^Statt zu Ihnen gehen Kunden hierhin: (.+)\.$/, m => `Вместо вас клиенты попадают сюда: ${m[1].replace('Verzeichnis / Portal', 'справочники / порталы').replace('andere Websites', 'другие сайты')}.`],
  [/^in dieser Frage; genannt nur in (\d+) von (\d+)$/, m => `в этом вопросе; названа лишь в ${m[1]} из ${m[2]}`],
  [/^in dieser Frage; genannt in (\d+) von (\d+)$/, m => `в этом вопросе; названа в ${m[1]} из ${m[2]}`],
  [/^in keiner von (\d+) Fragen$/, m => `ни в одном из ${m[1]} вопросов`],
  [/^Ihr Unternehmen: in (\d+) von (\d+) Antworten$/, m => `Ваша фирма: в ${m[1]} из ${m[2]} ответов`],
  [/^(\d+) von (\d+)$/, m => `${m[1]} из ${m[2]}`],
  [/^Alle (\d+) Fragen an ChatGPT$/, m => `Все ${m[1]} вопроса к ChatGPT`],
  [/^genannt · Platz (\d+)$/, m => `названа · место ${m[1]}`],
  [/^(.+) ← Sie$/, m => `${m[1]} ← вы`],
  [/^(3\. )?Ihr Plan: (\d+) Aufgaben? speziell für Sie$/, m => `${m[1] ?? ''}Ваш план: ${m[2]} ${ruTasks(Number(m[2]))} именно для вас`],
  [/^Platz (\d+) in Google Maps\.$/, m => `${m[1]}-е место в Google Maps.`],
  [/^Platz (\d+) in der Google-Suche\.$/, m => `${m[1]}-е место в поиске Google.`],
  [/^In (\d+) von (\d+) Antworten genannt\.$/, m => `Названа в ${m[1]} из ${m[2]} ответов.`],
  [/^In keiner von (\d+) Antworten genannt\.$/, m => `Не названа ни в одном из ${m[1]} ответов.`],
  [/^Frage 1: .+$/, m => m[0].replace(/Frage (\d+): /g, 'Вопрос $1: ').replace(/nicht genannt/g, 'не названа').replace(/Platz (\d+)/g, 'место $1')],
  [/^Abweichend(?:: (.+))?\.$/, m => `Расхождение${m[1] ? `: ${m[1]}` : ''}.`],
  [/^([\d.]+) Bewertungen? gegenüber ([\d.]+) bei (.+) \(Platz (\d+)\)\.$/, m => `${ruReviews(m[1])} против ${m[2]} у ${m[3]} (место ${m[4]}).`],
  [/^(.+) hat ([\d.]+) Bewertungen?\. Die Anzahl ist eines der wichtigsten Signale für Google und für Kunden\.$/, m => `У ${m[1]} — ${ruReviews(m[2])}. Число отзывов — один из главных сигналов для Google и для клиентов.`],
  [/^(.+) hat ([\d.]+) Bewertungen?\. Kunden vergleichen diese Zahl, bevor sie anrufen\.$/, m => `У ${m[1]} — ${ruReviews(m[2])}. Клиенты сравнивают это число до звонка.`],
  [/^(.+) hat ([\d.]+) Bewertungen?\. Kunden vergleichen auch diese Zahl\.$/, m => `У ${m[1]} — ${ruReviews(m[2])}. Клиенты сравнивают и это число.`],
  [/^Stattdessen zeigt Google (.+)\.$/, m => `Вместо вас Google показывает ${m[1]}.`],
  [/^In den Antworten werden zuerst (.+) genannt\.$/, m => `В ответах первыми называют ${m[1]}.`],
  [/^(Gelbe Seiten|Das Örtliche|11880|GoYellow|Cylex|Bing Places|Apple Maps|ProvenExpert|Branchenverzeichnis): (.+)$/, m => `${m[1] === 'Branchenverzeichnis' ? 'Отраслевой справочник' : m[1]}: ${m[2] === 'Kein Eintrag.' ? 'записи нет.' : m[2] === 'Eintrag stimmt.' ? 'запись верна.' : m[2].replace(/^Abweichend/, 'расхождение')}`],
  [/^(.+) — einfach erklärt \| OrtsFuchs Glossar$/, m => { const t = dict.get(m[1]); return t === undefined ? undefined : `${t} — простыми словами | OrtsFuchs Глоссарий` }],
  [/^(.+) \| OrtsFuchs Ratgeber$/, m => { const t = dict.get(m[1]); return t === undefined ? undefined : `${t} | OrtsFuchs Гид` }],
  [/^(.+) \| OrtsFuchs$/, m => { const t = dict.get(m[1]); return t === undefined ? undefined : `${t} | OrtsFuchs` }],
  [/^(\d+) Minuten Lesezeit$/, m => `${m[1]} мин. чтения`],
  [/^Fallstudie (\d+)$/, m => `Кейс ${m[1]}`],
]

function translateString(s: string): string | undefined {
  const key = norm(s)
  if (!key || !SRC_LETTERS().test(key)) return undefined
  const t = lookup(key)
  // Entwicklung: fehlende Übersetzungen im Admin in der Konsole melden (einmal pro Text).
  if (adminMode && import.meta.env.DEV && /[a-zäöüß]{3,}/.test(t ?? key) && /\b(der|die|das|und|nicht|mit|für|ist|Sie|Ihr|keine?|auf|im|zu)\b/.test(t ?? key) && !missing.has(key)) {
    missing.add(key); console.warn('[admin-ru] fehlende Übersetzung:', key)
  }
  if (t === undefined) return undefined
  const lead = s.match(/^\s*/)![0]
  const trail = s.match(/\s*$/)![0]
  return lead + t + trail
}

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE'])
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt']

function doText(node: Text) {
  const parent = node.parentElement
  if (parent && SKIP_TAGS.has(parent.tagName)) return
  if (parent?.closest('[data-no-translate]')) return
  // "{count} Bewertungen" renders as two text nodes; Russian needs another
  // case after a number, so ru.json may hold a "#n <key>" variant for that.
  const prev = node.previousSibling
  if (prev && prev.nodeType === Node.TEXT_NODE && /\d\s*$/.test(prev.textContent || '')) {
    const v = dict.get('#n ' + norm(node.data))
    if (v !== undefined) {
      const t = node.data.match(/^\s*/)![0] + v + node.data.match(/\s*$/)![0]
      if (t !== node.data) node.data = t
      return
    }
  }
  const t = translateString(node.data)
  if (t !== undefined && t !== node.data) node.data = t
}

function doAttr(el: Element, name: string) {
  const v = el.getAttribute(name)
  if (!v) return
  const t = translateString(v)
  if (t !== undefined && t !== v) el.setAttribute(name, t)
}

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return doText(root as Text)
  if (root.nodeType !== Node.ELEMENT_NODE) return
  const el = root as Element
  if (el.tagName === 'TEXTAREA') doAttr(el, 'placeholder') // Inhalt nicht anfassen, Platzhalter schon
  if (SKIP_TAGS.has(el.tagName)) return
  for (const a of ATTRS) doAttr(el, a)
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: n =>
      n.nodeType === Node.ELEMENT_NODE && SKIP_TAGS.has((n as Element).tagName)
        ? ((n as Element).tagName === 'TEXTAREA' && doAttr(n as Element, 'placeholder'), NodeFilter.FILTER_REJECT)
        : NodeFilter.FILTER_ACCEPT,
  })
  let n: Node | null
  while ((n = tw.nextNode())) {
    if (n.nodeType === Node.TEXT_NODE) doText(n as Text)
    else for (const a of ATTRS) doAttr(n as Element, a)
  }
}

/**
 * Call once and render React after the promise resolves. German: resolves
 * immediately. Russian: loads ru.json as a separate chunk first, so German
 * visitors don't download it and Russian visitors never see a German flash.
 */
export async function startTranslator(): Promise<void> {
  if (typeof window === 'undefined') return
  // Überall Deutsch als Original; Russisch nur auf Wunsch (Umschalter) für das Team in der Entwicklung.
  adminMode = isAdminPath()
  const target = getLang() === 'ru' ? 'ru' : null
  if (!target) return
  try {
    const mod = adminMode ? await import('./admin-ru.json') : await import('./ru.json')
    dict = new Map(Object.entries(mod.default as Record<string, string>))
  } catch {
    return // chunk failed to load — show the original
  }
  if (adminMode) {
    const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const keys = [...dict.keys()].filter(k => k.length >= 2).sort((a, b) => b.length - a.length)
    partsRe = new RegExp(`(?<![A-Za-zÄÖÜäöüß])(?:${keys.map(esc).join('|')})(?![A-Za-zÄÖÜäöüß])`, 'g')
  }
  const html = document.documentElement
  const lang = target
  html.lang = lang
  const observer = new MutationObserver(muts => {
    for (const m of muts) {
      if (m.type === 'characterData') doText(m.target as Text)
      else if (m.type === 'attributes') {
        if (m.attributeName === 'lang') {
          if (m.target === html && html.lang !== lang) html.lang = lang
        } else if (m.attributeName) doAttr(m.target as Element, m.attributeName)
      } else m.addedNodes.forEach(walk)
    }
  })
  observer.observe(html, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...ATTRS, 'lang'],
  })
  walk(html)
}
