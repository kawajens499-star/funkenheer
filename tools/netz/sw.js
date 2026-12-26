// Spielt aus dem Speicher des Geräts. Eine neue Fassung löst die alte erst ab, wenn sie ganz geladen ist.
const V = '@V@';
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || e.request.mode !== 'navigate' || !u.href.startsWith(registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(V), r = await c.match('spiel'); if (r) return r;
    const alt = async () => { for (const k of await caches.keys()) if (k.startsWith('rammbock-') && k !== V) { const a = await (await caches.open(k)).match('spiel'); if (a) return a; } };
    try { const n = await fetch(e.request, { cache: 'no-cache' }); if (n.ok) return n; return await alt() || n; } catch (x) { const a = await alt(); if (a) return a; throw x; }
  })());
});
