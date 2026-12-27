// Testspieler: schätzen für mehrere Spuren den Nutzen und fahren zur besten
import { CFG, META, RUNES, RUNEN_AB, TROOPS, newMeta, runenPlatz, type Level, type Meta, type RuneId, type TroopId } from '../src/config.ts'
import { typLv } from '../src/feldzug.ts'
import { Game, axtX, fireOn, gitterZu, laneOf } from '../src/game.ts'
import { rng } from '../src/gen.ts'
import { zaeher } from '../src/hand.ts'
export type Bot = 'smart' | 'human' | 'casual' | 'idle' | 'wander' | 'blind' | 'falsch' | 'traege'
/** blind = weicht Fallen nicht aus, falsch = nimmt das schlechtere Tor, traege = spielt das erste Drittel schlecht (falsche Tore) */
export function lane(g: Game, miss = 0, mode = ''): number {
  if (g.hold) { // drei Bahnen: hin, wo gleich jemand durchbricht, sonst am Brocken arbeiten
    let b = 0, v = -1; const pz = g.hold.prize; for (const l of [-1, 0, 1]) { let s = 0; for (const e of g.enemies) { const d = e.f - g.dist; if (laneOf(e.x) === l && d < 27) s += (e.kind === 'brute' ? 6 : 1) / (2 + d) } if (laneOf(g.x) === l) s *= 1.25; if (pz && laneOf(pz.x) === l) s += mode === 'falsch' ? 9 : .05 + g.count * .004; if (s > v) { v = s; b = l } } return b * 3.5 }
  const sp = Math.max(3, g.speed), power = g.count * 1.4 * CFG.weapons[g.weapon].dmg, meleeOnly = g.meta.squad.every(k => TROOPS[k].melee), range = meleeOnly ? 13 : 25; let bx = g.x, bs = -1e9
  let gate = null as null | (typeof g.things)[0]; for (const t of g.things) if (t.type === 'gates' && t.f > g.dist + g.rz * .5 && (!gate || t.f < gate.f)) gate = t
  let stark = 0; for (const u of g.units) stark += TROOPS[u.kind].dmg * TROOPS[u.kind].rate * (1 + META.dmgPerLevel * (g.meta.lv[u.kind] - 1)); stark = stark * Math.max(1, g.count / Math.max(1, g.units.length)) * CFG.weapons[g.weapon].dmg * 1.1
  for (let i = -6; i <= 6; i++) {
    const cx = i / 6 * g.limit, rx = g.tight < 9 ? g.rx : g.breite(cx), x = g.mitte(cx, rx); let s = -Math.abs(cx - g.x) * .6 - Math.abs(cx) * .05
    for (const z of mode === 'blind' ? [] : g.zones) { const l = z.kind === 'half' || z.kind === 'lane' ? z.x0 : z.x - z.r, r = z.kind === 'half' || z.kind === 'lane' ? z.x1 : z.x + z.r, over = Math.max(0, Math.min(r, x + rx) - Math.max(l, x - rx)) / (2 * rx); s -= over * 90 * (z.kind === 'shot' ? .8 : 1) }
    for (const t of g.things) {
      const d = t.f - g.dist, rel = sp + t.roll, tt = d / rel; if (d < -g.rb - (t.type === 'pit' || t.type === 'platte' ? t.amp : 0) || tt > 3.6 || t.id % 11 < miss) continue; const dx = Math.abs(t.x - x), near = 1 / (1 + Math.max(0, tt) * .5)
      if (t.type === 'gates') { if (t !== gate) continue; const o = t.amp ? Math.sin((g.time + tt) * 1.5 + t.id) * t.amp - t.x : 0; for (const p of t.panels) if (cx > p.x0 + o && cx < p.x1 + o) { const v = p.def.op === 'mul' ? g.count * (p.def.n - 1) : p.def.op === 'weapon' ? g.count * .6 : p.value < 0 ? p.value : Math.min(p.def.max ?? p.value, p.value + (p.def.hits ? power * Math.min(tt, 2) / p.def.hits : 0)); s += Math.max(-60, Math.min(60, v / g.count * 70)) * near * (mode === 'falsch' ? -1 : 1) } }
      else if (t.type === 'wall') continue
      else if (mode === 'blind' && !['barrel', 'fence'].includes(t.type)) continue
      else if (t.type === 'log') { if (tt < 2.8) s -= 60 * Math.max(0, Math.min(1, (t.w / 2 + rx - dx) / rx)) * near }
      else if (t.type === 'pit') { if (tt < 2.4) s -= 55 * Math.max(0, Math.min(1, (t.w / 2 + rx - dx) / rx)) * near }
      else if (t.type === 'barrel') { if (t.bomb) { if (dx < rx + .8) s += tt > 1.1 ? (dx < rx ? 4 : 0) : -40 } else if (dx < rx + .7) s += t.hp < power * .8 * Math.max(0, Math.min(d, range) / rel - .15) ? 26 * near : tt < 1.3 ? -45 : -4 }
      else if (t.type === 'fence') { if (dx < t.w / 2 + rx * .8) s += t.hp < power * .8 * Math.max(0, Math.min(d, range) / rel - .2) ? -3 : -45 * near }
      else if (t.type === 'saw') { const px = Math.max(-4.3, Math.min(4.3, t.cx + Math.sin((g.time + Math.max(0, tt)) * t.sp + t.ph) * t.amp)); if (tt < 1.8) s -= 34 * Math.max(0, 1 - Math.abs(px - x) / (rx + 1.5)) * near }
      else if (t.type === 'rock') { if (tt < 2.4) s -= 44 * Math.max(0, 1 - dx / (rx + 1.4)) * near }
      else if (t.type === 'axt') { const at = Math.max(0, tt); let n = 0; for (const q of [-.25, 0, .3]) n += Math.max(0, 1 - Math.abs(axtX(t, g.time + Math.max(0, at + q)) - x) / (rx + 1.25)); if (tt < 1.8) s -= n * 16 * near }
      else if (t.type === 'gitter') { let zu = 0; if (tt < 2.2 && dx < t.w / 2 + rx) for (const q of [-.35, 0, .4]) if (gitterZu(t, g.time + Math.max(0, tt + q)) > .4) zu++; s -= zu * 20 * Math.min(1, (t.w / 2 + rx - dx) / rx) * near }
      else if (t.type === 'platte') { if (t.bomb ? tt < 2 : t.fuse >= 0 && t.fuse < (t.amp + d + g.rb) / sp) s -= (t.bomb ? 55 : 30) * Math.max(0, Math.min(1, (t.w / 2 + rx - dx) / rx)) * near }
      else if (t.type === 'reiter') { if (t.bomb) s -= 55 * Math.max(0, 1 - Math.abs((t.roll ? t.x : g.mx) - x) / (rx + t.w / 2)) * (t.sp > .45 ? 0 : 1) }
      else if (t.type === 'fire' && tt < 1.6) { let on = 0; for (const q of [-.2, 0, .3]) if (fireOn(t, g.time + Math.max(0, tt + q))) on++; if (dx < t.w / 2 + rx * .7) s -= on * 9 * near }
    }
    let e1 = 0, nah = 0; for (const e of g.enemies) { const d = e.f - g.dist; if (d < 0 || d > 22) continue; const dx = Math.abs(e.x - x); if (dx < rx + .3) e1 += (e.kind === 'guard' ? 30 : e.up < 1 ? .3 : e.kind === 'spear' && meleeOnly ? -2 : e.kind === 'brute' ? 9 : e.kind === 'shaman' ? 14 : e.kind === 'bes' ? 3 : 1) / (3 + d); if (d < 9) nah += e.hp } s += Math.min(26, e1 * 9); if (nah > stark && !meleeOnly) s -= Math.min(40, 30 * (nah / stark - 1)) // zu viele auf einmal: ausweichen statt hineinlaufen
    if (s > bs) { bs = s; bx = cx }
  }
  return bx
}
export interface Result { win: boolean; time: number; boss: number; count: number; peak: number; best: number; curve: number[]; dip: number; prog: number; left: number; lost: Record<string, number>; patzer: number; fehler: Record<string, number> }
export function play(level: Level, meta: Meta, bot: Bot, seed: number): Result {
  const g = new Game(), r = rng(seed * 31 + 7); g.reset(level, meta, seed * 77); g.start(); let goal = 0, wait = 0, peak = 0, at = 0, mark = 0, dip = 0, top = 0; const curve: number[] = []
  while (g.time < 420 && g.phase !== 'win' && g.phase !== 'lose') {
    if ((wait -= 1 / 60) <= 0) {
      if (bot === 'smart') { wait = .1; goal = lane(g) } else if (bot === 'human') { wait = .22 + r() * .32; goal = lane(g, 1) + (r() - .5) * 1.1 } else if (bot === 'casual') { wait = .35 + r() * .6; goal = lane(g, 3) + (r() - .5) * 2 } else if (bot === 'blind' || bot === 'falsch' || bot === 'traege') { wait = .22 + r() * .32; goal = lane(g, 1, bot === 'traege' ? g.dist < level.bossAt * .33 ? 'falsch' : '' : bot) + (r() - .5) * 1.1 } else goal = bot === 'idle' ? 0 : Math.sin(g.time * .9) * 3
    }
    g.targetX += Math.max(-.2, Math.min(.2, goal - g.targetX)); g.step(1 / 60); peak = Math.max(peak, g.enemies.length + g.units.length)
    if (g.dist > mark) { curve.push(g.count); mark += 40 } top = Math.max(top, g.count); dip = Math.max(dip, 1 - g.count / top); if (g.boss && !at) at = g.time
  }
  return { win: g.phase === 'win', time: g.time, boss: at ? g.time - at : 0, count: g.count, peak, best: g.best, curve, dip, prog: g.dist / level.bossAt, left: g.boss ? g.boss.hp / g.boss.max : 1, lost: g.lost as Record<string, number>, patzer: g.patzer, fehler: g.fehler as Record<string, number> }
}
/** Wie im Spiel: wer stärker ausgebaut ist, trifft auf zähere Gegner */
export const spiel = (L: Level, m: Meta, bot: Bot, seed: number) => play(zaeher(L, m), m, bot, seed)
/** Ausbau, den man bis Level n ungefähr hat. Tagesschlachten (über 100) spielt man etwa auf Höhe von Level 25 */
export function typical(n: number, squad: TroopId[], seed = 1): Meta {
  const k = n > 100 ? 25 : n, m = newMeta(), l = typLv(k), r = rng(seed * 13); m.squad = squad; for (const s of squad) m.lv[s] = Math.min(META.maxLevel, Math.round(l)); m.camp = Math.min(META.maxLevel, Math.round(1 + (l - 1) * .55))
  if (seed % 2) { for (const s of squad) if (seed % 4 === 1) m.lv[s] = Math.min(META.maxLevel, m.lv[s] + 1); return m } // jeder zweite ohne nützliche Rune, davon die Hälfte mit etwas stärkeren Truppen
  const ids = (Object.keys(RUNES) as RuneId[]).filter(x => RUNEN_AB[x] < k); for (let i = 0; i < runenPlatz(k - 1) && ids.length; i++) m.runes[ids.splice(Math.floor(r() * ids.length), 1)[0]] = 1; return m
}
/** Trupps, die man auf dieser Höhe hat */
export const trupps = (n: number): TroopId[][] => n < 2 ? [['bow'], ['bow'], ['bow']] : n < 16 ? [['bow', 'sword'], ['sword', 'bow'], ['bow', 'sword']] : n < 28 ? [['bow', 'sword'], ['bow', 'knight'], ['sword', 'knight']] : [['bow', 'mage'], ['bow', 'sword'], ['sword', 'knight']]
