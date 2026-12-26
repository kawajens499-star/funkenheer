// Bilder aus dem Spiel: node tests/shots.mjs ORDNER LEVEL trupp,trupp "bedingung|schritte" … — der Bot spielt, gezeichnet wird nur an den gewünschten Stellen
import { createRequire } from 'module'; import { execSync } from 'child_process'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')
const [out, lv, squad, ...steps] = process.argv.slice(2), hilf = +(process.env.HILF ?? 0), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true }); const errs = []
p.on('console', m => /error|warning/.test(m.type()) && errs.push(m.text().slice(0, 400))); p.on('pageerror', e => errs.push('PAGE ' + e.stack.slice(0, 500)))
await p.goto('file://' + new URL('../dist/index.html', import.meta.url).pathname + '?test&hilf=' + hilf); await p.waitForFunction(() => window.ready, null, { timeout: 60000 }); await p.waitForTimeout(1200)
await p.evaluate(([n, squad]) => {
  const s = G.save; s.stars = Array.from({ length: n - 1 }, (_, i) => 1 + i % 3); s.cur = n; s.squad = squad.split(','); s.coins = 260; for (const k in s.lv) s.lv[k] = 1 + Math.floor(n / 2); s.camp = 1 + Math.floor(n / 3); G.home()
}, [+lv, squad]); await p.waitForTimeout(500)
const shot = async n => p.screenshot({ path: `${out}/L${lv}-${n}.png` })
if (steps[0] === 'menu') { await shot('start'); await p.evaluate(() => G.drawTroops()); await p.waitForTimeout(400); await shot('truppe1'); await p.evaluate(() => G.turn(2)); await p.waitForTimeout(400); await shot('truppe2'); await p.evaluate(() => G.turn(4)); await p.waitForTimeout(400); await shot('truppe3'); await p.evaluate(() => { document.querySelector('#troops').classList.remove('on'); G.showRunes() }); await p.waitForTimeout(300); await shot('runen'); steps.shift(); await p.evaluate(() => { document.querySelector('#runes').classList.remove('on') }) }
if (steps.length) {
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; window.help = +(new URLSearchParams(location.search).get("hilf") ?? 0); document.querySelector('#menu').classList.remove('on'); const g = G.game, old = g.emit; window.ev = new Proxy({}, { get: (t, k) => t[k] ?? 0 }); g.emit = (e, ...a) => { ev[e]++; old(e, ...a) }; G.home(); G.begin(); if (g.phase === 'ready') g.start(); let i = 0, w = 0
    window.until = (f, near) => { let n = 0; while (n++ < 9000 && !f(g) && g.phase !== 'lose') { if (i++ % 6 === 0) w = G.lane(g); if (g.count < (window.help ?? 0)) g.gain(2); g.targetX += Math.max(-.2, Math.min(.2, w - g.targetX)); G.tick(1 / 60); G.hud(1 / 60); if (near) G.view.render(g, 1 / 60, 1 / 60) } G.view.render(g, 1 / 60, 1 / 60); return [n, +g.dist.toFixed(0), g.count, g.phase, g.boss?.mode ?? ''].join(' ') } })
  let i = 1; for (const s of steps) { const [c, n = 0] = s.split('|'); const r = await p.evaluate(`(() => { const r = until(g => ${c}); let k = ${+n + 12}; until(() => k-- <= 0, true); return r })()`); console.log(lv, i, r); await shot(i++) }
  console.log(lv, await p.evaluate(() => { const v = G.view, g = G.game; v.r.info.autoReset = false; v.r.info.reset(); v.render(g, .016, .016); const r = v.r.info.render, n = v.r.render; v.r.render = () => {}; const t0 = performance.now(); for (let i = 0; i < 200; i++) v.render(g, .001, .016); const ms = (performance.now() - t0) / 200; v.r.render = n; return `Aufrufe ${r.calls}, Dreiecke ${r.triangles}, CPU Grafik ${ms.toFixed(2)} ms` }))
}
const bad = errs.filter(e => !/ReadPixels/.test(e)); console.log(lv, 'Fehler:', bad.length, bad.slice(0, 3)); await b.close()
