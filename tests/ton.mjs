// Misst Pegel und Übersteuerung im laufenden Spiel: node tests/ton.mjs LEVEL truppen [sekunden]
import { createRequire } from 'module'; import { execSync } from 'child_process'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')
const [lv, squad, sec = 14] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
const p = await b.newPage({ viewport: { width: 200, height: 400 } }); const errs = []; p.on('pageerror', e => errs.push(String(e)))
await p.goto('file://' + new URL('../dist/index.html', import.meta.url).pathname + '?test'); await p.waitForFunction(() => window.ready, null, { timeout: 60000 }); await p.waitForTimeout(1500)
const r = await p.evaluate(async ([lv, squad, sec]) => {
  window.requestAnimationFrame = () => 0; const g = G.game, s = G.snd; s.unlock(); await new Promise(r => setTimeout(r, 300)); const C = s.ctx, tap = C.createScriptProcessor(4096, 1, 1), out = []; s.master.connect(tap); tap.connect(C.destination)
  let mark = 'weg'; tap.onaudioprocess = e => { const d = e.inputBuffer.getChannelData(0); let q = 0, m = 0, c = 0; for (const v of d) { q += v * v; const a = Math.abs(v); if (a > m) m = a; if (a > .99) c++ } out.push([mark, q / d.length, m, c]) }
  G.save.squad = squad.split(','); G.save.cur = +lv; G.home(); G.begin(); const L = g.level; let w = 0, i = 0
  const run = async ms => { const t0 = performance.now(); let t = 0; while (performance.now() - t0 < ms) { while (t < performance.now() - t0) { if (i++ % 6 === 0) w = G.lane(g); if (g.count < 60) g.count++; g.targetX += Math.max(-.2, Math.min(.2, w - g.targetX)); G.tick(1 / 60); t += 1000 / 60 } await new Promise(r => setTimeout(r, 6)) } }
  const m0 = s.muted; s.muted = true; while (g.dist < 60) { G.tick(1 / 60); g.count = Math.max(g.count, 60) } s.muted = m0; await run(sec * 1000)
  s.muted = true; mark = 'x'; let k = 0; while (!g.boss && k++ < 9000) { if (i++ % 6 === 0) w = G.lane(g); g.targetX += Math.max(-.2, Math.min(.2, w - g.targetX)); if (g.count < 120) g.count = 120; g.phase === 'lose' || G.tick(1 / 60) } s.muted = m0; mark = 'finale'; await run(sec * 1000)
  const o = {}; for (const m of ['weg', 'finale']) { const l = out.filter(x => x[0] === m), rms = l.reduce((a, x) => a + x[1], 0) / l.length, pk = Math.max(...l.map(x => x[2])), loud = l.map(x => x[1]).sort((a, b) => a - b), db = x => +(10 * Math.log10(x + 1e-9)).toFixed(1); o[m] = { rms: db(rms), spitze: db(pk * pk), abstand: +(db(pk * pk) - db(rms)).toFixed(1), leise10: db(loud[Math.floor(l.length * .1)]), laut95: db(loud[Math.floor(l.length * .95)]), uebersteuert: l.reduce((a, x) => a + x[3], 0) } } return o
}, [lv, squad, +sec])
console.log(lv, squad, JSON.stringify(r), 'Fehler', errs.length, errs[0] ?? ''); await b.close()
