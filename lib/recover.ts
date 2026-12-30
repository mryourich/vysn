/**
 * Wiederherstellung nach Ladefehlern: entfernt den Offline-Speicher der App
 * (Service Worker und dessen Caches). Daten, Anmeldung und noch nicht gesendete
 * Änderungen bleiben unberührt – sie liegen in localStorage und IndexedDB.
 */
export async function resetAppCache(): Promise<void> {
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations?.()) || [];
    await Promise.all(regs.map((r) => r.unregister()));
  } catch { /* nicht verfügbar */ }
  try {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('vysn-')).map((k) => caches.delete(k)));
  } catch { /* nicht verfügbar */ }
}

/** Programmteil konnte nicht geladen werden – typisch nach einem Update mit veraltetem Speicher. */
export const isChunkError = (error: unknown) => {
  const e = error as { name?: string; message?: string } | null;
  return e?.name === 'ChunkLoadError'
    || /Loading (CSS )?chunk|ChunkLoadError|dynamically imported module|Importing a module script failed|error loading dynamically/i.test(e?.message || '');
};

const RECOVERED = 'vysn-recovered';

/** Einmal je Sitzung automatisch neu laden (verhindert Endlosschleifen). */
export function recoverOnce(): boolean {
  try {
    if (sessionStorage.getItem(RECOVERED)) return false;
    sessionStorage.setItem(RECOVERED, String(Date.now()));
  } catch { return false; }
  resetAppCache().finally(() => window.location.reload());
  return true;
}

export function reloadFresh() {
  resetAppCache().finally(() => window.location.reload());
}
