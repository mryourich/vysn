/**
 * vysnone.com/reset – entfernt den Offline-Speicher der App und öffnet sie neu.
 * Reines HTML mit eingebettetem Skript: funktioniert auch, wenn Programmdateien defekt im Speicher liegen.
 * Daten, Anmeldung und noch nicht gesendete Änderungen bleiben erhalten.
 */
const HTML = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>VYSNER One wird neu geladen</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#06100b;color:#fff;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:24px">
<main style="max-width:420px;text-align:center">
<h1 style="font-size:22px;margin:0 0 10px">VYSNER One wird neu geladen …</h1>
<p id="msg" style="margin:0;line-height:1.5;opacity:.8">Der Offline-Speicher der App wird geleert. Ihre Daten bleiben erhalten.</p>
<p style="margin:24px 0 0"><a href="/app" style="color:#8fe03a">Weiter zur App</a></p>
</main>
<script>
(async function () {
  try { var regs = navigator.serviceWorker && navigator.serviceWorker.getRegistrations ? await navigator.serviceWorker.getRegistrations() : []; for (var i = 0; i < regs.length; i++) await regs[i].unregister(); } catch (e) {}
  try { var keys = await caches.keys(); for (var j = 0; j < keys.length; j++) if (keys[j].indexOf('vysn-') === 0) await caches.delete(keys[j]); } catch (e) {}
  try { sessionStorage.removeItem('vysn-recovered'); } catch (e) {}
  location.replace('/app');
})();
</script>
</body></html>`;


export function GET() {
  return new Response(HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
