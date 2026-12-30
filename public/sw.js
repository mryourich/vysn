/* VYSNER One – Service Worker für den Offline-Modus
 *
 * - Programmdateien (/_next/static, unveränderlich) bleiben auf dem Gerät (cache-first).
 * - Seiten des Arbeitsbereichs (/app/…): Netz zuerst, bei Funkloch der zuletzt geladene Stand.
 * - Daten (Supabase), API-Routen, Zahlungen: nie aus dem Cache – Offline-Daten verwaltet die App selbst.
 *
 * Version kommt aus der Registrierungs-URL (/sw.js?v=<build>); eine neue Version
 * lädt alles neu und räumt die alten Caches weg.
 */
const VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
const PAGES = `vysn-pages-${VERSION}`;
const STATIC = `vysn-static-${VERSION}`;
const APP_PAGES = [
  '/app', '/app/angebote', '/app/angebote/bearbeiten', '/app/rechnungen', '/app/rechnungen/bearbeiten', '/app/kunden',
  '/app/auftragsbestaetigungen', '/app/auftragsbestaetigungen/bearbeiten', '/app/lieferscheine', '/app/lieferscheine/bearbeiten',
  '/app/bestellungen', '/app/bestellungen/bearbeiten',
  '/app/material', '/app/scan', '/app/ausgaben', '/app/guv', '/app/export', '/app/firma', '/app/design',
  '/app/einstellungen', '/app/team', '/app/tarif', '/app/konto', '/app/erweiterungen',
];
const ASSETS = [
  '/manifest.webmanifest', '/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png',
  // PDF-Schriften, damit PDFs auch offline entstehen
  '/fonts/pdf/LiberationSans-Regular.ttf', '/fonts/pdf/LiberationSans-Bold.ttf', '/fonts/pdf/LiberationSerif-Regular.ttf',
  '/fonts/pdf/LiberationSerif-Bold.ttf', '/fonts/pdf/LiberationMono-Regular.ttf', '/fonts/pdf/LiberationMono-Bold.ttf',
];
const NETWORK_TIMEOUT = 4000;
// Vorab-Speichern: wenige Anfragen gleichzeitig, jede mit Zeitlimit – die Installation darf nie hängen bleiben
const PRECACHE_PARALLEL = 4;
const PRECACHE_TIMEOUT = 15000;
const INSTALL_BUDGET = 45000;

