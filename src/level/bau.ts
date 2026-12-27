// Kurze Befehle, mit denen die Level 11 bis 60 von Hand gesetzt sind. Alle Orte gelten ab dem Anfang des Schritts, x > 0 ist die Seite s des Schritts.
// Mengen stehen in Sekunden Beschuss der erwarteten Armee oder als Anteil der Leute, die der Schritt bringen soll. So bleibt jedes Level im Maß.
import { CFG, type EnemyKind, type HoldWave, type LevelEvent, type PanelDef, type PlaceId, type Reward, type Wave } from '../config.ts'
import { bomb, dps, foes, hp, type Ctx } from '../gen.ts'
import { heer } from '../feldzug.ts'

export interface Stufe { k: string; g?: number; d: number; s?: number; run: (c: Ctx, a: number, s: number) => number }
export interface Bau { start: number; at?: number; stufen: Stufe[]; ende?: (c: Ctx) => Wave[][] }
type Feld = [PanelDef, number, number]
let c!: Ctx, a = 0, s = 1
/** Ein Schritt: Name, Leute danach (0 = hier gibt es nichts), Druck, Aufbau mit Rückgabe der Länge, Seite */
export const st = (k: string, g: number, d: number, bau: () => number, seite?: number): Stufe => ({ k, g: g || undefined, d, s: seite, run: (c0, a0, s0) => { c = c0; a = a0; s = s0; return bau() } })
const ev = (e: LevelEvent) => { c.ev.push(e) }, r1 = (n: number) => +n.toFixed(2)

// ── Leute und Tore ──
export const plus = (k: number): PanelDef => ({ op: 'add', n: Math.max(1, Math.round(c.g * k)) }), mal = (n: number): PanelDef => ({ op: 'mul', n }), rot = (teil: number): PanelDef => ({ op: 'add', n: -Math.max(2, Math.round(c.E * teil)) })
/** Tor zum Hochschießen: von f bis t (Anteile der Leute dieses Schritts), sec = so lange dauert das volle Aufladen */
export const hoch = (f: number, t: number, sec = 1.7): PanelDef => { const n = Math.round(c.g * f), max = Math.max(n + 3, Math.round(c.g * t)); return { op: 'add', n, max, hits: +Math.max(1, dps(c) * sec / (max - n)).toFixed(1) } }
export const tor = (at: number, F: Feld[], slide?: number) => ev({ at: a + at, type: 'gates', panels: F.map(([def, x, y]) => s > 0 ? { def, x0: x, x1: y } : { def, x0: -y, x1: -x }).sort((p, q) => p.x0 - q.x0), ...(slide ? { slide } : {}) })
/** Zwei halbe Tore: gut auf Seite s, andere gegenüber. slide = fährt so weit hin und her */
export const paar = (at: number, gut: PanelDef, andere: PanelDef, slide?: number) => tor(at, slide ? [[gut, .1, 3.1], [andere, -3.1, -.1]] : [[gut, .1, 4.7], [andere, -4.7, -.1]], slide)
/** Fahnen: Anteil k der Leute auf n Fahnen, auf Wunsch schräg bis x2 */
export const fahnen = (at: number, x: number, k: number, n: number, x2 = x, gap = 3.4) => { const m = Math.max(1, Math.round(c.g * k / n)); if (x2 === x) ev({ at: a + at, type: 'banners', x: x * s, n: m, count: n, gap }); else for (let i = 0; i < n; i++) ev({ at: a + at + i * gap, type: 'banners', x: r1((x + (x2 - x) * i / Math.max(1, n - 1)) * s), n: m, count: 1, gap }) }
export const fass = (at: number, x: number, sec: number, k: number) => ev({ at: a + at, type: 'barrel', x: x * s, hp: hp(c, sec), reward: { troops: Math.max(3, Math.round(c.g * k)) } })
export const beute = (at: number, x: number, sec: number, reward: Reward) => ev({ at: a + at, type: 'barrel', x: x * s, hp: hp(c, sec), reward })
export const kaefig = (at: number, x: number, sec: number, k: number) => ev({ at: a + at, type: 'cage', x: x * s, hp: hp(c, sec), troops: Math.max(2, Math.round(c.g * k)) })

