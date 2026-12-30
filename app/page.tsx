import Link from 'next/link';
import {
  ArrowRight, BarChart3, BellRing, Briefcase, Camera, Car, Check, CheckCircle2, Clock, Coins, Download, FileSpreadsheet, FileText, HardHat, Landmark, Lock, Mail,
  Package, Phone, QrCode, ReceiptText, Repeat, ScanLine, Share2, ShieldCheck, Smartphone, Sparkles, Store, TrendingUp, Undo2, Users,
} from 'lucide-react';
import { SiteHeader } from '../components/site/site-header';
import { SiteFooter } from '../components/site/site-footer';
import { Pricing } from '../components/site/pricing';
import { DesignShowcase } from '../components/site/design-showcase';
import { Motion } from '../components/site/motion';
import { VysnMark, VysnWordmark } from '../components/app/brand';
import { AI_ADDON, PLAN_OFFERS } from '../lib/plans';
import { CONTACT_EMAIL, CONTACT_PHONE, SITE_URL, telHref } from '../lib/site';
import './site.css';

const FAQ = [
  ['Brauche ich Buchhaltungskenntnisse?', 'Nein. Sie schreiben Angebote und Rechnungen und erfassen Ihre Ausgaben. Umsatzsteuervoranmeldung, Einnahmen-Ausgaben-Rechnung und Auswertungen entstehen daraus automatisch.'],
  ['Sind die Rechnungen rechtlich korrekt?', 'Die Vorlagen enthalten die Pflichtangaben nach § 11 UStG: Anschriften, UID-Nummer, fortlaufende Rechnungsnummer, Leistungsdatum, Netto, Steuersatz (20, 13 oder 10 %) und Steuerbetrag. Für Kleinunternehmer, Reverse Charge und Lieferungen in die EU setzt VYSNER One den passenden Hinweis automatisch.'],
  ['Meine Steuerberatung arbeitet mit BMD oder RZL – passt das?', 'Genau dafür ist VYSNER One gebaut. Mit einem Klick erzeugen Sie die Buchungsdatei für BMD oder RZL samt Belegliste (und offenen Posten für Bilanzierer). Der Kontenvorschlag folgt dem österreichischen Einheitskontenrahmen und lässt sich an den Kontenplan Ihrer Kanzlei anpassen. Wer bisher mit DATEV gearbeitet hat: DATEV beendet sein Österreich-Geschäft – VYSNER One ist die Brücke zu BMD und RZL.'],
  ['Passt VYSNER One zu meiner Branche und Rechtsform?', 'Ja – vom Einzelunternehmen über OG und KG bis zur GmbH und FlexCo, ob Handwerk, Handel, Gastronomie, Dienstleistung, Beratung oder Gesundheit. Kleinunternehmer sehen nur, was sie brauchen (z. B. die Umsatzgrenze), alle anderen die Umsatzsteuervoranmeldung, Bilanzierer zusätzlich offene Posten. Wechseln Sie die Rechtsform, bleiben alle Daten erhalten und VYSNER One stellt sich um.'],
  ['Funktioniert der Bankabgleich mit meiner Bank?', 'Sie laden den Kontoauszug als CSV-Datei aus Ihrem Online-Banking (zum Beispiel George oder ELBA) oder im Bankenformat CAMT.053 hoch. VYSNER One ordnet die Zahlungen offenen Rechnungen und Ausgaben zu – Sie prüfen und bestätigen. Eine direkte Verbindung zum Bankkonto ist nicht nötig.'],
  ['Ersetzt das Kassabuch eine Registrierkasse?', 'Nein. Das Kassabuch dokumentiert Ihre Barbewegungen mit laufendem Kassastand – Einträge vergangener Tage sind festgeschrieben und werden nur per Storno korrigiert. Eine Registrierkasse nach RKSV ist ab 15.000 € Jahresumsatz Pflicht, wenn davon mehr als 7.500 € Barumsätze sind; VYSNER One weist Sie auf diese Grenzen hin.'],
  ['Was kann der Assistent?', `Der Assistent ist eine Zusatzbuchung um ${AI_ADDON.monthly} € pro Monat zzgl. USt., in jedem Tarif. Per Sprache oder Text liest er Beleg-Fotos aus, legt Kunden und Ausgaben an, schreibt E-Mails an Kunden und beantwortet Fragen zu Ihren Zahlen. Angelegtes lässt sich rückgängig machen, E-Mails gehen erst nach Ihrer Bestätigung hinaus.`],
  ['Kann ich mein eigenes Logo und Design verwenden?', 'Ja. Sie laden Ihr Logo hoch und wählen Layout, Akzentfarbe, Schrift und Tabellenstil. Die Vorschau zeigt jede Änderung sofort, der PDF-Export sieht exakt so aus.'],
  ['Funktioniert VYSNER One auf dem Smartphone?', 'Ja. Die Anwendung läuft im Browser auf Smartphone, Tablet und Desktop. Dazu kommt eine eigene App für iPhone und Android: Belege unterwegs anlegen, als PDF per Mail oder WhatsApp senden, Kunden anrufen und das Lager per Kamera scannen.'],
  ['Wie lange bin ich gebunden?', 'Gar nicht. Den Tarif Start nutzen Sie dauerhaft kostenlos. Bezahlte Tarife sind bei monatlicher Zahlung monatlich kündbar, bei jährlicher Zahlung zum Ende des Jahres. Für Verbraucher gilt zusätzlich das 14-tägige Widerrufsrecht.'],
  ['Kann ich meine Daten mitnehmen?', 'Jederzeit. Über „Datensicherung“ laden Sie alle Daten vollständig herunter, alle Belege gibt es als PDF, und für die Steuerberatung gibt es den Export für BMD und RZL.'],
  ['Wo werden meine Daten gespeichert?', process.env.NEXT_PUBLIC_SUPABASE_URL
    ? 'In einer gesicherten Datenbank, auf die nur Sie und Ihr Team Zugriff haben. So sind Ihre Daten auf allen Geräten verfügbar. Über „Datensicherung“ laden Sie zusätzlich jederzeit eine vollständige Sicherung herunter.'
    : 'In der aktuellen Version bleiben alle Daten lokal in Ihrem Browser auf Ihrem Gerät. Über „Datensicherung“ laden Sie jederzeit eine vollständige Sicherung herunter und können sie auf einem anderen Gerät einspielen.'],
  ['Ersetzt VYSNER One meine Steuerberatung?', 'Nein. VYSNER One gibt Ihnen jederzeit einen klaren Überblick über Ihre Zahlen. Den Jahresabschluss und die Steuererklärung übernimmt weiterhin Ihre Steuerberatung – die Exporte erleichtern die Zusammenarbeit.'],
];

