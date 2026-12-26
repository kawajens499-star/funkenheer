// Prüft die handgebauten Level mit verschiedenen Spielertypen: node tests/hand.ts [härte] [läufe]
import { HAND, handmade } from '../src/hand.ts'
import { play, typical, type Bot } from './bots.ts'
import type { TroopId } from '../src/config.ts'
const hard = +(process.argv[2] ?? 1), K = +(process.argv[3] ?? 20), only = +(process.argv[4] ?? 0), only2 = process.argv[5], base: TroopId[][] = [['bow'], ['sword'], ['bow', 'sword']]
for (const H of HAND) { if (only && H.n !== only) continue; const L = handmade(H, hard), sq: TroopId[][] = H.n < 4 ? base : H.n < 7 ? [['bow', 'sword'], ['bow', 'knight'], ['sword', 'knight']] : [['bow', 'knight'], ['mage', 'sword'], ['sword', 'knight']]; console.log(`L${H.n} ${H.name} ${L.bossAt} m`)
  for (const bot of ['smart', 'human', 'casual', 'traege', 'blind', 'falsch'] as Bot[]) { if (only2 && !only2.split(',').includes(bot)) continue;
    const R = Array.from({ length: K }, (_, i) => play(L, typical(H.n, sq[i % 3], i), bot, i + 1)), w = R.filter(r => r.win), m = (f: (r: typeof R[0]) => number, l = R) => l.length ? (l.reduce((s, r) => s + f(r), 0) / l.length).toFixed(0) : '-', T: Record<string, number> = {}; for (const r of R) for (const k in r.lost) T[k] = (T[k] ?? 0) + r.lost[k] / K
    const hist = Array(11).fill(0); for (const r of R) if (!r.win) hist[Math.min(10, Math.floor(r.prog * 10))]++
    console.log(` ${bot.padEnd(7)} ${w.length}/${K} [${sq.map((_, q) => R.filter((r, i) => i % 3 === q && r.win).length).join(' ')}] Weg ${m(r => r.time - r.boss, w)} s Finale ${m(r => r.boss, w)} s übrig ${m(r => r.count, w)} | gescheitert bei Zehntel ${hist.join(' ')} | ${Object.entries(T).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v.toFixed(0)).join(' ')}`)
    if (bot === 'smart') console.log('   Kurve', R[2].curve.join(' '))
  } }
