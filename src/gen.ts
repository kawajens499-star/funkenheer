// Level-Generator: setzt handgebaute Bausteine zu einem Level zusammen. Gleicher Startwert = gleiches Level.
import { CFG, type EndKind, type EndDef, type EnemyKind, type LevelEvent, type PanelDef, type Wave } from './config.ts'

export interface Ctx { place?: string; wache?: string; at: number; n: number; E: number; g: number; W: number; s: number; d: number; r: () => number; ev: LevelEvent[]; power: number }
type Tag = 'plus' | 'kampf' | 'falle' | 'mix'
export const rng = (seed: number) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }

// ── Rechenhilfen: Zahlen richten sich nach der erwarteten Armee an dieser Stelle ──
export const dps = (c: Ctx) => c.E * 1.35 * CFG.weapons[c.W].dmg * c.power
export const hp = (c: Ctx, sec: number) => Math.max(8, Math.round(dps(c) * sec))
export const foes = (c: Ctx, sec: number) => Math.max(c.E < 8 ? 2 : 4, Math.round(Math.min(320, dps(c) * sec * .5 / (2 * c.power) * c.d)))
export const add = (n: number): PanelDef => ({ op: 'add', n: Math.round(n) })
export const pump = (c: Ctx, from: number, to: number, sec = 1.7): PanelDef => { from = Math.round(from); to = Math.max(from + 3, Math.round(to)); return { op: 'add', n: from, max: to, hits: +Math.max(1, dps(c) * sec / (to - from)).toFixed(1) } }
const times = (c: Ctx): PanelDef => { const k = c.g / c.E; return { op: 'mul', n: k > .4 ? 2 : 1.5 } }
export const pair = (c: Ctx, a: PanelDef, b: PanelDef, at = c.at, slide?: number) => { const [l, r] = c.s < 0 ? [a, b] : [b, a]; c.ev.push({ at, type: 'gates', panels: slide ? [{ def: l, x0: -3.1, x1: -.1 }, { def: r, x0: .1, x1: 3.1 }] : [{ def: l, x0: -4.7, x1: -.1 }, { def: r, x0: .1, x1: 4.7 }], slide }) }
export const pack = (c: Ctx, at: number, kind: EnemyKind, n: number, x = 0, width = 9, rise = false) => c.ev.push({ at, type: 'pack', e: +c.E.toFixed(1), kind, n: Math.round(n), x, width, ...(rise ? { rise } : {}) })
export const banner = (c: Ctx, at: number, x: number, total: number, count: number) => c.ev.push({ at, type: 'banners', x, n: Math.max(1, Math.round(total / count)), count, gap: 3.4 })
const men = (c: Ctx, k: number) => ({ troops: Math.max(3, Math.round(c.g * k)) })
export const barrel = (c: Ctx, at: number, x: number, sec: number, k: number) => c.ev.push({ at, type: 'barrel', x, hp: hp(c, sec), reward: men(c, k) })
export const bomb = (c: Ctx, at: number, x: number, sec = .5, roll = 0) => c.ev.push({ at, type: 'bomb', x, hp: hp(c, sec), roll })
const spare = (c: Ctx) => c.W < 2

