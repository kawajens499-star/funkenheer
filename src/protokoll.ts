// Spieldaten: hält auf dem Gerät fest, wie die letzten Läufe verliefen. Es geht nichts von selbst raus, nur der Spieler gibt den Text weiter.
// Auswerten: node tools/spieldaten.ts DATEI
import { CFG, type Meta } from './config.ts'
import type { Game } from './game.ts'
const KEY = 'funkenheer.log', AKT = 'funkenheer.akt', RAUS = 'funkenheer.raus', MAX = 40, GENAU = 14 // GENAU = so viele Läufe behalten Lenkspur und Entscheidungen
export interface Lauf {
  v: number; n: number; st: number; tr: string; me: string; rs: string // Version, Level, Schädelstufe, Trupp mit Stufen, Hauptmann, Runen
  t: number; w: 0 | 1 | 2; c: number; p: number; b: number // Sekunden, verloren/gewonnen/abgebrochen, Leute am Ende, Weg in %, Finale in % übrig
  k: number[]; e: (string | number)[]; l: Record<string, number>; f: [number, number]; r: number // Kurzfassung. k = je Sekunde: Weg, Seite x10, Leute; Ereignisse; Verluste nach Ursache; Bilder/s Schnitt und tiefster; Anteil Zeit mit Lenken in %
  i: number; sd: number; x?: string; w3?: number[]; z?: (number | string)[][]; o?: number[][]; u?: number; v5?: (number | string)[]; pf?: number // v5 = [Weg, Grund, Leute] je Verlust, pf = perfekt ausgewichen. Laufnummer, Startleute, Lenkspur 5x je Sekunde, Wischer [Anzahl, Weg, schnellster], Tore, Fässer und Käfige, Urteil, wie beendet
}
const kurz: Record<string, string> = { gateGood: 'T', gateBad: 'R', barrelBreak: 'F', crash: 'X', bomb: 'P', ram: 'S', perfect: '!', ally: 'A', holdIn: 'H', holdOut: 'h', guardIn: 'G', guardDead: 'g', chase: 'J', chaseEnd: 'j', cartDead: 'K', cartHome: 'k', bossIn: 'B', bossDead: 'b', fenceBreak: 'Z', upgrade: 'W' }
let weg: Record<string, number> = {}, spur = 0, spurX = 0, dreh = 0, zug = 0, richt = 0, letzteLenkung = 0; const gesehen = new Map<number, number[]>(), tore = new Set<number>()
let L: Lauf | null = null, next = 0, lastX = 0, moved = 0, ticks = 0, fpsSum = 0, fpsN = 0, low = 999
const alle = (): Lauf[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] } }
const nummer = () => { const a = alle(); return (a.length ? a[a.length - 1].i ?? a.length : 0) + 1 }
export function anfang(g: Game, m: Meta, v: number, stufe: number) {
  L = { v, n: g.level.n, st: stufe, tr: m.squad.map(k => k + m.lv[k]).join('+'), me: 'h' + m.camp, rs: Object.entries(m.runes).map(([k, n]) => k + n).join(' '), t: 0, w: 2, c: 0, p: 0, b: 100, k: [], e: [], l: {}, f: [0, 0], r: 0, v5: [], i: nummer(), sd: g.count, x: '', w3: [0, 0, 0], z: [], o: [] }
  weg = {}; spur = spurX = zug = richt = letzteLenkung = 0; gesehen.clear(); tore.clear()
  next = ticks = moved = fpsSum = fpsN = 0; low = 999; lastX = g.targetX
}
export function takt(g: Game, fps: number) {
  if (!L || g.phase === 'ready') return; ticks++; if (Math.abs(g.targetX - lastX) > .02) moved++; lastX = g.targetX
  genau(g); if (g.time < next) return; next = g.time + 1; L.k.push(Math.round(g.dist), Math.round(g.x * 10), g.count); if (g.time > 2 && fps > 0) { fpsSum += fps; fpsN++; low = Math.min(low, fps) }
}
/** Lenkspur, Wischer, jede Torwahl und was man liegen lässt */
function genau(g: Game) {
  const R = L!, dx = g.targetX - dreh; dreh = g.targetX
  for (const k in g.lost) { const n = g.lost[k as keyof typeof g.lost]! - (weg[k] ?? 0); if (n > 0) { weg[k] = (weg[k] ?? 0) + n; const V = R.v5!, l = V.length; if (l && V[l - 2] === k && Math.round(g.dist) - +V[l - 3] < 4) V[l - 1] = +V[l - 1] + n; else if (l < 180) V.push(Math.round(g.dist), k, n) } } R.pf = g.perfects
  if (Math.abs(dx) > .004) { const s = Math.sign(dx); if (s !== richt) { if (Math.abs(zug) > .4) { R.w3![0]++; R.w3![1] += Math.abs(zug) } zug = 0; richt = s } zug += dx; R.w3![2] = Math.max(R.w3![2], Math.round(Math.abs(dx) * 60)); if (Math.abs(dx) > .03) letzteLenkung = g.dist } else if (Math.abs(zug) > .4) { R.w3![0]++; R.w3![1] += Math.abs(zug); zug = 0 }
  if (g.time >= spur && R.x!.length < 900) { spur += .2; const v = Math.max(-40, Math.min(40, Math.round(g.targetX * 10) - spurX)); spurX += v; R.x += String.fromCharCode(79 + v) }
  for (const t of g.things) {
    const d = t.f - g.dist
    if (t.type === 'gates' && !tore.has(t.id) && d - g.rz * .5 < .5) { tore.add(t.id); if (t.panels.length && R.z!.length < 90) { const i = t.panels.findIndex(p => g.x > p.x0 - .1 && g.x <= p.x1 + .1); R.z!.push([Math.round(t.f), i, +Math.max(0, t.f - letzteLenkung).toFixed(0), g.count, ...t.panels.map(p => (p.def.op === 'mul' ? 'x' + p.def.n : p.def.op === 'weapon' ? 'W' : Math.round(p.value)))]) } }
    else if (t.type === 'barrel' && !t.bomb && d < 30 && d > -1.9) gesehen.set(t.id, [Math.round(t.f), Math.round(t.x * 10), t.look === 'kaefig' ? 1 : t.look === 'eis' ? 2 : t.look === 'truhe' ? 3 : 0, Math.max(0, Math.round(t.hp / t.max * 100))])
  }
  for (const [id, o] of gesehen) if (!g.things.some(t => t.id === id) || o[0] < g.dist - 2) { if (R.o!.length < 60) R.o!.push([...o.slice(0, 3), g.things.some(t => t.id === id) ? o[3] : 0]); gesehen.delete(id) }
}
/** Was zwischen den Läufen passiert: Käufe, Truppwechsel, Neustart, Pause */
const start = Date.now()
export function tat(was: string, wert: string | number = '') { try { const a = JSON.parse(localStorage.getItem(AKT) ?? '[]'); a.push([Math.round(start / 6e4), Math.round((Date.now() - start) / 1000), was, wert]); localStorage.setItem(AKT, JSON.stringify(a.slice(-160))) } catch { /* egal */ } }
/** Urteil zum letzten Lauf: -1 zu leicht, 0 gut, 1 zu schwer */
export function urteil(u: number) { const a = alle(); if (a.length) { a[a.length - 1].u = u; try { localStorage.setItem(KEY, JSON.stringify(a)) } catch { /* egal */ } } }
export function ereignis(e: string, g: Game, n: number) { if (L && e in kurz && L.e.length < 240) L.e.push(kurz[e], Math.round(g.time), Math.round(n) || 0) }
export function ende(g: Game, abbruch = false) {
  if (!L) return; L.w3![1] = Math.round(L.w3![1]); const b = g.boss; Object.assign(L, { t: Math.round(g.time), w: abbruch ? 2 : g.phase === 'win' ? 1 : 0, c: g.count, p: Math.round(Math.min(1, g.dist / g.level.bossAt) * 100), b: b ? Math.round(b.hp / b.max * 100) : 100, l: Object.fromEntries(Object.entries(g.lost).map(([k, v]) => [k, Math.round(v!)])), f: [fpsN ? Math.round(fpsSum / fpsN) : 0, low === 999 ? 0 : low], r: ticks ? Math.round(moved / ticks * 100) : 0 })
  if (L.t > 2) try { localStorage.setItem(KEY, JSON.stringify([...alle(), L].slice(-MAX).map((q, i, A) => { if (i < A.length - GENAU) { delete q.x; delete q.z; delete q.o; delete q.v5 } return q }))) } catch { /* egal */ } L = null
}
const raus = () => +(localStorage.getItem(RAUS) ?? 0)
/** Läufe, die noch nicht geteilt wurden. Gibt es keine neuen, die letzten zehn */
const neue = () => { const a = alle(), n = a.filter(l => (l.i ?? 0) > raus()); return n.length ? n : a.slice(-10) }
/** Läufe nach Nummer i, fürs Senden */
export const ungesendet = (i: number) => alle().filter(l => (l.i ?? 0) > i)
export const taten = (): unknown[] => { try { return JSON.parse(localStorage.getItem(AKT) ?? '[]') } catch { return [] } }
export const anzahl = () => neue().length
export function geteilt() { const a = alle(); try { localStorage.setItem(RAUS, String(a[a.length - 1]?.i ?? 0)) } catch { /* egal */ } }
/** Alles in einen Textblock packen, den man in den Chat einfügen kann */
export async function packen(stand: unknown): Promise<string> {
  const roh = new TextEncoder().encode(JSON.stringify({ stand, bild: [innerWidth, innerHeight, devicePixelRatio], tempo: CFG.run.speed, q: +(localStorage.getItem('funkenheer.q') ?? 1), laeufe: neue(), taten: JSON.parse(localStorage.getItem(AKT) ?? '[]') }))
  const z = new Uint8Array(await new Response(new Blob([roh]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let s = ''; for (const x of z) s += String.fromCharCode(x)
  return `Heerbert Spieldaten\nRB1:${btoa(s)}:ENDE`
}
/** Teilen-Menü der App, sonst des Browsers, sonst Zwischenablage. Liefert, was geklappt hat */
export async function teilen(text: string): Promise<'geteilt' | 'kopiert' | ''> {
  const app = (window as unknown as { App?: { teilen(t: string): void } }).App; if (app) { app.teilen(text); return 'geteilt' }
  try { await navigator.clipboard.writeText(text); return 'kopiert' } catch { /* nächster Weg */ }
  const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy') } catch { /* nichts */ } a.remove(); return ok ? 'kopiert' : ''
}
