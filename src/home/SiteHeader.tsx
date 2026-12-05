import { useEffect, useRef } from 'react'
import LangSwitch from '../LangSwitch'
import { mountHeader } from './motion'

// Kopfzeile im Recto-Stil — auf der Startseite und allen öffentlichen Unterseiten.
// Verhalten (motion.ts → mountHeader): scrollt mit der Seite weg; beim Hochscrollen kommen
// die beiden Menü-Inseln (Glas) oben zurück. Die Wortmarke bleibt fix und wechselt je nach
// Hintergrund zwischen Schwarz und Weiß.
// [Text, Anker auf der Startseite, Leistungsseite für Unterseiten]
const NAV: [string, string, string][] = [
  ['KI-Suche', '#ki', '/leistungen/ki-sichtbarkeit'],
  ['Google Maps', '#maps', '/leistungen/google-unternehmensprofil'],
  ['Google Search', '#website', '/leistungen/website-google-suche'],
  ['Social Media', '#social', '/leistungen/social-media'],
]

export default function SiteHeader({ home = false, menu }: { home?: boolean; menu?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const page = ref.current?.closest<HTMLElement>('.rx')
    return page ? mountHeader(page) : undefined
  }, [])

  const header = (
    <div ref={ref} className="approved-block" data-approved-block="header">
      <header className="rx-header">
        <a className="rx-logo rx-wordmark" href={home ? '#sichtbarkeit' : '/'} aria-label="OrtsFuchs Startseite"><img className="rx-mark" src="/logo-fox.svg" alt="" width={38} height={37} aria-hidden="true" />Orts<em>Fuchs</em></a>
        <nav className="rx-nav" aria-label="Hauptnavigation">
          {/* Navigation aus App.tsx (Aufklappmenü «Wo man Sie sucht», Preise, Ratgeber); ohne Angabe die vier Kanäle. */}
          {menu ?? NAV.map(([label, anchor, page]) => <a key={label} href={home ? anchor : page}>{label}</a>)}
        </nav>
        <div className="rx-header-actions">
          <span className="rx-lang"><LangSwitch fg="var(--rx-ink)" border="transparent" /></span>
          <a className="rx-header-cta" href={home ? '#unternehmen' : '/#unternehmen'}>Sichtbarkeitsindex prüfen</a>
          <a className="rx-login" href="/login" aria-label="Anmelden" title="Anmelden">
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.4" /><path d="M4.75 21v-1.65a7.25 7.25 0 0 1 14.5 0V21" /></svg>
          </a>
        </div>
      </header>
    </div>
  )
  // Unterseiten: eigener .rx-Rahmen nur für die Kopfzeile (Tokens, Schrift), ohne die Seite selbst umzustylen.
  return home ? header : <div className="rx rx-chrome" data-theme="light">{header}</div>
}
