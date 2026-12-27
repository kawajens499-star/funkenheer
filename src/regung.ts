// Herbert regt sich auf dem Startbild: blinzelt, zwinkert, beißt in die Keule, erschrickt vor seinem Topf, reibt sich den Bauch.
// Gerenderte Bilder als Bogen je Regung. Geladen wird immer nur der eine, der gerade läuft
import lage from './gfx/held.json'
export type Regung = 'blinzeln' | 'zwinkern' | 'beissen' | 'topf' | 'bauch'
const bogen = import.meta.glob('./gfx/held-*.webp', { eager: true, import: 'default' }) as Record<string, string>, TAKT: Record<Regung, number> = { blinzeln: 20, zwinkern: 13, beissen: 13, topf: 14, bauch: 13 }
export const REGUNGEN = Object.keys(lage.a) as Regung[]
let lauf = 0
export const laeuft = () => lauf > 0
let halt: (() => void) | null = null
/** Bricht die laufende Regung ab und zeigt wieder das Standbild */
export const ruhig = () => halt?.()
/** Spielt eine Regung über dem Standbild in huelle (img + canvas). bei(i) meldet jedes neue Bild */
export async function rege(huelle: HTMLElement, was: Regung, bei?: (i: number) => void) {
  if (lauf) return; const nr = lauf = performance.now() || 1, a = (lage.a as Record<Regung, { x: number; y: number; b: number; h: number; n: number; sp: number }>)[was], still = huelle.querySelector('img')!, c = huelle.querySelector('canvas')!, b = new Image(); b.src = bogen[`./gfx/held-${was}.webp`]
  const ende = () => { if (lauf !== nr) return; lauf = 0; halt = null; still.style.visibility = ''; c.hidden = true; c.width = c.height = 1 }; halt = ende
  try { await Promise.all([b.decode(), still.decode()]) } catch { ende(); return }
  if (lauf !== nr || !huelle.isConnected) { ende(); return }
  const P = lage.p, x = c.getContext('2d')!; c.width = lage.b + 2 * P; c.height = lage.h + 2 * P; Object.assign(c.style, { left: -P / lage.b * 100 + '%', top: -P / lage.h * 100 + '%', width: (1 + 2 * P / lage.b) * 100 + '%', height: (1 + 2 * P / lage.h) * 100 + '%' })
  x.drawImage(still, P, P, lage.b, lage.h); let t0 = 0, alt = -1
  const bild = (t: number) => {
    if (lauf !== nr) return; if (!huelle.isConnected) return ende(); t0 ||= t; const i = Math.floor((t - t0) / 1000 * TAKT[was]); if (i >= a.n) return ende()
    if (i !== alt) { x.clearRect(a.x, a.y, a.b, a.h); x.drawImage(b, i % a.sp * a.b, Math.floor(i / a.sp) * a.h, a.b, a.h, a.x, a.y, a.b, a.h); if (alt < 0) { c.hidden = false; still.style.visibility = 'hidden' } for (let j = alt + 1; j <= i; j++) bei?.(j); alt = i }
    requestAnimationFrame(bild)
  }
  requestAnimationFrame(bild)
}
