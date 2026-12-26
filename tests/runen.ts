// Wirkt jede Rune? Spielt dieselben Läufe ohne und mit Rune und zählt ihre Ereignisse.   node tests/runen.ts
import { RUNES, newMeta, type RuneId } from '../src/config.ts'
import { levelFor } from '../src/hand.ts'
import { Game } from '../src/game.ts'
import { lane } from './bots.ts'
for (const r of ['' , ...Object.keys(RUNES)] as (RuneId | '')[]) { let win = 0, kills = 0, prog = 0; const E: Record<string, number> = {}
  for (let i = 0; i < 16; i++) { const n = [2, 3, 5, 8][i % 4], g = new Game(), m = newMeta(); m.squad = ['bow', 'sword']; if (r) m.runes = { [r]: 1 }; g.emit = e => { E[e] = (E[e] ?? 0) + 1 }; const L = levelFor(n); g.reset(L, m, i * 77 + 1); g.start(); let w = 0, t = 0; while (g.time < 260 && g.phase !== 'win' && g.phase !== 'lose') { if ((w -= 1 / 60) <= 0) { w = .3; t = lane(g, 1) } g.targetX += Math.max(-.2, Math.min(.2, t - g.targetX)); g.step(1 / 60) } win += +(g.phase === 'win'); kills += g.kills; prog += Math.min(1, g.dist / L.bossAt) }
  console.log((r || 'ohne').padEnd(8), `Siege ${win}/16  Weg ${(prog / 16 * 100).toFixed(0)} %  Gegner ${kills}`, ['ram', 'trotz', 'schild', 'herz', 'ruf', 'bomb', 'perfect'].map(k => k + ' ' + (E[k] ?? 0)).join('  ')) }
