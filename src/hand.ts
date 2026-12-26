// Von Hand gebaute Level: jeder Schritt steht fest, die Zahlen richten sich nach der Armee, die man bis dahin haben sollte.
// Aufbau: neue Gefahr harmlos zeigen → verschärfen → mit Gegnern mischen → prüfen. Nach jeder Prüfung kurz durchatmen.
import type { EndKind, EnemyKind, HoldWave, Level, MoodId, PanelDef, PlaceId, Reward } from './config.ts'
import haerte from './haerte.json' with { type: 'json' }
import gemessen from './plan.json' with { type: 'json' }
import { CHUNKS, banner, barrel, bomb, dps, ending, foes, hp, pack, pair, pump, rng, type Ctx } from './gen.ts'

const half: PanelDef = { op: 'mul', n: .5 }
/** Zusätzliche Bausteine, die es nur an bestimmten Orten gibt */
const MORE: Record<string, (c: Ctx) => number> = {
  // ── überall ──
  halbtor: c => { pair(c, half, pump(c, c.g * .5, c.g * 1.1)); return 20 },                                                 // eine Seite kostet die halbe Armee
  halbschieber: c => { pair(c, half, pump(c, c.g * .6, c.g * 1.2), c.at, 1.5); return 22 },
  verlockung: c => { pair(c, { op: 'mul', n: 1.3 }, pump(c, 2, c.g * 1.5, 1.9)); return 22 },                                // sofort wenig oder erschießen und viel mehr
  rast: c => { banner(c, c.at, 3 * c.s, c.g * .5, 5); banner(c, c.at + 18, -3 * c.s, c.g * .5, 5); return 38 },
  waechter: c => { c.ev.push({ at: c.at + 12, type: 'guard', hp: hp(c, 4.6 * (.55 + .3 * c.d)), name: ({ 2: 'Der Sägemeister', 3: 'Der Totengräber', 6: 'Der Kerkermeister' } as Record<number, string>)[c.n] ?? 'Der Torwächter', troops: Math.round(c.g) }); return 30 },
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
  // ── Drei Bahnen ──
  halt: c => bahnen(c, { x: -3.5, sec: 15, look: 'eis', reward: { ally: 1 } }, 34, 1),                                        // eingefrorener Riese gegen Ansturm in der Mitte
  halttruhe: c => bahnen(c, { x: 3.5 * c.s, sec: 9, look: 'truhe', reward: { weapon: 1 } }, 24, .85),
  dreiwege: c => { // drei abgeschottete Wege: links fette Beute hinter dickem Holz, Mitte Horde mit Lohn, rechts Fallen mit Leuten
    const s = c.s, a = c.at + 14; c.ev.push({ at: c.at + 10, type: 'sign', x: 3.6 * s, danger: true }, { at: c.at + 10, type: 'sign', x: -3.6 * s, danger: false }, { at: a, type: 'fork', len: 72, ways: 3 })
    c.ev.push({ at: a + 30, type: 'fence', x: -3.6 * s, w: 2.9, hp: hp(c, 3.4) }, { at: a + 44, type: 'barrel', x: -3.6 * s, hp: hp(c, .8), reward: { troops: Math.round(c.g * 1.5) } })
    pack(c, a + 16, 'grunt', foes(c, 1.3), 0, 2.2); pack(c, a + 34, 'grunt', foes(c, 1.6), 0, 2.2); banner(c, a + 48, 0, c.g * 1.1, 4)
    for (let i = 0; i < 4; i++) c.ev.push({ at: a + 12 + i * 13, type: 'saw', x: 3.65 * s, amp: 1.05, speed: 2 + i * .15, ph: i * 1.7 }); c.ev.push({ at: a + 58, type: 'barrel', x: 3.65 * s, hp: hp(c, .7), reward: { weapon: 1 } }); banner(c, a + 18, 3.65 * s, c.g * .8, 5); return 92
  },
  // ── Bergpass ──
  beschuss: c => { c.ev.push({ at: c.at, type: 'siege', len: 52, every: 1.5 }); banner(c, c.at + 8, 3 * c.s, c.g * .5, 4); banner(c, c.at + 30, -3 * c.s, c.g * .5, 4); return 54 },
  beschusshorde: c => { c.ev.push({ at: c.at, type: 'siege', len: 58, every: 1.7 }); pack(c, c.at + 8, 'grunt', foes(c, 2.4), 0, 9); pack(c, c.at + 34, 'spear', foes(c, 1.2), -1.5 * c.s, 6); return 56 },
  lawine: c => { for (let i = 0; i < 7; i++) c.ev.push({ at: c.at + i * 7, type: 'rock', x: [-3.4, 0, 3.4, -1.7, 2, -3.2, 1][i] * c.s, roll: 6.5 }); banner(c, c.at + 20, 3.6 * c.s, c.g * .6, 5); return 52 },
  // ── Verlies ──
  kaefige: c => { for (const [d, x, k] of [[0, -3, .4], [13, 3, .4], [26, -2.6, .5]]) c.ev.push({ at: c.at + d, type: 'cage', x: x * c.s, hp: hp(c, c.E < 8 ? .5 : .8), troops: Math.max(2, Math.round(c.g * k)) }); return 38 },
  kaefigwache: c => { c.ev.push({ at: c.at + 14, type: 'cage', x: -3 * c.s, hp: hp(c, .9), troops: Math.max(3, Math.round(c.g * .7)) }, { at: c.at + 14, type: 'cage', x: 3 * c.s, hp: hp(c, .9), troops: Math.max(3, Math.round(c.g * .7)) }); pack(c, c.at + 6, 'spear', foes(c, 1), 0, 7); pack(c, c.at + 12, 'grunt', foes(c, 1.2), -2 * c.s, 5); return 32 },
  feuerkaefig: c => { for (let i = 0; i < 3; i++) { c.ev.push({ at: c.at + i * 13, type: 'fire', x: (i % 2 ? 2.7 : -2.7) * c.s, w: 5, per: 2.8, ph: i * .8 }, { at: c.at + 5 + i * 13, type: 'cage', x: (i % 2 ? 3 : -3) * c.s, hp: hp(c, .6), troops: Math.max(2, Math.round(c.g * .4)) }) } return 44 },
  // ── Schlacht ──
  speerwall: c => { pack(c, c.at, 'spear', Math.max(6, Math.min(70, foes(c, 1.9))), 0, 9); pack(c, c.at + 7, 'grunt', foes(c, 1.3), 0, 9); return 30 },
  zange: c => { pack(c, c.at, 'runner', foes(c, 1.2), -3.6, 2.4); pack(c, c.at, 'runner', foes(c, 1.2), 3.6, 2.4); pack(c, c.at + 14, 'brute', Math.max(1, Math.min(4, Math.round(foes(c, 1.4) * 2 / 45))), 0, 6); return 34 },
  mauer: c => { c.ev.push({ at: c.at + 14, type: 'wall', hp: hp(c, 5), every: 2.6 }); pack(c, c.at + 17, 'grunt', foes(c, 1.6), 0, 9); return 34 },
  wallmauer: c => { c.ev.push({ at: c.at + 14, type: 'wall', hp: hp(c, 6.5), every: 2.1 }); bomb(c, c.at + 12, 2.6 * c.s, .8); pack(c, c.at + 18, 'shield', Math.max(5, Math.min(24, foes(c, 1.4) / 3)), 0, 8.4); pack(c, c.at + 22, 'spear', foes(c, 1), 0, 9); return 40 },
  // ── Pulvernacht ──
  karren: c => { c.ev.push({ at: Math.max(2, c.at - 22), type: 'cart', hp: Math.round(c.E * 1.2 + 34) }); return 0 },
  pulverallee: c => { for (let i = 0; i < 5; i++) bomb(c, c.at + i * 11, [-3.2, 2.6, -.3, 3.3, -2.4][i] * c.s, .6, i > 2 ? 2 : 0); pack(c, c.at + 10, 'runner', foes(c, 1.2), 3 * c.s, 3); pack(c, c.at + 36, 'grunt', foes(c, 1.8), 0, 8); return 58 },
  // ── Wurzelgrimm ──
  flucht: c => { c.ev.push({ at: c.at - 20, type: 'flee', len: 150, hp: hp(c, 26) }); banner(c, c.at + 14, 3 * c.s, c.g * .3, 4); pack(c, c.at + 36, 'grunt', foes(c, 1.2), -2 * c.s, 5); banner(c, c.at + 52, -3 * c.s, c.g * .35, 4); pack(c, c.at + 80, 'spear', foes(c, .9), 1.6 * c.s, 5); banner(c, c.at + 100, 2.6 * c.s, c.g * .35, 4); return 128 },
}
/** Armee hält vor drei Bahnen. Die Wellen kommen meist durch die Mitte, damit man sich vom Brocken losreißen muss */
function bahnen(c: Ctx, p: { x: number; sec: number; look: 'eis' | 'truhe'; reward: Reward }, dur: number, k: number) {
  const w: HoldWave[] = [], n = (sec: number) => foes(c, sec * k), side = p.x < 0 ? 1 : -1 as -1 | 1, add = (t: number, lane: -1 | 0 | 1, kind: EnemyKind, m: number) => w.push({ t, lane, kind, n: Math.max(1, Math.round(m)) })
  for (let t = .5, i = 0; t < dur - 3; t += 5.4, i++) { add(t, i % 3 === 2 ? side : 0, i % 4 === 1 && c.n > 3 ? 'spear' : 'grunt', n(1 + i * .16)); if (i % 2) add(t + 2.2, side, 'runner', n(.4)) }
  add(dur * .55, 0, 'brute', Math.min(3, n(1.1) * 2 / 45)); w.sort((a, b) => a.t - b.t)
  c.ev.push({ at: c.at + 8, type: 'hold', dur, prize: { x: p.x, hp: hp(c, p.sec), half: Math.round(c.g * .5), reward: p.reward, look: p.look }, waves: w }); return 40
}
interface Beat { k: string; g?: number; d: number; s?: number } // g = Leute danach, d = Druck
export interface Hand { n: number; name: string; idee: string; place: PlaceId; mood: MoodId; end: EndKind; hard: number; rough: number; start?: number; at?: number; par?: number; beats: Beat[] }
const b = (k: string, g: number, d = .6, s = 1): Beat => ({ k, g, d, s }), f = (k: string, d: number, s = 1): Beat => ({ k, d, s })
// Jedes Level beginnt anders und dreht sich um eine Idee, die es so nur dort gibt
export const HAND: Hand[] = [
  { n: 1, name: 'Der alte Damm', idee: 'Werde groß und ramme die Horde', place: 'damm', mood: 'gold', end: 'horde', hard: 1.5, rough: .9, beats: [
    b('wahl', 14), f('trupp', .5), b('zweifass', 34), f('reihen', .7), b('halbtor', 58), f('kette', .7), b('spur', 92, .7), f('speerwall', .6), b('verlockung', 128, .7), b('rast', 145)] },
  { n: 2, name: 'Die Sägemühle', idee: 'Lies die Sägen und die Stämme', place: 'dorf', mood: 'mittag', end: 'fort', hard: 2.6, rough: 1.2, at: 20, beats: [
    b('saege1', 11), b('stamm1', 17, .5, -1), b('saegefass', 28), b('halbtor', 44), b('staemme', 62), f('stammhorde', .7), b('halbtor', 78, .6, -1),
    b('gabel', 88, .8), f('waechter', .9), b('zweifass', 122), b('saegewerk', 138, 1, -1), f('kette', 1), b('rast', 165)] },
  { n: 3, name: 'Nebelfriedhof', idee: 'Flieh vor dem Seelensturm', place: 'friedhof', mood: 'nebel', end: 'king', hard: 2.2, rough: 1.1, start: 9, at: 16, beats: [
    f('tote1', .4), b('grab1', 18), b('halbtor', 33, .6, -1), b('steg', 45), f('tote', .7),
    b('graebergabel', 74, .8, -1), f('jagd', .85), b('zweifass', 112), f('waechter', .85), b('halbschieber', 148), b('fluchsteg', 164, 1), b('rast', 185)] },
  { n: 4, name: 'Der Bergpass', idee: 'Katapulte nehmen dich ins Visier', place: 'mine', mood: 'morgen', end: 'fort', hard: 2, rough: 1.05, start: 12, at: 10, beats: [
    b('beschuss', 30), b('halbtor', 46), b('lawine', 60, .6), f('beschusshorde', .55), b('zweifass', 92), f('mauer', .7), b('halbtor', 112, .7, -1), b('lawine', 126, .8, -1), f('beschusshorde', .9, -1), b('verlockung', 150, .9), b('rast', 165)] },
  { n: 5, name: 'Der gefrorene Riese', idee: 'Riese befreien oder Ansturm abwehren?', place: 'mine', mood: 'nacht', end: 'king', hard: 2, rough: 1.05, beats: [
    b('dreiwege', 40, .5), f('trupp', .7), b('halbschieber', 66, .7), b('halt', 100, .55), f('schildwall', .9), b('dreiwege', 136, .8, -1), f('speerwall', .9), b('verlockung', 170), b('rast', 185)] },
  { n: 6, name: 'Das Verlies', idee: 'Zu fünft hinein, mit allen Gefangenen hinaus', place: 'friedhof', mood: 'glut', end: 'horde', hard: 2, rough: 1.0, start: 5, at: 24, beats: [
    b('kaefige', 22, .4), b('feuerkaefig', 40, .5), b('kaefigwache', 56, .28), b('halbtor', 72, .4), f('kette', .5), b('kaefige', 92, .6, -1), f('hexer', .6), b('kaefigwache', 112, .7), b('feuerkaefig', 124, .9, -1), f('jagd', .7), b('kaefigwache', 158, .9), b('rast', 172)] },
  { n: 7, name: 'Letztes Aufgebot', idee: '150 Mann und kein Nachschub', place: 'damm', mood: 'regen', end: 'horde', hard: 1.25, rough: 1.0, start: 150, at: 26, par: 70, beats: [
    f('speerwall', .8), f('saegen', .7), f('zange', .9), f('beschuss', .8), f('kette', 1), f('lawine', .8), f('schildwall', 1), f('zange', 1.1, -1), f('felsen', .8), f('speerwall', 1.1)] },
  { n: 8, name: 'Pulvernacht', idee: 'Bring den Pulverkarren heil ans Tor', place: 'dorf', mood: 'nacht', end: 'fort', hard: 1.9, rough: 1.05, start: 14, at: 30, beats: [
    f('karren', .5), b('zweifass', 32), f('pulverallee', .7), b('halbtor', 56), b('staemme', 70), f('kette', .9), b('gabel', 104, .8, -1), f('pulverallee', 1, -1), b('verlockung', 140, .9), f('zange', 1), b('rast', 170)] },
  { n: 9, name: 'Drei Mauern', idee: 'Stürme eine Mauer nach der anderen', place: 'damm', mood: 'abend', end: 'king', hard: 2, rough: 1.1, start: 24, at: 18, beats: [
    f('mauer', .6), b('zweifass', 50), f('laeufer', .8), b('halbtor', 80), f('wallmauer', .8), b('halttruhe', 112, .8), f('hexer', .9), b('feuergasse', 140), f('wallmauer', 1, -1), b('verlockung', 178), b('rast', 195)] },
  { n: 10, name: 'Wurzelgrimm', idee: 'Jag ihn, stell ihn, besieg ihn', place: 'friedhof', mood: 'abend', end: 'grimm', hard: 1.9, rough: 1.1, start: 20, at: 24, beats: [
    b('flucht', 60, .6), b('halbtor', 82), f('speerwall', .8), b('steg', 98), b('halt', 130, .55), f('jagd', .8), b('graebergabel', 165, .9), f('waechter', .9), b('halbschieber', 200, .9), b('rast', 215)] },
]
export const marks: [string, number][] = [] // Anfang jedes Schritts, nur für die Prüfung
/** plan = gemessene Armeegröße am Anfang jedes Schritts (tools/messen.ts) */
export function handmade(H: Hand, scale = 1, plan: number[] = (gemessen as Record<string, number[]>)[H.n] ?? []): Level {
  const hard = H.hard * scale
  const n = H.n, power = 1 + .07 * (n - 1), st = H.start ?? 5, c: Ctx = { at: H.at ?? 32, n, E: st + 1, g: 5, W: 0, s: 1, d: 1, r: rng(n * 131), ev: [], power, place: H.place }, names: string[] = []; marks.length = 0
  for (const [i, q] of H.beats.entries()) {
    if (plan[i]) c.E = Math.max(1.5, plan[i])
    c.d = q.d * hard; c.s = q.s ?? 1; c.g = q.g ? Math.max(4, (q.g - c.E) * 1.2) : c.E * .15; const run = MORE[q.k] ?? CHUNKS[q.k].run; if (q.k === 'zweifass') c.W = 2
    const w = c.W; marks.push([q.k, c.at]); c.at += run(c) + 6; if (q.k.includes('gabel') || q.k === 'dreiwege' || q.k === 'halttruhe') c.W = Math.max(1, w); else if (q.k === 'zweifass') c.W = w === 2 ? 1 : w; if (q.g) c.E = q.g * .88; else if (st > 100) c.E *= .93; names.push(q.k)
  }
  if (plan[H.beats.length]) c.E = plan[H.beats.length]; c.d = .8 * hard; c.ev.sort((x, y) => x.at - y.at); const e = ending(H.end, c)
  return { n, name: H.name, idee: H.idee, place: H.place, hart: true, mood: H.mood, start: st, bossAt: Math.round(c.at + 4), power: +power.toFixed(3), rough: H.rough, par: H.par ?? Math.round(H.beats.reduce((m, q) => Math.max(m, q.g ?? 0), 0) * .62), end: { ...e, hp: Math.round(dps(c) * (H.end === 'grimm' ? 22 : 15)) }, chunks: names, events: c.ev.map(x => ({ ...x, at: +x.at.toFixed(1) })) }
}

