// Reine Spiellogik ohne Grafik. f = Meter nach vorne, x = seitlich.
import { CFG, META, TROOPS, newMeta, type EnemyKind, type EndDef, type HoldWave, type Level, type LevelEvent, type Meta, type PanelDef, type PlaceId, type Reward, type RuneId, type TroopId, type Wave } from './config.ts'

export interface Unit { kind: TroopId; x: number; f: number; sx: number; sf: number; hp: number; cd: number; turn: number; phase: number; pop: number; flash: number; recoil: number; since: number; tgt: Enemy | null; tid: number; seek: number; wear: number; atk: number; swing: number; out: boolean; gx: number; gf: number; vx: number; vf: number } // gx, gf = wo in der Formation er gerade wirklich läuft, sx, sf = wo sein Platz ist
export interface Pickup { x: number; f: number; reward: Reward; t: number }
export interface Enemy { id: number; kind: EnemyKind; x: number; f: number; hp: number; max: number; awake: boolean; flash: number; push: number; phase: number; held: number; claims: number; cast: number; up: number; mut: '' | PlaceId; art: PlaceId; mal: number; name: string; next: Enemy | null; drift: number; pose: number; fern: boolean; blitz: number } // pose bis blitz nur fürs Bild: Haltung und Aufblitzen wechseln nie schneller, als das Auge folgt
export interface Arrow { style: 0 | 1 | 2; x: number; f: number; vx: number; sp: number; dmg: number; pierce: number; splash: number; left: number; w: number; last: Enemy | null } // style: Pfeil, Lichtkugel, Klingenwelle
export interface Panel { def: PanelDef; x0: number; x1: number; value: number; acc: number; bump: number }
export interface Thing { id: number; type: 'gates' | 'barrel' | 'saw' | 'rock' | 'fire' | 'fence' | 'log' | 'pit' | 'fork' | 'sign' | 'wall' | 'gitter' | 'axt' | 'platte' | 'bruecke' | 'reiter'; look: string; f: number; panels: Panel[]; x: number; cx: number; w: number; amp: number; sp: number; ph: number; cap: number; hp: number; max: number; reward: Reward | null; bump: number; roll: number; bomb: boolean; fuse: number; nah?: number }
export interface Zone { kind: 'slam' | 'half' | 'lane' | 'hex' | 'shot'; x: number; f: number; r: number; x0: number; x1: number; t: number; dur: number; lastIn: number; owner: number }
export interface Boss { kind: EndDef['kind']; name: string; x: number; f: number; hp: number; max: number; t: number; step: number; mode: string; supply: number; flash: number; rage: boolean; combo: boolean; armor: number; age: number; lunge: number; waves: Wave[][]; next: number }
export type EvName = 'zacken' | 'bier' | 'suppe' | 'horn' | 'hornStoss' | 'balliste' | 'bolzen' | 'gitter' | 'axt' | 'knirsch' | 'bricht' | 'bruecke' | 'brueckeZu' | 'reiterIn' | 'reiter' | 'kugel' | 'wieder' | 'wurf' | 'besIn' | 'besTot' | 'schlag' | 'trotz' | 'patzer' | 'shot' | 'hit' | 'kill' | 'lose' | 'gain' | 'gateGood' | 'gateBad' | 'gateHit' | 'barrelHit' | 'barrelBreak' | 'crash' | 'upgrade' | 'bossIn' | 'warn' | 'slam' | 'half' | 'lane' | 'hex' | 'roar' | 'bossHit' | 'bossDead' | 'win' | 'defeat' | 'volley' | 'arrive' | 'spawn' | 'streak' | 'bomb' | 'perfect' | 'armor' | 'slash' | 'burst' | 'block' | 'saw' | 'rock' | 'burn' | 'fenceBreak' | 'wave' | 'rise' | 'log' | 'fallIn' | 'chase' | 'chaseBite' | 'chaseEnd' | 'guardIn' | 'guardHit' | 'guardDead' | 'ram' | 'shot' | 'holdIn' | 'holdOut' | 'half50' | 'breach' | 'ally' | 'allyHit' | 'cartHit' | 'cartDead' | 'cartHome' | 'fleeIn' | 'fleeOut' | 'gateRam' | 'schild' | 'herz' | 'ruf'
export type Cause = 'foe' | 'gate' | 'saw' | 'rock' | 'fire' | 'fence' | 'barrel' | 'bomb' | 'log' | 'pit' | 'hex' | 'guard' | 'chase' | 'boss' | 'shot' | 'breach' | 'cart' | 'kugel' | 'gitter' | 'axt' | 'platte' | 'bruecke' | 'reiter'
export type Emit = (e: EvName, x: number, f: number, n: number, ref?: unknown) => void

const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v
const CELL = 1, COLS = 14, ROWS = 64
/** Schaden für den nächsten Punkt eines Tors */
export const panelCost = (p: Panel, leicht = false) => { const d = p.def as { hits?: number; max?: number }, m = d.max ?? 1e9, o = Math.max(0, p.value - m + 1); return (d.hits ?? 1) * (o ? (1.6 + 2.2 * o / Math.max(5, m * .4)) * (leicht ? .5 : 1) : 1) }
/** Abgrund am Straßenrand (daneben führt ein Steg durch die Mitte) oder mitten auf der Straße (man geht außen vorbei) */
const amRand = (t: Thing) => Math.abs(t.x) + t.w / 2 > 4.4 && Math.abs(t.x) - t.w / 2 > .8
export const laneOf = (x: number) => x < -1.75 ? -1 : x > 1.75 ? 1 : 0
export interface Hold { e: number; frei: number; t: number; dur: number; next: number; waves: HoldWave[]; prize: Thing | null; half: number; f: number }
export const fireOn = (t: Thing, time: number) => ((time + t.ph) / t.sp % 1 + 1) % 1 < CFG.fire.duty

/** Fallgitter: 0 = oben, 1 = unten. Zittert kurz, bevor es fällt */
export const gitterZu = (t: Thing, time: number) => { const q = ((time + t.ph) / t.sp % 1 + 1) % 1, D = CFG.gitter.duty; return q < .04 ? q / .04 : q < D ? 1 : q < D + .14 ? 1 - (q - D) / .14 : 0 }
export const gitterWarn = (t: Thing, time: number) => ((time + t.ph) / t.sp % 1 + 1) % 1 > 1 - CFG.gitter.warn
export const axtX = (t: Thing, time: number) => t.cx + Math.sin(time * t.sp + t.ph) * t.amp

/** Freie Stelle auf der Strecke nahe dem Anteil w */
const luecke = (L: Level, w: number) => { const z = L.bossAt * w; let b = z, m = 1e9; for (let a = L.bossAt * .15; a < L.bossAt * .6; a += 2) { let d = 99; for (const e of L.events) { const v = 'len' in e ? e.len : 'count' in e ? e.count * e.gap : 0; d = Math.min(d, a < e.at ? e.at - a : Math.max(0, a - e.at - v)) } const k = Math.max(0, 9 - d) * 60 + Math.abs(a - z); if (k < m) { m = k; b = a } } return Math.round(b) }
export class Game {
  phase: 'ready' | 'run' | 'boss' | 'win' | 'lose' = 'ready'
  level!: Level; meta: Meta = newMeta()
  time = 0; dist = 0; speed = 0; x = 0; targetX = 0
  count = 0; best = 0; weapon = 0; kills = 0; perfects = 0; rx = 1; rz = 1; rb = 1; masse = 0 // rz = Länge nach vorn, rb = Länge nach hinten, masse = 0 bis 1 ab 120 Leuten
  units: Unit[] = []; enemies: Enemy[] = []; arrows: Arrow[] = []; things: Thing[] = []; pickups: Pickup[] = []; zones: Zone[] = []
  boss: Boss | null = null
  emit: Emit = () => {}
  lost: Partial<Record<Cause, number>> = {}; private cause: Cause = 'foe' // woran wie viele gefallen sind
  fehler: Partial<Record<Cause, number>> = {}; patzer = 0; private patzT: Partial<Record<Cause, number>> = {} // vermeidbare Treffer: Fallen, rote Tore, Warnflächen. Danach richten sich die Sterne
  /** Ein Treffer zählt einmal, auch wenn er mehrere Leute oder Bilder lang trifft */
  private patz(c: Cause) {
    if (c === 'foe' || c === 'cart') return
    const neu = this.time - (this.patzT[c] ?? -9) > .9; this.patzT[c] = this.time; if (!neu) return
    this.fehler[c] = (this.fehler[c] ?? 0) + 1; this.patzer++; this.emit('patzer', this.x, this.dist, this.patzer)
  }
  elite: Enemy | null = null; chase: { f: number; to: number; sp: number; bite: number } | null = null; tight = 9; private side = 0; private eliteLoot = 0
  gate = -1; get gateF() { return this.level.tor ? this.level.bossAt + 31 : 1e6 } get zielF() { return this.level.bossAt + (this.level.end.kind === 'ziel' ? 0 : 24) } // gate = Sekunden seit dem Rammstoß gegen das Burgtor
  flow = 0; hold: Hold | null = null; ally: { x: number; f: number; cd: number; swing: number; t: number; v: number } | null = null; cart: { hp: number; max: number } | null = null; prey: Boss | null = null; private preyTo = 0; private preyHit = 0; private siege: { to: number; every: number; cd: number } | null = null; private wayN = 0; private volley = 0
  starr = 0; bier = 0; horn = 0; balliste: { cd: number; schuss: number; seite: number } | null = null; private tote: number[] = [] // Bier in Sekunden; Horn wartet auf die nächste Horde; tote = Zeit, Zahl der letzten Verluste
  fury = 0; guard = 0 // guard = Anteil der Verluste, den Nahkämpfer abfangen
  private volleyT = 0; private rank = 0; private rxGoal = 1; private rzGoal = 1; private rbGoal = 1; private spur: number[] = []; private zug = 0; private spurAt = 0; private slotT = 0; private wall = false
  private next = 0; private ids = 0; private eid = 0; private seed = 1; private given = 0
  private enemyPool: Enemy[] = []; private arrowPool: Arrow[] = []; private unitPool: Unit[] = []; private close: Enemy[] = []
  private grid: (Enemy | null)[] = new Array(COLS * ROWS).fill(null)
  private dmg: Record<string, number> = {}; private hpMax: Record<string, number> = {}; private rate = 1; private order: Unit[] = []

