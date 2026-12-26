// Kommt der Hauptmann mit jeder Armeegröße an jedes Tor am Rand, und bleiben dabei alle Truppen auf der Straße?   node tests/spuren.ts
import { newMeta } from '../src/config.ts'
import { levelFor } from '../src/hand.ts'
import { Game } from '../src/game.ts'
for (const n of [5, 50, 150, 400]) for (const s of [-1, 1]) {
  const g = new Game(), L = { ...levelFor(1), start: n, bossAt: 200, events: [{ at: 20, type: 'banners' as const, x: 3.6 * s, n: 7, count: 1, gap: 3 }] }; g.reset(L, newMeta(), 1); g.start(); while (g.dist < 24) { g.targetX = 9 * s; g.step(1 / 60) }
  const aus = Math.max(...g.units.map(u => Math.abs(u.x))), ok = g.count === n + 7 && aus < 5.35; console.log(ok ? 'ok  ' : 'FEHL', `${n} Leute ${s < 0 ? 'links' : 'rechts'}: danach ${g.count}, Hauptmann ${g.x.toFixed(1)}, Mitte ${g.mx.toFixed(1)}, Breite ${g.rx.toFixed(1)}, äußerster ${aus.toFixed(2)}`); if (!ok) process.exitCode = 1 }