// ── Bausteine ── Rückgabe = Länge in Metern. c.g = Leute, die man hier gewinnen soll. c.s = Seite (gespiegelt oder nicht)
export const CHUNKS: Record<string, { tag: Tag; from: number; run: (c: Ctx) => number }> = {
  wahl:       { tag: 'plus', from: 1, run: c => { pair(c, pump(c, -c.g * .5, c.g * .5), pump(c, c.g * .4, c.g * 1.2)); return 22 } },
  doppelt:    { tag: 'plus', from: 1, run: c => { pair(c, times(c), pump(c, c.g * .35, c.g * 1.15)); return 22 } },
  waffe:      { tag: 'plus', from: 1, run: c => { pair(c, { op: 'weapon', n: 1 }, pump(c, c.g * .8, c.g * 1.7)); c.W++; return 22 } },
  zweifass:   { tag: 'plus', from: 1, run: c => { barrel(c, c.at, -3, 1.1, 1); if (spare(c)) c.ev.push({ at: c.at + 1, type: 'barrel', x: 3, hp: hp(c, 1.4), reward: { weapon: 1 } }); else barrel(c, c.at + 1, 3, 1.7, 1.6); return 24 } },
  dreifass:   { tag: 'plus', from: 2, run: c => { barrel(c, c.at, 3.2 * c.s, .7, .5); barrel(c, c.at + 9, -3.2 * c.s, .7, .6); barrel(c, c.at + 18, 0, .9, .8); return 36 } },
  dreier:     { tag: 'plus', from: 2, run: c => { c.ev.push({ at: c.at, type: 'gates', panels: [{ def: c.s < 0 ? add(c.g * .4) : pump(c, 0, c.g * 1.2), x0: -4.7, x1: -1.7 }, { def: add(-c.E * .22 - 2), x0: -1.5, x1: 1.5 }, { def: c.s < 0 ? pump(c, 0, c.g * 1.2) : add(c.g * .4), x0: 1.7, x1: 4.7 }] }); return 22 } },
  schieber:   { tag: 'plus', from: 3, run: c => { pair(c, add(-c.E * .2 - 2), pump(c, c.g * .6, c.g * 1.3), c.at, 1.6); return 24 } },
  zickzack:   { tag: 'plus', from: 2, run: c => { const k = Math.max(1, Math.round(c.g * 1.1 / 9)); for (let i = 0; i < 3; i++) c.ev.push({ at: c.at + i * 15, type: 'banners', x: (i % 2 ? -1 : 1) * 3.4 * c.s, n: k, count: 3, gap: 3 }); return 50 } },
  fallentor:  { tag: 'falle', from: 2, run: c => { const w = 2.7, x = c.s * (1 + c.r() * 2), a = Math.max(-4.7, x - w / 2), b = Math.min(4.7, x + w / 2), bad = () => add(-c.E * .3 - 2); c.ev.push({ at: c.at, type: 'gates', panels: [{ def: bad(), x0: -4.7, x1: a - .1 }, { def: add(c.g), x0: a, x1: b }, { def: bad(), x0: b + .1, x1: 4.7 }].filter(p => p.x1 - p.x0 > .8) }); return 22 } },
  trupp:      { tag: 'kampf', from: 1, run: c => { pack(c, c.at, 'grunt', foes(c, 2.6)); return 24 } },
  reihen:     { tag: 'kampf', from: 1, run: c => { for (let i = 0; i < 3; i++) pack(c, c.at + i * 9, 'grunt', foes(c, 1), i % 2 ? 2.2 * c.s : -2.2 * c.s, 4.6); return 40 } },
  brocken:    { tag: 'kampf', from: 2, run: c => { const k = Math.max(1, Math.min(4, Math.round(foes(c, 1.6) * 2 / 45))); pack(c, c.at + 2, 'brute', k, 0, 7); pack(c, c.at, 'grunt', foes(c, 1.4)); return 28 } },
  kette:      { tag: 'kampf', from: 1, run: c => { pack(c, c.at + 5, 'grunt', foes(c, 5.2), 0, 8.6); bomb(c, c.at + 4, -1.8 * c.s, .5); bomb(c, c.at + 8, 1.4 * c.s, .5); bomb(c, c.at + 13, -1 * c.s, .5); return 46 } },
  schildwall: { tag: 'kampf', from: 3, run: c => { pack(c, c.at, 'shield', Math.max(4, Math.min(20, foes(c, 1.5) / 3)), 0, 8.4); pack(c, c.at + 4, 'grunt', foes(c, 1.6)); bomb(c, c.at + 2.5, 2.4 * c.s, .8); return 32 } },
  laeufer:    { tag: 'kampf', from: 4, run: c => { for (let i = 0; i < 4; i++) pack(c, c.at + i * 11, 'runner', foes(c, .75), (i % 2 ? 3 : -3) * c.s, 2.6); return 44 } },
  hexer:      { tag: 'kampf', from: 5, run: c => { const k = Math.min(4, 1 + Math.floor(c.n / 4)); for (let i = 0; i <= k; i++) pack(c, c.at + 12 + i * 7, 'shaman', 1, (i % 2 ? 3 : -3) * c.s, 1); pack(c, c.at + 6, 'grunt', foes(c, 2)); return 46 } },
  saegen:     { tag: 'falle', from: 2, run: c => { const k = c.n < 5 ? 2 : 3; for (let i = 0; i < k; i++) c.ev.push({ at: c.at + i * 13, type: 'saw', x: 0, amp: 3.6, speed: 1.1 + c.n * .04, ph: i * 2.2 * c.s }); return k * 13 + 8 } },
  saegetor:   { tag: 'falle', from: 2, run: c => { pair(c, pump(c, c.g * .8, c.g * 1.6), add(c.g * .3), c.at + 8); c.ev.push({ at: c.at, type: 'saw', x: 2.4 * c.s, amp: 2, speed: 1.5, ph: c.r() * 6 }); return 28 } },
  saegespur:  { tag: 'falle', from: 4, run: c => { c.ev.push({ at: c.at + 4, type: 'saw', x: -3.4, amp: 1, speed: 1.7, ph: 0 }, { at: c.at + 10, type: 'saw', x: 3.4, amp: 1, speed: 1.7, ph: 1 }, { at: c.at + 16, type: 'saw', x: -3.4, amp: 1, speed: 1.7, ph: 2 }, { at: c.at, type: 'banners', x: 0, n: Math.max(1, Math.round(c.g / 6)), count: 6, gap: 3.6 }); return 32 } },
  felsen:     { tag: 'falle', from: 3, run: c => { const k = 3 + Math.min(3, Math.floor(c.n / 3)); for (let i = 0; i < k; i++) c.ev.push({ at: c.at + i * 9, type: 'rock', x: [-3, 0, 3, -1.5, 2.4, 0][(i * 2 + (c.s > 0 ? 1 : 0)) % 6], roll: 6 }); return k * 9 + 4 } },
  felsfass:   { tag: 'mix', from: 4, run: c => { barrel(c, c.at + 14, -3 * c.s, 1.5, 1.5); for (let i = 0; i < 3; i++) c.ev.push({ at: c.at + i * 11, type: 'rock', x: (i === 1 ? .2 : -2.8) * c.s, roll: 5 }); return 38 } },
  feuergasse: { tag: 'falle', from: 6, run: c => { for (let i = 0; i < 4; i++) c.ev.push({ at: c.at + i * 8, type: 'fire', x: (i % 2 ? 2.6 : -2.6) * c.s, w: 5, per: 2.6, ph: i * .7 }); return 38 } },
  feuertor:   { tag: 'falle', from: 6, run: c => { c.ev.push({ at: c.at, type: 'fire', x: -2.5, w: 4.8, per: 2.2, ph: 0 }, { at: c.at, type: 'fire', x: 2.5, w: 4.8, per: 2.2, ph: 1.1 }); pair(c, pump(c, c.g * .5, c.g * 1.2), times(c), c.at + 9); return 32 } },
  sperre:     { tag: 'mix', from: 3, run: c => { c.ev.push({ at: c.at, type: 'fence', x: 2.4 * c.s, w: 4.6, hp: hp(c, 1.3) }); barrel(c, c.at + 7, 2.6 * c.s, .8, 1.5); pack(c, c.at + 6, 'grunt', foes(c, 1.6), -2.4 * c.s, 4.4); return 32 } },
  riegel:     { tag: 'kampf', from: 4, run: c => { c.ev.push({ at: c.at, type: 'fence', x: -2.45, w: 4.8, hp: hp(c, c.s < 0 ? 1.1 : 1.7) }, { at: c.at, type: 'fence', x: 2.45, w: 4.8, hp: hp(c, c.s < 0 ? 1.7 : 1.1) }); pack(c, c.at + 9, 'grunt', foes(c, 2.4)); return 36 } },
  spur:       { tag: 'mix', from: 1, run: c => { const k = Math.max(1, Math.round(c.g * 1.25 / 10)); c.ev.push({ at: c.at, type: 'banners', x: 3.6 * c.s, n: k, count: 10, gap: 4 }); pack(c, c.at + 6, 'grunt', foes(c, 5), -1.4 * c.s, 6.8); bomb(c, c.at + 4, -2.4 * c.s, .5); bomb(c, c.at + 12, -.4 * c.s, .5); return 58 } },
  hinterhalt: { tag: 'mix', from: 3, run: c => { barrel(c, c.at + 8, 0, 1.2, 1.5); pack(c, c.at + 3, 'grunt', foes(c, 1.2), -3.6, 2.4); pack(c, c.at + 3, 'grunt', foes(c, 1.2), 3.6, 2.4); return 32 } },
  schatz:     { tag: 'mix', from: 5, run: c => { const k = Math.max(1, Math.min(3, Math.round(foes(c, 1.6) * 2 / 45))); pack(c, c.at, 'brute', k, 2.6 * c.s, 4); barrel(c, c.at + 8, 2.2 * c.s, .8, 1); barrel(c, c.at + 11, 3.8 * c.s, .8, 1); pack(c, c.at + 6, 'grunt', foes(c, .9), -2.8 * c.s, 3.6); return 34 } },
  rollfass:   { tag: 'mix', from: 4, run: c => { for (let i = 0; i < 3; i++) bomb(c, c.at + 8 + i * 9, [-2.6, 2.2, 0][i] * c.s, .45, 2.4); pack(c, c.at + 6, 'grunt', foes(c, 4.4), 0, 8.4); return 50 } },
  engpass:    { tag: 'mix', from: 5, run: c => { c.ev.push({ at: c.at, type: 'fence', x: -3.6, w: 2.8, hp: hp(c, 2.4) }, { at: c.at, type: 'fence', x: 3.6, w: 2.8, hp: hp(c, 2.4) }); pack(c, c.at + 3, 'grunt', foes(c, 2.6), 0, 3.2); c.ev.push({ at: c.at + 20, type: 'banners', x: 0, n: Math.max(1, Math.round(c.g / 4)), count: 4, gap: 3 }); return 40 } },
}

