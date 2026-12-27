// Liegt auf der Karte beim Rollen nie etwas über der Beschreibung oder der Kopfzeile? node tests/karte.mjs [BILD]
import { createRequire } from 'module'; import { execSync } from 'child_process'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 426, height: 952 }, deviceScaleFactor: 2 })
await p.goto('file://' + new URL('../dist/index.html', import.meta.url).pathname + '?test'); await p.waitForFunction(() => window.ready, null, { timeout: 60000 })
await p.evaluate(() => { G.save.stars = Array(28).fill(1); G.save.cur = 29; G.save.neu = []; G.home() }); await p.click('#fuss [data-s=karte]'); await p.waitForTimeout(600)
const r = await p.evaluate(() => {
  const roll = document.querySelector('#karte .roll'), start = roll.scrollTop, w = document.querySelector('#wahl'), k = document.querySelector('#karte header'); let schlecht = 0, n = 0
  // Schilder lassen Tipper durch, elementFromPoint sähe sie sonst nicht
  const st = document.createElement('style'); st.textContent = '#karte *{pointer-events:auto!important}'; document.head.append(st)
  for (let y = 0; y <= roll.scrollHeight; y += 40) { roll.scrollTop = y; for (const e of [w, k]) { const q = e.getBoundingClientRect(); for (let x = 12; x < 426; x += 40) for (let z = q.top + 30; z < Math.min(q.bottom, 950); z += 20) { n++; if (!e.contains(document.elementFromPoint(x, z))) schlecht++ } } }
  st.remove(); roll.scrollTop = start - 560; return { geprueft: n, schlecht }
}); console.log(r); await p.waitForTimeout(400); if (process.argv[2]) await p.screenshot({ path: process.argv[2] }); await b.close(); process.exit(r.schlecht ? 1 : 0)
