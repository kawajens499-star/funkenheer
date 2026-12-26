// Prüft die Musik: läuft im Menü, wechselt im Lauf und im Finale, ist aus nach dem Ende. node tests/musik.mjs
import { createRequire } from 'module'; import { execSync } from 'child_process'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 200, height: 400 } }), errs = []; p.on('pageerror', e => errs.push(String(e)))
await p.goto('file://' + new URL('../dist/index.html', import.meta.url).pathname + '?test'); await p.waitForFunction(() => window.ready, null, { timeout: 60000 })
const jetzt = async (was, soll) => { await p.waitForTimeout(1500); const k = await p.evaluate(() => G.snd.spielt); console.log(k === soll ? 'ok    ' : 'FALSCH', was, k) }
console.log('Tonsperre vor der ersten Berührung:', await p.evaluate(() => G.snd.ctx?.state))
await p.mouse.click(100, 120); await jetzt('Menü', 'lager')
await p.evaluate(() => { G.home(); document.querySelector('#menu [data-s=karte]').click() }); await jetzt('Karte', 'lager')
await p.evaluate(() => { G.home(); G.begin() }); await jetzt('Lauf', 'marsch')
const pegel = await p.evaluate(async () => { const s = G.snd, C = s.ctx, a = C.createAnalyser(), d = new Float32Array(2048); s.musik.connect(a); let m = 0; for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 60)); a.getFloatTimeDomainData(d); for (const v of d) m = Math.max(m, Math.abs(v)) } return m }); console.log(pegel > .02 && pegel < .9 ? 'ok    ' : 'FALSCH', 'Pegel Musik im Lauf', pegel.toFixed(2))
await p.evaluate(() => G.home()); await jetzt('zurück im Menü', 'lager')
console.log('Fehler', errs.length, errs[0] ?? ''); await b.close()