// ── Feldzug: Level ab 11 ── jedes hat eine eigene Lage und eigene Schritte aus allen Bausteinen. Größen und Härten sind vorab gemessen (plan.json, haerte.json)
export const FELD = 30 // so viele eigene Lagen, danach dieselben schwerer
const LAGEN: { name: string; idee: string; start: number; first: string[]; mix: string[]; ends: EndKind[] }[] = [
  { name: 'Hagelschlag', idee: 'Katapulte vom ersten Schritt an', start: 14, first: ['beschuss', 'lawine'], mix: ['beschusshorde', 'mauer'], ends: ['fort', 'king'] },
  { name: 'Belagerung', idee: 'Zwei Mauern, zwei Stürme', start: 24, first: ['mauer', 'halbtor'], mix: ['wallmauer', 'laeufer'], ends: ['king', 'fort'] },
  { name: 'Eisfesseln', idee: 'Hol den Riesen aus dem Eis', start: 10, first: ['dreiwege', 'trupp'], mix: ['halt', 'schildwall'], ends: ['king', 'grimm'] },
  { name: 'Kerkerbruch', idee: 'Befrei die Gefangenen', start: 4, first: ['kaefige', 'feuerkaefig'], mix: ['kaefigwache', 'jagd'], ends: ['horde', 'king'] },
  { name: 'Pulverzug', idee: 'Der Karren muss ans Tor', start: 16, first: ['karren', 'zweifass'], mix: ['pulverallee', 'zange'], ends: ['fort', 'grimm'] },
  { name: 'Heerzug', idee: '120 Mann, wenig Nachschub', start: 120, first: ['speerwall', 'saegen'], mix: ['zange', 'beschuss', 'kette', 'lawine'], ends: ['horde', 'horde'] },
  { name: 'Seelennacht', idee: 'Lauf, bevor er dich holt', start: 10, first: ['tote1', 'halbtor'], mix: ['jagd', 'graebergabel', 'steg'], ends: ['king', 'horde'] },
  { name: 'Holzweg', idee: 'Stämme und Sägen im Takt', start: 8, first: ['saege1', 'saegefass'], mix: ['staemme', 'stammhorde', 'saegewerk'], ends: ['grimm', 'fort'] },
  { name: 'Schatzbahn', idee: 'Beute oder Abwehr?', start: 12, first: ['zweifass', 'reihen'], mix: ['halttruhe', 'waechter'], ends: ['horde', 'grimm'] },
  { name: 'Treibjagd', idee: 'Der Baumriese flieht vor dir', start: 20, first: ['flucht', 'halbtor'], mix: ['speerwall', 'steg'], ends: ['grimm', 'grimm'] },
]
const WO = ['am Damm', 'im Dorf', 'auf dem Friedhof', 'in den Bergen']
export function feldzug(n: number): Hand {
  const i = (n - 11) % FELD, r = rng(i * 733 + 5), L = LAGEN[(i * 3) % 10], pl = Math.floor(i / 10 + i) % 4, place = (['damm', 'dorf', 'friedhof', 'mine'] as PlaceId[])[pl], big = L.start > 100, beats: Beat[] = []
  let g = L.start; const grow = (x: number) => { g = g * x + 9; return Math.round(g) }, W = ['halbtor', 'zweifass', 'halbschieber', 'wahl', 'spur', 'gabel', 'verlockung'], K = ['kette', 'reihen', 'schildwall', 'speerwall', 'laeufer', 'hexer', 'zange', 'waechter', 'beschusshorde'], T = ['steg', 'felsen', 'saegen', 'lawine', 'feuergasse', 'staemme']
  const own = L.mix.slice(), one = (a: string[]) => a.splice(Math.floor(r() * a.length), 1)[0], sd = () => r() < .5 ? 1 : -1, push = (k: string, d: number, wins: boolean) => beats.push(wins && !big ? b(k, grow(1.32), d, sd()) : f(k, d, sd()))
  L.first.forEach((k, j) => push(k, .5 + j * .1, !['karren', 'speerwall', 'saegen', 'tote1', 'reihen'].includes(k)))
  for (let j = 0; j < 7; j++) { const d = .65 + j * .06; if (j % 3 === 0 && !big) push(one(W), d, true); else if (j % 3 === 1 && own.length) { const k = one(own); push(k, d, ['halt', 'halttruhe', 'kaefigwache', 'graebergabel', 'saegewerk', 'staemme', 'steg'].includes(k)) } else push(r() < .6 ? one(K) : one(T), d, false) }
  if (!big) beats.push(b('rast', grow(1.15)))
  return { n, name: `${L.name} ${WO[pl]}`, idee: L.idee, place, mood: (['gold', 'nacht', 'regen', 'mittag', 'glut', 'nebel', 'abend', 'morgen'] as MoodId[])[(i * 5 + 1) % 8], end: L.ends[i % 2], hard: 1, rough: 1.05, start: L.start, at: L.first[0] === 'karren' ? 30 : 20, beats }
}
/** Level nach Nummer. stufe = freiwillige Schädelstufe 0 bis 3 */
export function levelFor(n: number, stufe = 0): Level {
  const i = n > 10 + FELD ? (n - 11) % FELD + 11 : n, H = HAND.find(h => h.n === i) ?? feldzug(i), k = (haerte as Record<string, number>)[i] ?? .6, runde = Math.floor((n - i) / FELD), t = stufe + runde * .7
  const L = handmade(H, k * (1 + .2 * t)); return { ...L, n, power: L.power * (1 + .1 * t), rough: L.rough * (1 + .12 * t) }
}
