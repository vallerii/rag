// ─────────────────────────────────────────────────────────────────────────────
// Firmendaten — EINE Stelle für Impressum, Footer, Kontakt, JSON-LD (Google/KI) und AGB.
// Vor dem Livegang alle Felder mit «TODO» ausfüllen. Solange `ready` false ist,
// zeigt die Website Platzhalter in eckigen Klammern und der Build gibt eine Warnung aus.
// Wichtig für die eigene Sichtbarkeit: Name, Adresse, Telefon hier exakt so schreiben
// wie im Google-Unternehmensprofil und in den Verzeichnissen (NAP-Konsistenz).
// ─────────────────────────────────────────────────────────────────────────────

export const COMPANY = {
  brand: 'OrtsFuchs',
  /** TODO: Firmenname mit Rechtsform, z. B. «OrtsFuchs GmbH» oder «Max Muster, OrtsFuchs». */
  legalName: '',
  /** TODO: Bei GmbH/UG: Geschäftsführer. Bei Einzelunternehmen: Inhaber. */
  representative: '',
  /** Anschrift wie im Briefkopf des Sichtbarkeits-Checks (übernommen am 23.12.2026). */
  street: 'Sandstraße 31',
  zip: '57072',
  city: 'Siegen',
  country: 'Deutschland',
  countryCode: 'DE',
  /** Telefon im internationalen Format (für tel:-Links ohne Leerzeichen); im Brief: 0271 31393517. */
  phone: '+49 271 31393517',
  /** Aktuelles Postfach (bestätigt am 23.12.2026). Sobald info@ortsfuchs.de eingerichtet ist, hier ersetzen. */
  email: 'ortsfuchs.team@gmail.com',
  /** TODO bei GmbH/UG: z. B. «Amtsgericht Berlin-Charlottenburg» und «HRB 123456 B». Sonst leer lassen. */
  registerCourt: '',
  registerNumber: '',
  /** TODO: USt-IdNr. (DE…). Entscheidung 23.10.2026: Preise netto zzgl. 19 % USt., keine Kleinunternehmerregelung. */
  vatId: '',
  /** Verantwortlich für redaktionelle Inhalte (§ 18 Abs. 2 MStV) — meist dieselbe Person wie oben. */
  contentResponsible: '',
  /** TODO: Bankverbindung für Rechnungen — sieht der Kunde im Kundenbereich bei offener Rechnung. */
  bankName: '',
  iban: '',
  bic: '',
  /** Eigene Social-Media-Profile — erscheinen im Footer und in JSON-LD `sameAs`. Leere Einträge werden ausgelassen. */
  social: [
    { name: 'Instagram', url: 'https://www.instagram.com/orts.fuchs/' },
    { name: 'Facebook', url: 'https://www.facebook.com/profile.php?id=61597231551328' },
    { name: 'Threads', url: 'https://www.threads.com/@orts.fuchs' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/company/ortsfuchs/' },
  ],
  /** Weitere Profile für JSON-LD `sameAs` (Google-Profil-Link, Branchenbücher) — sobald angelegt. */
  sameAs: [] as string[],
  /** Erst auf true setzen, wenn alles oben echt ausgefüllt ist. */
  ready: false,
}

// Vertragsbedingungen, die auf /preise, in den AGB und in den FAQ stehen.
// Vom Inhaber bestätigt am 23.10.2026: netto zzgl. 19 % USt., Mindestlaufzeit 6 Monate, danach 30 Tage zum Monatsende.
export const TERMS = {
  /** Preise sind Nettopreise zzgl. gesetzlicher USt. (B2B). */
  pricesNet: true,
  vatRate: 19,
  /** Mindestlaufzeit der Monatspakete in Monaten, danach monatlich kündbar. */
  minTermMonths: 6,
  /** Kündigungsfrist nach der Mindestlaufzeit, in Tagen zum Monatsende. */
  noticeDays: 30,
}

export function priceNote(): string {
  return TERMS.pricesNet ? `Alle Preise netto zzgl. ${TERMS.vatRate} % USt.` : `Alle Preise inkl. ${TERMS.vatRate} % USt.`
}

/** Platzhalter, solange ein Feld leer ist. */
export const fill = (v: string, label: string) => v.trim() || `[${label}]`

/** Nur die Social-Profile mit echter Adresse. */
export const socialLinks = () => COMPANY.social.filter(s => s.url.trim())

export const phoneHref = () => `tel:${COMPANY.phone.replace(/[^\d+]/g, '')}`

/** schema.org-Daten der Agentur — für Google, Bing und KI-Assistenten. Nur echte Angaben, keine Platzhalter. */
export function organizationJsonLd(siteUrl: string) {
  const c = COMPANY
  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${siteUrl}/#organization`,
    name: c.brand,
    alternateName: 'OrtsFuchs – lokale Sichtbarkeit',
    url: `${siteUrl}/`,
    logo: { '@type': 'ImageObject', url: `${siteUrl}/icon-512.png`, width: 512, height: 512 },
    image: `${siteUrl}/og-image.png`,
    description: 'System für lokale Sichtbarkeit in Deutschland: Google Maps und Unternehmensprofil, Website und Google Search, KI-Suche (ChatGPT, Perplexity, Google AI Overviews), Bewertungen und Social Media.',
    areaServed: [
      { '@type': 'Country', name: 'Deutschland' },
    ],
    knowsLanguage: ['de', 'ru'],
    email: c.email,
  }
  if (c.legalName) data.legalName = c.legalName
  if (c.phone) data.telephone = c.phone
  if (c.street && c.zip && c.city) {
    data.address = { '@type': 'PostalAddress', streetAddress: c.street, postalCode: c.zip, addressLocality: c.city, addressCountry: c.countryCode }
  }
  if (c.vatId) data.vatID = c.vatId
  const sameAs = [...socialLinks().map(s => s.url), ...c.sameAs]
  if (sameAs.length) data.sameAs = sameAs
  return data
}
