// Zeigt je Schritt, wie viel der Armee ein Spielertyp dort im Mittel verliert und wie groß sie danach ist
import { HAND, handmade, marks } from '../src/hand.ts'
import { play, typical, type Bot } from './bots.ts'
import { Game } from '../src/game.ts'
const n = +process.argv[2], hard = +(process.argv[3] ?? 1), bot = (process.argv[4] ?? 'human') as Bot, H = HAND.find(h => h.n === n)!, L = handmade(H, hard), M = [...marks, ['finale', L.bossAt] as [string, number]], st = M.map(() => ({ T: {} as Record<string, number>, n: 0, c: 0, t: 0 })), K = 20
const old = Game.prototype.step
for (let i = 0; i < K; i++) { let last = -1, prev: Record<string, number> = {}; Game.prototype.step = function (dt) { old.call(this, dt); let k = 0; while (k < M.length - 1 && M[k + 1][1] < this.dist + 2) k++; if (k !== last) { last = k; st[k].n++; st[k].c += this.count } st[k].t += dt; for (const q in this.lost) { const v = (this.lost as Record<string, number>)[q] - (prev[q] ?? 0); if (v) st[k].T[q] = (st[k].T[q] ?? 0) + v } prev = { ...this.lost } as Record<string, number> }; play(L, typical(n, ([['bow'], ['sword'], ['bow', 'sword']] as const)[i % 3] as never, i), bot, i + 1) }
M.forEach((m, k) => { const s = st[k], g = H.beats[k - 1]; console.log(`${m[0].padEnd(13)} ${String(Math.round(m[1])).padStart(4)} m  da ${s.n}  Armee ${(s.c / (s.n || 1)).toFixed(0)}  ${(s.t / (s.n || 1)).toFixed(1)} s  verliert ${Object.entries(s.T).map(([a, b]) => a + ' ' + (b / (s.n || 1)).toFixed(0)).join(' ')}`); void g })
