// Nimmt Spieldaten von Heerbert an. Kann nur ablegen und löschen, nie etwas herausgeben. Gelesen wird über das Cloudflare-Konto (tools/daten.mjs).
// Es werden weder Netzadresse noch Standort oder Gerätekennung gespeichert, nur die Zufallsnummer, die das Spiel nach dem Ja erzeugt.
const KOPF = { 'access-control-allow-origin': '*', 'cache-control': 'no-store' }, MAX = 120000, PRO_TAG = 400, GESAMT = 20000, TAGE = 180
const sag = (s, t = '') => new Response(t, { status: s, headers: KOPF })
export default {
  async fetch(q, env) {
    if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...KOPF, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type' } })
    const weg = new URL(q.url).pathname; if (q.method !== 'POST' || !['/laeufe', '/weg'].includes(weg)) return sag(404)
    if (+(q.headers.get('content-length') ?? 0) > MAX) return sag(413)
    const text = await q.text(); if (text.length > MAX) return sag(413)
    let d; try { d = JSON.parse(text) } catch { return sag(400) }
    if (!d || typeof d.id !== 'string' || !/^[0-9a-f]{32}$/.test(d.id)) return sag(400)
    if (weg === '/weg') { await env.DB.prepare('DELETE FROM laeufe WHERE spieler = ?').bind(d.id).run(); return sag(200, 'weg') }
    if (!Number.isInteger(d.v) || !Array.isArray(d.laeufe) || d.laeufe.length > 14) return sag(400)
    const jetzt = Math.floor(Date.now() / 1000), z = await env.DB.prepare('SELECT count(*) AS alle, coalesce(sum(spieler = ?), 0) AS eigene FROM laeufe WHERE zeit > ?').bind(d.id, jetzt - 86400).first()
    if (z.eigene >= PRO_TAG || z.alle >= GESAMT) return sag(429)
    await env.DB.prepare('INSERT INTO laeufe (zeit, spieler, version, daten) VALUES (?, ?, ?, ?)').bind(jetzt, d.id, d.v, text).run()
    if (Math.random() < .02) await env.DB.prepare('DELETE FROM laeufe WHERE zeit < ?').bind(jetzt - TAGE * 86400).run()
    return sag(200, 'da')
  },
}
