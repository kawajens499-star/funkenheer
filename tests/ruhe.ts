// Läuft alles ruhig? Keine Figur springt oder zittert, und niemand läuft über einem Loch durch die Luft.   node tests/ruhe.ts LEVEL …
import { newMeta } from '../src/config.ts'
import { levelFor } from '../src/hand.ts'
import { Game } from '../src/game.ts'
for (const n of process.argv.slice(2).map(Number)) {
  const g = new Game(), m = newMeta(); m.squad = ['knight', 'bow']; m.lv.knight = 10; m.lv.bow = 10; g.reset(levelFor(n), m, 3); g.start()
  let eS = 0, eZ = 0, eN = 0, uS = 0, uZ = 0, uN = 0, luft = 0, uMax = 0; const E = new Map<number, [number, number]>(), U = new Map<any, [number, number, number]>()
  for (let i = 0; i < 60 * 150 && g.phase === 'run'; i++) { { const w = Math.sin(g.time * .5) * 1.6 - g.targetX; g.targetX += Math.max(-.1, Math.min(.1, w)) } if (g.count < 300) g.gain(200, true); g.step(1 / 60)
    const now = new Map<number, [number, number]>(); for (const e of g.enemies) { const p = E.get(e.id), v = p ? e.x - p[0] : 0; if (p) { eN++; if (Math.abs(v) > .15) eS++; if (v * p[1] < 0 && Math.abs(v) > .012 && Math.abs(p[1]) > .012) eZ++ } now.set(e.id, [e.x, v]) } E.clear(); now.forEach((v, k) => E.set(k, v))
    const un = new Map<any, [number, number, number]>(); for (const u of g.units) { if (u.pop < 1) continue; const o = u.x - g.mx, p = U.get(u)?.[2] === u.phase ? U.get(u) : undefined, v = p ? o - p[0] : 0; if (p) { uN++; uMax = Math.max(uMax, Math.abs(v)); if (Math.abs(v) > .3) uS++; if (v * p[1] < 0 && Math.abs(v) > .03 && Math.abs(p[1]) > .03) uZ++ } un.set(u, [o, v, u.phase])
      for (const t of g.things) if (t.type === 'pit' && Math.abs(u.x - t.x) < t.w / 2 - .2 && g.dist + u.f > t.f + .3 && g.dist + u.f < t.f + t.amp - .3) luft++ } U.clear(); un.forEach((v, k) => U.set(k, v)) }
  const pm = (a: number, b: number) => (a / Math.max(1, b) * 1000).toFixed(2); const ok = luft < 40 && g.rx > .2 && eS / eN < .0005 && eZ / eN < .001 && uS / uN < .002; if (!ok) process.exitCode = 1; console.log(`${ok ? 'ok  ' : 'FEHL'} L${n} ${g.phase} Gegner: Sprung ${pm(eS, eN)}‰ Zappeln ${pm(eZ, eN)}‰ | Leute: Sprung ${pm(uS, uN)}‰ Zappeln ${pm(uZ, uN)}‰ größter ${uMax.toFixed(2)} m | in der Luft ${luft} (Figur mal Bild)`) }
