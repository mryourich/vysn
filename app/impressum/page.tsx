import type { Metadata } from 'next';
import { LegalPage, orBlank } from '../../components/site/legal-page';
import { OPERATOR } from '../../lib/legal';
import '../site.css';

export const metadata: Metadata = { title: 'Impressum – VYSNER One' };

export default function ImpressumPage() {
  const o = OPERATOR;
  return (
    <LegalPage title="Impressum">
      <p>Informationen gemäß § 5 E-Commerce-Gesetz, § 14 Unternehmensgesetzbuch und Offenlegung gemäß § 25 Mediengesetz.</p>
      <h2>Betreiber</h2>
      <p>{orBlank(o.name, 'Firmenwortlaut')}{o.legalForm ? <><br />{o.legalForm}</> : null}<br />{orBlank(o.street, 'Straße Hausnummer')}<br />{orBlank(o.zipCity, 'PLZ Ort')}<br />{o.country}</p>
      <h2>Vertreten durch</h2>
      <p>{orBlank(o.representative, 'Inhaber bzw. Geschäftsführung')}</p>
      <h2>Kontakt</h2>
      <p>E-Mail: <a className="link" href={`mailto:${o.email}`}>{o.email}</a>{o.phone ? <><br />Telefon: {o.phone}</> : null}</p>
      {o.vatId ? <><h2>UID-Nummer</h2><p>{o.vatId}</p></> : null}
      {o.registerNumber ? <><h2>Firmenbuch</h2><p>Firmenbuchnummer: {o.registerNumber}<br />Firmenbuchgericht: {orBlank(o.registerCourt, 'Landesgericht')}</p></> : null}
      <h2>Gewerbe und Aufsicht</h2>
      <p>Unternehmensgegenstand: Entwicklung und Betrieb von Software für Unternehmen<br />
        Gewerbe: {o.trade}<br />
        Gewerbebehörde: {orBlank(o.authority, 'Bezirkshauptmannschaft bzw. Magistrat')}<br />
        {o.chamber ? <>Mitglied der {o.chamber}<br /></> : null}
        Anwendbare Rechtsvorschriften: Gewerbeordnung, abrufbar unter <a className="link" href="https://www.ris.bka.gv.at" target="_blank" rel="noreferrer">www.ris.bka.gv.at</a></p>
      <h2>Offenlegung nach § 25 Mediengesetz</h2>
      <p>Medieninhaber: {orBlank(o.name, 'Firmenwortlaut')}. Grundlegende Richtung: Information über die Software VYSNER One und ihre Funktionen.</p>
      <h2>Streitbeilegung</h2>
      <p>Wir sind nicht verpflichtet und nicht bereit, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen. Bei Fragen oder Beschwerden erreichen Sie uns jederzeit unter {o.email}.</p>
      <h2>Haftung für Inhalte und Links</h2>
      <p>Die Inhalte dieser Website wurden sorgfältig erstellt. Für Richtigkeit, Vollständigkeit und Aktualität übernehmen wir keine Gewähr. Für Inhalte verlinkter fremder Websites sind ausschließlich deren Betreiber verantwortlich.</p>
    </LegalPage>
  );
}
