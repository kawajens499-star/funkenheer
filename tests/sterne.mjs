// Sternregel im echten Spiel: node tests/sterne.mjs [AUSGABE_PREFIX]
import { createRequire } from 'module'; import { execSync } from 'child_process'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')
const aus = process.argv[2], b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 426, height: 952 } }), errs = []; p.on('pageerror', e => errs.push(String(e)))
const url = 'file://' + new URL('../dist/index.html', import.meta.url).pathname + '?test', los = async () => { await p.goto(url); await p.waitForFunction(() => window.ready, null, { timeout: 60000 }) }
const ok = (was, ist, soll) => console.log(JSON.stringify(ist) === JSON.stringify(soll) ? 'ok    ' : 'FALSCH', was, JSON.stringify(ist)), bild = n => aus && p.screenshot({ path: `${aus}-${n}.png` })
await los(); await p.evaluate(() => { localStorage.setItem('funkenheer.v2', JSON.stringify({ ...G.save, sr: 0, stars: [3, 3, 2, 1], coins: 50, cur: 5 })) }); await los()
ok('alter Stand: Level bleiben geschafft', await p.evaluate(() => [G.save.stars, G.save.sr, G.save.neu, G.save.coins]), [[1, 1, 1, 1], 6, ['sterne'], 50]); await p.waitForTimeout(600); await bild('regel')
await los(); ok('Umstellung nur einmal', await p.evaluate(() => [G.save.stars, G.save.neu.length]), [[1, 1, 1, 1], 1])
// Die Grenzen hängen davon ab, wie viele Hindernisse das Level hat: beide Seiten jeder Grenze prüfen
const { grenzen } = await import('../src/sterne.ts'), [zwei, drei] = grenzen(await p.evaluate(() => { G.save.neu = []; G.save.stars = []; G.home(); G.begin(); return { events: G.game.level.events.map(e => ({ type: e.type })) } })); console.log('Grenzen Level 1: drei Sterne bis', drei, 'Treffer, zwei bis', zwei)
for (const [n, soll] of [[0, 3], [drei, 3], [drei + 1, 2], [zwei, 2], [zwei + 1, 1], [30, 1]]) {
  const r = await p.evaluate(n => { G.save.neu = []; G.save.stars = []; G.home(); G.begin(); for (let i = 0; i < n; i++) { G.game.time += 2; G.game.patz('saw') } const hud = document.querySelectorAll('#jetzt .y').length; G.game.count = 500; G.game.phase = 'win'; G.finish(); return [G.save.stars[0], hud] }, n); ok(`Level 1, ${n} Treffer`, r, [soll, soll]); if (n === zwei + 1 || n === 0) { await p.waitForTimeout(900); await bild('ende' + n) }
}
await p.evaluate(() => { G.save.stars = [1, 1, 1]; G.home(); G.begin(); for (let i = 0; i < 2; i++) { G.game.time += 2; G.game.patz('saw') } }); await p.waitForTimeout(1500); await bild('lauf')
console.log('Fehler', errs.length, errs[0] ?? ''); await b.close()
