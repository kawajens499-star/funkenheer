// Spielt aus dem Speicher des Geräts. Eine neue Fassung löst die alte erst ab, wenn sie ganz geladen ist.
const V = 'rammbock-23-4ca580c2', G = 26080975, H = '4ca580c261ed1612b97fe20f1fc9bd0a41b29cae9d37f0c5aaa2f31da5d3f25d';
// Update: neue Fassung im Hintergrund laden und prüfen, erst dann übernehmen. Klappt das nicht, lädt sie die Startseite. Beim allerersten Mal lädt immer die Startseite, mit Balken
const laden = async () => {
  if (!(await caches.keys()).some(k => k.startsWith('rammbock-') && k !== V)) return;
  const r = await fetch('spiel.bin?' + V); if (!r.ok) return; const d = await r.arrayBuffer(); if (d.byteLength !== G) return;
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', d))].map(x => x.toString(16).padStart(2, '0')).join(''); if (h !== H) return;
  const html = await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  await (await caches.open(V)).put('spiel', new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } }));
};
addEventListener('install', e => e.waitUntil(laden().catch(() => 0).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil((async () => {
  if (await caches.has(V) && await (await caches.open(V)).match('spiel')) for (const k of await caches.keys()) if (k.startsWith('rammbock-') && k !== V) await caches.delete(k);
  await clients.claim();
})()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || e.request.mode !== 'navigate' || !u.href.startsWith(registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(V), r = await c.match('spiel'); if (r) return r;
    const alt = async () => { for (const k of await caches.keys()) if (k.startsWith('rammbock-') && k !== V) { const a = await (await caches.open(k)).match('spiel'); if (a) return a; } };
    try { const n = await fetch(e.request, { cache: 'no-cache' }); if (n.ok) return n; return await alt() || n; } catch (x) { const a = await alt(); if (a) return a; throw x; }
  })());
});