// ── Gegner ──
const VIEL = 150 // mehr laufen nie auf einmal, der Rest steckt in ihrer Zähigkeit
export const trupp = (at: number, sec: number, x = 0, w = 9, kind: EnemyKind = 'grunt', rise = false) => {
  const B = CFG.enemies[kind].hp, soll = dps(c) * sec * .5 / (2 * c.power) * c.d * (kind === 'shield' ? .4 : kind === 'spear' ? .75 : 1), n = Math.max(c.E < 8 ? 2 : kind === 'shield' ? 3 : 4, Math.min(kind === 'shield' ? 40 : kind === 'spear' ? 90 : VIEL, Math.round(soll))), mehr = soll / n
  ev({ at: a + at, type: 'pack', e: +c.E.toFixed(1), kind, n, x: r1(x * s), width: w, ...(rise ? { rise } : {}), ...(mehr > 1.15 ? { hp: r1(B * mehr) } : {}) })
}
export const tote = (at: number, sec: number, x = 0, w = 9, kind: EnemyKind = 'grunt') => trupp(at, sec, x, w, kind, true)
/** Genau n einzelne Gegner */
export const mann = (at: number, n: number, x = 0, w = 1, kind: EnemyKind = 'grunt', rise = false) => ev({ at: a + at, type: 'pack', e: +c.E.toFixed(1), kind, n, x: r1(x * s), width: w, ...(rise ? { rise } : {}) })
/** Große Brocken: so viele, wie sec Sekunden Beschuss kosten, höchstens max */
export const brocken = (at: number, sec: number, x = 0, w = 1, max = 4) => { const soll = foes(c, sec) * 2 / 45, n = Math.max(1, Math.min(max, Math.round(soll))); ev({ at: a + at, type: 'pack', e: +c.E.toFixed(1), kind: 'brute', n, x: x * s, width: w, ...(soll < .7 ? { hp: Math.max(14, Math.round(45 * soll)) } : soll / n > 1.2 ? { hp: Math.round(45 * soll / n) } : {}) }) }
export const hexer = (at: number, x: number) => mann(at, 1, x, 1, 'shaman')
/** Besonderer Gegner. Ohne Angabe der des Ortes */
export const bes = (at: number, x: number, art?: PlaceId, rise = false) => ev({ at: a + at, type: 'pack', e: +c.E.toFixed(1), kind: 'bes', n: 1, x: x * s, width: 1, hp: Math.round(Math.max(8, Math.min(420, 3 + c.E * .9))), ...(art ? { art } : {}), ...(rise ? { rise } : {}) })
export const waechter = (at: number, sec: number, name: string, k = 1) => ev({ at: a + at, type: 'guard', hp: hp(c, sec * (.55 + .45 * c.d)), name, troops: Math.round(c.g * k) })

