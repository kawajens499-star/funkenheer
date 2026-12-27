// Siegquote mit frischen Zufallszahlen (andere als beim Abstimmen): node tests/quote.ts LEVEL [schädelstufe]
import { levelFor } from '../src/hand.ts'
import { spiel as play, trupps, typical, type Bot } from './bots.ts'
const n = +process.argv[2], L = levelFor(n, +(process.argv[3] ?? 0)), sq = trupps(n)
console.log(`L${n} ${L.name}: ` + (['smart', 'human', 'casual'] as Bot[]).map(b => { const R = Array.from({ length: 18 }, (_, i) => play(L, typical(n, sq[i % 3], i + 100), b, i + 500)), w = R.filter(r => r.win); return `${b} ${w.length}/18${w.length && b === 'human' ? ` (${Math.round(w.reduce((s, r) => s + r.time, 0) / w.length)} s, davon Finale ${Math.round(w.reduce((s, r) => s + r.boss, 0) / w.length)}, übrig ${Math.round(w.reduce((s, r) => s + r.count, 0) / w.length)}, Trupps ${[0, 1, 2].map(j => R.filter((r, i) => i % 3 === j && r.win).length).join('/')})` : ''}` }).join('  '))
