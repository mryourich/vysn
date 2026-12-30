'use client';

import { useEffect } from 'react';
import { isChunkError, recoverOnce, reloadFresh } from '../lib/recover';

/** Letzte Auffangstufe (Fehler im Grundgerüst) – eigene Stile, weil globals.css hier nicht geladen ist. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
    if (isChunkError(error)) recoverOnce();
  }, [error]);
  const detail = [error?.message, error?.digest ? `Code ${error.digest}` : ''].filter(Boolean).join(' · ');
  return (
    <html lang="de">
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f6f5f1', color: '#0b1220', fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif', padding: 20 }}>
        <div role="alert" style={{ maxWidth: 440, background: '#fff', border: '1px solid #e4e0d8', borderRadius: 16, padding: 28 }}>
          <h1 style={{ fontSize: 22, margin: '0 0 8px' }}>Diese Seite konnte nicht geladen werden</h1>
          <p style={{ margin: '0 0 20px', lineHeight: 1.5, color: '#3b4252' }}>Meist hilft es, die App neu zu laden. Ihre Daten und Ihre Anmeldung bleiben dabei erhalten.</p>
          <button type="button" onClick={reloadFresh} style={{ background: '#13873e', color: '#fff', border: 0, borderRadius: 10, padding: '12px 18px', fontSize: 15, fontWeight: 600, cursor: 'pointer' }}>App neu laden</button>
          {detail && <p style={{ margin: '18px 0 0', fontSize: 12, color: '#6b7280', wordBreak: 'break-word' }}>Fehlermeldung: {detail}</p>}
        </div>
      </body>
    </html>
  );
}