  rnd() { this.seed = (this.seed + 0x6D2B79F5) | 0; let t = Math.imul(this.seed ^ this.seed >>> 15, 1 | this.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  private get rough() { return this.level.rough } // Verlustfaktor des Levels
  rune(k: RuneId) { return this.meta.runes[k] ? 1 : 0 }
  /** Trotzkopf: wirkt, solange weniger als die Hälfte der besten Zahl steht */
  private get trotz() { const an = !!this.rune('trotz') && this.best >= 12 && this.count < this.best * .5; if (an && !this.trotzig) this.emit('trotz', this.x, this.dist, 0); this.trotzig = an; return an ? 1.2 : 1 }
  private trotzig = false; private leih = 0 // Feuer aus der Rune, erlischt nach 40 Sekunden
  schild = 0; private herz = 0 // Sekunden bis der Lichtschild wieder steht; verbleibende zweite Leben
  perk(k: TroopId, i: 0 | 1) { return this.meta.lv[k] >= META.perkAt[i] }

  reset(level: Level, meta: Meta, seed = (Math.random() * 1e9) | 0) {
    if (level.mit) level = { ...level, events: [...level.events, { at: luecke(level, .3), type: 'gates' as const, panels: [{ def: { op: 'add' as const, n: level.mit }, x0: -4.7, x1: 4.7 }] }].sort((a, b) => a.at - b.at) } // Überlebende des letzten Sieges stoßen unterwegs dazu
    this.bonus = 1 + META.campMehr * (meta.camp - 1); this.rest = 0
    this.level = level; this.meta = meta; this.seed = seed
    for (const k of Object.keys(TROOPS) as TroopId[]) { const l = meta.lv[k] - 1; this.dmg[k] = TROOPS[k].dmg * (1 + META.dmgPerLevel * l); this.hpMax[k] = TROOPS[k].hp * (1 + META.hpPerLevel * l) / (1 + .08 * (level.power - 1) * 5) }
    this.rate = 1; this.schild = 0; this.trotzig = false; this.herz = this.rune('herz')
    this.phase = 'ready'; this.time = this.dist = this.speed = this.x = this.targetX = 0
    this.kills = this.next = this.given = this.perfects = 0; this.weapon = this.leih = this.rune('glut')
    this.enemyPool.push(...this.enemies); this.arrowPool.push(...this.arrows); this.unitPool.push(...this.units)
    this.enemies.length = this.arrows.length = this.units.length = this.things.length = this.zones.length = this.pickups.length = this.close.length = 0; this.volleyT = .3; this.fury = this.serie = 0; this.rank = 0
    this.lost = {}; this.fehler = {}; this.patzT = {}; this.patzer = 0; this.cause = 'foe'; this.elite = null; this.chase = null; this.tight = 9; this.side = 0; this.wayN = 0; this.flow = 0; this.hold = this.ally = this.cart = this.prey = this.siege = null; this.preyHit = 0; this.volley = 2; this.gate = -1; this.bier = this.horn = this.starr = 0; this.balliste = null; this.tote.length = 0
    this.spent.clear(); this.later.length = 0; this.boss = null; this.count = this.best = 0
    this.gain(level.start, true); this.rx = this.rxGoal; this.rz = this.rzGoal; this.rb = this.rbGoal; this.masse = this.big; this.spur.length = 0; this.zug = 0; this.spurAt = 0; this.slots()
    for (const u of this.units) { u.x = this.mx + u.sx * this.rx; u.f = this.tief(u.sf) }
  }
  start() { if (this.phase === 'ready') this.phase = 'run' }
  /** Der Hauptmann (x) kommt auf jede Spur. Am Rand rückt die Armee zusammen und bleibt mit ihrer Mitte (mx) auf der Straße */
  get limit() { return this.tight < 9 ? CFG.road.half - Math.min(this.rx, this.rxGoal, this.tight) - .05 : CFG.army.reach }
  mitte(x: number, rx = this.rx) { const m = Math.max(0, CFG.road.half - .05 - rx); return clamp(x, -m, m) }
  get mx() { return this.mitte(this.x) }
  /** Wie schmal das Heer an einem Loch werden muss: so breit wie der feste Boden, auf den der Hauptmann zuläuft, auch zwischen zwei Löchern nebeneinander */
  private boden: [number, number] | null = null
  private gasse(t: Thing) {
    const H = CFG.road.half, L = this.things.filter(q => q.type === 'pit' && q.f < t.f + t.amp && q.f + q.amp > t.f).sort((a, b) => a.x - b.x); let von = -H, b = 9, bd = 1e9
    for (let i = 0; i <= L.length; i++) { const bis = i < L.length ? L[i].x - L[i].w / 2 : H, w = bis - von; if (w > 2) { const d = Math.max(von - this.x, this.x - bis, 0); if (d < bd) { bd = d; if (t.amp > 8) this.boden = [von, bis]; b = Math.max(1.1, w / 2 - (w > 4.5 ? .6 : .3)) } } if (i < L.length) von = Math.max(von, L[i].x + L[i].w / 2) }
    return b
  }
  /** Breite der Armee, wenn der Hauptmann bei x steht */
  breite(x: number) { const w = this.rxGoal, frei = CFG.road.half - w; return Math.min(this.tight, w * (1 - CFG.army.squeeze * clamp((Math.abs(x) - frei) / Math.max(.4, CFG.army.reach - frei), 0, 1))) }

  gain(n: number, quiet = false) {
    this.count += n; this.best = Math.max(this.best, this.count)
    const want = Math.min(this.count, CFG.army.maxShown), sq = this.meta.squad
    let k = 0; const gap = Math.min(.03, .4 / Math.max(1, want - this.units.length))
    while (this.units.length < want) {
      const u = this.unitPool.pop() ?? {} as Unit, a = this.rnd() * 6.28
      u.kind = sq[this.given++ % sq.length]; u.hp = this.hpMax[u.kind]; u.tgt = null; u.tid = 0; u.wear = 0; u.seek = this.rnd() * .1; u.atk = 0; u.swing = 9; u.out = false; u.turn = this.given; u.sx = u.sf = 0
      u.x = this.mx + Math.cos(a) * (this.rx + .4); u.f = Math.sin(a) * ((Math.sin(a) > 0 ? this.rz : this.rb) + .4)
      u.cd = 0; u.recoil = 0; u.since = 9; u.phase = this.rnd() * 6.28; u.pop = quiet ? 1 : -4 * gap * k++; u.flash = quiet ? 0 : 1; u.vx = u.vf = 0; this.stelle(u)
      this.units.push(u)
    }
    this.shape()
    if (!quiet) this.emit('gain', this.x, this.dist, n)
  }
  /** n Leute gehen verloren, die nächsten am Ort (x, f) zuerst. trap = Falle statt Gegner */
  lose(n: number, x: number, f: number, trap = false) {
    if (trap && this.rune('schild') && this.schild <= 0 && this.cause !== 'cart') { this.schild = 25; this.emit('schild', this.x, this.dist, 0); return }
    const cut = (trap && !this.wall ? 1 : 1 - this.guard) * (trap && this.rune('dick') ? .75 : 1); n *= cut
    n = Math.min(Math.floor(n + this.rnd()), this.count); if (n <= 0) return
    this.count -= n; this.tote.push(this.time, n); this.patz(this.cause); this.lost[this.cause] = (this.lost[this.cause] ?? 0) + n; this.flow *= trap || n > this.count * .05 ? .35 : .95; if (this.cart) this.hurtCart(n)
    const want = Math.min(this.count, CFG.army.maxShown)
    while (this.units.length > want) {
      let bi = 0, bd = 1e9
      for (let i = 0; i < this.units.length; i++) { const u = this.units[i], d = (u.x - x) ** 2 + (this.dist + u.f - f) ** 2; if (d < bd) { bd = d; bi = i } }
      this.fall(bi)
    }
    this.shape(); this.emit('lose', x, f, n)
    if (this.count <= 0 && this.herz > 0 && this.phase !== 'win') { this.herz = 0; this.emit('herz', this.x, this.dist, 0); for (const e of this.enemies) if (e.f - this.dist < 14) { e.push = 14; e.held = 1; e.hp -= 3 * this.level.power } this.gain(20); return }
    if (this.count <= 0 && this.phase !== 'win') { this.phase = 'lose'; this.emit('defeat', this.x, this.dist, 0) }
  }
  private fall(i: number) {
    const u = this.units[i]; this.free(u); this.emit('kill', u.x, this.dist + u.f, 0, u.kind)
    const last = this.units.pop()!; if (last !== u) this.units[i] = last
    this.unitPool.push(u)
  }
  /** Merkt sich, wo er gerade läuft: von hier aus geht er zu seinem Platz, statt zu springen */
  private stelle(u: Unit) { u.gx = clamp((u.x - this.mx) / Math.max(.3, this.rx), -3, 3); u.gf = u.f / Math.max(.3, u.f > 0 ? this.rz : this.rb) }
  /** Wer über einem Loch steht, fällt sichtbar hinein, auch wenn das Heer größer ist, als Figuren zu sehen sind. Dann rückt hinten einer nach */
  private sturz(i: number) {
    const u = this.units[i]; this.lose(Math.max(1, Math.round(this.count / this.units.length)), u.x, this.dist + u.f, true); if (this.units[i] === u && this.count > 0) this.fall(i)
    if (this.count <= 0 || this.units.length >= Math.min(this.count, CFG.army.maxShown)) return
    const n = this.units.length; this.gain(0, true); for (let k = n; k < this.units.length; k++) { const q = this.units[k]; q.sx = (this.rnd() - .5) * .8; q.sf = -.85; q.x = this.mx + q.sx * this.rx; q.f = -this.rb - .6; q.pop = .01; this.stelle(q) }
  }
  private free(u: Unit) { if (u.tgt && u.tgt.id === u.tid) u.tgt.claims--; u.tgt = null }
  private get big() { return clamp((this.units.length - 120) / 280, 0, 1) }
  private zuletzt = 0
  private tief(sf: number) { return sf * (sf > 0 ? this.rz : this.rb) }
  /** Wo die Mitte der Armee war, als sie d Meter weiter hinten stand: die hinteren Reihen laufen in der Spur nach */
  private spurX(d: number) { const S = this.spur, i = d * 4, k = Math.floor(i); if (S.length < 2) return this.mx; const a = S[Math.max(0, S.length - 1 - k)], b = S[Math.max(0, S.length - 2 - k)]; return a + (b - a) * (i - k) }
  private shape() {
    const A = CFG.army, n = this.units.length + 3
    const m = this.big, mix = (v: number[]) => v[0] + (v[1] - v[0]) * m, boss = this.phase === 'boss', F = (A.area[0] + A.area[1] * n) * (boss ? .8 : 1)
    this.rxGoal = Math.min(mix(boss ? A.bossHalfWidth : A.halfWidth), Math.sqrt(F / Math.PI) * 1.15); const len = 2 * F / Math.PI / this.rxGoal; this.rzGoal = Math.min(mix(A.front), len / 2); this.rbGoal = len - this.rzGoal; if (this.units.length > this.zuletzt) this.slotT = Math.min(this.slotT, .1); else if (this.units.length < this.zuletzt) this.slotT = Math.max(this.slotT, .45); this.zuletzt = this.units.length // nach Verlusten bleibt die Lücke kurz offen, sonst laufen die anderen in dieselbe Falle
    let g = 0; for (const u of this.units) g += TROOPS[u.kind].guard; this.guard = Math.min(.3, g / Math.max(1, this.units.length) * .5); this.wall = this.perk('knight', 0) && this.meta.squad.includes('knight')
  }
  private geordnet = 0; private erster: Unit | null = null
  /** Plätze in der Formation: Nahkämpfer vorne, Fernkämpfer dahinter, möglichst kurze Wege */
  private slots() {
    this.slotT = .4; const n = this.units.length; for (const t of this.things) if (t.type === 'pit' && t.f - this.dist < this.rz + 1 && t.f + t.amp - this.dist > -this.rb) { this.slotT = .15; return } // über Abgründen tauscht niemand den Platz
    if (n === this.geordnet && this.units[0] === this.erster) return; this.geordnet = n; this.erster = this.units[0]; const P: { x: number; f: number }[] = []
    for (let i = 0; i < n; i++) { const r = Math.sqrt((i + 1.4) / (n + 1.6)), a = i * 2.39996; P.push({ x: Math.cos(a) * r, f: Math.sin(a) * r }) }
    P.sort((a, b) => b.f - a.f); const o = this.order; o.length = 0; o.push(...this.units); const key = (u: Unit) => (u.kind === 'knight' ? 200 : TROOPS[u.kind].melee ? 100 : 0) + u.sf; o.sort((a, b) => key(b) - key(a))
    const band = Math.max(3, Math.round(Math.sqrt(n)))
    for (let i = 0; i < n; i += band) { const p = P.slice(i, i + band).sort((a, b) => a.x - b.x), q = o.slice(i, i + band).sort((a, b) => a.x - b.x); q.forEach((u, k) => { u.sx = p[k].x; u.sf = p[k].f }) }
  }

  /** Gegner und Abgründe: auf den Steg zu wird die Horde wie im Trichter schmaler, offenen Gräbern weicht sie aus. Niemand springt, niemand läuft durch die Luft */
  private steg(e: Enemy, dt: number) {
    for (const t of this.things) { if (t.type !== 'pit' && !(t.type === 'platte' && t.bomb)) continue; const v = e.f - t.f - t.amp; if (v > 6 || e.f < t.f) continue
      if (t.amp > 8 && amRand(t)) { const m = Math.abs(t.x) - t.w / 2 - .4 + Math.max(0, v) * .75; e.x = dt ? e.x + clamp(clamp(e.x, -m, m) - e.x, -7 * dt, 7 * dt) : clamp(e.x, -m, m); return }
      else if (dt) { const r = t.w / 2 + .35, a = e.x - t.x; if (Math.abs(a) < r) { let s = a < 0 ? -1 : 1; if (Math.abs(t.x + s * r) > 4.8) s = -s; e.x += s * Math.min(4.5 * dt, Math.abs(t.x + s * r - e.x)) } } }
  }
  /** Ein Loch liegt zwischen ihm und dem Heer: dann läuft er geradeaus, statt sich an der Kante aufzureihen */
  private drueben(e: Enemy) { for (const t of this.things) if (t.type === 'pit' && e.f > t.f && e.f < t.f + t.amp + 6 && !(t.amp > 8 && amRand(t)) && (e.x - t.x) * (this.mx - t.x) < 0) return true; return false }
  /** Ist dort ein Loch im Boden? */
  bodenlos(x: number, f: number) { for (const t of this.things) if ((t.type === 'pit' || (t.type === 'platte' && t.bomb)) && Math.abs(x - t.x) < t.w / 2 && f > t.f && f < t.f + t.amp) return true; return false }
  private spawnEnemy(kind: EnemyKind, x: number, f: number, awake = false) {
    const e = this.enemyPool.pop() ?? {} as Enemy, c = CFG.enemies[kind]
    e.id = ++this.eid; e.kind = kind; e.x = clamp(x, -4.8, 4.8); e.f = f; e.hp = e.max = c.hp * this.level.power; e.awake = awake; e.flash = e.push = e.held = e.claims = 0; e.cast = .8 + this.rnd(); e.phase = this.rnd() * 6.28; e.next = null; e.up = 1; e.name = ''; e.mut = ''; e.art = this.level.place ?? 'damm'; e.mal = 1; e.drift = 0; e.pose = e.blitz = -9; e.fern = true; this.steg(e, 0)
    this.enemies.push(e); return e
  }
  /** Horden richten sich nach dem Heer: wer mit mehr Leuten kommt als gedacht, trifft auf größere, wer Leute verloren hat, auf etwas kleinere. So bleibt ein Lauf bis zum Schluss offen */
  /** Ganz ohne Fernkämpfer trifft das Heer erst spät. Dafür kommen ab dem Friedhof etwas weniger */
  private get nurNah() { return this.level.n > 20 && this.meta.squad.every(k => TROOPS[k].melee) }
  private mehr(n: number, e = 0, kind: EnemyKind = 'grunt') { const k = (e ? clamp((this.count / e) ** (this.count < e ? CFG.crowd.down : CFG.crowd.up), CFG.crowd.min, CFG.crowd.max) : 1) * (this.level.horde ?? 1) * (this.nurNah ? CFG.melee.allein : 1); return n < 2 && kind !== 'grunt' ? n : Math.min(Math.max(n, 340), Math.max(1, Math.round(n * k))) }
  private pack(kind: EnemyKind, n: number, x: number, width: number, at: number, awake = false, rise = false, hp = 0, art?: PlaceId) {
    const gap = { guard: 3, brute: 2.2, shaman: 3, shield: 1.05, spear: .95, runner: .95, grunt: .82, bes: 3 }[kind], cols = Math.max(1, Math.floor(width / gap)), dense = n > 60 || kind === 'shield' ? 1 : 1.9
    for (let i = 0; i < n; i++) {
      const run = awake || rise || kind === 'shaman' || kind === 'guard' ? 0 : CFG.enemies[kind].speed * Math.max(0, at - this.dist - CFG.enemies[kind].wake) / CFG.run.speed, c = i % cols, r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols)
      this.spawnEnemy(kind, x + (inRow === 1 ? 0 : (c / (inRow - 1) - .5) * width) + (this.rnd() - .5) * (kind === 'shield' ? .1 : .5), at + run + r * gap * dense + (this.rnd() - .5) * (kind === 'shield' ? .2 : .6), awake || run > 0).up = rise ? 0 : 1
      if (art) this.enemies[this.enemies.length - 1].art = art
      if (hp) { const e = this.enemies[this.enemies.length - 1]; e.hp = e.max = hp * this.level.power }
    }
  }
  /** Im letzten Moment ausgewichen: Kampfrausch und Nachzügler. Mehrere hintereinander zählen immer mehr, ein Treffer beendet die Serie */
  serie = 0
  private perfekt() {
    this.perfects++; this.serie++; const n = 1 + Math.round(Math.min(this.count, 250) * .04 * Math.min(4, this.serie)); this.fury = CFG.perfect.fury * (1 + .5 * this.rune('rausch')); this.emit('perfect', this.x, this.dist, this.serie); this.gain(n)
  }
  /** Falle merkt sich, wann die Armee zuletzt in ihrer Bahn stand, und wertet beim Vorbeilaufen aus */
  private knapp(t: Thing, r: number, len = 0) {
    const d = t.f - this.dist; if (t.nah === -9) return; if (t.cap >= 0) { t.nah = -9; this.serie = 0; return }
    const rel = this.speed + t.roll; if (d > this.rz && d < this.rz + rel * CFG.perfect.falle && Math.abs(this.mx - t.x) < r + this.rx * .55) t.nah = this.time
    if (d + len < -Math.min(this.rb, 3)) { if (t.nah) this.perfekt(); t.nah = -9 }
  }
  private thing(type: Thing['type'], f: number, x = 0): Thing {
    const t: Thing = { id: ++this.ids, type, look: '', f, panels: [], x, cx: x, w: 0, amp: 0, sp: 0, ph: 0, cap: -1, hp: 0, max: 0, reward: null, bump: 0, roll: 0, bomb: false, fuse: -1 }
    this.things.push(t); return t
  }
  /** Nachschub muss man sich verdienen: Wer viel weniger Leute hat als geplant, findet auch kleinere Trupps. So zählt jeder Fehler bis ins Finale */
  private bonus = 1; private rest = 0
  /** Leute aus Toren, Fässern und Käfigen: kleine Armeen bekommen weniger, ein guter Hauptmann mehr. Bruchteile werden angespart */
  private lohn(n: number, e = 0) { if (n <= 0) return n; const w = (e ? Math.max(1, n * clamp((this.count / e) ** .7, .55, 1)) : n) * this.bonus + this.rest, k = Math.max(1, Math.round(w)); this.rest = clamp(w - k, -.5, .5); return k }
  private soft(hp: number) { return Math.max(1, Math.round(hp)) }
  private spawnAhead() {
    const evs = this.level.events
    while (this.next < evs.length && evs[this.next].at < this.dist + 66) {
      const e = evs[this.next++]
      switch (e.type) {
        case 'gates': { const t = this.thing('gates', e.at); t.amp = e.slide ?? 0; for (const q0 of e.panels) { const m = q0.def as { max?: number }, q = q0.def.op === 'add' && q0.def.n > 0 ? { ...q0, def: { ...q0.def, n: this.lohn(q0.def.n, e.e), ...(m.max ? { max: Math.max(this.lohn(m.max, e.e), this.lohn(q0.def.n, e.e) + 2) } : {}) } } : q0, p = this.rune('zugabe') && q.def.op === 'add' && !q.def.hits && q.def.n > 0 ? { ...q, def: { ...q.def, hits: Math.max(2, this.count * .45), max: Math.round(q.def.n * 1.45) } } : q; t.panels.push({ def: p.def, x0: p.x0, x1: p.x1, value: p.def.n, acc: 0, bump: 0 }) } break }
        case 'barrel': { const t = this.thing('barrel', e.at, e.x); t.hp = t.max = this.soft(e.hp); t.look = Object.keys(e.reward).find(k => k === 'bier' || k === 'suppe' || k === 'horn' || k === 'balliste') ?? ''; if (t.look) t.w = 1.2; t.reward = 'troops' in e.reward && e.reward.troops ? { ...e.reward, troops: this.lohn(e.reward.troops, e.e) } : e.reward; break }
        case 'bomb': { const t = this.thing('barrel', e.at, e.x); t.hp = t.max = this.soft(e.hp); t.bomb = true; t.amp = e.roll ?? 0; break }
        case 'banners': { const k = this.lohn(e.n, e.e); for (let i = 0; i < e.count; i++) this.thing('gates', e.at + i * e.gap).panels.push({ def: this.rune('zugabe') ? { op: 'add', n: k, hits: Math.max(2, this.count * .3), max: Math.round(k * 1.45) } : { op: 'add', n: k }, x0: e.x - 1.15, x1: e.x + 1.15, value: k, acc: 0, bump: 0 }) } break
        case 'saw': { const t = this.thing('saw', e.at, e.x); t.amp = e.amp; t.sp = e.speed; t.ph = e.ph; break }
        case 'rock': { const t = this.thing('rock', e.at + 10, e.x); t.amp = e.roll; break }
        case 'fire': { const t = this.thing('fire', e.at, e.x); t.w = e.w; t.sp = e.per; t.ph = e.ph; break }
        case 'fence': { const t = this.thing('fence', e.at, e.x); t.w = e.w; t.hp = t.max = this.soft(e.hp); break }
        case 'pack': this.pack(e.kind, this.mehr(e.n, e.e, e.kind), e.x ?? 0, e.width ?? 2, e.at, false, e.rise, e.hp, e.art); break
        case 'log': { const t = this.thing('log', e.at + 11, e.x); t.w = e.w; t.amp = e.roll; break }
        case 'pit': { const t = this.thing('pit', e.at, e.x); t.w = e.w; t.amp = e.len; break }
        case 'fork': { const t = this.thing('fork', e.at); t.amp = e.len; t.sp = e.ways ?? 2; break }
        case 'cage': { const t = this.thing('barrel', e.at, e.x); t.hp = t.max = this.soft(e.hp); t.reward = { troops: this.lohn(e.troops, e.e) }; t.look = 'kaefig'; break }
        case 'gitter': { const t = this.thing('gitter', e.at, e.x); t.w = e.w; t.sp = e.per; t.ph = e.ph; break }
        case 'axt': { const t = this.thing('axt', e.at, e.x); t.amp = e.amp; t.sp = e.speed; t.ph = e.ph; break }
        case 'platte': { const t = this.thing('platte', e.at, e.x); t.w = e.w; t.amp = e.len; break }
        case 'bruecke': { const t = this.thing('bruecke', e.at); t.w = 10.4; t.amp = CFG.bruecke.len; t.sp = e.sec; t.max = this.soft(e.hp); break }
        case 'reiter': { const t = this.thing('reiter', e.at + CFG.reiter.vor); t.w = CFG.reiter.width; t.ph = e.at; break }
        case 'wall': { const t = this.thing('wall', e.at); t.w = 10.4; t.hp = t.max = this.soft(e.hp); t.sp = e.every; t.ph = 1.2; break }
        case 'hold': case 'siege': case 'cart': case 'flee': this.later.push(e); break
        case 'sign': { const t = this.thing('sign', e.at, e.x); t.bomb = e.danger; t.look = `${e.danger ? 1 : 0}|${e.text ?? ''}|${e.art ?? ''}`; break }
        case 'guard': { const g = this.spawnEnemy('guard', 0, e.at); g.hp = g.max = e.hp; g.name = e.name; g.cast = 1.4; this.eliteLoot = this.lohn(e.troops, e.e); break }
        case 'chase': this.thing('sign', e.at).cap = e.len; this.things[this.things.length - 1].sp = e.speed
      }
    }
  }

  private later: LevelEvent[] = []
  /** Abschnitte, die erst beginnen, wenn die Armee dort ankommt */
  private begin(e: LevelEvent) {
    if (e.type === 'siege') this.siege = { to: e.at + e.len, every: e.every, cd: .3 }
    else if (e.type === 'cart') this.cart = { hp: e.hp, max: e.hp }
    else if (e.type === 'flee') { this.prey = { kind: 'grimm', name: 'Wurzelgrimm', x: 0, f: this.dist + 34, hp: e.hp, max: e.hp, t: 0, step: 0, mode: 'idle', supply: 0, flash: 0, rage: false, combo: false, armor: 0, age: 0, lunge: 0, waves: [], next: 0 }; this.preyTo = e.at + e.len; this.emit('fleeIn', 0, this.prey.f, 0) }
    else if (e.type === 'hold') {
      const t = this.thing('barrel', this.dist + 13, e.prize.x); t.look = e.prize.look; t.hp = t.max = Math.round(Math.max(e.prize.hp, this.kraft() * (e.prize.look === 'eis' ? 11 : 6.5))); t.reward = e.prize.reward; t.w = 1.6
      this.hold = { e: e.e ?? 0, frei: -1, t: 0, dur: e.dur, next: 0, waves: e.waves, prize: t, half: e.prize.half, f: this.dist }; this.emit('holdIn', e.prize.x, t.f, e.dur)
    }
  }
  private stepHold(h: Hold, dt: number) {
    h.t += dt; while (h.next < h.waves.length && h.waves[h.next].t <= h.t) { const w = h.waves[h.next++]; this.pack(w.kind, this.mehr(w.n, h.e, w.kind), w.lane * CFG.hold.lane, 2.3, this.dist + 33, true) }
    const p = h.prize; if (p && p.hp <= 0) { h.prize = null; h.frei = 0; if ('ally' in p.reward!) this.riese(p.x, p.f) } if (h.frei >= 0) h.frei += dt
    else if (p && h.half && p.hp < p.max / 2) { this.pickups.push({ x: p.x, f: p.f, reward: { troops: h.half }, t: 0 }); h.half = 0; this.emit('half50', p.x, p.f, 0) }
    if ((h.t > h.dur && !this.enemies.length) || h.t > h.dur + 14 || (!h.prize && h.frei > 2.6 && h.next >= h.waves.length && !this.enemies.length)) { if (h.prize) { const k = this.things.indexOf(h.prize); if (k >= 0) this.things.splice(k, 1) } this.emit('holdOut', 0, this.dist + 13, h.prize ? 0 : 1); this.hold = null }
  }
  /** Der Riese steigt dort aus dem Eis, wo er gefangen war */
  private riese(x: number, f: number) { this.ally = { x, f, cd: 1, swing: 9, t: 0, v: 0 }; this.emit('ally', x, f, 0) }
  /** Schaden je Sekunde, den die Armee gerade auf ein großes Ziel bringt */
  private kraft() { let p = 0; for (const u of this.units) { const T = TROOPS[u.kind]; p += this.dmg[u.kind] * T.rate * (T.melee ? CFG.melee.bossDmg : 1) } return p * CFG.weapons[this.weapon].dmg * this.count / Math.max(1, this.units.length) }
  /** Katapult: Einschlag dort, wo die Armee gleich ist, wenn sie nicht ausweicht */
  private shell(x: number, warn = CFG.siege.warn) { const stop = this.phase === 'boss' || this.speed < 1.5; this.zones.push({ kind: 'shot', x: clamp(x, -4.2, 4.2), f: this.dist + (stop ? 0 : this.speed * warn), r: CFG.siege.radius, x0: 0, x1: 0, t: 0, dur: warn, lastIn: -9, owner: 0 }); this.emit('warn', x, this.dist, 2) }
  private hurtCart(n: number) { const c = this.cart!; c.hp -= n; this.emit('cartHit', this.x, this.dist, 0); if (c.hp > 0) return; this.cart = null; this.emit('cartDead', this.x, this.dist + this.rz, 0); this.cause = 'cart'; this.lose(this.count * .4, this.x, this.dist, true); this.cause = 'foe' }
  /** Mit Schwung in die Horde: die ersten Reihen fliegen */
  private ram() {
    const F = CFG.flow, k = 1 + .5 * this.rune('donner') + this.masse * .6, dmg = Math.max(3, this.count * F.dmg * CFG.weapons[this.weapon].dmg) * k; let n = 0
    for (const e of this.close) { const d = e.f - this.dist - this.rz; if (d > F.reach * k || Math.abs(e.x - this.mx) > this.rx + 1) continue; e.hp -= e.kind === 'spear' ? dmg * .4 : dmg; e.push = e.kind === 'brute' || e.kind === 'guard' ? 2 : 10; e.flash = 1; n++ }
    if (n > 2) this.emit('ram', this.x, this.dist + this.rz + 1, n); this.flow = .1
  }
  private stepAlly(dt: number) {
    const a = this.ally!, A = CFG.ally; a.t += dt; a.swing += dt; a.v = 0; if (a.t < A.rise) return // richtet sich erst auf
    let e: Enemy | null = null, bd = 1e9, wand: Thing | null = null; const eng = this.tight < 9, side = this.x > .5 ? -1 : this.x < -.5 ? 1 : a.x > this.x ? 1 : -1
    for (const q of this.enemies) { const d = Math.hypot(q.x - a.x, q.f - a.f); if (q.up === 1 && q.hp > 0 && q.f - this.dist < 10 && q.f > this.dist - 1 && d < bd && (!eng || laneOf(q.x) === laneOf(a.x))) { bd = d; e = q } }
    for (const t of this.things) if (t.type === 'wall' && t.hp > 0 && t.f - this.dist < 11) wand = t
    const b = this.phase === 'boss' && this.boss && this.boss.kind !== 'horde' && this.boss.mode !== 'intro' && this.boss.mode !== 'dead' ? this.boss : null
    // In Engstellen und auf freier Strecke geht er voran, im Gefecht dorthin, wo zugeschlagen wird
    const goal = e ? [e.x, e.f - 1.5] : wand ? [clamp(a.x, -3.4, 3.4), wand.f - 1.9] : b ? [b.x + side * 2.7, b.f - 2.8] : eng ? [this.hold ? a.x : this.mx, this.dist + this.rz + 2.6] : [clamp(this.mx, -3.4, 3.4), this.dist + this.rz + 3]
    const dx = goal[0] - a.x, df = goal[1] - a.f, d = Math.hypot(dx, df), v = Math.min(A.speed + (e || b ? 0 : this.speed * .5), d * 5) * dt; if (d > .05) { a.x += dx / d * v; a.f += df / d * v; a.v = v / dt }
    if (!e && !b && !wand && d > 14) a.f = goal[1] - 14 // nie weit zurückfallen
    if ((a.cd -= dt) > 0 || this.phase === 'win' || (e ? bd > 3 : d > 1)) return; if (!e && !b && !wand) return
    a.cd = A.every; a.swing = 0; const dmg = Math.max(18, this.count * A.dmg * CFG.weapons[this.weapon].dmg)
    for (const q of this.enemies) if (q.up === 1 && Math.hypot(q.x - a.x, q.f - a.f - 1) < A.radius) { q.hp -= dmg; q.flash = 1; q.push = q.kind === 'guard' ? .5 : 9 }
    if (!e && wand) wand.hp -= dmg * 2.5; else if (!e && b) this.hurtBoss(b, dmg * 1.8, a.x); this.emit('allyHit', a.x, a.f + 1.5, 0)
  }

  step(dt: number) {
    if (this.leih && this.time > 40) { this.leih = 0; this.weapon = 0 }
    this.schild -= dt
    if (this.phase === 'ready' || this.phase === 'lose') { this.formation(dt); this.moveArrows(dt); return }
    this.time += dt
    // Engstellen: auf dem Steg und in der Gabelung rückt die Armee zusammen
    this.tight = 9; this.boden = null; let fork: Thing | null = null
    for (const t of this.things) { const d = t.f - this.dist; if (t.type === 'pit' && d < this.rz + 4.5 && d + t.amp > -this.rb) this.tight = Math.min(this.tight, this.gasse(t)); else if (t.type === 'fork' && d < 6 && d + t.amp > -this.rb * .7) { this.tight = Math.min(this.tight, t.sp === 3 ? 1.35 : 1.45); if (d < (this.hold ? 1.5 : this.rz + 2)) fork = t } } // die vorderste Reihe entscheidet, sonst rutscht sie durch die Trennwand
    if (this.hold) this.tight = 1.45
    const lim = this.limit; this.targetX = clamp(this.targetX, -lim, lim)
    if (this.boden) { const [a, b] = this.boden as [number, number], r = Math.min(this.rx, this.tight) * .3; this.targetX = clamp(this.targetX, a + r, b - r) } // neben einem langen Abgrund kann der Rand des Heeres hineingeraten, aber nie das ganze Heer quer hindurch
    if (fork?.sp === 3) { if (!this.wayN) this.wayN = laneOf(this.x) + 2; const w = this.wayN - 2, m = Math.min(this.rx, 1.35); this.targetX = w ? w * clamp(this.targetX * w, 2.05 + m, lim) : clamp(this.targetX, m - 1.45, 1.45 - m) } else if (fork) { if (!this.side) this.side = this.x < 0 ? -1 : 1; const m = Math.min(this.rx, 1.95) + .5; this.targetX = this.side < 0 ? Math.min(this.targetX, -m) : Math.max(this.targetX, m) } else this.side = this.wayN = 0
    { const w = (this.targetX - this.x) * (1 - Math.exp(-(fork ? 9 : CFG.steer.follow) * dt)); this.x += fork ? clamp(w, -14 * dt, 14 * dt) : w }
    // Tempo: vor großen Horden wird langsamer vorgerückt
    let near = 0; this.close.length = 0
    for (const e of this.enemies) { const d = e.f - this.dist; if (e.up < 1 || (this.side && e.x * this.side < -.2) || (this.wayN && laneOf(e.x) !== this.wayN - 2)) continue; if (this.hold && laneOf(e.x) !== laneOf(this.x)) continue; if (d < CFG.run.hordeRange) near++; if (d < CFG.melee.reach && d > -2 && e.hp > 0) this.close.push(e) }
    if (this.elite && (this.elite.hp <= 0 || this.elite.id < 0)) this.elite = null
    let stop = !!this.hold; for (const t of this.things) if (t.type === 'wall' && t.hp > 0 && t.f - this.dist < (t.look ? CFG.bruecke.len + 7.5 : 9.5)) { stop = true; if ((t.ph -= dt) <= 0) { t.ph = t.sp; this.shell(this.mx); if (t.hp < t.max * .5) this.shell(this.mx + (this.x > 0 ? -3 : 3)) } }
    const calm = this.phase === 'run' && !this.elite && !stop && near <= CFG.run.hordeTrigger; if (calm) this.flow = Math.min(1, this.flow + dt / CFG.flow.rise * (1 + .5 * this.rune('donner')))
    if (this.phase === 'run' && this.flow > CFG.flow.ram && this.count >= 8 && !this.elite) { for (const e of this.close) if (e.f - this.dist - this.rz < 1.5 && Math.abs(e.x - this.mx) < this.rx + .6) { this.ram(); break } }
    const want = stop && this.phase === 'run' ? 0 : this.phase === 'boss' ? 0 : this.phase === 'win' ? (this.boss && this.boss.t < 1.5 ? 0 : this.level.tor ? 13 : clamp((this.zielF + 7 - this.dist) * 1.6, 0, 8.5)) : this.elite ? CFG.guard.stop : near > CFG.run.hordeTrigger ? CFG.run.hordeSpeed : CFG.run.speed * (1 + CFG.flow.speed * this.flow)
    this.speed += (want - this.speed) * (1 - Math.exp(-(stop ? 9 : 4) * dt))
    this.dist += this.speed * dt; if (this.phase === 'win') { if (this.gate >= 0) this.gate += dt; else if (this.dist + this.rz * .6 + 3.6 > this.gateF) { this.gate = 0; this.emit('gateRam', 0, this.gateF, 0) } this.targetX = 0; this.x += -this.x * (1 - Math.exp(-3 * dt)) }
    if (this.chase && this.phase === 'run') { this.hunt(this.chase, dt); if (this.phase as string === 'lose') return }
    if (this.phase === 'run') {
      this.spawnAhead()
      for (let i = this.later.length - 1; i >= 0; i--) if (this.later[i].at <= this.dist) this.begin(this.later.splice(i, 1)[0])
      if (this.hold) this.stepHold(this.hold, dt)
      if (this.siege) { const s = this.siege; if (this.dist > s.to) this.siege = null; else if ((s.cd -= dt) <= 0) { s.cd = s.every; this.shell(this.mx + (this.rnd() - .5) * .8); if (this.rnd() < .55) this.shell(this.rnd() * 8.4 - 4.2) } }
      if (this.prey) this.stepPrey(this.prey, dt)
      if (this.dist >= this.level.bossAt) { if (this.level.end.kind === 'ziel') { this.phase = 'win'; this.chase = this.siege = this.hold = this.elite = null; this.later.length = this.zones.length = 0; for (const e of this.enemies) e.hp = 0; this.emit('win', 0, this.dist, this.count) } else this.startBoss() }
    }
    this.buildGrid()
    this.formation(dt); if (this.ally) this.stepAlly(dt); this.bier = Math.max(0, this.bier - dt); if (this.horn) this.blase(); if (this.balliste) this.stepBalliste(this.balliste, dt)
    if (this.phase !== 'win') this.shoot(dt)
    this.moveArrows(dt)
    this.moveEnemies(dt); if (this.phase as string === 'lose') return
    this.moveThings(dt); if (this.phase as string === 'lose') return
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i]; p.t += dt; if (p.t < CFG.pickup.hover + CFG.pickup.fly) continue
      this.pickups.splice(i, 1); const r = p.reward; this.emit('arrive', this.x, this.dist, 0, r)
      if ('troops' in r) this.gain(r.troops); else if ('ally' in r) { if (!this.ally) this.riese(this.x > 0 ? -3.4 : 3.4, this.dist + 9) } else this.nimm(r)
    }
    this.moveZones(dt); if (this.phase as string === 'lose') return
    if (this.boss) this.stepBoss(this.boss, dt)
  }

  /** Alles, was man unterwegs erbeutet und keine Leute sind */
  private nimm(r: Reward) {
    if ('weapon' in r) this.upgrade(r.weapon)
    else if ('bier' in r) { this.bier = r.bier; this.emit('bier', this.x, this.dist, r.bier) }
    else if ('horn' in r) { this.horn = r.horn; this.emit('horn', this.x, this.dist, 0) }
    else if ('balliste' in r) { this.balliste = { cd: 1, schuss: 9, seite: this.x > 0 ? -1 : 1 }; this.emit('balliste', this.x, this.dist, 0) }
    else if ('suppe' in r) { let n = 0; for (let i = 0; i < this.tote.length; i += 2) if (this.time - this.tote[i] < 45) n += this.tote[i + 1]; this.tote.length = 0; n = Math.max(3, Math.round(Math.min(n, this.best) * r.suppe)); this.emit('suppe', this.x, this.dist, n); this.gain(n) }
  }
  /** Das Horn hebt man auf, bis die nächste große Horde nah ist. Dann erstarrt sie */
  private blase() {
    let n = 0; for (const e of this.enemies) if (e.up === 1 && e.f - this.dist < 17 && e.f > this.dist) n++; if (n < 8) return
    for (const e of this.enemies) if (e.f - this.dist < 40) { e.held = Math.max(e.held, this.horn); e.awake = true } this.emit('hornStoss', this.x, this.dist, this.horn); this.starr = this.time + this.horn; this.horn = 0
  }
  /** Eroberte Balliste: rollt neben der Armee her und schießt einen Bolzen durch alles, was in ihrer Linie steht */
  private stepBalliste(b: NonNullable<Game['balliste']>, dt: number) {
    const B = CFG.balliste, x = this.ballisteX; b.schuss += dt; if ((b.cd -= dt) > 0 || this.phase === 'win') return
    const boss = this.phase === 'boss' && this.boss && this.boss.kind !== 'horde' && this.boss.mode !== 'intro' && this.boss.mode !== 'dead' ? this.boss : null; let ziel = 0, tx = x; let da = false
    for (const e of this.enemies) { const d = e.f - this.dist; if (e.up === 1 && d > 0 && d < B.weit) { const w = (e.kind === 'guard' ? 30 : CFG.enemies[e.kind].hp ** .5) - Math.abs(e.x - x) * .4; if (!da || w > ziel) { ziel = w; tx = e.x; da = true } } }
    const wand = this.things.find(t => t.type === 'wall' && t.hp > 0 && t.f - this.dist < B.weit); if (!da && !wand && !boss) return
    b.cd = B.every; b.schuss = 0; const dmg = Math.max(12, this.count * B.dmg * CFG.weapons[this.weapon].dmg); if (!da) tx = boss ? boss.x : x
    for (const e of this.enemies) { const d = e.f - this.dist; if (e.up === 1 && d > 0 && d < B.weit && (!wand || e.f < wand.f) && Math.abs(e.x - (x + (tx - x) * Math.min(1, d / 10))) < B.width + CFG.enemies[e.kind].radius) { e.hp -= dmg * this.schutz(e); e.flash = 1; e.push = 7; e.awake = true } }
    if (wand) this.hitBarrel(wand, dmg * 1.6); else if (boss) this.hurtBoss(boss, dmg * 1.5, boss.x); this.emit('bolzen', x, this.dist + 1, tx)
  }
  get ballisteX() { return clamp(this.mx + (this.balliste?.seite ?? 1) * (this.rx + .9), -4.7, 4.7) }
  private stepPrey(b: Boss, dt: number) {
    b.t += dt; b.age += dt; b.flash = Math.max(0, b.flash - dt * 5); b.f += (this.dist + 17 - b.f) * (1 - Math.exp(-3 * dt)); b.x += (Math.sin(b.age * .8) * 2.6 - b.x) * dt * 2
    if (b.t > 2.3) { b.t = 0; b.step++; this.shell(this.mx); if (b.step % 3 === 0) { this.shell(this.mx - 3); this.shell(this.mx + 3) } }
    if (b.hp <= 0 || this.dist > this.preyTo) { this.preyHit = 1 - Math.max(0, b.hp) / b.max; this.prey = null; this.emit('fleeOut', b.x, b.f, this.preyHit); if (b.hp <= 0) this.pickups.push({ x: b.x, f: b.f, reward: { weapon: 1 }, t: 0 }) }
  }
  /** Verfolger: ist langsamer als die Armee im Lauf, holt aber auf, sobald eine Horde sie bremst */
  private hunt(h: NonNullable<Game['chase']>, dt: number) {
    h.f = Math.max(h.f + h.sp * dt, this.dist - CFG.chase.lead); const rear = this.dist - this.rb * .85
    if (this.dist > h.to) { this.chase = null; this.emit('chaseEnd', this.x, h.f, 0); return }
    if (h.f < rear) { h.bite = 0; return }
    h.f = rear; if ((h.bite -= dt) > 0) return
    h.bite = .2; this.cause = 'chase'; this.emit('chaseBite', this.x, h.f, 0); this.lose(Math.max(1, this.count * CFG.chase.eat * .2 * this.rough), this.x, h.f - 2); this.cause = 'foe'
  }
  private formation(dt: number) {
    if (this.phase === 'win') { this.rxGoal = Math.min(this.rxGoal, 1.6); this.rzGoal = Math.min(5.5, this.units.length * .16 + 1); this.rbGoal = Math.min(9, this.units.length * .05 + this.rzGoal * .6) }
    const ks = 1 - Math.exp(-7 * dt); this.rx += (this.breite(this.x) - this.rx) * ks; this.rz += (this.rzGoal - this.rz) * ks; this.rb += (this.rbGoal - this.rb) * ks; this.masse += (this.big - this.masse) * ks * .3
    const S = this.spur; if (this.spurAt > this.dist) this.spurAt = this.dist; while (this.spurAt <= this.dist) { S.push(this.mx); this.spurAt += .25 } if (S.length > 90) S.splice(0, 40)
    this.zug += ((this.phase === 'run' && this.speed > 3 ? 1 : 0) - this.zug) * (1 - Math.exp(-5 * dt))
    if ((this.slotT -= dt) <= 0) this.slots()
    const fight = this.phase === 'run' || this.phase === 'boss', kf = 1 - Math.exp(-8 * dt)
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i]; if (!u) continue; const r = Math.hypot(u.sx, u.sf)
      if (!(fight && u.pop > 0 && TROOPS[u.kind].melee && this.melee(u, i, dt))) {
        if (this.units[i] !== u) continue // gerade gefallen
        if (u.out) { u.out = false; u.vx = u.vf = 0; this.free(u); this.stelle(u) }
        const mx = u.f < -1 && this.zug > .01 ? this.mx + (this.spurX(-u.f - 1) - this.mx) * this.zug : this.mx
        { const dx = u.sx - u.gx, df = u.sf - u.gf, w = Math.max(.3, this.rx), l = Math.max(.3, u.gf > 0 ? this.rz : this.rb), d = Math.hypot(dx * w, df * l), k = d < .001 ? 0 : Math.min(kf, 7.5 * dt / d); u.gx += dx * k; u.gf += df * k } // höchstens Laufschritt
        u.x += (mx + u.gx * this.rx - u.x) * (1 - Math.exp(-(20 - r * 7) * dt)); u.f += (this.tief(u.gf) - u.f) * (1 - Math.exp(-20 * dt))
        const m = this.hpMax[u.kind]; if (u.hp < m) u.hp = Math.min(m, u.hp + CFG.melee.regen * dt)
      }
      if (u.pop < 1) { const was = u.pop; u.pop = Math.min(1, u.pop + dt * 4); if (was <= 0 && u.pop > 0) this.emit('spawn', u.x, this.dist + u.f, 0) }
      u.since += dt; u.swing += dt
      if (u.recoil > 0) u.recoil = Math.max(0, u.recoil - dt * 7)
      if (u.flash > 0 && u.pop > 0) u.flash = Math.max(0, u.flash - dt * 4)
    }
  }
  /** Nahkämpfer: Schwertkämpfer stürmen weit vor, Ritter bleiben als Schildwall vor der Armee und stoßen zurück, was dagegenrennt. false = nichts zu tun, zurück in die Formation */
  private melee(u: Unit, i: number, dt: number) {
    const M = CFG.melee, T = TROOPS[u.kind], b = this.boss, wall = u.kind === 'knight', weit = wall ? this.rz + M.wall : M.leash; let e = u.tgt
    if (e && (e.id !== u.tid || e.hp <= 0 || e.f - this.dist > weit || e.f - this.dist < -3)) { this.free(u); e = null; u.seek = 0 }
    if (!e && (u.seek -= dt) <= 0) {
      u.seek = .09 + this.rnd() * .08; let bd = 1e9
      for (const c of this.close) if (c.hp > 0 && (!wall || (c.f - this.dist < weit && Math.abs(c.x - this.mx) < this.rx + 1.6))) { const d = Math.abs(c.x - u.x) * 1.3 + Math.abs(c.f - this.dist - u.f) + c.claims * (c.kind === 'brute' ? .4 : 1.6); if (d < bd) { bd = d; e = c } }
      if (e) { u.tgt = e; u.tid = e.id; e.claims++ }
    }
    let gx: number, gf: number, reach: number
    const hitBoss = !e && b && b.kind !== 'horde' && b.mode !== 'intro' && b.mode !== 'dead'
    if (e) { gx = e.x + (u.turn % 2 ? .35 : -.35); gf = e.f - .55; reach = .55 + CFG.enemies[e.kind].radius; if (wall) { gx = clamp(gx, this.mx - this.rx - .5, this.mx + this.rx + .5); gf = Math.min(gf, this.dist + this.rz + 1.1); reach += .5 } }
    else if (hitBoss) { const w = b.kind === 'fort' ? 4 : 2.1; gx = clamp(b.x + u.sx * w, -4.9, 4.9); gf = b.f - (b.kind === 'fort' ? .9 : 1.9) - (Math.floor(u.phase * 9) % 4) * .62; reach = .7 }
    else { if (!u.out || u.since > .4) return false; return true } // kurz stehen bleiben, statt zwischen zwei Gegnern jedes Mal zurückzuzucken
    u.out = true; if (e && (e.f - this.dist - u.f) < reach + .9) { const q = u.wear += dt; if (q > .25) { u.wear = 0; u.hp -= .25 * M.wear * (wall ? .5 : 1) * this.level.power * (e.kind === 'spear' ? 5 : e.kind === 'brute' || e.kind === 'guard' ? 4 : e.kind === 'shield' ? 1.6 : 1.5) } } const f = this.dist + u.f, dx = gx - u.x, df = gf - f, d = Math.hypot(dx, df), v = M.speed * dt
    { const k = d > .12 ? Math.min(1, v / d) / dt : 0, w = 1 - Math.exp(-18 * dt); u.vx += (dx * k - u.vx) * w; u.vf += (df * k - u.vf) * w; u.x = clamp(u.x + u.vx * dt, -4.95, 4.95); u.f += u.vf * dt } // mit etwas Schwung, sonst zuckt er bei jedem neuen Ziel
    u.atk -= dt
    if (d < reach && u.atk <= 0) {
      const fury = this.fury > 0; u.atk = 1 / (T.rate * this.rate * this.trotz * (this.bier > 0 ? 2 : 1) * (fury ? CFG.perfect.rate : 1) * (u.kind === 'sword' && this.perk('sword', 1) ? 1.3 : 1)); u.swing = 0; u.since = 0
      const dmg = this.dmg[u.kind] * CFG.weapons[this.weapon].dmg * (this.count / this.units.length) * (fury ? CFG.perfect.dmg : 1)
      if (e) {
        let left = T.sweep + (u.kind === 'sword' && this.perk('sword', 0) ? 2 : 0), back = 0; const wf = this.dist + u.f, slam = u.kind === 'knight' && this.perk('knight', 1)
        this.strike(e, dmg, slam, wall); left--; if (e.hp > 0 || e.kind === 'spear') back += e.kind === 'spear' ? 3.5 : CFG.enemies[e.kind].dmg
        for (let r = Math.floor(wf - 1); r <= wf + 2 && left > 0; r++) for (let c = -1; c <= 1 && left > 0; c++) { const g = this.cell(u.x + c, r); if (g < 0) continue; for (let o = this.grid[g]; o && left > 0; o = o.next) if (o !== e && o.hp > 0 && Math.hypot(o.x - u.x, o.f - wf) < T.arc + CFG.enemies[o.kind].radius) { this.strike(o, dmg, slam, wall); left--; if (o.hp > 0) back += CFG.enemies[o.kind].dmg } }
        this.emit('slash', u.x, wf + .4, this.weapon, u.kind)
        u.hp -= .35 + Math.min(7, back) * .55 * this.level.power
        if (u.hp <= 0) { const q = this.count / this.units.length; u.hp = this.hpMax[u.kind]; this.lose(q / (1 - this.guard), u.x, wf); return this.units[i] === u }
      } else if (hitBoss) { this.hurtBoss(b, dmg * M.bossDmg * (b.kind === 'fort' ? 1.7 : 1), u.x); this.emit('slash', u.x, this.dist + u.f + .4, this.weapon, u.kind) }
    }
    return true
  }
  private strike(e: Enemy, dmg: number, slam: boolean, stoss: boolean) { e.hp -= dmg * this.schutz(e); e.flash = 1; e.awake = true; e.held = CFG.melee.hold; e.push = e.kind === 'brute' ? .3 : slam ? 9 : stoss ? 5.5 : 1.2; this.emit('hit', e.x, e.f, this.weapon) }
  private hurtBoss(b: Boss, dmg: number, x: number) { b.hp -= dmg; if (b.flash <= 0) b.flash = 1; this.emit('bossHit', x, b.f - 1.4, dmg) }

  private shoot(dt: number) {
    const A = CFG.army, w = CFG.weapons[this.weapon], n = this.units.length, share = this.count / Math.max(1, n), b = this.boss
    // Salven: jede Reihe schießt gemeinsam, vorne beginnt
    const ranks = n < A.ranks[0] ? 1 : n < A.ranks[1] ? 2 : 3
    const fury = this.fury > 0; this.fury = Math.max(0, this.fury - dt)
    this.volleyT -= (fury ? dt * CFG.perfect.rate : dt) * this.rate * this.trotz * (this.bier > 0 ? 2 : 1)
    if (this.volleyT <= 0) {
      this.volleyT += 1 / (TROOPS.bow.rate * ranks); this.rank = (this.rank + 1) % ranks
      let ahead = false; for (const t of this.things) { const d = t.f - this.dist; if (d > 1 && d < CFG.melee.bladeRange + 3 && (t.type === 'barrel' || t.type === 'fence' || t.type === 'wall' || t.panels.some(p => p.def.op === 'add' && p.def.hits && this.x > p.x0 - 1 && this.x < p.x1 + 1))) { ahead = true; break } }
      let shots = 0
      for (let i = this.rank; i < n; i += ranks) {
        const u = this.units[i], T = TROOPS[u.kind]; if (u.pop <= 0 || (T.melee && (u.out || !ahead)) || (u.kind === 'mage' && (u.turn ^= 1) === 0)) continue
        u.cd = .001 + (this.rz - u.f) / (this.rz + this.rb + .1) * (.07 + .08 * this.masse) + this.rnd() * .035; shots++
      }
      if (shots) this.emit('volley', this.x, this.dist, shots)
    }
    for (const u of this.units) {
      if (u.cd <= 0) continue
      u.cd -= dt; if (u.cd > 0) continue
      const T = TROOPS[u.kind]; if (T.melee && u.out) continue
      u.recoil = 1; u.since = 0; if (T.melee) u.swing = 0
      const twin = u.kind === 'bow' && this.perk('bow', 1) && (u.turn = (u.turn + 1) % 4) === 0
      for (let k = twin ? 0 : 1; k < 2; k++) {
        const a = this.arrowPool.pop() ?? {} as Arrow
        a.style = T.melee ? 2 : u.kind === 'mage' ? 1 : 0; a.sp = a.style === 1 ? A.orbSpeed : A.arrowSpeed
        a.x = u.x + (twin ? (k - .5) * .3 : 0); a.f = this.dist + u.f + .5; a.vx = 0; a.dmg = this.dmg[u.kind] * (T.melee ? CFG.melee.bladeDmg : 1) * w.dmg * share * (fury ? CFG.perfect.dmg : 1)
        a.pierce = w.pierce + (u.kind === 'bow' && this.perk('bow', 0) ? 1 : 0); a.splash = T.splash * (u.kind === 'mage' && this.perk('mage', 0) ? 1.3 : 1); if (a.splash) a.pierce = 0
        this.streu = (this.streu + .618034) % 1; a.left = (T.melee ? CFG.melee.bladeRange : A.range + 4 * this.rune('weit')) - u.f + (this.streu - .5) * (T.melee ? 2 : 6); /* im Mittel gleich weit, aber nicht alle auf einer Linie */ a.w = this.weapon; a.last = null
        // Im Bosskampf leicht auf den Boss einschwenken, damit Ausweichen nicht den ganzen Schaden kostet
        if (b && b.kind !== 'horde' && b.mode !== 'dead') a.vx = clamp((b.x + (u.x - this.mx) * .5 - u.x) / Math.max(4, b.f - a.f), -.34, .34) * a.sp
        this.arrows.push(a)
      }
    }
  }

  private streu = 0; matt: number[] = [] // Stellen, an denen gerade Pfeile ausgelaufen sind (nur fürs Bild)
  private cell(x: number, f: number) {
    const c = Math.floor((x + 7) / CELL), r = Math.floor((f - this.dist + 8) / CELL)
    return c < 0 || c >= COLS || r < 0 || r >= ROWS ? -1 : r * COLS + c
  }
  private buildGrid() {
    this.grid.fill(null)
    for (const e of this.enemies) { const i = this.cell(e.x, e.f); if (i >= 0) { e.next = this.grid[i]; this.grid[i] = e } else e.next = null }
  }

  private moveArrows(dt: number) {
    const b = this.boss
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i], f0 = a.f
      a.f += a.sp * dt; a.x += a.vx * dt; a.left -= a.sp * dt
      let dead = a.left <= 0; if (dead && !a.style && this.matt.length < 120) this.matt.push(a.x, a.f)
      if (!dead) for (const t of this.things) {
        if (t.type === 'barrel' || t.type === 'fence' || t.type === 'wall') {
          if (t.hp > 0 && a.f > t.f - .5 && f0 < t.f + .8 && Math.abs(a.x - t.x) < (t.type === 'barrel' ? t.w || CFG.barrel.radius : t.w / 2)) { this.hitBarrel(t, a.dmg); dead = true; if (a.splash) this.burst(a); break }
        } else if (t.type === 'gates' && f0 <= t.f && a.f > t.f) {
          for (const p of t.panels) if (p.def.op === 'add' && p.def.hits && a.x > p.x0 && a.x < p.x1) {
            // Über "max" zählt es weiter, jeder Punkt kostet nur immer mehr
            p.acc += a.dmg; for (let c = panelCost(p, !!this.rune('zugabe')); p.acc >= c; c = panelCost(p, !!this.rune('zugabe'))) { p.acc -= c; p.value++; p.bump = 1; this.emit('gateHit', a.x, t.f, p.value, p) }
            dead = true
          }
          if (dead) break
        }
      }
      if (!dead) dead = this.hitEnemies(a, f0)
      if (!dead && b && b.kind !== 'horde' && b.mode !== 'dead' && b.mode !== 'intro' && a.f > b.f - (b.kind === 'fort' ? .6 : 1.3) && Math.abs(a.x - b.x) < (b.kind === 'fort' ? 6 : CFG.boss.radius)) {
        this.hurtBoss(b, a.dmg, a.x); dead = true; if (a.splash) this.burst(a)
      }
      const y = this.prey; if (!dead && y && a.f > y.f - 1.3 && f0 < y.f + 1 && Math.abs(a.x - y.x) < CFG.boss.radius) { this.hurtBoss(y, a.dmg, a.x); dead = true; if (a.splash) this.burst(a) }
      if (dead) { this.arrowPool.push(a); this.arrows[i] = this.arrows[this.arrows.length - 1]; this.arrows.pop() }
    }
  }
  private hitEnemies(a: Arrow, f0: number) {
    for (let r = Math.floor(f0 - .9); r <= a.f + .9; r++) for (let c = -1; c <= 1; c++) {
      const i = this.cell(a.x + c, r); if (i < 0) continue
      for (let e = this.grid[i]; e; e = e.next) {
        const R = CFG.enemies[e.kind].radius
        if (e.hp <= 0 || e.up < 1 || e === a.last || Math.abs(e.x - a.x) > R || e.f < f0 - R || e.f > a.f + R) continue
        if (a.splash) { a.f = e.f; this.burst(a); return true }
        const block = e.kind === 'shield' && a.style === 0
        e.hp -= a.dmg * (block ? 1 - CFG.shieldBlock : 1) * this.schutz(e); e.flash = block ? .3 : 1; e.push = e.kind === 'brute' ? .8 : block ? .8 : 3.2; e.awake = true
        this.emit(block ? 'block' : 'hit', e.x, e.f, a.w)
        if (!block && a.pierce-- > 0) { a.last = e; return false }
        return true
      }
    }
    return false
  }
  private burst(a: Arrow) {
    this.emit('burst', a.x, a.f, a.w); const stun = this.perk('mage', 1); let left = 6
    for (let r = Math.floor(a.f - a.splash - .5); r <= a.f + a.splash + .5; r++) for (let c = -2; c <= 2; c++) {
      const i = this.cell(a.x + c, r); if (i < 0) continue
      for (let e = this.grid[i]; e && left > 0; e = e.next) if (e.hp > 0 && Math.hypot(e.x - a.x, e.f - a.f) < a.splash + CFG.enemies[e.kind].radius * .5) { e.hp -= a.dmg * this.schutz(e); e.flash = 1; e.awake = true; e.push = e.kind === 'brute' ? .6 : 3.5; if (stun) e.held = .7; left-- }
    }
  }
  private hitBarrel(t: Thing, dmg: number) {
    if (t.hp <= 0) return
    t.hp -= dmg; t.bump = 1; this.emit('barrelHit', t.x + (t.type !== 'barrel' ? (this.rnd() - .5) * t.w : 0), t.f, 0)
    if (t.hp > 0) return
    if (t.bomb) this.explode(t)
    else if (t.type === 'fence' || t.type === 'wall') this.emit('fenceBreak', t.x, t.f, t.w)
    else { if (this.rune('kette') && !t.look) this.explode(t); this.emit('barrelBreak', t.x, t.f, 0, t); if (t.reward) this.pickups.push({ x: t.x, f: t.f, reward: t.reward, t: 0 }) }
  }
  private schutz(e: Enemy) { return e.mut === 'burg' && e.kind !== 'bes' ? CFG.bes.schutz : 1 }
  /** Trommler und Bannerträger wirken auf alle in ihrem Kreis */
  private schlagNr = 0; private sturm = false
  private mutig() {
    const q = Math.floor(this.time / CFG.bes.schlag), neu = q !== this.schlagNr; this.schlagNr = q; this.sturm = this.time % CFG.bes.schlag < CFG.bes.sturm; let vorn: Enemy | undefined, da = false; const wirkt = (e: Enemy) => e.kind === 'bes' && e.hp > 0 && (e.art === 'damm' || e.art === 'burg')
    for (const e of this.enemies) { e.mut = ''; if (wirkt(e)) da = true } if (!da) return
    for (const b of this.enemies) if (wirkt(b)) { for (const e of this.enemies) if (!e.mut && Math.hypot(e.x - b.x, e.f - b.f) < CFG.bes.kreis) e.mut = b.art; if (neu && b.art === 'damm' && b.awake && b.f > this.dist && (!vorn || b.f < vorn.f)) vorn = b }
    if (vorn) this.emit('schlag', vorn.x, vorn.f, q, vorn)
  }
  private besTut(e: Enemy, d: number, dt: number) {
    const B = CFG.bes, w = e.art; if (e.mal && !e.name && d < 32) { e.name = 'da'; this.emit('besIn', e.x, e.f, 0, e) }
    if (w === 'dorf' && e.mal && d < B.wurf && d > 9) { e.mal = 0; const t = this.thing('log', e.f - 1, clamp(e.x, -3, 3)); t.w = B.wurfW; t.amp = t.roll = B.wurfSp; e.held = .5; this.emit('wurf', e.x, e.f, 0, e) }
    if (w === 'verlies' && d < B.kugelAb && d > 0 && (e.cast -= dt) <= 0) { e.cast = B.kugelAlle; this.zones.push({ kind: 'slam', x: this.mx, f: this.dist, r: B.kugelR, x0: 0, x1: 0, t: 0, dur: B.kugelWarn, lastIn: -9, owner: e.id }); this.emit('warn', e.x, e.f, 0, e) }
  }
  /** Gibt true zurück, wenn er wieder aufsteht */
  private besTot(e: Enemy) {
    const B = CFG.bes, w = e.art
    if (w === 'friedhof' && e.mal) { e.mal = 0; e.hp = e.max *= B.nochmal; e.up = -B.liegt; e.push = e.flash = e.held = 0; this.emit('wieder', e.x, e.f, 0); return true }
    if (w === 'mine') { this.explode({ x: e.x, f: e.f, w: 1, bomb: true, hp: 0 } as Thing); const d = e.f - this.dist, r = CFG.bes.knall; if (d < r + this.rz && d > -r - this.rb && Math.abs(e.x - this.mx) < r + this.rx * .6) { this.cause = 'bomb'; this.lose(Math.max(2, Math.ceil(this.count * B.knallTeil * this.rough)), e.x, e.f, true); this.cause = 'foe' } }
    if (w === 'damm') for (const o of this.enemies) if (o !== e && o.kind !== 'bes' && o.kind !== 'guard' && Math.hypot(o.x - e.x, o.f - e.f) < B.kreis) o.held = Math.max(o.held, B.stolpert) // ohne Takt stolpert der Trupp
    this.emit('besTot', e.x, e.f, 0); return false
  }
  private explode(t: Thing) {
    const B = CFG.bomb, R = B.radius * (t.bomb ? 1 : .8), b = this.boss; t.hp = 0; this.emit('bomb', t.x, t.f, 0)
    for (const e of this.enemies) if (Math.hypot(e.x - t.x, e.f - t.f) < R + CFG.enemies[e.kind].radius) { e.hp -= B.dmg * this.level.power; e.flash = 1; e.awake = true; e.push = 6 }
    if (b && t.bomb && b.kind === 'fort' && b.mode !== 'dead' && b.f - t.f < 9) { b.hp -= b.max * .07; b.flash = 1 }
    for (const o of this.things) if (o !== t && (o.type === 'barrel' || o.type === 'fence') && o.hp > 0 && Math.hypot(Math.max(0, Math.abs(o.x - t.x) - o.w / 2), o.f - t.f) < R + 2.6) { if (o.bomb) { if (o.fuse < 0) o.fuse = B.chain } else this.hitBarrel(o, Math.max(B.barrelDmg, o.max * .5)) }
  }
  private upgrade(n: number) {
    if (this.weapon >= CFG.weapons.length - 1) { this.gain(20); return } // schon beste Waffe: stattdessen Truppen
    this.weapon = Math.min(this.weapon - this.leih + n, CFG.weapons.length - 1); this.leih = 0; this.emit('upgrade', this.x, this.dist, this.weapon)
  }

  private moveEnemies(dt: number) {
    this.mutig()
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i], c = CFG.enemies[e.kind]
      if (e.flash > 0) e.flash = Math.max(0, e.flash - dt * 7)
      let gone = e.hp <= 0
      if (e.up < 0) { e.up = Math.min(0, e.up + dt); if (e.up === 0) { e.up = .01; e.awake = true; this.emit('wieder', e.x, e.f, 1) } else if (e.f - this.dist < -8) e.hp = e.mal = 0; else continue }
      if (e.kind === 'bes' && gone && e.up === 1 && this.besTot(e)) continue
      if (e.up < 1 && !gone) { // steigt aus dem Boden
        if (!e.up && this.phase !== 'boss' && e.f - this.dist > 15 - (e.phase % 1) * 5) continue
        if (e.up === 0) this.emit('rise', e.x, e.f, 0); e.up = Math.min(1, e.up + dt * 2.2); e.awake = true; if (e.up < 1) continue
      }
      if (gone && e.kind === 'guard') { this.emit('guardDead', e.x, e.f, 0); this.zones.length = 0; if (this.eliteLoot) this.pickups.push({ x: e.x, f: e.f, reward: { troops: this.eliteLoot }, t: 0 }) }
      if (gone) { this.kills++; if (this.kills % 100 === 0 && this.rune('ruf')) { const q = 3 + Math.round(this.count * .02); this.emit('ruf', this.x, this.dist, q); this.gain(q) } this.emit('kill', e.x, e.f, 0, (e.kind === 'bes' && e.art !== this.level.place ? 'bes_' + e.art : e.kind) + (e.kind === 'bes' && e.art === 'dorf' && !e.mal ? '0' : '')); if (this.kills % CFG.feel.streakEvery === 0) this.emit('streak', e.x, e.f, this.kills) }
      else {
        const df = e.f - this.dist
        if (!e.awake && df < c.wake) e.awake = true
        if (e.awake && this.phase !== 'win') {
          let sp = e.kind === 'bes' && e.art === 'damm' ? c.speed * CFG.bes.hinten : e.mut === 'damm' && this.sturm ? c.speed * CFG.bes.stoss : c.speed; if (e.kind === 'bes') this.besTut(e, df, dt); if (e.held > 0) { e.held -= dt; sp *= .12 }
          if (e.kind === 'guard' && this.elite === e && (this.wut += dt) > 20) sp = c.speed * (1 + (this.wut - 20) * .4) // nach 20 Sekunden hält ihn niemand mehr auf, sonst steht man ewig vor ihm
          e.push *= Math.exp(-9 * dt); e.f += (e.push - sp) * dt
          if (e.kind === 'guard') {
            if (!this.elite && df < 21) { this.elite = e; this.wut = 0; this.emit('guardIn', e.x, e.f, 0, e) }
            if (this.elite === e && (e.cast -= dt) <= 0) { e.cast = CFG.guard.every; this.zones.push({ kind: 'slam', x: this.mx, f: this.dist + this.speed * CFG.guard.warn, r: CFG.boss.slam.radius, x0: 0, x1: 0, t: 0, dur: CFG.guard.warn, lastIn: -9, owner: e.id }); this.emit('warn', e.x, e.f, 3, e) }
          }
          if (df < (e.kind === 'runner' ? 24 : 16) && e.kind !== 'shaman' && !this.drueben(e)) e.x += clamp(this.mx - e.x, -1, 1) * (e.kind === 'runner' ? 2.6 : 1.5) * dt
          if (e.kind === 'shaman' && df < CFG.hex.range && df > 3 && (e.cast -= dt) <= 0) { e.cast = CFG.hex.every; this.zones.push({ kind: 'hex', x: this.mx, f: this.dist, r: CFG.hex.radius, x0: 0, x1: 0, t: 0, dur: CFG.hex.warn, lastIn: -9, owner: e.id }); this.emit('warn', e.x, e.f, 1, e) }
          // Gegenseitiges Wegdrücken, damit die Horde nicht verklumpt
          const g = this.cell(e.x, e.f)
          if (g >= 0) { let k = 0, s = 0; for (let o = this.grid[g]; o && k < 8; o = o.next, k++) if (o !== e) { const dx = e.x - o.x, a = Math.abs(dx); if (a < .6) s += (a < .01 ? (e.id > o.id ? 1 : -1) : Math.sign(dx)) * (1 - a / .6) } e.drift += (clamp(s, -1, 1) - e.drift) * Math.min(1, 7 * dt); e.x += e.drift * dt * 1.6 } // je näher, desto stärker: so pendelt es sich ein, statt zu zittern
          for (const t of this.things) if ((t.type === 'fence' || t.type === 'wall') && t.hp > 0 && e.f > t.f - .2 && e.f < t.f + .7 && Math.abs(e.x - t.x) < t.w / 2) e.f = t.f + .7
          e.x = clamp(e.x, -4.8, 4.8)
          for (const t of this.things) if (e.f > t.f && e.f < t.f + t.amp) { if (t.type === 'fork' && t.sp === 3) { const l = laneOf(e.x); e.x = l ? l * Math.max(2.3, l * e.x) : clamp(e.x, -1.2, 1.2) } else if (t.type === 'fork') e.x = e.x < 0 ? Math.min(e.x, -.7) : Math.max(e.x, .7); }
          this.steg(e, dt)
          if (this.hold) { const l = laneOf(e.x); e.x = l ? l * Math.max(2.3, l * e.x) : clamp(e.x, -1.2, 1.2) }
        }
        if (this.hold && df < 1 && laneOf(e.x) !== laneOf(this.x) && e.kind !== 'guard') { this.cause = 'breach'; this.emit('breach', e.x, e.f, 0); this.lose(c.dmg * CFG.hold.breach * this.rough, this.x, this.dist); this.cause = 'foe'; e.hp = 0; if (this.count <= 0) return; continue }
        const px = (e.x - this.mx) / (this.rx + c.radius), pf = (e.f - this.dist) / ((e.f > this.dist ? this.rz : this.rb) + c.radius)
        if (e.kind === 'guard' && this.phase !== 'win' && px * px + pf * pf < 1) { // Wächter bricht in die Armee ein
          this.cause = 'guard'; this.emit('guardHit', e.x, e.f, 0); this.lose(Math.max(6, this.count * CFG.guard.smash * this.rough), e.x, e.f); this.cause = 'foe'; e.f += CFG.guard.back; e.cast = Math.max(e.cast, .8); if (this.count <= 0) return; continue
        }
        if (this.phase !== 'win' && px * px + pf * pf < 1) {
          this.emit('kill', e.x, e.f, 1, e.kind); this.lose((e.kind === 'bes' ? Math.min(6, 1 + this.count * .05) : c.dmg) * this.rough * Math.min(1, Math.max(.35, e.hp / e.max)), e.x, e.f); gone = true
          if (this.count <= 0) return
        } else if (df < -8) gone = true
      }
      if (gone) { e.id = -1; this.enemyPool.push(e); this.enemies[i] = this.enemies[this.enemies.length - 1]; this.enemies.pop() }
    }
  }

  /** Hindernis erwischt Figuren in einem Bereich. cap begrenzt, wie viele eines höchstens kostet */
  private mow(t: Thing, share: number, hit: (u: Unit) => boolean) {
    this.cause = t.type as Cause; try { return this.mow2(t, share, hit) } finally { this.cause = 'foe' }
  }
  private mow2(t: Thing, share: number, hit: (u: Unit) => boolean) {
    if (t.cap < 0) t.cap = Math.max(2, Math.ceil(this.count * Math.min(.5, share * this.rough))); let n = 0
    for (let i = this.units.length - 1; i >= 0 && t.cap > 0; i--) { const u = this.units[i]; if (!u || u.out || u.pop < .3 || !hit(u)) continue; const q = Math.max(1, Math.round(this.count / this.units.length)); t.cap -= q; n++; this.lose(q, u.x, this.dist + u.f, true); if (this.count <= 0) return n }
    return n
  }
  /** Löcher kennen keine Obergrenze: wer darüber steht, fällt. Ausnahmslos */
  private loch(t: Thing, hit: (u: Unit) => boolean) {
    this.cause = t.type as Cause; let n = 0
    for (let i = this.units.length - 1; i >= 0 && this.count > 0; i--) { const u = this.units[i]; if (!u || u.pop < .3 || !hit(u)) continue; n++; this.sturz(i) }
    this.cause = 'foe'; return n
  }
  private moveThings(dt: number) {
    for (let i = this.things.length - 1; i >= 0; i--) {
      const t = this.things[i], d = t.f - this.dist
      t.bump = Math.max(0, t.bump - dt * 7); for (const p of t.panels) p.bump = Math.max(0, p.bump - dt * 6)
      if (t.type === 'barrel' && t.amp && d < 34) t.roll = t.amp
      t.f -= t.roll * dt
      if (t.fuse >= 0 && t.hp > 0 && (t.fuse -= dt) <= 0) this.explode(t)
      if (t.type === 'wall' && t.look === 'bruecke' && t.hp <= 0) { t.type = 'bruecke'; t.max = 0; t.amp = CFG.bruecke.len; t.f -= t.amp; this.emit('slam', 0, t.f + 4, -1) } // Ketten zerschossen: sie kracht herunter
      let gone = t.f + (t.type === 'pit' || t.type === 'fork' || t.type === 'platte' || t.type === 'bruecke' ? t.amp : 0) < this.dist - (t.type === 'platte' || t.type === 'bruecke' ? this.rb + 4 : 9) || ((t.type === 'barrel' || t.type === 'fence' || t.type === 'wall') && t.hp <= 0)
      if (!gone && this.phase !== 'win') switch (t.type) {
        case 'barrel':
          if (t.f < this.dist + this.rz * .8 && t.f > this.dist - this.rz * .8 && Math.abs(t.x - this.mx) < this.rx + .6) {
            if (t.bomb) { this.explode(t); this.cause = 'bomb'; this.lose(Math.max(CFG.bomb.crashMin, Math.ceil(this.count * CFG.bomb.crashShare)), t.x, t.f, true); this.cause = 'foe'; gone = true; break }
            this.emit('crash', t.x, t.f, 0, t); this.cause = 'barrel'
            this.lose(Math.min(Math.ceil(t.hp / this.level.power * CFG.barrel.crashPerHp), Math.ceil(this.count * CFG.barrel.crashMaxShare)), t.x, t.f, true); this.cause = 'foe'; gone = true
          } break
        case 'fence':
          if (t.f < this.dist + this.rz * .9 && Math.abs(t.x - this.mx) < this.rx * .8 + t.w / 2) { this.emit('crash', t.x, t.f, 1, t); this.emit('fenceBreak', t.x, t.f, t.w); this.cause = 'fence'; this.lose(Math.min(Math.ceil(t.hp / this.level.power * CFG.fence.perHp) + 2, Math.ceil(this.count * CFG.fence.share)), this.x, t.f, true); this.cause = 'foe'; gone = true } break
        case 'log': {
          if (d < CFG.log.wake + 10) t.roll = t.amp; this.knapp(t, t.w / 2); if (d > this.rz + 2 || d < -this.rb - 2) break
          for (const e of this.enemies) if (e.kind !== 'guard' && e.up === 1 && Math.abs(e.x - t.x) < t.w / 2 && Math.abs(e.f - t.f) < .8) e.hp = 0
          if (this.mow(t, CFG.log.share, u => Math.abs(u.x - t.x) < t.w / 2 + .15 && Math.abs(u.f - d) < CFG.log.thick)) this.emit('log', clamp(this.x, t.x - t.w / 2, t.x + t.w / 2), t.f, 0); break }
        case 'pit': if (t.amp <= 8) this.knapp(t, t.w / 2, t.amp); if (d < this.rz + 4 && d + t.amp > -this.rb - 1 && this.loch(t, u => Math.abs(u.x - t.x) < t.w / 2 - .12 && u.f > d + .2 && u.f < d + t.amp - .2)) this.emit('fallIn', clamp(this.x, t.x - t.w / 2, t.x + t.w / 2), this.dist, 0); break
        case 'sign': if (t.cap > 0 && d < 0) { this.chase = { f: this.dist - CFG.chase.lead, to: t.f + t.cap, sp: t.sp, bite: 0 }; t.cap = -1; this.emit('chase', 0, this.dist, 0) } break
        case 'saw': {
          t.x = clamp(t.cx + Math.sin(this.time * t.sp + t.ph) * t.amp, -4.3, 4.3); this.knapp(t, CFG.saw.radius); if (d > this.rz + 2 || d < -this.rb - 2) break
          if (this.mow(t, CFG.saw.share, u => Math.hypot(u.x - t.x, u.f - d) < CFG.saw.radius)) this.emit('saw', t.x, t.f, 0); break }
        case 'rock': {
          if (d < CFG.rock.wake + 10) t.roll = t.amp; this.knapp(t, CFG.rock.radius); if (d > this.rz + 2 || d < -this.rb - 2) break
          for (const e of this.enemies) if (Math.hypot(e.x - t.x, e.f - t.f) < CFG.rock.radius) e.hp = 0
          if (this.mow(t, CFG.rock.share, u => Math.hypot(u.x - t.x, u.f - d) < CFG.rock.radius)) this.emit('rock', t.x, t.f, 0); break }
        case 'fire': if (d < this.rz + 1 && d > -this.rb - 1 && fireOn(t, this.time) && this.mow(t, CFG.fire.share, u => Math.abs(u.x - t.x) < t.w / 2 && Math.abs(u.f - d) < CFG.fire.len / 2)) this.emit('burn', this.x, t.f, 0); break
        case 'gitter': if (gitterWarn(t, this.time) && d < 40 && d > -4 && !t.bomb) t.bomb = true; else if (t.bomb && gitterZu(t, this.time) === 1) { t.bomb = false; this.emit('gitter', t.x, t.f, 0) }
          if (d < this.rz + 1 && d > -this.rb - 1 && gitterZu(t, this.time) > .5 && this.mow(t, CFG.gitter.share, u => Math.abs(u.x - t.x) < t.w / 2 && Math.abs(u.f - d) < CFG.gitter.len / 2)) this.emit('axt', clamp(this.x, t.x - t.w / 2, t.x + t.w / 2), t.f, 0); break
        case 'axt': t.x = axtX(t, this.time); this.knapp(t, CFG.axt.radius); if (d > this.rz + 2 || d < -this.rb - 2) break
          if (this.mow(t, CFG.axt.share, u => Math.abs(u.x - t.x) < CFG.axt.radius && Math.abs(u.f - d) < .55)) this.emit('axt', t.x, t.f, 0); break
        case 'platte': {
          const P = CFG.platte, drauf = d < this.rz * .3 && d + t.amp > -this.rb * .6 && Math.abs(t.x - this.mx) < t.w / 2 + this.rx * .5
          if (!t.bomb && t.fuse < 0 && drauf) { t.fuse = P.dauer + (this.rz + this.rb) * P.jeMeter; t.max = t.fuse; this.emit('knirsch', t.x, t.f + t.amp / 2, 0) }
          if (!t.bomb && t.fuse >= 0 && (t.fuse -= dt) <= 0) { t.bomb = true; this.emit('bricht', t.x, t.f + t.amp / 2, t.w, t); for (const e of this.enemies) if (e.kind !== 'guard' && e.up === 1 && Math.abs(e.x - t.x) < t.w / 2 && e.f > t.f && e.f < t.f + t.amp) e.hp = 0 }
          if (t.bomb && d < this.rz + 4 && d + t.amp > -this.rb - 1 && this.loch(t, u => Math.abs(u.x - t.x) < t.w / 2 - .12 && u.f > d + .2 && u.f < d + t.amp - .2)) this.emit('fallIn', clamp(this.x, t.x - t.w / 2, t.x + t.w / 2), this.dist, 0); break }
        case 'bruecke': { // t.sp = Sekunden bis sie hochklappt, fuse zählt, ab dann ist sie eine Wand mit Ketten
          const B = CFG.bruecke; if (t.fuse < 0 && !t.bomb && d < B.vor) { t.fuse = t.sp; this.emit('bruecke', 0, t.f, t.sp) }
          t.ph = t.fuse; if (t.fuse >= 0 && !t.bomb && (t.fuse -= dt) <= 0) { t.bomb = true; t.fuse = -1; t.nah = this.time; this.emit('brueckeZu', 0, t.f, 0)
            if (d > this.rz * .6) { for (const e of this.enemies) if (e.f > t.f && e.f < t.f + t.amp) e.hp = 0; t.type = 'wall'; t.look = 'bruecke'; t.hp = t.max; t.sp = B.every; t.ph = 1.2; t.f += t.amp; t.amp = 0 } // steht jetzt am fernen Ufer
            else { this.cause = 'bruecke'; let n = 0; for (const u of this.units) if (u.f > d && u.f < d + t.amp) n++; if (n) this.lose(Math.max(1, this.count * Math.min(B.share, n / this.units.length) * this.rough), this.x, t.f + 2, true); this.cause = 'foe' } } break }
        case 'reiter': { // zielt, legt sich fest, donnert die Bahn entlang und überreitet auch die eigenen Leute
          const R = CFG.reiter; if (t.fuse < 0 && !t.bomb) { if (this.dist < t.ph) break; t.bomb = true; t.fuse = -1; t.sp = R.warn; this.emit('reiterIn', this.mx, this.dist + 20, 0, t) }
          if (t.sp > 0) { t.f = this.dist + 46; if (t.sp > .45) t.x += (this.mx - t.x) * (1 - Math.exp(-14 * dt)); if ((t.sp -= dt) <= 0) t.roll = R.speed; break }
          this.knapp(t, t.w / 2); for (const e of this.enemies) if (e.kind !== 'guard' && e.kind !== 'brute' && e.up === 1 && Math.abs(e.x - t.x) < t.w / 2 - .2 && Math.abs(e.f - t.f) < 1.4) { e.hp = 0; e.push = 9 }
          if (d < this.rz + 2 && d > -this.rb - 2 && this.mow(t, R.share, u => Math.abs(u.x - t.x) < t.w / 2 && Math.abs(u.f - d) < 1.3)) this.emit('reiter', t.x, t.f, 0); break }
        case 'gates': {
          if (t.amp) { const o = Math.sin(this.time * 1.5 + t.id) * t.amp, s = o - t.x; t.x = o; for (const p of t.panels) { p.x0 += s; p.x1 += s } }
          if (this.spent.has(t.id) || t.f > this.dist + this.rz * .5) break
          const p = t.panels.find(p => this.x > p.x0 - .1 && this.x <= p.x1 + .1)
          if (p) this.pass(p, t.f)
          t.panels = t.panels.filter(q => q !== p)
          this.spent.add(t.id) // übrige Tafel fährt nur noch vorbei
          if (!t.panels.length) gone = true
        }
      }
      if (gone) { const k = this.things.indexOf(t); if (k >= 0) this.things.splice(k, 1); this.spent.delete(t.id) }
      if (this.count <= 0) return
    }
  }
  private spent = new Set<number>(); private wut = 0
  private pass(p: Panel, f: number) {
    const mid = (p.x0 + p.x1) / 2, d = p.def, luck = 1
    if (d.op === 'mul' && d.n < 1) { const n = Math.floor(this.count * (1 - d.n)); this.emit('gateBad', mid, f, -n, p); this.cut(n, f) }
    else if (d.op === 'mul') { const n = Math.ceil(this.count * (d.n - 1)); this.emit('gateGood', mid, f, n, p); this.gain(n) }
    else if (d.op === 'weapon') { this.emit('gateGood', mid, f, 0, p); this.upgrade(d.n) }
    else if (p.value > 0) { const n = Math.round(p.value * luck); this.emit('gateGood', mid, f, n, p); this.gain(n) }
    else if (p.value < 0) { this.emit('gateBad', mid, f, p.value, p); this.cut(-p.value, f) }
    else this.emit('gateGood', mid, f, 0, p)
  }

  /** Rotes Tor: nimmt Leute ohne Schutz weg */
  private cut(n: number, f: number) {
    n = Math.min(n, this.count); this.count -= n; this.tote.push(this.time, n); if (n > 0) this.patz('gate'); this.lost.gate = (this.lost.gate ?? 0) + n
    const want = Math.min(this.count, CFG.army.maxShown); while (this.units.length > want) this.fall(this.units.length - 1); this.shape(); this.emit('lose', this.x, f, n); if (this.count <= 0) { this.phase = 'lose'; this.emit('defeat', this.x, this.dist, 0) }
  }

  // ── Warnflächen ──
  /** Schlag aus dem Boden (Wächter und Endgegner). Alles andere fällt wirklich von oben und wirft einen Schatten */
  ausBoden(z: Zone) { return z.kind === 'slam' && (z.owner ? this.elite?.id === z.owner : !!this.boss && this.boss.kind !== 'fort') }
  private inZone(z: Zone) {
    let n = 0
    // Nahkämpfer zählen an ihrem Platz in der Formation mit: auch wer vorne kämpft, muss ausweichen
    for (const u of this.units) { const ux = u.out ? this.mx + u.sx * this.rx : u.x, uf = u.out ? this.tief(u.sf) : u.f; if ((z.kind === 'shot' ? Math.hypot(ux - z.x, (uf + this.dist - z.f) * .8) < z.r : z.kind === 'slam' ? Math.abs(ux - z.x) < z.r && Math.abs(uf + this.dist - z.f) < 3.6 : z.kind === 'hex' ? Math.hypot(ux - z.x, uf * .62) < z.r : ux > z.x0 && ux < z.x1)) n++ }
    return n
  }
  private moveZones(dt: number) {
    const b = this.boss, C = CFG.boss
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i]; z.t += dt
      if (z.kind === 'hex') { z.f = this.dist; if (!this.enemies.some(e => e.id === z.owner)) { this.zones.splice(i, 1); continue } } // Hexer tot: Fluch erlischt
      else if (z.owner) { if (!this.ausBoden(z)) z.f = this.dist; if (!this.enemies.some(e => e.id === z.owner && e.hp > 0)) { this.zones.splice(i, 1); continue } }
      const kugel = !!z.owner && z.kind === 'slam' && this.elite?.id !== z.owner, erde = this.ausBoden(z)
      const inside = this.inZone(z); if (inside > this.units.length * .25) z.lastIn = z.t
      if (z.t < z.dur) continue
      this.zones.splice(i, 1); if (b && !z.owner && z.kind !== 'shot' && b.mode !== 'dead') { b.mode = 'idle'; b.t = 0; if (z.kind === 'lane') b.lunge = 1; if (b.kind !== 'fort') for (const u of this.units) if (u.out && !u.tgt) u.hp -= C.stomp }
      const win = CFG.perfect.window + .08 * this.rune('rausch'), perfect = !inside && z.dur - z.lastIn < win
      this.emit(kugel ? 'kugel' : erde ? 'zacken' : z.kind, z.x, z.f, perfect ? -1 : inside)
      this.cause = z.kind === 'shot' ? 'shot' : z.kind === 'hex' ? 'hex' : kugel ? 'kugel' : z.owner ? 'guard' : 'boss'
      if (inside) this.lose(Math.ceil(this.count * inside / this.units.length * Math.min(.95, this.rough * (z.kind === 'hex' ? CFG.hex.share : z.kind === 'shot' ? CFG.siege.share : kugel ? CFG.bes.kugelTeil : C[z.kind].share))), z.x, z.f)
      else if (perfect) this.perfekt(); if (inside) this.serie = 0
      this.cause = 'foe'
      if (this.count <= 0) return
    }
  }

  // ── Finale ──
  private startBoss() {
    this.phase = 'boss'; this.chase = null; this.siege = this.hold = this.prey = null; this.later.length = 0; this.flow = 0; this.shape(); const C = CFG.boss, E = this.level.end, fort = E.kind === 'fort'
    const power = this.kraft()
    let hp = Math.round(Math.min(E.hp * (E.e ? clamp((this.count / E.e) ** .75, 1, 3) : 1), power * (this.level.hart ? 60 : C.maxSeconds))); if (this.preyHit) hp = Math.round(hp * (1 - .4 * this.preyHit)); if (this.cart) { hp = Math.round(hp * .5); this.emit('cartHome', 0, this.dist + 12, 0); this.cart = null }; if (E.kind === 'horde') { hp = 0; for (const w of E.waves) for (const g of w) hp += g.n }
    this.boss = { kind: E.kind, name: E.name ?? C.names[E.kind], x: 0, f: this.dist + C.distance + (fort ? 24 : 16), hp, max: hp, t: 0, step: 0, mode: 'intro', supply: 4, flash: 0, rage: false, combo: false, armor: 0, age: 0, lunge: 0, waves: E.waves, next: 0 }
    this.emit('bossIn', 0, this.boss.f, 0)
  }
  private die(b: Boss) {
    b.mode = 'dead'; b.t = 0; b.hp = 0; this.zones.length = 0; this.phase = 'win'; this.things.length = this.pickups.length = 0; this.chase = null
    for (const e of this.enemies) e.hp = 0
    if (b.kind !== 'horde') this.emit('bossDead', b.x, b.f, 0); this.emit('win', b.x, b.f, this.count)
  }
  private stepBoss(b: Boss, dt: number) {
    const C = CFG.boss; b.t += dt; b.age += dt; b.flash = Math.max(0, b.flash - dt * 5); b.lunge = Math.max(0, b.lunge - dt * 1.4)
    if (b.mode === 'dead') return
    if (b.kind === 'horde') { this.stepHorde(b); return }
    if (b.mode === 'intro') {
      const goal = this.dist + C.distance + (b.kind === 'fort' ? 3 : 0); b.f += (goal - b.f) * (1 - Math.exp(-2.6 * dt))
      if (b.t > C.intro) { b.mode = 'idle'; b.t = 0; this.emit('roar', b.x, b.f, 0) }
      return
    }
    if (b.hp <= 0) { this.die(b); return }
    if (b.kind === 'grimm' && b.armor < C.armorAt.length && b.hp < b.max * C.armorAt[b.armor]) this.emit('armor', b.x, b.f, b.armor++)
    if (!b.rage && b.hp < b.max * C.rageAt) { b.rage = true; this.emit('roar', b.x, b.f, 1) }
    if (b.kind !== 'fort') b.x += (Math.sin(b.age * .7) * 1.6 - b.x) * dt * (b.mode === 'idle' ? 2 : 0)
    b.supply -= dt
    if (b.supply <= 0) {
      b.supply = C.supplyEvery
      const t = this.thing('barrel', b.f + 3, this.rnd() < .5 ? -3.7 : 3.7); t.hp = t.max = this.soft(Math.max(12, this.count * C.supplyHp * this.level.power)); t.reward = { troops: C.supplyTroops }; t.amp = t.roll = 3.6
    }
    const order = this.level.end.order ?? C.order[b.kind]
    if (b.mode === 'idle' && b.t > (b.combo ? C.comboPause : (b.rage ? C.pauseRage : C.pause) * Math.max(.5, 1.05 - .05 * this.level.grad))) {
      const again = b.combo; b.combo = false
      const a = again ? 'slam' : order[b.step++ % order.length], w = (b.rage ? C.rageWarn : 1) * Math.max(.78, 1.04 - .02 * this.level.grad); b.mode = a; b.t = 0
      if (a === 'slam' && b.rage && !again && b.kind !== 'king') b.combo = true
      if (a === 'adds') { const adds = Math.round(C.adds + this.level.grad * 2); for (let i = 0; i < adds; i++) this.spawnEnemy(b.kind === 'king' && i % 5 === 2 && this.level.grad > 3 ? 'shield' : 'grunt', -4.4 + 8.8 * (i % 20) / 19, b.f - 1 + this.rnd() * 2 + Math.floor(i / 20) * 1.2, true); this.emit('roar', b.x, b.f, 0) }
      else if (a === 'wave') { const s = this.rnd() < .5 ? -1 : 1; this.pack('grunt', Math.round(C.wave + this.level.grad), 2 * s, 5, b.f + .5, true); if (this.level.grad > 5) this.pack('runner', 8, -3 * s, 2.6, b.f + 2, true); this.emit('wave', 0, b.f, 0) }
      else if (a === 'elite') { if (this.level.grad > 5 && b.step % 12 > 6) this.pack('shaman', 2, 0, 6, b.f - 2, true); else if (this.level.n < 14) this.pack('spear', b.rage ? 9 : 6, 0, 5, b.f + .5, true); else this.pack('brute', b.rage ? 2 : 1, 0, 4, b.f + .5, true); this.emit('wave', 0, b.f, 0) }
      else if (a === 'staemme') { const s = this.rnd() < .5 ? -1 : 1; for (let i = 0; i < (b.rage ? 3 : 2); i++) { const t = this.thing('log', this.dist + 30 + i * 13, (i % 2 ? 2.6 : -2.6) * s); t.w = 5; t.amp = 6; this.emit('wave', 0, b.f, 0) } }
      else if (a === 'tote') { this.pack('grunt', this.mehr(C.wave + this.level.grad * 2 | 0), 0, 8, this.dist + 5, true, true); if (b.rage) this.pack('runner', 10, this.rnd() < .5 ? -3 : 3, 3, this.dist + 8, true, true); this.emit('roar', b.x, b.f, 0) }
      else if (a === 'hexer') { this.pack('shaman', b.rage ? 2 : 1, 0, 7, b.f - 4, true); this.emit('roar', b.x, b.f, 0) }
      else if (a === 'bombs') for (let i = 0; i < 3; i++) { const t = this.thing('barrel', b.f + 1 + i * 2.4, [-3, 0, 3][(i + b.step) % 3]); t.hp = t.max = this.soft(Math.max(6, this.count * .5 * this.level.power)); t.bomb = true; t.amp = t.roll = 3.4 }
      else {
        const left = this.x < 0, z = { f: this.dist, x0: 0, x1: 0, t: 0, lastIn: -9, owner: 0, r: C.slam.radius }, L = C.lane.width
        this.zones.push(a === 'slam' ? { ...z, kind: 'slam', x: this.mx, dur: C.slam.warn * w }
          : a === 'lane' ? { ...z, kind: 'lane', x: this.mx, x0: this.mx - L, x1: this.mx + L, dur: C.lane.warn * w }
          : { ...z, kind: 'half', x: left ? -2.6 : 2.6, x0: left ? -5.2 : 0, x1: left ? 0 : 5.2, dur: C.half.warn * w })
        this.emit('warn', this.x, this.dist, 0)
      }
    }
    if (!['idle', 'slam', 'half', 'lane'].includes(b.mode) && b.t > .8) { b.mode = 'idle'; b.t = b.kind === 'fort' ? -.6 : 0 }
  }
  private stepHorde(b: Boss) {
    b.f = this.dist + 40; let rest = this.enemies.length
    for (let i = b.next; i < b.waves.length; i++) for (const g of b.waves[i]) rest += g.n
    b.hp = Math.min(b.hp, rest)
    if (b.mode === 'intro') { if (b.t < 1) return; b.mode = 'idle'; b.t = 99 }
    if (b.next < b.waves.length && (this.enemies.length < 10 || b.t > 11)) {
      b.t = 0; for (const g of b.waves[b.next]) this.pack(g.kind, g.n, g.x, g.width, this.dist + 30 + (g.kind === 'shaman' ? -8 : 0), true, false, 0, g.art)
      b.next++; this.emit('wave', 0, this.dist + 30, b.next)
    } else if (b.next >= b.waves.length && !this.enemies.length) this.die(b)
    b.rage = b.next >= b.waves.length; const V = CFG.boss.volley; if ((this.volley -= 1 / 60) <= 0 && this.enemies.length > 3 && this.level.n > 3) { this.volley = b.rage ? V.rage : V.every; this.shell(this.mx, V.warn); if (b.rage && this.level.grad > 3) this.shell(this.mx + (this.x > 0 ? -3.1 : 3.1), V.warn + .5) }
  }
}