// ── Hindernisse ──
export const saege = (at: number, x: number, amp: number, speed: number, ph = 0) => ev({ at: a + at, type: 'saw', x: x * s, amp, speed, ph: s > 0 ? ph : ph + Math.PI })
export const stamm = (at: number, x: number, w = 5, roll = 5) => ev({ at: a + at, type: 'log', x: x * s, w, roll })
export const fels = (at: number, x: number, roll = 6) => ev({ at: a + at, type: 'rock', x: x * s, roll })
export const pulver = (at: number, x: number, sec = .5, roll = 0) => bomb(c, a + at, x * s, sec, roll)
export const sperre = (at: number, x: number, w: number, sec: number) => ev({ at: a + at, type: 'fence', x: x * s, w, hp: hp(c, sec) })
export const grab = (at: number, x: number, w = 3.4, len = 3.6) => ev({ at: a + at, type: 'pit', x: x * s, w, len })
/** Schmaler Steg über len Meter. breit = halbe Breite in der Mitte */
export const steg = (at: number, len: number, breit = 2.6) => { for (const q of [-1, 1]) ev({ at: a + at, type: 'pit', x: q * (breit + 5.3) / 2, w: 5.3 - breit, len }) }
export const mauer = (at: number, sec: number, every = 2.6) => ev({ at: a + at, type: 'wall', hp: hp(c, sec), every })
export const feuer = (at: number, x: number, w: number, per: number, ph = 0) => ev({ at: a + at, type: 'fire', x: x * s, w, per, ph })
export const hagel = (at: number, len: number, every: number) => ev({ at: a + at, type: 'siege', len, every })
export const sturm = (at: number, len: number, speed = 6.3) => ev({ at: a + at, type: 'chase', len, speed })
export const gitter = (at: number, x: number, w: number, per: number, ph = 0) => ev({ at: a + at, type: 'gitter', x: x * s, w, per, ph })
export const axt = (at: number, speed: number, ph = 0, x = 0, amp = 3.6) => ev({ at: a + at, type: 'axt', x: x * s, amp, speed, ph: s > 0 ? ph : ph + Math.PI })
export const platte = (at: number, x: number, w = 4.6, len = 5.4) => ev({ at: a + at, type: 'platte', x: x * s, w, len })
export const bruecke = (at: number, sec: number, ketten = 5) => ev({ at: a + at, type: 'bruecke', sec, hp: hp(c, ketten) })
export const reiter = (at: number) => ev({ at: a + at, type: 'reiter' })
export const karren = () => ev({ at: Math.max(2, a - 22), type: 'cart', hp: Math.round(c.E * 1.2 + 34) })
/** Weg teilt sich. Schilder als [x, Text, Gefahr als Bild oder nichts] */
export const gabel = (at: number, len: number, ways: 2 | 3, schilder: [number, string, string?][]) => { for (const [x, text, art] of schilder) ev({ at: a + at - 6, type: 'sign', x: x * s, danger: !!art, text, ...(art ? { art } : {}) }); ev({ at: a + at, type: 'fork', len, ...(ways === 3 ? { ways } : {}) }) }
/** Drei Bahnen halten: [Sekunde, Bahn, wer, Stärke in Sekunden]. aus = Tore hinter den drei Gassen, von der Seite -s bis s */
export const halten = (at: number, was: { x: number; sec: number; look: 'eis' | 'truhe'; reward: Reward }, dur: number, W: [number, -1 | 0 | 1, EnemyKind, number][], aus: [PanelDef, PanelDef, PanelDef]) => {
  const n = (k: EnemyKind, sec: number) => Math.max(1, Math.round(k === 'brute' ? Math.min(3, foes(c, sec) * 2 / 45) : k === 'shaman' ? 1 : Math.min(70, foes(c, sec) * (k === 'shield' ? .4 : 1)))), waves: HoldWave[] = W.map(([t, l, kind, sec]) => ({ t, lane: (l * s + 0) as -1 | 0 | 1, kind, n: n(kind, sec) })).sort((p, q) => p.t - q.t)
  ev({ at: a + at, type: 'hold', e: +c.E.toFixed(1), dur, prize: { x: was.x * s, hp: hp(c, was.sec), half: Math.round(c.g * .4), reward: was.reward, look: was.look }, waves }); ev({ at: a + at + 5, type: 'fork', len: 40, ways: 3 })
  tor(at + 42, [[aus[0], -4.7, -1.95], [aus[1], -1.5, 1.5], [aus[2], 1.95, 4.7]]); return at + 50
}
export const flucht = (len: number, sec: number) => ev({ at: a, type: 'flee', len, hp: hp(c, sec) })

// ── Wellen der letzten Horde ──
export type W = [EnemyKind, number, number?, number?] // wer, Sekunden (Brocken, Hexer und Besondere: Anzahl), x, Breite
export const ende = (...R: W[][]) => (q: Ctx): Wave[][] => R.map(r => r.map(([kind, sec, x = 0, width = 9]) => ({ kind, n: kind === 'brute' || kind === 'shaman' || kind === 'bes' ? sec : Math.max(2, Math.min(kind === 'shield' ? 36 : kind === 'spear' ? 80 : 150, Math.round(foes(q, sec) * (kind === 'shield' ? .4 : 1)))), x, width })))
/** Ein Level: g steht in den Schritten als Prozent der Heergröße, die auf dieser Höhe am Ende stehen soll */
export const level = (n: number, start: number, stufen: Stufe[], ende?: Bau['ende'], at?: number): [number, Bau] => [n, { start, at, ende, stufen: stufen.map(q => q.g ? { ...q, g: Math.max(3, Math.round(heer(n) * q.g / 100)) } : q) }]
