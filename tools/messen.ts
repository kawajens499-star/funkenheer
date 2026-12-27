// Misst Armeegröße je Schritt und sucht die Härte, bei der gute und mittlere Testspieler die Zielquote schaffen. Schreibt src/plan.json und src/haerte.json.
// Nach jeder Änderung an Regeln oder Leveln: for n in $(seq 1 60) $(seq 111 140); do node tools/messen.ts $n; done
import { bau, handmade, marks, zaeher } from '../src/hand.ts'
import { spiel as play, trupps, typical, lane } from '../tests/bots.ts'
import { Game } from '../src/game.ts'
import { rng } from '../src/gen.ts'
import { readFileSync, writeFileSync } from 'node:fs'
const n = +process.argv[2], AUS = process.argv[3], H = bau(n)
const sq = trupps(n)
/** Erster Plan aus den Zielgrößen, dann zweimal nachgemessen */
const messen = (k: number) => { let e = H.start ?? 5; const plan = H.beats.map(q => { const v = e; if (q.g) e = q.g * .8; return v }); plan.push(e); return nachmessen(k, nachmessen(k, plan)) }
/** Ein Durchlauf misst alle Schritte auf einmal, ausgehend von einem ähnlichen Plan */
const nachmessen = (k: number, alt: number[]) => {
  const L = handmade(H, k, alt), at = [...marks.slice(0, H.beats.length).map(m => m[1]), L.bossAt], C: number[][] = at.map(() => [])
  for (let s = 1; s <= 9; s++) { const g = new Game(), r = rng(s * 31 + 7); { const m = typical(n, sq[s % 3], s); g.reset(zaeher(L, m), m, s * 77) }; g.start(); let w = 0, goal = 0, i = 0; while (i < at.length && g.time < 420 && g.phase === 'run') { if (g.dist >= at[i] - 1) { C[i++].push(g.count); continue } if ((w -= 1 / 60) <= 0) { w = .14 + r() * .2; goal = lane(g) } g.targetX += Math.max(-.2, Math.min(.2, goal - g.targetX)); g.step(1 / 60) } }
  return at.map((_, i) => { const v = i ? alt[i - 1] : H.start ?? 5, m = [...C[i], ...Array(9 - C[i].length).fill(v * .5)].sort((a, b) => a - b).slice(1, 8); return +(m.reduce((a, b) => a + b, 0) / 7).toFixed(1) })
}
let zuletzt: number[] | null = null
let lo = .3, hi = 5, best = { d: 9, k: 1, plan: [] as number[], a: 0, b: 0, w: 0, sq: '', weg: 0 }; const k10 = (n - 1) % 10, ziel = n === 1 ? .62 : n > 100 ? .42 : Math.max(.3, [.55, .55, .5, .48, .41, .39, .38, .38, .37, .35][k10] - .01 * Math.floor((n - 1) / 10)), t0 = Date.now()
// Drei Runden mit frischem Plan, dann bleibt der beste stehen: ab da wird es mit k stetig schwerer und die Suche trifft genauer
for (let it = 0; it < (best.d > .12 ? 14 : 8) && Date.now() - t0 < 170000; it++) { if (it === 3) { zuletzt = best.plan; lo = best.k * .6; hi = best.k * 1.8; if (best.w > ziel - .08) lo = best.k; else hi = best.k }
  const k = +Math.sqrt(lo * hi).toFixed(3), plan: number[] = zuletzt = it > 2 ? zuletzt! : zuletzt ? nachmessen(k, zuletzt) : messen(k), L = handmade(H, k, plan), aus: number[] = [], q = (b: any) => Array.from({ length: 12 }, (_, i) => { const r = play(L, typical(n, sq[i % 3], i), b, i + 1); if (!r.win) aus.push(r.prog); return r.win ? 1 : 0 }), A = q('smart'), B = q('human'), sum = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length, w = sum(A) * .5 + sum(B) * .5, d = Math.abs(w - ziel + .08) + (sum(A) < .42 ? .3 : 0) + ([0, 1, 2].some(j => !A.concat(B).some((x, i) => x && (i % 12) % 3 === j)) ? .15 : 0)
  if (d <= best.d) best = { d, k, plan, w, a: sum(A), b: sum(B), weg: aus.length ? aus.filter(x => x < .8).length / aus.length : 0, sq: [0, 1, 2].map(j => A.concat(B).filter((x, i) => x && (i % 12) % 3 === j).length).join('/') }
  if (Math.abs(w - ziel + .08) < .045 && best.a >= .42) break; if (w > ziel - .08) lo = k; else hi = k }
if (AUS) writeFileSync(`${AUS}/tune${n}.json`, JSON.stringify({ n, ...best })) // zum parallelen Messen: erst sammeln, dann eintragen
else { const R = new URL('../src/', import.meta.url), put = (f: string, v: unknown) => { const p = new URL(f, R), d = JSON.parse(readFileSync(p, 'utf8')); d[n] = v; writeFileSync(p, JSON.stringify(d)) }
put('plan.json', best.plan); put('haerte.json', best.k) }
console.log(`L${n} Härte ${best.k} gut ${best.a.toFixed(2)} mittel ${best.b.toFixed(2)} Trupps ${best.sq} unterwegs gescheitert ${(best.weg * 100).toFixed(0)} %`)
