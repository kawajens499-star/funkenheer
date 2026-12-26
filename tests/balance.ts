// Testspieler rechnen die fertigen Level durch (ohne Grafik): npm run balance [von-bis]
import { readFileSync } from 'node:fs'
import { play, typical } from './bots.ts'
import { squads } from '../tools/levels.ts'
import type { Level } from '../src/config.ts'
const [a, b] = (process.argv[2] ?? '1-10').split('-').map(Number)
for (const L of JSON.parse(readFileSync(new URL('../src/levels.json', import.meta.url), 'utf8')) as Level[]) {
  if (L.n < a || L.n > b) continue; const sq = squads(L.n), H = Array.from({ length: 20 }, (_, i) => play(L, typical(L.n, sq[i % sq.length], i), 'human', i + 100)), w = H.filter(r => r.win)
  const each = sq.map(s => s.join('+') + ' ' + [1, 2, 3, 4, 5].filter(i => play(L, typical(L.n, s, i), 'smart', i + 50).win).length + '/5').join(', ')
  console.log(`${L.n} ${L.name}: normal ${w.length}/20, Ø ${(w.reduce((s, r) => s + r.time, 0) / w.length).toFixed(0)} s, Finale ${(w.reduce((s, r) => s + r.boss, 0) / w.length).toFixed(0)} s | geübt: ${each}`)
}
