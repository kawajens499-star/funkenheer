// Spieldaten: hält auf dem Gerät fest, wie die letzten Läufe verliefen. Es geht nichts von selbst raus, nur der Spieler gibt den Text weiter.
// Auswerten: node tools/spieldaten.ts DATEI
import { CFG, type Meta } from './config.ts'
import type { Game } from './game.ts'
const KEY = 'funkenheer.log', MAX = 40
export interface Lauf {
  v: number; n: number; st: number; tr: string; me: string; rs: string // Version, Level, Schädelstufe, Trupp mit Stufen, Hauptmann, Runen
  t: number; w: 0 | 1 | 2; c: number; p: number; b: number // Sekunden, verloren/gewonnen/abgebrochen, Leute am Ende, Weg in %, Finale in % übrig
  k: number[]; e: (string | number)[]; l: Record<string, number>; f: [number, number]; r: number // je Sekunde: Weg, Seite x10, Leute; Ereignisse; Verluste nach Ursache; Bilder/s Schnitt und tiefster; Anteil Zeit mit Lenken in %
}
const kurz: Record<string, string> = { gateGood: 'T', gateBad: 'R', barrelBreak: 'F', crash: 'X', bomb: 'P', ram: 'S', perfect: '!', ally: 'A', holdIn: 'H', holdOut: 'h', guardIn: 'G', guardDead: 'g', chase: 'J', chaseEnd: 'j', cartDead: 'K', cartHome: 'k', bossIn: 'B', bossDead: 'b', fenceBreak: 'Z', upgrade: 'W' }
let L: Lauf | null = null, next = 0, lastX = 0, moved = 0, ticks = 0, fpsSum = 0, fpsN = 0, low = 999
const alle = (): Lauf[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] } }
export function anfang(g: Game, m: Meta, v: number, stufe: number) {
  L = { v, n: g.level.n, st: stufe, tr: m.squad.map(k => k + m.lv[k]).join('+'), me: 'h' + m.camp, rs: Object.entries(m.runes).map(([k, n]) => k + n).join(' '), t: 0, w: 2, c: 0, p: 0, b: 100, k: [], e: [], l: {}, f: [0, 0], r: 0 }
  next = ticks = moved = fpsSum = fpsN = 0; low = 999; lastX = g.targetX
}
export function takt(g: Game, fps: number) {
  if (!L || g.phase === 'ready') return; ticks++; if (Math.abs(g.targetX - lastX) > .02) moved++; lastX = g.targetX
  if (g.time < next) return; next = g.time + 1; L.k.push(Math.round(g.dist), Math.round(g.x * 10), g.count); if (g.time > 2 && fps > 0) { fpsSum += fps; fpsN++; low = Math.min(low, fps) }
}
export function ereignis(e: string, g: Game, n: number) { if (L && e in kurz && L.e.length < 240) L.e.push(kurz[e], Math.round(g.time), Math.round(n) || 0) }
export function ende(g: Game, abbruch = false) {
  if (!L) return; const b = g.boss; Object.assign(L, { t: Math.round(g.time), w: abbruch ? 2 : g.phase === 'win' ? 1 : 0, c: g.count, p: Math.round(Math.min(1, g.dist / g.level.bossAt) * 100), b: b ? Math.round(b.hp / b.max * 100) : 100, l: Object.fromEntries(Object.entries(g.lost).map(([k, v]) => [k, Math.round(v!)])), f: [fpsN ? Math.round(fpsSum / fpsN) : 0, low === 999 ? 0 : low], r: ticks ? Math.round(moved / ticks * 100) : 0 })
  if (L.t > 2) try { localStorage.setItem(KEY, JSON.stringify([...alle(), L].slice(-MAX))) } catch { /* egal */ } L = null
}
export const anzahl = () => alle().length
/** Alles in einen Textblock packen, den man in den Chat einfügen kann */
export async function packen(stand: unknown): Promise<string> {
  const roh = new TextEncoder().encode(JSON.stringify({ stand, bild: [innerWidth, innerHeight, devicePixelRatio], tempo: CFG.run.speed, laeufe: alle() }))
  const z = new Uint8Array(await new Response(new Blob([roh]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let s = ''; for (const x of z) s += String.fromCharCode(x)
  return `Rammbock Spieldaten\nRB1:${btoa(s)}:ENDE`
}
/** Teilen-Menü der App, sonst des Browsers, sonst Zwischenablage. Liefert, was geklappt hat */
export async function teilen(text: string): Promise<'geteilt' | 'kopiert' | ''> {
  const app = (window as unknown as { App?: { teilen(t: string): void } }).App; if (app) { app.teilen(text); return 'geteilt' }
  try { await navigator.clipboard.writeText(text); return 'kopiert' } catch { /* nächster Weg */ }
  const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy') } catch { /* nichts */ } a.remove(); return ok ? 'kopiert' : ''
}
