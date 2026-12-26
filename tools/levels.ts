// Baut die festen Level: viele Varianten erzeugen, Testspieler spielen lassen, die beste behalten.
// Aufruf: node tools/levels.ts 1-3 ausgabe.json
import { writeFileSync } from 'node:fs'
import { WORLD1, build } from '../src/gen.ts'
import { play, typical } from '../tests/bots.ts'
import type { Level, TroopId } from '../src/config.ts'
const GOAL = [.8, .7, .62, .56, .46, .52, .5, .46, .42, .36] // so oft soll ein durchschnittlicher Spieler beim ersten Versuch gewinnen
const TOL = +(process.argv[5] ?? .2)
const [a, b] = (process.argv[2] ?? "1-1").split('-').map(Number), out: Level[] = [], stop = Date.now() + +(process.argv[4] ?? 100) * 1000
export const squads = (n: number): TroopId[][] => n === 1 ? [['bow'], ['sword']] : n < 4 ? [['bow'], ['sword'], ['bow', 'sword']] : n < 7 ? [['bow'], ['sword'], ['bow', 'sword'], ['knight', 'bow'], ['knight']] : [['bow', 'sword'], ['knight', 'bow'], ['mage', 'knight'], ['sword', 'knight'], ['mage', 'sword'], ['bow', 'mage']]
if (process.argv[1].endsWith("levels.ts")) for (let n = a; n <= b; n++) {
  let best: Level | null = null, bs = -1e9, info = '', tried = 0; const until = Date.now() + (stop - Date.now()) / (b - n + 1), sq = squads(n), mix = n === 1 ? [['bow'], ['sword']] as TroopId[][] : sq.filter(q => q.length > 1)
  const why: Record<string, number> = {}, no = (k: string) => { why[k] = (why[k] ?? 0) + 1 }
  for (let seed = +(process.argv[6] ?? 1); Date.now() < until; seed++) { let hard = [.8, 1.1, 1, 1.3, 1.5, 2.4, 4.5, 2.2, 4.2, 4.5][n - 1]; for (let step = 0; step < 7 && Date.now() < until; step++, tried++) {
    const L = build(WORLD1[n - 1], seed, hard), H = (k0: number, k1: number) => Array.from({ length: k1 - k0 }, (_, i) => play(L, typical(n, mix[(i + k0) % mix.length], i), 'human', i + k0 + 1))
    let r = H(0, 8); const q = r.filter(x => x.win).length / 8, off = q - GOAL[n - 1]; if (Math.abs(off) > .25) { no(off > 0 ? 'leicht' : 'schwer'); hard = +(hard * (off > 0 ? 1 + off * 1.1 : 1 + off * .6)).toFixed(2); continue }
    r = r.concat(H(6, 24)); const w = r.filter(x => x.win), rate = w.length / 24; if (Math.abs(rate - GOAL[n - 1]) > TOL || !w.length) { no('rate'); hard = +(hard * (rate > GOAL[n - 1] ? 1.1 : .92)).toFixed(2); continue }
    const T = w.reduce((s, x) => s + x.time, 0) / w.length, B = w.reduce((s, x) => s + x.boss, 0) / w.length, C = w.reduce((s, x) => s + x.best, 0) / w.length
    let worst = 1, total = 0; for (const s of sq) { const k = [1, 2, 3, 4].filter(i => play(L, typical(n, s, i), 'smart', i).win).length / 4; worst = Math.min(worst, k); total += k / sq.length } if (worst < (n < 4 ? .75 : .25) || total < .72) { no('trupp ' + sq.find(s => [1, 2, 3, 4].filter(i => play(L, typical(n, s, i), 'smart', i).win).length < 2)); break }
    const early = r.filter(x => !x.win && x.prog < .35).length / 24
    const sc = -Math.abs(rate - GOAL[n - 1]) * 60 - Math.max(0, T - 100) * .5 - Math.max(0, 70 - T) * .5 - Math.max(0, B - 38) - Math.max(0, 16 - B) - early * 50 + total * 25 + worst * 15 + Math.min(20, C / 9) + new Set(L.chunks).size
    if (sc > bs) { bs = sc; best = { ...L, par: Math.round(w.reduce((s, x) => s + x.count, 0) / w.length) }; info = `Mensch ${(rate * 100).toFixed(0)}% gut ${(total * 100).toFixed(0)}% (schwächster Trupp ${worst * 100}%) Zeit ${T.toFixed(0)}s Finale ${B.toFixed(0)}s Armee ${C.toFixed(0)}, früh verloren ${(early * 100).toFixed(0)}%, seed ${seed} hart ${hard}` }
    break
  } }
  if (best) out.push(best); console.log(`L${n} ${WORLD1[n - 1].name}: ${tried} Varianten → ${info || 'NICHTS'} ${JSON.stringify(why)}\n   ${best?.chunks.join(' ')}`)
}
if (process.argv[1].endsWith("levels.ts")) writeFileSync(process.argv[3], JSON.stringify(out))
