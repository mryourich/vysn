import type { Metadata, Viewport } from 'next';
import { Inter, Sora } from 'next/font/google';
import './globals.css';
import { SITE_URL } from '../lib/site';

const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const display = Sora({ subsets: ['latin'], variable: '--font-display-face', display: 'swap', weight: ['400', '500', '600', '700'] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'VYSNER One – Rechnungen, Buchhaltung & BMD/RZL-Export für Österreich',
  description: 'Angebote, Rechnungen, Bankabgleich, Belege, UVA und E/A-Rechnung für österreichische Betriebe jeder Branche und Rechtsform – mit Export für BMD und RZL. Dazu Zeiterfassung, Kassabuch, Fahrtenbuch und Anlagen & AfA. Kostenlos starten.',
  keywords: ['Rechnungsprogramm', 'Angebote schreiben', 'Rechnungen schreiben', 'Rechnungsprogramm Österreich', 'BMD Export', 'RZL Export', 'DATEV Alternative Österreich', 'UVA', 'Einnahmen-Ausgaben-Rechnung', 'Kleinunternehmer', 'Lagerverwaltung'],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'de_AT',
    siteName: 'VYSNER One',
    title: 'VYSNER One – Rechnungen, Buchhaltung & BMD/RZL-Export für Österreich',
    description: 'Angebote, Rechnungen, Bankabgleich, UVA und E/A-Rechnung mit Export für BMD und RZL – für österreichische Betriebe jeder Branche.',
    images: ['/og.png'],
  },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#06100b' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" className={`${sans.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
