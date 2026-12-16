import LangSwitch from '../LangSwitch'
import AccountStep from './AccountStep'
import { Logo, useNoindex } from './CheckPage'
import { createOrder, orderTotal, savePendingOrder, type OrderItem } from './data'
import { accent } from '../home/accent'

// /anfrage?pkg=onepager|local|aiplus|profile&social=1 — Paket-Anfrage, Schritt 2 von 2.
// Schritt 1 ist das Auswahlfenster (Preise / Startseite / Leistungsseiten).
// Hier: Konto anlegen oder anmelden → Anfrage speichern → Kundenbereich (dort Angaben zum Unternehmen).

export default function OrderPage({ items }: { items: OrderItem[] }) {
  useNoindex('Paket anfragen | OrtsFuchs')
  const from = new URLSearchParams(window.location.search).get('from')

  const createAndGo = async (): Promise<string | null> => {
    const id = await createOrder(items, from)
    if (!id) return 'Das Speichern hat nicht geklappt. Bitte versuchen Sie es noch einmal.'
    window.location.href = '/kundenbereich?welcome=1'
    return null
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bone)' }}>
      <header style={{ borderBottom: '1px solid var(--line)', backgroundColor: 'rgba(247,246,244,0.9)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 var(--rx-edge)', height: 66, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <Logo />
          <p className="eyebrow ck-hide-sm" style={{ color: 'var(--muted)' }}>Paket anfragen</p>
          <span style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <LangSwitch />
            <a href="/preise" className="ul" style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>Abbrechen</a>
          </span>
        </div>
        <div style={{ height: 3, backgroundColor: 'var(--line-soft)' }}>
          <div style={{ height: '100%', width: '100%', backgroundColor: 'var(--electric)' }} />
        </div>
      </header>

      <main id="inhalt" className="ck-grid" style={{ maxWidth: 1280, margin: '0 auto', padding: 'clamp(28px, 5vw, 64px) var(--rx-edge) 96px' }}>
        <aside style={{ backgroundColor: 'var(--brand-soft)', color: 'var(--ink)', borderRadius: 26, padding: 'clamp(24px, 3vw, 34px)', alignSelf: 'start', position: 'relative', overflow: 'hidden' }}>
          <div aria-hidden className="d-dots" style={{ position: 'absolute', right: -60, bottom: -60, width: 240, height: 240, pointerEvents: 'none' }} />
          <div style={{ position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginBottom: 14 }}>
              <p className="kick">Ihre Auswahl</p>
              <a href="/preise" className="ul" style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--electric)' }}>Ändern</a>
            </div>
            {items.map(i => (
              <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '13px 0', borderTop: '1px solid #E4E1DB' }}>
                <span style={{ fontWeight: 600, fontSize: 15 }}>{i.name}</span>
                <span style={{ whiteSpace: 'nowrap', fontSize: 15 }}><strong>{i.price} €</strong> <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>{i.unit}</span></span>
              </div>
            ))}
            {items.length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '14px 0 0', borderTop: '1px solid #D9D6D0', fontSize: 14 }}>
                <span style={{ color: 'var(--muted)' }}>Gesamt</span><strong style={{ textAlign: 'right' }}>{orderTotal(items)}</strong>
              </div>
            )}
            <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--muted)', margin: '20px 0 0' }}>
              Noch keine Bestellung. Wir analysieren zuerst Ihr Unternehmen und schicken Ihnen ein Angebot auf Basis Ihrer Auswahl. Kosten entstehen erst, wenn Sie es annehmen.
            </p>
          </div>
        </aside>

        <section style={{ backgroundColor: '#fff', borderRadius: 26, padding: 'clamp(24px, 4vw, 48px)', boxShadow: '0 30px 70px rgba(16,17,20,0.06)', minWidth: 0 }}>
          {items.length === 0 ? (
            <>
              <h1 className="display" style={{ fontSize: 'clamp(26px, 3vw, 36px)', margin: '0 0 12px' }}>{accent('Kein Paket gewählt')}</h1>
              <p style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--muted)', margin: '0 0 24px' }}>Wählen Sie zuerst ein Paket auf der Preisseite.</p>
              <a href="/preise" className="btn btn-lg btn-electric">Zu den Paketen <span className="arw">→</span></a>
            </>
          ) : (
            <>
              <p className="kick" style={{ marginBottom: 12 }}>Schritt 2 von 2</p>
              <h1 className="display" style={{ fontSize: 'clamp(26px, 3vw, 36px)', lineHeight: 1.08, margin: '0 0 12px' }}>{accent('Ihr Kundenbereich')}</h1>
              <p style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--muted)', margin: '0 0 26px', maxWidth: 540 }}>
                Legen Sie ein Konto an oder melden Sie sich an. Im Kundenbereich tragen Sie kurz Ihr Unternehmen ein, danach startet die Analyse.
              </p>
              <AccountStep submitLabel="Weiter" onAuthed={createAndGo}
                googleNext="/kundenbereich" onBeforeGoogle={() => savePendingOrder(items, from)} />
            </>
          )}
        </section>
      </main>
    </div>
  )
}
