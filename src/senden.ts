// Schickt Läufe an den eigenen Speicher, aber nur nach einem ausdrücklichen Ja. Ausschalten löscht auch, was schon dort liegt.
import fern from './fern.json' with { type: 'json' }
import { taten, ungesendet } from './protokoll.ts'
const JA = 'funkenheer.mitschicken', ID = 'funkenheer.id', BIS = 'funkenheer.fern', WEG = 'funkenheer.weg'
const ORTE = ['funkenheer.invalid', 'kawajens499-star.github.io'] // App und iPhone-Seite. Anderswo wird weder gefragt noch gesendet
const ZIEL = (window as unknown as { FERN?: string }).FERN ?? (ORTE.includes(location.hostname) ? fern.url : '')
const lies = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }, merk = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch { /* egal */ } }
export const kannSenden = () => !!ZIEL
export const erlaubt = () => lies(JA) === 'ja'
export const zuFragen = () => { if (!ZIEL || lies(JA)) return false; try { localStorage.setItem('funkenheer.probe', '1'); localStorage.removeItem('funkenheer.probe'); return true } catch { return false } } // ohne Speicher käme die Frage jedes Mal
export function erlaube(ja: boolean) {
  if (ja === erlaubt()) { merk(JA, ja ? 'ja' : 'nein'); return } merk(JA, ja ? 'ja' : 'nein')
  if (ja) { merk(ID, [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('')); merk(BIS, String(Math.max(0, ...ungesendet(0).map(l => l.i)))) } // was vor dem Ja war, bleibt auf dem Gerät
  else { const alt = lies(ID); if (alt) merk(WEG, [...(lies(WEG) ?? '').split(' ').filter(Boolean), alt].join(' ')); merk(ID, null); merk(BIS, null) }
}
const post = async (weg: string, d: unknown) => { const a = new AbortController(), t = setTimeout(() => a.abort(), 15000); try { return (await fetch(ZIEL + weg, { method: 'POST', body: JSON.stringify(d), headers: { 'content-type': 'text/plain' }, credentials: 'omit', referrerPolicy: 'no-referrer', signal: a.signal })).status } catch { return 0 } finally { clearTimeout(t) } }
let laeuft = false, pause = 0
/** Holt nach, was noch fehlt. Ohne Netz bleibt alles liegen bis zum nächsten Mal */
export async function senden(v: number, name: string, stand: unknown) {
  if (!ZIEL || laeuft || Date.now() < pause) return; laeuft = true
  try {
    for (const id of (lies(WEG) ?? '').split(' ').filter(Boolean)) { if (await post('/weg', { id }) !== 200) { pause = Date.now() + 60000; return } const rest = (lies(WEG) ?? '').split(' ').filter(x => x && x !== id); merk(WEG, rest.length ? rest.join(' ') : null) }
    for (let i = 0; i < 6 && erlaubt(); i++) {
      const id = lies(ID), L = ungesendet(+(lies(BIS) ?? 0)).slice(0, 8); if (!id || !L.length) return
      const s = await post('/laeufe', { id, v, name, stand, bild: [innerWidth, innerHeight, devicePixelRatio], q: +(lies('funkenheer.q') ?? 1), laeufe: L, taten: taten().slice(-40) })
      if (lies(ID) !== id) return // inzwischen ausgeschaltet
      if (s !== 200 && s !== 400 && s !== 413) { pause = Date.now() + (s === 429 ? 3600000 : 60000); return }
      merk(BIS, String(L[L.length - 1].i))
    }
  } finally { laeuft = false }
}
