'use client';

import { useEffect, useState } from 'react';
import { isChunkError, recoverOnce, reloadFresh } from '../lib/recover';

/** Statt eines weißen Bildschirms: verständliche Meldung, Neu laden und die Fehlermeldung für den Support. */
export function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset?: () => void }) {
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    console.error(error);
    if (isChunkError(error) && recoverOnce()) setRecovering(true);
  }, [error]);

  const detail = [error?.message, error?.digest ? `Code ${error.digest}` : ''].filter(Boolean).join(' · ');

  return (
    <div className="error-view" role="alert">
      <div className="error-card">
        <h1>{recovering ? 'Neue Version wird geladen …' : 'Diese Seite konnte nicht geladen werden'}</h1>
        <p>
          {recovering
            ? 'VYSNER One wurde aktualisiert. Die App lädt sich einmal neu.'
            : 'Meist hilft es, die App neu zu laden. Ihre Daten und Ihre Anmeldung bleiben dabei erhalten.'}
        </p>
        {!recovering && (
          <div className="error-actions">
            <button type="button" className="btn btn-primary" onClick={() => { setRecovering(true); reloadFresh(); }}>App neu laden</button>
            {reset && <button type="button" className="btn" onClick={() => reset()}>Erneut versuchen</button>}
          </div>
        )}
        {detail && <p className="error-detail">Fehlermeldung: {detail}</p>}
      </div>
    </div>
  );
}
