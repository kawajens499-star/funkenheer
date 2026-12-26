// Darf man einfach stehen bleiben? Nur im Finale und im ganzen Level, mit reinen Nahkämpfern und reinen Fernkämpfern, auch stark ausgebaut.   node tests/stehen.ts LEVEL
import { levelFor } from '../src/hand.ts'
import { newMeta, type Level, type Meta } from '../src/config.ts'
import { Game } from '../src/game.ts'
import { lane } from './bots.ts'
// wie veteran() in main.ts
const vet = (L: Level, m: Meta): Level => { const typ = 1 + .1 * Math.floor((L.n - 1) * .5), own = m.squad.reduce((s, k) => s + 1 + .1 * (m.lv[k] - 1), 0) / m.squad.length, k = 1 + .9 * Math.max(0, own / typ - 1); return { ...L, power: L.power * k, end: { ...L.end, hp: Math.round(L.end.hp * k) }, events: L.events.map(e => e.type === 'guard' ? { ...e, hp: Math.round(e.hp * k) } : e) } }
const n = +process.argv[2]
for (const lv of [2, 6]) for (const sq of [['sword', 'knight'], ['bow', 'mage']] as Meta['squad'][]) {
  const m = newMeta(); m.squad = sq; for (const k of sq) m.lv[k] = lv; m.runes = { donner: 1, ruf: 1 }; const L = vet(levelFor(n), m), R = [0, 1, 2].map(() => ({ w: 0, at: 0, l: 0, b: 0 }))
  for (let s = 1; s <= 8; s++) for (const mode of [0, 1, 2]) { // 0 = spielt normal, 1 = steht im Finale, 2 = steht immer
    const g = new Game(); g.reset(L, m, s * 77); g.start(); let w = 0, at = 0; while (g.time < 260 && g.phase !== 'win' && g.phase !== 'lose') { if (g.phase === 'boss' && !at) at = g.count; if ((w -= 1 / 60) < 0) { w = .25; g.targetX = mode === 2 || (mode === 1 && g.phase === 'boss') ? 0 : lane(g, 0) } g.step(1 / 60) }
    const r = R[mode]; r.w += +(g.phase === 'win'); if (at) { r.b++; r.at += at; r.l += Math.max(0, at - g.count) } }
  console.log(`L${n} ${L.end.kind} Stufe ${lv} ${sq.join('+')}: spielt ${R[0].w}/8 | steht im Finale ${R[1].w}/8 (${(R[1].at / R[1].b).toFixed(0)} Leute, verliert ${(R[1].l / R[1].b).toFixed(0)}; mit Ausweichen ${(R[0].l / R[0].b).toFixed(0)}) | steht immer ${R[2].w}/8`)
}