const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });

export default function Home() {
  return (
    <div className="site">
      <SiteHeader />
      <Motion />
      <main id="inhalt">

      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="shell hero-inner">
          <div className="hero-logo" aria-label="VYSNER One">
            <VysnMark height={88} animated />
            <span className="hero-logo-word"><VysnWordmark height={20} /><em>One</em></span>
          </div>
          <a href="#betrieb" className="hero-pill"><span>Neu</span> Zeiterfassung, Kassabuch & Fahrtenbuch <ArrowRight size={14} /></a>
          <h1><span className="hero-line">Rechnungen & Buchhaltung</span><span className="hero-line gradient-text">für Österreichs Betriebe.</span></h1>
          <p className="lead">Angebote und Rechnungen schreiben, Belege fotografieren, Zahlungen abgleichen – und Ihre Steuerberatung bekommt alles fertig für BMD oder RZL. Vom Kleinunternehmer bis zur GmbH.</p>
          <div className="hero-actions">
            <Link href="/app" className="btn btn-glow btn-lg">Kostenlos starten <ArrowRight size={17} /></Link>
            <a href="#ablauf" className="btn btn-ghost-dark btn-lg">So funktioniert’s</a>
          </div>
          <ul className="hero-points">
            <li><Check size={15} /> Tarif Start dauerhaft kostenlos</li>
            <li><Check size={15} /> Keine Kreditkarte nötig</li>
            <li><Check size={15} /> Monatlich kündbar</li>
          </ul>
        </div>
        <div className="shell hero-stage">
          <ProductMock />
        </div>
      </section>

      {/* ---------- Fakten ---------- */}
      <section className="metrics" aria-label="Auf einen Blick">
        <div className="shell metrics-grid">
          {FACTS.map(([value, label], i) => (
            <div key={value} data-reveal style={d(i * 90)}><strong>{value}</strong><span>{label}</span></div>
          ))}
        </div>
      </section>

      {/* ---------- Ablauf ---------- */}
      <section id="ablauf" className="section shell">
        <div className="section-head" data-reveal>
          <span className="kicker">So funktioniert’s</span>
          <h2>Vom Angebot bis zur Steuerberatung.<br /><span className="muted-head">Ein Durchlauf, keine Zettel.</span></h2>
        </div>
        <ol className="journey" data-reveal>
          {JOURNEY.map(({ icon: Icon, title, text }, i) => (
            <li key={title}>
              <span className="journey-node"><Icon size={18} /></span>
              <small>Schritt {i + 1}</small>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Funktionen ---------- */}
      <section id="funktionen" className="section section-soft">
        <div className="shell">
          <div className="section-head" data-reveal>
            <span className="kicker">Funktionen</span>
            <h2>Alles fürs Büro.<br /><span className="muted-head">In einer Anwendung.</span></h2>
          </div>
          <div className="bento">
            <article className="tile tile-wide" data-reveal style={d(0)}>
              <div className="tile-copy">
                <span className="tile-icon"><ReceiptText size={18} /></span>
                <h3>Angebote & Rechnungen</h3>
                <p>Angebot, Auftragsbestätigung, Lieferschein und Rechnung aus einem Guss – fortlaufend nummeriert, mit allen Pflichtangaben. Einmalige und monatliche Positionen, Alternativen und optionale Leistungen inklusive.</p>
              </div>
              <div className="tile-visual flow" aria-hidden="true">
                <div className="flow-card"><FileText size={15} /><span>Angebot<br /><b>AN-2026-0017</b></span><em className="st st-ok">Angenommen</em></div>
                <div className="flow-line" />
                <div className="flow-card"><ReceiptText size={15} /><span>Rechnung<br /><b>RE-2026-0042</b></span><em className="st st-info">Offen</em></div>
                <div className="flow-line" />
                <div className="flow-card"><CheckCircle2 size={15} /><span>Zahlung<br /><b>3.418,35 €</b></span><em className="st st-ok">Bezahlt</em></div>
              </div>
            </article>
            <article className="tile" data-reveal style={d(90)}>
              <span className="tile-icon"><Landmark size={18} /></span>
              <h3>Bankabgleich</h3>
              <p>Kontoauszug als CSV oder CAMT.053 hochladen – Zahlungen werden offenen Rechnungen und Ausgaben zugeordnet.</p>
              <div className="mini-list" aria-hidden="true">
                <div><span>Weiß & Partner<small>RE-2026-0042</small></span><b className="pos">+ 3.418,35 €</b></div>
                <div><span>Café Morgenrot<small>RE-2026-0041</small></span><b className="pos">+ 1.922,41 €</b></div>
                <div><span>Bauhaus Linz<small>Ausgabe</small></span><b>− 51,00 €</b></div>
              </div>
            </article>
            <article className="tile" data-reveal style={d(0)}>
              <span className="tile-icon"><Camera size={18} /></span>
              <h3>Beleg-Foto</h3>
              <p>Rechnung fotografieren, das Foto bleibt bei der Ausgabe. Mit dem Assistenten werden Lieferant, Datum, Betrag und Steuer ausgelesen.</p>
              <div className="mini-list mini-fields" aria-hidden="true">
                <div><span>Lieferant</span><b>Bauhaus Linz</b></div>
                <div><span>Brutto</span><b>51,00 €</b></div>
                <div><span>davon USt. 20 %</span><b>8,50 €</b></div>
              </div>
            </article>
            <article className="tile" data-reveal style={d(90)}>
              <span className="tile-icon"><BellRing size={18} /></span>
              <h3>Mahnwesen & QR-Code</h3>
              <p>Überfälliges zeigt VYSNER One mit der passenden Mahnstufe an. Jede Rechnung trägt den Code zum Zahlen mit der Banking-App.</p>
              <div className="stages" aria-hidden="true">
                <span className="done"><Check size={12} /> Erinnerung</span>
                <span className="now">1. Mahnung</span>
                <span>2. Mahnung</span>
              </div>
            </article>
            <article className="tile" data-reveal style={d(180)}>
              <span className="tile-icon"><Repeat size={18} /></span>
              <h3>Serienrechnungen</h3>
              <p>Wartung, Miete oder Betreuung: wiederkehrende Rechnungen monatlich, vierteljährlich oder jährlich – mit dem passenden Leistungszeitraum.</p>
              <div className="stages" aria-hidden="true">
                <span className="done">Jänner</span>
                <span className="done">Februar</span>
                <span className="now">März</span>
              </div>
            </article>
            <article className="tile tile-dark tile-full" data-reveal style={d(0)}>
              <div className="tile-copy">
                <span className="tile-icon"><TrendingUp size={18} /></span>
                <h3>Ein Blick – und Sie wissen, wo Ihr Betrieb steht.</h3>
                <p>Umsatz, Ergebnis, offene Rechnungen und laufende Angebote. Dazu eine Schätzung, was Sie für Einkommensteuer und SVS zurücklegen sollten.</p>
                <ul className="tile-list">
                  <li><Check size={15} /> Kennzahlen für Monat, Quartal und Jahr</li>
                  <li><Check size={15} /> Überfällige Rechnungen und UVA-Fristen</li>
                  <li><Check size={15} /> Rücklage für Steuer & SVS</li>
                </ul>
              </div>
              <DashboardMock />
            </article>
          </div>
        </div>
      </section>

      {/* ---------- Steuerberatung ---------- */}
      <section id="steuerberatung" className="section section-dark">
        <div className="shell split">
          <div data-reveal>
            <span className="kicker">Für Ihre Steuerberatung</span>
            <h2 className="split-title">Fertig für BMD und RZL.</h2>
            <p className="split-lead">Jede Rechnung, jede Ausgabe und jede Zahlung bekommt im Hintergrund ihr Konto nach dem österreichischen Einheitskontenrahmen. Ihre Steuerberatung importiert die Buchungsdatei direkt – statt Belege abzutippen.</p>
            <ul className="feature-list">
              <li><BarChart3 size={18} /><span><b>Umsatzsteuervoranmeldung</b> Monatlich oder vierteljährlich, mit Kennzahlen und Fristen.</span></li>
              <li><FileSpreadsheet size={18} /><span><b>E/A-Rechnung oder Erfolgsübersicht</b> Für Einnahmen-Ausgaben-Rechner und Bilanzierer.</span></li>
              <li><Briefcase size={18} /><span><b>Kontenplan Ihrer Kanzlei</b> Kontenvorschlag nach EKR, frei anpassbar.</span></li>
              <li><Download size={18} /><span><b>Belegliste & offene Posten</b> Alles, was zur Buchungsdatei dazugehört.</span></li>
            </ul>
            <p className="store-note"><Repeat size={15} /> Bisher DATEV? Ihre Steuerberatung bekommt die Daten künftig für BMD oder RZL.</p>
          </div>
          <div data-reveal="scale"><ExportMock /></div>
        </div>
      </section>

      {/* ---------- Neu: Betrieb ---------- */}
      <section id="betrieb" className="section shell">
        <div className="section-head wide" data-reveal>
          <span className="kicker">Neu</span>
          <h2>Zeit, Kassa, Fahrten, Anlagen.<br /><span className="muted-head">Raus aus Excel und Notizbuch.</span></h2>
          <p>Vier Werkzeuge, die direkt in Rechnung, Ausgaben und Gewinn einfließen – in jedem Tarif enthalten.</p>
        </div>
        <div className="ops">
          <article className="tile" data-reveal style={d(0)}>
            <span className="tile-icon"><Clock size={18} /></span>
            <h3>Zeiterfassung</h3>
            <p>Stoppuhr starten, arbeiten, stoppen. Offene Stunden eines Projekts werden mit einem Klick zur Rechnung.</p>
            <div className="op-visual" aria-hidden="true">
              <div className="timer"><i /> 01:24:10</div>
              <div className="op-row"><span>Küche Schneider</span><b>6,5 Std.</b></div>
            </div>
          </article>
          <article className="tile" data-reveal style={d(90)}>
            <span className="tile-icon"><Coins size={18} /></span>
            <h3>Kassabuch</h3>
            <p>Bareinnahmen und -ausgaben mit laufendem Kassastand. Vergangene Tage sind festgeschrieben, korrigiert wird per Storno.</p>
            <div className="op-visual" aria-hidden="true">
              <div className="op-big"><small>Kassastand heute</small>857,00 €</div>
              <div className="op-row"><span>Barverkauf</span><b className="pos">+ 246,00 €</b></div>
            </div>
          </article>
          <article className="tile" data-reveal style={d(180)}>
            <span className="tile-icon"><Car size={18} /></span>
            <h3>Fahrtenbuch</h3>
            <p>Fahrten erfassen, das amtliche Kilometergeld rechnet VYSNER One aus und bucht es monatlich als Ausgabe.</p>
            <div className="op-visual" aria-hidden="true">
              <div className="op-row"><span>Linz → Wels und zurück</span><b>128 km</b></div>
              <div className="op-row"><span>× 0,50 € je km</span><b>64,00 €</b></div>
            </div>
          </article>
          <article className="tile" data-reveal style={d(270)}>
            <span className="tile-icon"><Package size={18} /></span>
            <h3>Anlagen & AfA</h3>
            <p>Laptop, Maschine oder Firmenauto über die Nutzungsdauer abschreiben – mit Halbjahresregel und GWG bis 1.000 €.</p>
            <div className="op-visual afa" aria-hidden="true">
              {[['2026', 50], ['2027', 100], ['2028', 100], ['2029', 50]].map(([y, h]) => (
                <span key={y}><i style={{ height: `${Math.round(Number(h) * 0.7)}px` }} /><small>{y}</small></span>
              ))}
            </div>
          </article>
        </div>
      </section>

      {/* ---------- Branchen ---------- */}
      <section id="branchen" className="section section-soft">
        <div className="shell">
          <div className="section-head" data-reveal>
            <span className="kicker">Für wen</span>
            <h2>Gemacht für Betriebe,<br /><span className="muted-head">nicht für Buchhalter.</span></h2>
            <p>Kleinunternehmer sehen nur, was sie brauchen. GmbH, OG oder KG bekommen UVA, Erfolgsübersicht und offene Posten. Wechselt die Rechtsform, bleiben alle Daten erhalten.</p>
          </div>
          <div className="audience">
            {AUDIENCE.map(({ icon: Icon, title, text, points }, i) => (
              <article key={title} className="tile" data-reveal style={d(i * 90)}>
                <span className="tile-icon"><Icon size={18} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
                <ul className="check-list small">{points.map((x) => <li key={x}><Check size={15} /> {x}</li>)}</ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- App ---------- */}
      <section id="app" className="section section-dark">
        <div className="shell split">
          <div data-reveal="scale" className="phone-wrap"><PhoneMock /></div>
          <div data-reveal>
            <span className="kicker">App für iPhone & Android</span>
            <h2 className="split-title">Ihr Büro in der Hosentasche.</h2>
            <p className="split-lead">Eine eigene App mit denselben Daten wie die Web-Version – was Sie unterwegs anlegen, ist sofort auf allen Geräten.</p>
            <ul className="feature-list">
              <li><FileText size={18} /><span><b>Belege unterwegs</b> Angebot beim Kunden schreiben, Rechnung direkt nach dem Auftrag.</span></li>
              <li><Share2 size={18} /><span><b>PDF teilen</b> Per Mail, WhatsApp oder Drucker – mit einem Tipp.</span></li>
              <li><ScanLine size={18} /><span><b>Lager-Scanner</b> QR-Etiketten mit der Kamera scannen und buchen.</span></li>
              <li><Users size={18} /><span><b>Kunden griffbereit</b> Anrufen, E-Mail schreiben, Route öffnen.</span></li>
            </ul>
            <p className="store-note"><Smartphone size={15} /> Demnächst im App Store und bei Google Play. Bis dahin läuft VYSNER One im Browser jedes Smartphones.</p>
          </div>
        </div>
      </section>

      {/* ---------- Rechnungsdesign ---------- */}
      <section id="rechnungsdesign" className="section">
        <div className="shell">
          <div className="section-head" data-reveal>
            <span className="kicker">Rechnungsdesign</span>
            <h2>Dokumente, die nach Ihrem Unternehmen aussehen.</h2>
            <p>Probieren Sie es direkt hier aus. In VYSNER One kommt Ihr eigenes Logo dazu – der Export ist ein echtes, druckfertiges PDF.</p>
          </div>
          <div data-reveal="scale"><DesignShowcase /></div>
        </div>
      </section>

      {/* ---------- Preise ---------- */}
      <section id="preise" className="section section-soft">
        <div className="shell">
          <div className="section-head center" data-reveal>
            <span className="kicker">Preise</span>
            <h2>Transparent. Fair. Jederzeit kündbar.</h2>
            <p>Starten Sie kostenlos und wechseln Sie erst, wenn VYSNER One Ihnen im Alltag Zeit spart.</p>
          </div>
          <div data-reveal><Pricing /></div>
          <div className="pricing-extras" data-reveal>
            <p><CheckCircle2 size={16} /> <span><b>In jedem Tarif:</b> Bankabgleich, Mahnwesen, Serienrechnungen, Zeiterfassung, Kassabuch, Fahrtenbuch sowie Anlagen & AfA.</span></p>
            <p><Sparkles size={16} /> <span><b>Assistent:</b> liest Beleg-Fotos aus, schreibt E-Mails und beantwortet Fragen zu Ihren Zahlen – Zusatzbuchung um {AI_ADDON.monthly} € pro Monat zzgl. USt., in jedem Tarif.</span></p>
          </div>
          <p className="pricing-note"><ShieldCheck size={16} /> Alle Preise zzgl. gesetzlicher USt. Keine Einrichtungsgebühr, keine Mindestlaufzeit bei monatlicher Zahlung.</p>
          <div className="promises" data-reveal>
            {PROMISES.map(({ icon: Icon, title, text }) => (
              <div key={title}><Icon size={20} /><b>{title}</b><span>{text}</span></div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section id="faq" className="section shell faq-grid">
        <div className="section-head" data-reveal>
          <span className="kicker">Häufige Fragen</span>
          <h2>Gut zu wissen.</h2>
          <p>Ihre Frage ist nicht dabei? Schreiben Sie uns an <a className="link" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> – wir antworten in der Regel am selben Werktag.</p>
        </div>
        <div className="faq" data-reveal>
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section id="kontakt" className="shell cta-wrap">
        <div className="cta" data-reveal="scale">
          <div className="cta-glow" aria-hidden="true" />
          <div className="cta-content">
            <VysnMark height={40} />
            <h2>Weniger Büro. Mehr Überblick.</h2>
            <p>Konto anlegen, Firma einrichten und direkt die erste Rechnung schreiben – im Tarif Start dauerhaft kostenlos, ohne Kreditkarte.</p>
            <div className="hero-actions">
              <Link href="/app" className="btn btn-glow btn-lg">Jetzt kostenlos starten <ArrowRight size={17} /></Link>
            </div>
            <div className="cta-contact">
              <a href={`mailto:${CONTACT_EMAIL}`}><Mail size={15} /> {CONTACT_EMAIL}</a>
              {CONTACT_PHONE ? <a href={telHref(CONTACT_PHONE)}><Phone size={15} /> {CONTACT_PHONE}</a> : null}
            </div>
          </div>
        </div>
      </section>
      </main>

      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
    </div>
  );
}

const FACTS: [string, string][] = [
  ['§ 11 UStG', 'Pflichtangaben, Nummernkreis und 20 / 13 / 10 % automatisch'],
  ['BMD & RZL', 'Buchungsdatei für Ihre Steuerberatung per Klick'],
  ['UVA & E/A', 'Umsatzsteuer und Gewinn jederzeit aktuell'],
  ['0 €', 'Tarif Start – dauerhaft, ohne Kreditkarte'],
];

const JOURNEY = [
  { icon: FileText, title: 'Angebot', text: 'Mit Alternativen, optionalen und monatlichen Positionen. Sagt der Kunde zu, wird daraus die Auftragsbestätigung.' },
  { icon: ReceiptText, title: 'Rechnung', text: 'Mit einem Klick aus dem Angebot, mit QR-Code zum Zahlen – per E-Mail, WhatsApp oder ausgedruckt.' },
  { icon: Landmark, title: 'Zahlung', text: 'Der Bankabgleich ordnet Zahlungen den Rechnungen zu. Wer nicht zahlt, bekommt eine Mahnung.' },
  { icon: Camera, title: 'Belege', text: 'Ausgaben per Foto, Bargeld im Kassabuch, Fahrten im Fahrtenbuch – laufend statt zum Jahresende.' },
  { icon: Briefcase, title: 'Steuerberatung', text: 'UVA und E/A-Rechnung sind aktuell, die Buchungsdatei für BMD oder RZL ist einen Klick entfernt.' },
];

const AUDIENCE = [
  { icon: HardHat, title: 'Handwerk, Bau & Technik', text: 'Vom Aufmaß bis zur Schlussrechnung – mit Stunden je Projekt und Fahrten zum Kunden.', points: ['Angebote mit Alternativen & Lieferscheine', 'Stunden je Projekt direkt abrechnen', 'Fahrtenbuch mit Kilometergeld', 'Material & Lager mit QR-Scanner (zuschaltbar)'] },
  { icon: Briefcase, title: 'Dienstleistung, Beratung & Gesundheit', text: 'Stunden, Pauschalen und laufende Betreuung – vom Einzelunternehmen bis zur GmbH.', points: ['Zeiterfassung mit Stundensatz', 'Serienrechnungen für laufende Betreuung', 'E/A-Rechnung und UVA', 'Versand per E-Mail mit PDF'] },
  { icon: Store, title: 'Handel, Gastro & Kleinunternehmer', text: 'Bargeld, Bestellungen und ein klarer Blick auf Grenzen und Ergebnis.', points: ['Kassabuch mit Kassasturz', 'Hinweis auf die Registrierkassenpflicht', 'Kleinunternehmergrenze im Blick', 'Mehrere Firmen unter einem Login'] },
];

const PROMISES = [
  { icon: Sparkles, title: 'Kostenlos starten', text: 'Tarif Start ohne Zahlungsdaten – so lange Sie wollen.' },
  { icon: Undo2, title: 'Monatlich kündbar', text: 'Keine Mindestlaufzeit bei monatlicher Zahlung.' },
  { icon: Download, title: 'Ihre Daten gehören Ihnen', text: 'Vollständige Sicherung, PDFs und BMD/RZL-Export jederzeit.' },
  { icon: Lock, title: 'Sicher gespeichert', text: 'Verschlüsselte Verbindung, Zugriff nur für Sie und Ihr Team.' },
];

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'VYSNER One',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web, iOS, Android',
  url: SITE_URL,
  description: 'Angebote, Rechnungen, Bankabgleich, Ausgaben, Umsatzsteuervoranmeldung und E/A-Rechnung für österreichische Betriebe aller Branchen – mit Export für BMD und RZL, Zeiterfassung, Kassabuch, Fahrtenbuch und Anlagenverzeichnis.',
  offers: PLAN_OFFERS.map((p) => ({ '@type': 'Offer', name: p.name, price: p.monthly.toFixed(2), priceCurrency: 'EUR' })),
};

function ExportMock() {
  const rows: [string, string, string, string, string][] = [
    ['18.09.', 'RE-2026-0042', '2000', '4000', '3.418,35'],
    ['12.09.', 'Zahlung RE-0041', '2800', '2000', '1.922,41'],
    ['05.09.', 'ER Holzhandel Peer', '5000', '2800', '684,00'],
    ['22.08.', 'Barverkauf KB-0007', '2700', '4000', '336,00'],
  ];
  return (
    <div className="export-mock" aria-hidden="true">
      <div className="export-head">
        <span><small>Export für die Steuerberatung</small><b>3. Quartal 2026</b></span>
        <span className="seg"><i className="on">BMD</i><i>RZL</i></span>
      </div>
      <div className="export-table">
        <div className="export-row export-th"><span>Datum</span><span>Beleg</span><span>Soll</span><span>Haben</span><span>Betrag €</span></div>
        {rows.map(([date, doc, s, h, v]) => (
          <div key={doc} className="export-row"><span>{date}</span><span>{doc}</span><span>{s}</span><span>{h}</span><span>{v}</span></div>
        ))}
      </div>
      <div className="export-uva">
        <div><small>KZ 000 Umsätze</small><b>24.310,00 €</b></div>
        <div><small>KZ 060 Vorsteuer</small><b>1.284,20 €</b></div>
        <div className="hl"><small>KZ 095 Zahllast</small><b>3.577,80 €</b></div>
      </div>
      <div className="export-files">
        {['Buchungen.csv', 'Belegliste.pdf', 'Offene Posten.csv'].map((f) => <span key={f}><Download size={13} /> {f}</span>)}
      </div>
    </div>
  );
}

function PhoneMock() {
  return (
    <div className="phone" aria-hidden="true">
      <div className="phone-notch" />
      <div className="phone-screen">
        <div className="phone-top"><small>Guten Morgen</small><b>Übersicht</b></div>
        <div className="phone-cards">
          <div><small>Offene Rechnungen</small><strong>8.420 €</strong><em className="st st-info">5 offen</em></div>
          <div><small>Umsatz Oktober</small><strong>12.680 €</strong><em className="st st-ok">+9 %</em></div>
        </div>
        <div className="phone-list">
          {[['RE-2026-0042', 'Weiß & Partner', '3.418,35 €'], ['AN-2026-0024', 'Café Morgenrot', '2.332,80 €'], ['LS-2026-0011', 'Familie Schneider', '12 Pos.']].map(([n, c, v]) => (
            <div key={n}><span><b>{n}</b><small>{c}</small></span><strong>{v}</strong></div>
          ))}
        </div>
        <div className="phone-actions"><span><FileSpreadsheet size={14} /> Neuer Beleg</span><span><QrCode size={14} /> Scanner</span></div>
        <div className="phone-tabs">{['Übersicht', 'Belege', 'Kunden', 'Material', 'Mehr'].map((t, i) => <i key={t} className={i === 0 ? 'on' : ''}>{t}</i>)}</div>
      </div>
    </div>
  );
}

function ProductMock() {
  const rows: [string, string, string, string, string][] = [
    ['RE-2026-0042', 'Architekturbüro Weiß & Partner', '18.09.2026', 'Offen', '3.418,35 €'],
    ['RE-2026-0041', 'Café Morgenrot', '12.09.2026', 'Bezahlt', '1.922,41 €'],
    ['RE-2026-0040', 'Praxis Dr. Yilmaz', '04.09.2026', 'Überfällig', '1.190,00 €'],
    ['RE-2026-0039', 'Hausverwaltung Lindner KG', '28.08.2026', 'Bezahlt', '5.106,90 €'],
    ['RE-2026-0038', 'Familie Schneider', '21.08.2026', 'Bezahlt', '2.137,95 €'],
  ];
  return (
    <div className="stage" aria-hidden="true">
      <div className="app-mock">
        <div className="app-mock-side">
          <div className="mock-brand"><VysnMark height={16} /><VysnWordmark height={8} /></div>
          {['Startseite', 'Dokumente', 'Kunden', 'Zeiterfassung', 'Buchführung', 'Bankabgleich', 'Berichte & Steuer'].map((l) => (
            <span key={l} className={l === 'Dokumente' ? 'on' : ''}>{l}</span>
          ))}
        </div>
        <div className="app-mock-main">
          <div className="app-mock-head"><div><small>Verkauf</small><strong>Rechnungen</strong></div><span className="mock-btn">+ Neue Rechnung</span></div>
          <div className="app-mock-stats">
            {[['Offen', '8.420 €', ''], ['Überfällig', '1.190 €', 'bad'], ['Bezahlt 2026', '96.310 €', ''], ['Gestellt 2026', '104.730 €', '']].map(([l, v, c]) => (
              <div key={l}><small>{l}</small><strong className={c}>{v}</strong></div>
            ))}
          </div>
          <div className="app-mock-table">
            {rows.map(([n, c, dt, s, v]) => (
              <div key={n}>
                <span><b>{n}</b><small>{c}</small></span>
                <span className="hide-m">{dt}</span>
                <em className={`st ${s === 'Bezahlt' ? 'st-ok' : s === 'Offen' ? 'st-info' : 'st-bad'}`}>{s}</em>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="float float-a"><Landmark size={18} /><span><small>Bankabgleich</small><b>3 Zahlungen zugeordnet</b></span></div>
      <div className="float float-b"><span><small>Ergebnis 2026</small><b>41.870 €</b></span><div className="spark">{[30, 42, 38, 55, 49, 64, 70, 82].map((h, i) => <i key={i} style={{ height: `${h}%`, ['--i' as string]: i }} />)}</div></div>
    </div>
  );
}

function DashboardMock() {
  return (
    <div className="dash-mock" aria-hidden="true">
      <div className="dash-stats">
        {[['Umsatz 2026', '118.240 €', '+12,4 %'], ['Ergebnis 2026', '41.870 €', 'Marge 35,4 %'], ['Offene Forderungen', '8.420 €', '1 überfällig'], ['Rücklage Steuer & SVS', '14.650 €', 'Schätzung']].map(([l, v, s]) => (
          <div key={l}><small>{l}</small><strong>{v}</strong><span>{s}</span></div>
        ))}
      </div>
      <div className="dash-chart">
        <div className="dash-legend"><span><i className="c1" /> Umsatz</span><span><i className="c2" /> Ausgaben</span></div>
        <div className="dash-bars">
          {[[62, 44], [70, 47], [55, 40], [80, 52], [74, 50], [88, 55], [66, 46], [92, 58], [84, 54]].map(([x, y], i) => (
            <div key={i}><i className="c1" style={{ height: `${x}%` }} /><i className="c2" style={{ height: `${y}%` }} /></div>
          ))}
        </div>
      </div>
    </div>
  );
}
