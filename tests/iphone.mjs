// iPhone-Ton: Anmeldung gegen den Stummschalter, ältere Geräte, hängender Ton nach Unterbrechung
import { createRequire } from 'module'; import { execSync } from 'child_process'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let schlecht = 0
const ok = (t, x, i = '') => { if (!x) schlecht++; console.log(x ? 'ok    ' : 'FEHLER', t, i) }
const seite = async (neu) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 Version/16.0 Mobile/15E148 Safari/604.1' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)))
  await p.addInitScript(neu => { if (neu) Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } }); else { try { delete Navigator.prototype.audioSession } catch {} } window.els = []; const A = window.Audio; window.Audio = function (u) { const a = new A(u); els.push(a); return a } }, neu)
  await p.goto('file:///home/user/funkenheer/dist/index.html?test'); await p.waitForFunction(() => window.ready, null, { timeout: 90000 }); return { p, errs } }
const tipp = async p => { await p.touchscreen.tap(195, 300); await p.waitForTimeout(1300) }
{ const { p, errs } = await seite(true); await tipp(p); const s = () => p.evaluate(() => ({ typ: navigator.audioSession.type, st: G.snd.ctx.state, mus: G.snd.spielt }))
  let r = await s(); ok('neues iPhone: als Wiedergabe angemeldet, Musik läuft', r.typ === 'playback' && r.st === 'running' && r.mus, JSON.stringify(r))
  await p.evaluate(() => G.snd.setMuted(true)); ok('Ton aus: fremde Musik darf weiter', (await s()).typ === 'ambient'); await p.evaluate(() => G.snd.setMuted(false)); ok('Ton wieder an', (await s()).typ === 'playback')
  await p.evaluate(() => { const C = window.alt = G.snd.ctx; C.resume = () => new Promise(() => {}); return C.suspend() }); await tipp(p); await tipp(p); await tipp(p)
  r = await p.evaluate(() => ({ frisch: G.snd.ctx !== alt, st: G.snd.ctx.state, mus: G.snd.spielt })); ok('hängender Ton wird neu aufgebaut', r.frisch && r.st === 'running' && r.mus, JSON.stringify(r))
  await p.evaluate(() => { const C = window.alt = G.snd.ctx, t = C.currentTime; Object.defineProperty(C, 'currentTime', { get: () => t }) }); await tipp(p); await tipp(p); await tipp(p)
  r = await p.evaluate(() => ({ frisch: G.snd.ctx !== alt, st: G.snd.ctx.state, mus: G.snd.spielt })); ok('stehende Uhr wird erkannt', r.frisch && r.st === 'running' && r.mus, JSON.stringify(r))
  await p.evaluate(() => { window.alt = G.snd.ctx }); for (let i = 0; i < 4; i++) await tipp(p); ok('gesunder Ton bleibt unangetastet', await p.evaluate(() => G.snd.ctx === alt)); ok('keine Fehler', !errs.length, errs[0]) }
{ const { p, errs } = await seite(false); await tipp(p); const r = await p.evaluate(() => ({ n: els.length, l: els[0] && !els[0].paused && els[0].loop, f: els[0]?.error?.code ?? 0, st: G.snd.ctx.state })); ok('älteres iPhone: lautlose Schleife läuft', r.n === 1 && r.l && !r.f && r.st === 'running', JSON.stringify(r))
  await p.evaluate(() => G.snd.setMuted(true)); ok('Ton aus hält sie an', await p.evaluate(() => els[0].paused)); ok('keine Fehler', !errs.length, errs[0]) }
await b.close(); console.log(schlecht ? schlecht + ' schlecht' : 'alles ok')
