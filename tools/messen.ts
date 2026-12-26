// Misst Armeegröße je Schritt und sucht die Härte, bei der gute und mittlere Testspieler die Zielquote schaffen. Schreibt src/plan.json und src/haerte.json.
// Nach jeder Änderung an Regeln oder Leveln: for n in $(seq 1 40); do node tools/messen.ts $n; done
import { HAND, feldzug, handmade, marks } from '../src/hand.ts'
import { play, typical, lane } from '../tests/bots.ts'
import { Game } from '../src/game.ts'
import { rng } from '../src/gen.ts'
import { readFileSync, writeFileSync } from 'node:fs'
const n = +process.argv[2], H = HAND.find(h => h.n === n) ?? feldzug(n)
const sq: any = n < 4 ? [['bow'], ['sword'], ['bow', 'sword']] : n < 7 ? [['bow', 'sword'], ['bow', 'knight'], ['sword', 'knight']] : [['bow', 'mage'], ['bow', 'sword'], ['sword', 'knight']]
const messen = (k: number) => { const plan: number[] = []
  for (let i = 0; i <= H.beats.length; i++) { const L = handmade(H, k, plan), at = i < H.beats.length ? marks[i][1] : L.bossAt, C: number[] = []
    for (let s = 1; s <= 9; s++) { const g = new Game(), r = rng(s * 31 + 7); g.reset(L, typical(n, sq[s % 3], s), s * 77); g.start(); let w = 0, goal = 0; while (g.dist < at - 1 && g.time < 260 && g.phase === 'run') { if ((w -= 1 / 60) <= 0) { w = .14 + r() * .2; goal = lane(g, 0) + (r() - .5) * .6 } g.targetX += Math.max(-.2, Math.min(.2, goal - g.targetX)); g.step(1 / 60) } C.push(g.phase === 'lose' ? 0 : g.count) }
    // Ausfälle zählen mit halbem Vorwert, sonst misst man nur die Glücklichen
    const v = plan[i - 1] ?? H.start ?? 5, m = C.map(x => x || v * .5).sort((a, b) => a - b).slice(1, 8); plan.push(+(m.reduce((a, b) => a + b, 0) / 7).toFixed(1)) }
  return plan }
let lo = .15, hi = 1.9, best = { d: 9, k: 1, plan: [] as number[], a: 0, b: 0, sq: '' }; const ziel = [.85, .7, .65, .6, .6, .58, .58, .55, .52, .52][n - 1] ?? .55, t0 = Date.now()
for (let it = 0; it < 7 && Date.now() - t0 < 85000; it++) { const k = +((lo + hi) / 2).toFixed(3), plan = messen(k), L = handmade(H, k, plan), q = (b: any) => Array.from({ length: 12 }, (_, i) => play(L, typical(n, sq[i % 3], i), b, i + 1).win ? 1 : 0), A = q('smart'), B = q('human'), sum = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length, w = sum(A) * .5 + sum(B) * .5, d = Math.abs(w - ziel + .08) + (sum(B) < .3 ? .2 : 0)
  if (d < best.d) best = { d, k, plan, a: sum(A), b: sum(B), sq: [0, 1, 2].map(j => A.concat(B).filter((x, i) => x && (i % 12) % 3 === j).length).join('/') }
  if (w > ziel - .08) lo = k; else hi = k }
const R = new URL('../src/', import.meta.url), put = (f: string, v: unknown) => { const p = new URL(f, R), d = JSON.parse(readFileSync(p, 'utf8')); d[n] = v; writeFileSync(p, JSON.stringify(d)) }
put('plan.json', best.plan); put('haerte.json', best.k)
console.log(`L${n} Härte ${best.k} gut ${best.a.toFixed(2)} mittel ${best.b.toFixed(2)} Trupps ${best.sq}`)