const rscKey = (path) => `${path}?__vysn_rsc=1`;
// Nur vollständige Dateipfade: die Seitendaten im HTML sind in Stücke zerlegt, abgeschnittene Pfade ergäben 404
const staticUrls = (html) => [...new Set(html.match(/\/_next\/static\/[\w\-./~%]+\.(?:js|css|woff2?|ttf|otf|png|jpe?g|svg|webp|avif|ico)(?=["'\s)\\]|$)/g) || [])];

/** Lädt eine Adresse und legt sie im Cache ab. Ergebnis: HTML-Text (wantText), '' bei Erfolg, null bei Fehler. */
async function store(cache, key, url, init, wantText = false) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), PRECACHE_TIMEOUT);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    if (!res.ok || res.type !== 'basic') {
      // Antwort verwerfen, damit die Verbindung sofort wieder frei ist
      if (res.body) res.body.cancel().catch(() => {});
      return null;
    }
    const text = wantText ? await res.clone().text() : '';
    await cache.put(key, res);
    return text;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Arbeitet eine Liste mit begrenzter Parallelität ab. */
async function pool(items, worker) {
  const queue = [...items];
  const run = async () => { while (queue.length) await worker(queue.shift()); };
  await Promise.all(Array.from({ length: Math.min(PRECACHE_PARALLEL, queue.length) }, run));
}

async function precache() {
  const pages = await caches.open(PAGES);
  const assets = await caches.open(STATIC);
  const chunks = new Set();
  await pool(APP_PAGES, async (path) => {
    const html = await store(pages, path, path, { credentials: 'same-origin', cache: 'no-store' }, true);
    if (html === null) return; // einzelne Seite später
    staticUrls(html).forEach((u) => chunks.add(u));
    // Seitendaten für die Navigation innerhalb der App (React Server Components)
    await store(pages, rscKey(path), path, { credentials: 'same-origin', cache: 'no-store', headers: { RSC: '1' } });
  });
  await pool([...chunks, ...ASSETS], async (u) => {
    if (!(await assets.match(u))) await store(assets, u, u, { credentials: 'same-origin' });
  });
}

self.addEventListener('install', (event) => {
  // Höchstens INSTALL_BUDGET warten – danach übernimmt die neue Version trotzdem, der Rest wird beim Benutzen gespeichert
  const budget = new Promise((resolve) => setTimeout(resolve, INSTALL_BUDGET));
  event.waitUntil(Promise.race([precache().catch(() => {}), budget]).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = new Set([PAGES, STATIC]);
    for (const key of await caches.keys()) if (key.startsWith('vysn-') && !keep.has(key)) await caches.delete(key);
    await self.clients.claim();
  })());
});

// Die App meldet bereits geladene Programmdateien (z. B. nachgeladene PDF-Bibliothek)
self.addEventListener('message', (event) => {
  const msg = event.data || {};
  if (msg.type === 'cache-urls' && Array.isArray(msg.urls)) {
    const urls = msg.urls.filter((u) => typeof u === 'string' && u.startsWith('/_next/static/')).slice(0, 200);
    event.waitUntil(caches.open(STATIC).then((c) => pool(urls, async (u) => {
      if (!(await c.match(u))) await store(c, u, u, { credentials: 'same-origin' });
    })));
  }
});

const withTimeout = (promise, ms) => new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('timeout')), ms);
  promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
});

async function pageResponse(request) {
  const url = new URL(request.url);
  const cache = await caches.open(PAGES);
  try {
    const res = await withTimeout(fetch(request), NETWORK_TIMEOUT);
    if (res.ok && res.type === 'basic') cache.put(url.pathname, res.clone());
    return res;
  } catch {
    return (await cache.match(url.pathname)) || (await cache.match('/app')) || new Response(
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Offline</title><body style="font-family:system-ui;padding:32px;background:#070b16;color:#fff"><h1>Keine Verbindung</h1><p>VYSNER One konnte diese Seite noch nicht auf dem Gerät speichern. Bitte einmal mit Internet öffnen.</p>',
      { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } },
    );
  }
}

// Seitendaten bei Navigation innerhalb der App: Netz zuerst, offline der gespeicherte Stand.
// Die Seiten sind statisch – ihre Daten hängen nicht vom Navigationszustand ab.
async function rscResponse(request) {
  const url = new URL(request.url);
  const cache = await caches.open(PAGES);
  try {
    const res = await withTimeout(fetch(request), NETWORK_TIMEOUT);
    if (res.ok && !request.headers.get('Next-Router-Prefetch')) cache.put(rscKey(url.pathname), res.clone());
    return res;
  } catch {
    const hit = await cache.match(rscKey(url.pathname), { ignoreVary: true });
    if (hit) return hit;
    throw new Error('offline');
  }
}

async function staticResponse(request) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Supabase, Stripe usw. nie anfassen
  if (url.pathname.startsWith('/_next/static/') || ASSETS.includes(url.pathname)) {
    event.respondWith(staticResponse(request));
    return;
  }
  const isApp = url.pathname === '/app' || url.pathname.startsWith('/app/');
  // Seitenaufruf der App bzw. Seitendaten bei Navigation innerhalb der App
  if (isApp && request.mode === 'navigate') event.respondWith(pageResponse(request));
  else if (isApp && request.headers.get('RSC') === '1') event.respondWith(rscResponse(request));
});
