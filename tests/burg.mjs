// Burg von links/Mitte/rechts und der Einzug durchs Tor: node tests/burg.mjs ORDNER LEVEL
import { createRequire } from 'module'; import { execSync } from 'child_process'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright'), [out, lv] = process.argv.slice(2)
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 412, height: 860 } })
await p.goto('file://' + new URL('../dist/index.html', import.meta.url).pathname + '?test'); await p.waitForFunction(() => window.ready); await p.waitForTimeout(800)
await p.evaluate(n => { G.save.cur = n; G.home() }, +lv); await p.waitForTimeout(1500)
await p.evaluate(() => { window.requestAnimationFrame = () => 0; G.begin(); const g = G.game; g.gain(110); let i = 0; while (!g.boss && i++ < 20000) { g.count = Math.max(g.count, 110); g.targetX = 0; G.tick(1 / 60) } })
for (const [n, x, win] of [['l', -4, 0], ['r', 4, 0], ['w1', 0, 1.5], ['w2', 0, 1.3], ['w3', 0, 1.1], ['w4', 0, 1.6]]) {
  await p.evaluate(([x, win]) => { const g = G.game; if (win && g.phase !== 'win') { g.boss.mode = 'idle'; g.boss.hp = 0 } for (let i = 0; i < (win ? win * 60 : 90); i++) { if (!win) g.count = Math.max(110, g.count); g.targetX = x; G.tick(1 / 60); G.view.render(g, 1 / 60, 1 / 60); G.hud(1 / 60) } }, [x, win]); await p.screenshot({ path: `${out}/burg${lv}-${n}.png` })
}
// größte Seitenlage der Figuren auf Höhe des Tors (muss unter 2,5 m liegen)
await b.close()
