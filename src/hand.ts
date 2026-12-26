// Von Hand gebaute Level: jeder Schritt steht fest, die Zahlen richten sich nach der Armee, die man bis dahin haben sollte.
// Aufbau: neue Gefahr harmlos zeigen → verschärfen → mit Gegnern mischen → prüfen. Nach jeder Prüfung kurz durchatmen.
import type { EndKind, Level, MoodId, PanelDef, PlaceId } from './config.ts'
import { CHUNKS, banner, barrel, bomb, dps, ending, foes, hp, pack, pair, pump, rng, type Ctx } from './gen.ts'

const half: PanelDef = { op: 'mul', n: .5 }
/** Zusätzliche Bausteine, die es nur an bestimmten Orten gibt */
const MORE: Record<string, (c: Ctx) => number> = {
  // ── überall ──
  halbtor: c => { pair(c, half, pump(c, c.g * .5, c.g * 1.1)); return 20 },                                                 // eine Seite kostet die halbe Armee
  halbschieber: c => { pair(c, half, pump(c, c.g * .6, c.g * 1.2), c.at, 1.5); return 22 },
  verlockung: c => { pair(c, { op: 'mul', n: 1.3 }, pump(c, 2, c.g * 1.5, 1.9)); return 22 },                                // sofort wenig oder erschießen und viel mehr
  rast: c => { banner(c, c.at, 3 * c.s, c.g * .5, 5); banner(c, c.at + 18, -3 * c.s, c.g * .5, 5); return 38 },
  waechter: c => { c.ev.push({ at: c.at + 12, type: 'guard', hp: hp(c, 4.6 * (.55 + .3 * c.d)), name: c.place === 'dorf' ? 'Der Sägemeister' : 'Der Totengräber', troops: Math.round(c.g) }); return 30 },
  // ── Dorf mit Sägemühle: Sägen und rollende Stämme ──
  saege1: c => { c.ev.push({ at: c.at + 4, type: 'saw', x: -2.6 * c.s, amp: 1.5, speed: 1.2, ph: 0 }); banner(c, c.at, 3.3 * c.s, c.g, 4); return 24 },
  stamm1: c => { c.ev.push({ at: c.at, type: 'log', x: -2.6 * c.s, w: 5, roll: 4.5 }); banner(c, c.at + 6, 3.2 * c.s, c.g, 3); return 22 },
  staemme: c => { for (let i = 0; i < 5; i++) c.ev.push({ at: c.at + i * 13, type: 'log', x: (i % 2 ? 2.6 : -2.6) * c.s, w: 5, roll: 5 }); banner(c, c.at + 14, -3.3 * c.s, c.g * .5, 3); banner(c, c.at + 40, -3.3 * c.s, c.g * .5, 3); return 68 },
  stammhorde: c => { pack(c, c.at + 8, 'grunt', foes(c, 3), 1.4 * c.s, 6.4); for (let i = 0; i < 3; i++) c.ev.push({ at: c.at + 6 + i * 15, type: 'log', x: (i % 2 ? 2.6 : -2.6) * c.s, w: 5, roll: 5.5 }); return 46 },
  saegewerk: c => { for (let i = 0; i < 3; i++) c.ev.push({ at: c.at + i * 14, type: 'saw', x: (i % 2 ? 2.4 : -2.4) * c.s, amp: 1.9, speed: 1.6, ph: i * 1.9 }); c.ev.push({ at: c.at + 40, type: 'log', x: 2.6 * c.s, w: 5, roll: 5 }); barrel(c, c.at + 48, -3 * c.s, .8, 1); return 52 },
  saegefass: c => { barrel(c, c.at + 6, 3.2 * c.s, 1.1, 1); c.ev.push({ at: c.at + 2, type: 'saw', x: 2.8 * c.s, amp: 1.6, speed: 1.9, ph: 1 }); pack(c, c.at + 6, 'grunt', foes(c, 1.2), -2.6 * c.s, 4); return 30 },
  gabel: c => { // links oder rechts: eine Seite ruhig, die andere voller Sägen, dafür mit Waffe und doppelt so vielen Leuten
    const s = c.s, a = c.at + 16; c.ev.push({ at: c.at + 12, type: 'sign', x: 2.6 * s, danger: true }, { at: c.at + 12, type: 'sign', x: -2.6 * s, danger: false }, { at: a, type: 'fork', len: 74 })
    pack(c, a + 14, 'grunt', foes(c, .5), -2.8 * s, 3.4); banner(c, a + 34, -2.8 * s, c.g * .55, 5)
    c.ev.push({ at: a + 8, type: 'saw', x: 2.9 * s, amp: 1.7, speed: 1.6, ph: 0 }, { at: a + 26, type: 'saw', x: 2.9 * s, amp: 1.7, speed: 2, ph: 2 }, { at: a + 50, type: 'saw', x: 2.9 * s, amp: 1.7, speed: 2.1, ph: 1 }); pack(c, a + 18, 'grunt', foes(c, 1.8), 2.9 * s, 3.6)
    c.ev.push({ at: a + 40, type: 'barrel', x: 2.9 * s, hp: hp(c, .8), reward: { weapon: 1 } }); banner(c, a + 58, 2.9 * s, c.g * 1.35, 4); return 98
  },
  // ── Friedhof: offene Gräber, Tote steigen auf, schmale Stege, Verfolger ──
  grab1: c => { c.ev.push({ at: c.at, type: 'pit', x: -2.7 * c.s, w: 3.2, len: 3.6 }, { at: c.at + 15, type: 'pit', x: 2.7 * c.s, w: 3.2, len: 3.6 }); banner(c, c.at + 1, 2.8 * c.s, c.g * .5, 2); banner(c, c.at + 16, -2.8 * c.s, c.g * .5, 2); return 28 },
  graeber: c => { for (let i = 0; i < 5; i++) c.ev.push({ at: c.at + i * 11, type: 'pit', x: [-2.9, 2.5, -.2, -3, 2.8][i] * c.s, w: i === 2 ? 3.4 : 3.8, len: 3.6 }); banner(c, c.at + 11, -2.8 * c.s, c.g * .5, 2); banner(c, c.at + 34, 2.9 * c.s, c.g * .5, 2); return 58 },
  tote1: c => { pack(c, c.at + 6, 'grunt', foes(c, 1.6), 0, 7, true); return 28 },
  tote: c => { pack(c, c.at + 5, 'grunt', foes(c, 1.4), -2.8 * c.s, 3.6, true); pack(c, c.at + 14, 'runner', foes(c, 1), 3 * c.s, 3, true); c.ev.push({ at: c.at + 18, type: 'pit', x: -2.8 * c.s, w: 3.4, len: 3.6 }); pack(c, c.at + 24, 'grunt', foes(c, 1.7), 0, 8, true); return 48 },
  totenfass: c => { barrel(c, c.at + 10, 2.6 * c.s, 1.2, 1); c.ev.push({ at: c.at + 4, type: 'pit', x: 3.6 * c.s, w: 2.4, len: 3 }); pack(c, c.at + 8, 'grunt', foes(c, 1.6), 0, 8, true); return 32 },
  steg: c => { const l = 40; for (const s of [-1, 1]) c.ev.push({ at: c.at + 4, type: 'pit', x: 3.95 * s, w: 2.7, len: l }); banner(c, c.at + 10, 0, c.g, 5); pack(c, c.at + 32, 'runner', foes(c, 1), 0, 2.6); return l + 14 },
  fluchsteg: c => { const l = 46; for (const s of [-1, 1]) c.ev.push({ at: c.at + 4, type: 'pit', x: 3.95 * s, w: 2.7, len: l }); pack(c, c.at + 24, 'grunt', foes(c, 2.6), 0, 4); pack(c, c.at + 40, 'shield', Math.min(10, 3 + foes(c, .5) / 4), 0, 3.6); banner(c, c.at + 34, 0, c.g, 4); return l + 14 },
  jagd: c => { // von hinten kommt der Seelensturm: wer hier zu schwach ist, wird von der Horde gebremst und eingeholt
    c.ev.push({ at: c.at, type: 'chase', len: 128, speed: 6.3 }); pack(c, c.at + 28, 'grunt', foes(c, 2.6), 0, 9); c.ev.push({ at: c.at + 46, type: 'pit', x: -2.8 * c.s, w: 3.6, len: 3.6 }, { at: c.at + 58, type: 'fence', x: 2.5 * c.s, w: 4.8, hp: hp(c, 1.2) }); bomb(c, c.at + 72, 1.6 * c.s); pack(c, c.at + 73, 'grunt', foes(c, 3.2), 0, 9)
    c.ev.push({ at: c.at + 94, type: 'pit', x: 2.8 * c.s, w: 3.8, len: 3.6 }); pack(c, c.at + 104, 'runner', foes(c, 1.2), -1 * c.s, 5, true); return 134
  },
  graebergabel: c => { const s = c.s, a = c.at + 16; c.ev.push({ at: c.at + 12, type: 'sign', x: 2.6 * s, danger: true }, { at: c.at + 12, type: 'sign', x: -2.6 * s, danger: false }, { at: a, type: 'fork', len: 66 })
    pack(c, a + 14, 'grunt', foes(c, .6), -2.8 * s, 3.4, true); banner(c, a + 30, -2.8 * s, c.g * .5, 5)
    c.ev.push({ at: a + 9, type: 'pit', x: 4.1 * s, w: 2.2, len: 3.4 }, { at: a + 40, type: 'pit', x: 1.6 * s, w: 2.2, len: 3.4 }); pack(c, a + 22, 'grunt', foes(c, 2), 2.9 * s, 3.8, true); pack(c, a + 46, 'shaman', 1, 4 * s, 1); c.ev.push({ at: a + 30, type: 'barrel', x: 2.9 * s, hp: hp(c, .8), reward: { weapon: 1 } }); banner(c, a + 50, 3 * s, c.g * 1.35, 4); return 90 },
}
interface Beat { k: string; g?: number; d: number; s?: number } // g = Leute danach, d = Druck
export interface Hand { n: number; name: string; place: PlaceId; mood: MoodId; end: EndKind; hard: number; rough: number; beats: Beat[] }
const b = (k: string, g: number, d = .6, s = 1): Beat => ({ k, g, d, s }), f = (k: string, d: number, s = 1): Beat => ({ k, d, s })
export const HAND: Hand[] = [
  { n: 2, name: 'Die Sägemühle', place: 'dorf', mood: 'mittag', end: 'fort', hard: 3, rough: 1.35, beats: [
    b('wahl', 13), f('trupp', .5), b('saege1', 19), b('stamm1', 26, .5, -1), b('halbtor', 42), b('staemme', 54), f('stammhorde', .8),
    b('gabel', 86, .8), b('verlockung', 108, .8, -1), f('waechter', .9), b('zweifass', 136), b('saegewerk', 146, 1, -1), b('halbschieber', 172, 1, -1), f('kette', 1.05), b('rast', 190)] },
  { n: 3, name: 'Nebelfriedhof', place: 'friedhof', mood: 'nebel', end: 'king', hard: 2.35, rough: 1.15, beats: [
    b('wahl', 13), b('grab1', 19), f('tote1', .5), b('halbtor', 35, .6, -1), b('steg', 46), f('tote', .75),
    b('graebergabel', 76, .8, -1), b('verlockung', 98, .8), f('jagd', .85), b('zweifass', 130), f('waechter', .9), b('halbschieber', 172), b('fluchsteg', 184, 1.05), b('rast', 200)] },
]
export const marks: [string, number][] = [] // Anfang jedes Schritts, nur für die Prüfung
export function handmade(H: Hand, scale = 1): Level {
  const hard = H.hard * scale
  const n = H.n, power = 1 + .1 * (n - 1), c: Ctx = { at: 32, n, E: 6, g: 5, W: 0, s: 1, d: 1, r: rng(n * 131), ev: [], power, place: H.place }, names: string[] = []; marks.length = 0
  for (const q of H.beats) {
    c.d = q.d * hard; c.s = q.s ?? 1; c.g = q.g ? Math.max(4, (q.g - c.E) * 1.2) : c.E * .15; const run = MORE[q.k] ?? CHUNKS[q.k].run; if (q.k === 'zweifass') c.W = 2
    const w = c.W; marks.push([q.k, c.at]); c.at += run(c) + 6; if (q.k.includes('gabel')) c.W = 1; else if (q.k === 'zweifass') c.W = w === 2 ? 1 : w; if (q.g) c.E = q.g * .88; names.push(q.k)
  }
  c.d = .8 * hard; c.ev.sort((x, y) => x.at - y.at); const e = ending(H.end, c)
  return { n, name: H.name, place: H.place, hart: true, mood: H.mood, start: 5, bossAt: Math.round(c.at + 4), power: +power.toFixed(3), rough: H.rough, par: H.n === 2 ? 95 : 150, end: { ...e, hp: Math.round(dps(c) * (H.end === 'fort' ? 15 : 15)) }, chunks: names, events: c.ev.map(x => ({ ...x, at: +x.at.toFixed(1) })) }
}
