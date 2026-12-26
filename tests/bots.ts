// Testspieler: schätzen für mehrere Spuren den Nutzen und fahren zur besten
import { CFG, META, RUNES, TROOPS, newMeta, type Level, type Meta, type RuneId, type TroopId } from '../src/config.ts'
import { Game, fireOn, laneOf } from '../src/game.ts'
import { rng } from '../src/gen.ts'
export type Bot = 'smart' | 'human' | 'casual' | 'idle' | 'wander' | 'blind' | 'falsch' | 'traege'
/** blind = weicht Fallen nicht aus, falsch = nimmt das schlechtere Tor, traege = spielt das erste Drittel schlecht (falsche Tore) */
export function lane(g: Game, miss = 0, mode = ''): number {
  if (g.hold) { // drei Bahnen: hin, wo gleich jemand durchbricht, sonst am Brocken arbeiten
    let b = 0, v = -1; const pz = g.hold.prize; for (const l of [-1, 0, 1]) { let s = 0; for (const e of g.enemies) { const d = e.f - g.dist; if (laneOf(e.x) === l && d < 27) s += (e.kind === 'brute' ? 6 : 1) / (2 + d) } if (laneOf(g.x) === l) s *= 1.25; if (pz && laneOf(pz.x) === l) s += mode === 'falsch' ? 9 : .05 + g.count * .004; if (s > v) { v = s; b = l } } return b * 3.5 }
  const sp = Math.max(3, g.speed), power = g.count * 1.4 * CFG.weapons[g.weapon].dmg, meleeOnly = g.meta.squad.every(k => TROOPS[k].melee), range = meleeOnly ? 13 : 25; let bx = g.x, bs = -1e9
  let gate = null as null | (typeof g.things)[0]; for (const t of g.things) if (t.type === 'gates' && t.f > g.dist + g.rz * .5 && (!gate || t.f < gate.f)) gate = t
  for (let i = -6; i <= 6; i++) {
    const x = i / 6 * g.limit; let s = -Math.abs(x - g.x) * .6 - Math.abs(x) * .05
    for (const z of mode === 'blind' ? [] : g.zones) { const l = z.kind === 'half' || z.kind === 'lane' ? z.x0 : z.x - z.r, r = z.kind === 'half' || z.kind === 'lane' ? z.x1 : z.x + z.r, over = Math.max(0, Math.min(r, x + g.rx) - Math.max(l, x - g.rx)) / (2 * g.rx); s -= over * 90 * (z.kind === 'shot' ? .8 : 1) }
    for (const t of g.things) {
      const d = t.f - g.dist, rel = sp + t.roll, tt = d / rel; if (d < -g.rz - (t.type === 'pit' ? t.amp : 0) || tt > 3.6 || t.id % 11 < miss) continue; const dx = Math.abs(t.x - x), near = 1 / (1 + Math.max(0, tt) * .5)
      if (t.type === 'gates') { if (t !== gate) continue; const o = t.amp ? Math.sin((g.time + tt) * 1.5 + t.id) * t.amp - t.x : 0; for (const p of t.panels) if (x > p.x0 + o && x < p.x1 + o) { const v = p.def.op === 'mul' ? g.count * (p.def.n - 1) : p.def.op === 'weapon' ? g.count * .6 : p.value < 0 ? p.value : Math.min(p.def.max ?? p.value, p.value + (p.def.hits ? power * Math.min(tt, 2) / p.def.hits : 0)); s += Math.max(-60, Math.min(60, v / g.count * 70)) * near * (mode === 'falsch' ? -1 : 1) } }
      else if (t.type === 'wall') continue
      else if (mode === 'blind' && !['barrel', 'fence'].includes(t.type)) continue
      else if (t.type === 'log') { if (tt < 2.8) s -= 60 * Math.max(0, Math.min(1, (t.w / 2 + g.rx - dx) / g.rx)) * near }
      else if (t.type === 'pit') { if (tt < 2.4) s -= 55 * Math.max(0, Math.min(1, (t.w / 2 + g.rx - dx) / g.rx)) * near }
      else if (t.type === 'barrel') { if (t.bomb) { if (dx < g.rx + .8) s += tt > 1.1 ? (dx < g.rx ? 4 : 0) : -40 } else if (dx < g.rx + .7) s += t.hp < power * .8 * Math.max(0, Math.min(d, range) / rel - .15) ? 26 * near : tt < 1.3 ? -45 : -4 }
      else if (t.type === 'fence') { if (dx < t.w / 2 + g.rx * .8) s += t.hp < power * .8 * Math.max(0, Math.min(d, range) / rel - .2) ? -3 : -45 * near }
      else if (t.type === 'saw') { const px = Math.max(-4.3, Math.min(4.3, t.cx + Math.sin((g.time + Math.max(0, tt)) * t.sp + t.ph) * t.amp)); if (tt < 1.8) s -= 34 * Math.max(0, 1 - Math.abs(px - x) / (g.rx + 1.5)) * near }
      else if (t.type === 'rock') { if (tt < 2.4) s -= 44 * Math.max(0, 1 - dx / (g.rx + 1.4)) * near }
      else if (t.type === 'fire' && tt < 1.6) { let on = 0; for (const q of [-.2, 0, .3]) if (fireOn(t, g.time + Math.max(0, tt + q))) on++; if (dx < t.w / 2 + g.rx * .7) s -= on * 9 * near }
    }
    let e1 = 0; for (const e of g.enemies) { const d = e.f - g.dist; if (d < 0 || d > 22) continue; const dx = Math.abs(e.x - x); if (dx < g.rx + .3) e1 += (e.kind === 'guard' ? 30 : e.up < 1 ? .3 : e.kind === 'spear' && meleeOnly ? -2 : e.kind === 'brute' ? 9 : e.kind === 'shaman' ? 14 : 1) / (3 + d) } s += Math.min(26, e1 * 9)
    if (s > bs) { bs = s; bx = x }
  }
  return bx
}
export interface Result { win: boolean; time: number; boss: number; count: number; peak: number; best: number; curve: number[]; dip: number; prog: number; left: number; lost: Record<string, number> }
export function play(level: Level, meta: Meta, bot: Bot, seed: number): Result {
  const g = new Game(), r = rng(seed * 31 + 7); g.reset(level, meta, seed * 77); g.start(); let goal = 0, wait = 0, peak = 0, at = 0, mark = 0, dip = 0, top = 0; const curve: number[] = []
  while (g.time < 260 && g.phase !== 'win' && g.phase !== 'lose') {
    if ((wait -= 1 / 60) <= 0) {
      if (bot === 'smart') { wait = .1; goal = lane(g) } else if (bot === 'human') { wait = .22 + r() * .32; goal = lane(g, 1) + (r() - .5) * 1.1 } else if (bot === 'casual') { wait = .35 + r() * .6; goal = lane(g, 3) + (r() - .5) * 2 } else if (bot === 'blind' || bot === 'falsch' || bot === 'traege') { wait = .22 + r() * .32; goal = lane(g, 1, bot === 'traege' ? g.dist < level.bossAt * .33 ? 'falsch' : '' : bot) + (r() - .5) * 1.1 } else goal = bot === 'idle' ? 0 : Math.sin(g.time * .9) * 3
    }
    g.targetX += Math.max(-.2, Math.min(.2, goal - g.targetX)); g.step(1 / 60); peak = Math.max(peak, g.enemies.length + g.units.length)
    if (g.dist > mark) { curve.push(g.count); mark += 40 } top = Math.max(top, g.count); dip = Math.max(dip, 1 - g.count / top); if (g.boss && !at) at = g.time
  }
  return { win: g.phase === 'win', time: g.time, boss: at ? g.time - at : 0, count: g.count, peak, best: g.best, curve, dip, prog: g.dist / level.bossAt, left: g.boss ? g.boss.hp / g.boss.max : 1, lost: g.lost as Record<string, number> }
}
/** Ausbau, den man bis Level n ungefähr hat */
export function typical(n: number, squad: TroopId[], seed = 1): Meta {
  const m = newMeta(), r = rng(seed * 13), k = Math.min(n, 10) + Math.max(0, n - 10) * .5; m.squad = squad; for (const s of squad) m.lv[s] = Math.min(META.maxLevel, 1 + Math.floor((k - 1) * .5)); m.camp = Math.min(META.maxLevel, 1 + Math.floor((k - 1) * .3))
  const ids = Object.keys(RUNES) as RuneId[]; for (let i = 1; i < Math.min(n, 3); i++) m.runes[ids[Math.floor(r() * ids.length)]] = 1; return m
}
