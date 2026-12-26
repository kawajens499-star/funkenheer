import { WORLD1, build } from '../src/gen.ts'
import { play, typical, type Bot } from './bots.ts'
import type { TroopId } from '../src/config.ts'
const [a, b] = (process.argv[2] ?? '1-10').split('-').map(Number), K = +(process.argv[3] ?? 6), squads: TroopId[][] = [['bow'], ['sword'], ['bow', 'sword'], ['knight', 'mage'], ['bow', 'knight'], ['mage'], ['knight']]
for (let n = a; n <= b; n++) { const L = build(WORLD1[n - 1], 3); let s = `L${n} ${L.end.kind} ${L.bossAt}m`
  for (const bot of ['smart', 'human'] as Bot[]) for (const sq of bot === 'smart' ? squads : [['bow', 'sword']] as TroopId[][]) { const t0 = performance.now(), r = Array.from({ length: K }, (_, i) => play(L, typical(n, sq, i), bot, i + 1)), w = r.filter(x => x.win), av = (f: (x: typeof r[0]) => number, l = r) => l.length ? (l.reduce((q, x) => q + f(x), 0) / l.length).toFixed(0) : '-'
    s += `\n   ${bot} ${sq.join('+')}: ${w.length}/${K} Zeit ${av(x => x.time)} Finale ${av(x => x.boss, w)}s übrig ${av(x => x.count, w)} bester ${av(x => x.best)} Weg ${av(x => x.prog * 100)}% [${r[0].curve.join(' ')}] ${((performance.now() - t0) / K).toFixed(0)}ms` }
  console.log(s) }