export function ending(kind: EndKind, c: Ctx): EndDef {
  const d = dps(c), w: Wave[][] = [], k = (s: number) => Math.min(100 + c.n * 6, foes(c, s * .8))
  if (kind === 'horde') {
    w.push([{ kind: 'grunt', n: k(3.4), x: 0, width: 9 }], [{ kind: 'grunt', n: k(1.9), x: -3 * c.s, width: 3.6 }, { kind: 'grunt', n: k(1.9), x: 3 * c.s, width: 3.6 }])
    if (c.n > 1) w.push([{ kind: 'brute', n: Math.max(1, Math.min(4, Math.round(k(1.7) * 2 / 45))), x: 2 * c.s, width: 5 }, { kind: 'grunt', n: k(1.6), x: -1.5 * c.s, width: 6 }])
    if (c.n > 3) w.push([{ kind: 'shield', n: Math.min(18, k(1.2) / 3 | 0), x: 0, width: 8.4 }, { kind: 'runner', n: k(1), x: 3 * c.s, width: 3 }])
    if (c.n > 5) w.push([{ kind: 'shaman', n: 2, x: 0, width: 7 }, { kind: 'runner', n: k(1.6), x: -2 * c.s, width: 5 }])
    w.push([{ kind: 'grunt', n: k(4.6), x: 0, width: 9 }])
  }
  return { kind, waves: w, hp: Math.round(d * { ziel: 0, horde: 0, fort: 17, king: 17 + Math.min(4, c.n * .4), grimm: 27 }[kind]) }
}
