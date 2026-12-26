import './style.css'
declare const __V__: number // Versionsnummer aus app/version.json, eingesetzt beim Bauen
import { CFG, META, RUNES, RUNEN_AKTIV, TROOPS, TROOP_IDS, newMeta, type Level, type Meta, type Reward, type RuneId, type TroopId, type PlaceId } from './config.ts'
import { FELD, levelFor } from './hand.ts'
import { ZIELE, fuellen, type Ziel } from './ziele.ts'
import { anfang, anzahl, ende, ereignis, packen, takt, teilen } from './protokoll.ts'
import karteUrl from './gfx/karte.webp'
import orte from './karte.json'
import { lane } from '../tests/bots.ts'
import { Game, type Cause, type Panel } from './game.ts'
import { View } from './view.ts'
import { Sound } from './audio.ts'

const $ = <E extends HTMLElement = HTMLElement>(s: string) => document.querySelector<E>(s)!
// ── Spielstand ── bleibt auf dem Gerät. stars[n-1] = Sterne je Level, owed = Runen, die noch gewählt werden dürfen
const save = { ...newMeta(), stars: [] as number[], coins: 0, owed: 0, muted: false, still: false, fps: false, cur: 1, stufe: 0, sk: [] as number[], aktiv: [] as RuneId[], ziele: [] as Ziel[], fertig: {} as Record<string, number>, tag: { d: 0, best: 0, sieg: 0 } }
try { const old = JSON.parse(localStorage.getItem('funkenheer.v2') ?? 'null') ?? (({ muted, fps }) => ({ muted: !!muted, fps: !!fps }))(JSON.parse(localStorage.getItem('funkenheer.v1') ?? '{}')); Object.assign(save, old); save.lv = { ...newMeta().lv, ...save.lv }; save.squad = save.squad.filter(k => k in TROOPS); if (!save.squad.length) save.squad = ['bow']; save.ziele = save.ziele.filter(z => z.id in ZIELE)
  // Umstieg: die alten Prozent-Runen gibt es nicht mehr. Dafür Münzen und bis zu drei neue zur Wahl
  const alt = Object.entries(save.runes).filter(([k]) => !(k in RUNES)).reduce((s, [, n]) => s + (n ?? 0), 0); if (alt) { save.coins += 40 * alt; save.runes = {}; save.aktiv = []; save.owed = Math.min(3, alt) } } catch { /* ohne Speicher spielbar */ }
const store = () => { try { localStorage.setItem('funkenheer.v2', JSON.stringify(save)) } catch { /* egal */ } }
fuellen(save.ziele, save.fertig)
const levels = new Map<string, Level>()
const levelOf = (n: number, st = n === save.cur ? save.stufe : 0): Level => { const k = n + '/' + st; let l = levels.get(k); if (!l) levels.set(k, l = levelFor(n, st)); return l }
// Geschafft zählt nur ohne Lücke. Die beiden neuen Musterlevel sind zum Ausprobieren immer offen
const done = () => { let i = 0; while (save.stars[i]) i++; return i }, avail = (n: number) => n >= 1 && n <= done() + 1, open = (k: TroopId) => done() >= TROOPS[k].unlock

const canvas = $<HTMLCanvasElement>('#c'), game = new Game(), view = new View(canvas), snd = new Sound()
const countEl = $('#count'), countTxt = $('#count i'), bar = $('#top div'), hurt = $('#hurt'), bossEl = $('#boss')
let shown = 0, pop = 0, hurtV = 0, freeze = 0, endTimer = 0, ended = false, lastText = ''
snd.setMuted(save.muted)

// ── Schwebende Zahlen (Pool) ──
const floats = Array.from({ length: 14 }, () => { const el = document.createElement('div'); el.className = 'float'; $('#hud').append(el); return { el, t: 9, x: 0, y: 0 } })
function float(text: string, x: number, f: number, color: string, size = 28) {
  const o = floats.reduce((a, b) => a.t > b.t ? a : b), p = view.project(x, 1.6, f)
  o.t = 0; o.x = Math.max(text.length * size * .25 + 8, Math.min(innerWidth - text.length * size * .25 - 8, p.x)); o.y = p.y; o.el.textContent = text; o.el.style.color = color; o.el.style.fontSize = size + 'px'
}

let lostSum = 0, lostT = 0
const buzz = (ms: number | number[]) => { if (CFG.feel.vibrate && !save.still) try { navigator.vibrate?.(ms) } catch { /* nicht überall erlaubt */ } }
let slowmo = 0
game.emit = (e, x, f, n, ref) => {
  const fx = view.fx; ereignis(e, game, n)
  if (e === 'kill') { if (!(String(ref) in TROOPS)) zaehle('kill') } else if (e === 'gateHit') { const p = ref as Panel, d = p.def as { max?: number }; if (d.max && n > d.max) zaehle('zugabe') } else if (e in ZIELE) zaehle(e)
  if (e === 'kill' && ref === 'brute') snd.play('bigKill', x); else if (!(e === 'kill' && String(ref) in TROOPS)) snd.play(e, x, n)
  switch (e) {
    case 'slash': { if (game.count > 60 && Math.random() < .55) break; const c = game.fury > 0 ? 0xffd24a : [0xe8f8ff, 0xffa040, 0xa9c4ff][n]; fx.slash(x, -f, c, ref === 'knight' ? 1.15 : 1); break }
    case 'burst': fx.burst(x, -f, game.fury > 0 ? 0xffc02e : [0x59d8ff, 0xff8a2a, 0x8fa8ff][n]); view.shake(.04); break
    case 'block': fx.block(x, -f); break
    case 'schild': fx.wave(x, -f, 6, 0xbff4ff, .5, .9); fx.light(x, -f, 14, 0x9fe8ff, .5, .9); fx.shards(x, -f, 5, 0xbff4ff, 26); float('Abgeprallt!', x, f + 2, '#bff4ff', 38); view.punch(.5); buzz(20); break
    case 'herz': fx.beam(x, -f, 6, 14, 0xffd060, 1.2); fx.wave(x, -f, 11, 0xffd060, .7, 1); fx.sparks(x, 1, -f, 50, 14, 0xffe29a, 1.4); flash(.6, '#fff0c0'); slowmo = .8; view.shake(.7); float('Zweites Leben!', 0, f + 7, '#ffc42e', 50); buzz([60, 60, 60, 60, 200]); break
    case 'ruf': float(`Kriegsruf: +${n}`, 0, game.dist + 10, '#8ff3ff', 38); fx.wave(x, -f, 5, 0x6fe8ff, .5, .8); break
    case 'ram': fx.wave(x, -f, 6 + game.rx, 0xbfeaff, .5, .9); fx.dust(x, -f, 12, 9, 1.2); fx.flash(x, 1.2, -f, 5, 0xe8fbff, .16); fx.sparks(x, .8, -f, 24, 12, 0xffe9a0); view.shake(.6); view.punch(1); freeze = CFG.feel.hitStop; float('Rammstoß!', 0, f + 5, '#ffc42e', 46); buzz([30, 20, 50]); break
    case 'shot': fx.explosion(x, .6, -f, 1.35); fx.dust(x, -f, 14, 9, 1.3); fx.chips(x, .6, -f, 16, [3, 1], 9, 1); fx.decal('crack', x, -f, 4.5, 0xffffff, .8); fx.wave(x, -f, 4.5, 0xffa060, .4, .7); view.shake(n > 0 ? .5 : .28); buzz(n > 0 ? 45 : 15); break
    case 'holdIn': float('Drei Bahnen!', 0, game.dist + 9, '#ffc42e', 50); view.shake(.4); buzz([40, 60, 40]); break
    case 'half50': case 'holdOut': if (e === 'holdOut') float(n ? 'Geschafft!' : 'Weiter!', 0, game.dist + 8, '#c8ff8a', 46); else fx.sparks(x, 1.5, -f, 22, 9, 0x8fe8ff); break
    case 'breach': fx.slam(x, -f, .5); view.shake(.25); flash(.18, '#ff2a4a'); buzz(30); break
    case 'ally': fx.explosion(x, 1.6, -f, 1.5); fx.sparks(x, 1.6, -f, 44, 13, 0x9fefff, 1.2); fx.wave(x, -f, 8, 0x6fd8ff, .6, .9); fx.beam(x, -f, 4, 10, 0x6fd8ff, .8); view.shake(.7); view.punch(1.2); slowmo = .5; flash(.4, '#bfeeff'); float('Der Riese ist frei!', 0, f + 3, '#9fefff', 42); buzz([60, 40, 160]); break
    case 'allyHit': fx.slam(x, -f, .55); fx.dust(x, -f, 6, 7); view.shake(.16); break
    case 'cartHit': fx.sparks(x, 1, -f, 6, 6, 0xffa040); break
    case 'cartDead': fx.explosion(x, .9, -f, 2.2); fx.wave(x, -f, 7, 0xff9a4a, .55, .7); fx.chips(x, 1, -f, 26, [2, 0], 12, 1.2); view.shake(.9); flash(.4, '#ffe2b0'); float('Der Karren ist hoch!', 0, f + 5, '#ff8a9a', 38); buzz([60, 30, 120]); break
    case 'cartHome': float('Pulver am Tor!', 0, f, '#ffc42e', 46); break
    case 'fleeIn': $('#bn').textContent = 'Wurzelgrimm flieht'; $('#top').classList.add('off'); bossEl.classList.add('on'); view.shake(.5); fx.dust(x, -f, 16, 9, 1.5); buzz([30, 200, 60]); break
    case 'fleeOut': bossEl.classList.remove('on'); $('#top').classList.remove('off'); float(n > .3 ? 'Angeschlagen!' : 'Er ist weg!', 0, game.dist + 12, '#c8ff8a', 42); break
    case 'gateRam': fx.explosion(x, 1.8, -f, 1.7); fx.chips(x, 2, -f + .6, 40, [0, 1, 0, 2], 13, 1.5); fx.dust(x, -f + 1, 22, 11, 1.6); fx.wave(x, -f + 1, 8, 0xffd9a0, .5, .8); view.shake(1); view.punch(1.4); flash(.4, '#fff0d0'); freeze = .11; slowmo = .25; buzz([100, 40, 80]); break
    case 'saw': fx.sparks(x, .6, -f, 8, 9, 0xffd070); fx.chips(x, .6, -f, 3, [2, 0], 7, .6); view.shake(.22); buzz(20); break
    case 'rock': fx.dust(x, -f, 6, 6); view.shake(.3); buzz(25); break
    case 'burn': fx.embers(x, .6, -f, 5, 1.4); view.shake(.12); break
    case 'fenceBreak': fx.dust(x, -f, 14, 7, 1.2); for (let k = 0; k < n; k++) fx.chips(x + k - n / 2 + .5, 1, -f, 7, [0, 1, 0, 2], 8, 1.15); view.shake(.55); view.punch(.5); freeze = CFG.feel.hitStop * .7; buzz(30); break
    case 'wave': fx.dust(x, -f, 18, 9, 1.4); view.shake(.3); if (game.boss?.kind === 'horde') float(game.boss.rage || n >= game.boss.waves.length ? 'Letzte Welle!' : `Welle ${n}`, 0, game.dist + 11, '#ffd23d', 48); break
    case 'rise': fx.dust(x, -f, 3, 2.5, .7, 0x6d7a6a); fx.chips(x, .3, -f, 2, [3], 5, .6); break
    case 'log': fx.dust(x, -f, 8, 6); fx.chips(x, .8, -f, 6, [0, 1], 8); view.shake(.4); view.tilt(x > game.x ? .02 : -.02); buzz(35); break
    case 'fallIn': fx.smoke(x, .3, -f, 2, 1, 0x7fc9ae, 1); view.shake(.2); buzz(25); break
    case 'chase': float('Lauf!', 0, f + 9, '#8dffc4', 64); view.shake(.7); flash(.3, '#2fd08a'); buzz([60, 40, 60, 40, 120]); break
    case 'chaseBite': view.shake(.3); flash(.12, '#2fd08a'); buzz(20); break
    case 'chaseEnd': float('Entkommen!', 0, game.dist + 9, '#c8ff8a', 46); break
    case 'guardIn': $('#bn').textContent = game.elite!.name; $('#top').classList.add('off'); bossEl.classList.add('on'); view.shake(.7); fx.dust(x, -f, 16, 9, 1.5); buzz([30, 200, 60]); break
    case 'guardHit': fx.slam(x, -f + 2, 1); view.shake(1); view.punch(1); flash(.35, '#ff2a4a'); freeze = .08; buzz([90, 40, 60]); break
    case 'guardDead': fx.explosion(x, 1.8, -f, 1.8); fx.chips(x, 2, -f, 30, [2, 3, 2], 11, 1.4); fx.beam(x, -f, 5, 11, 0xffb050, .7); view.shake(.9); view.punch(1.2); flash(.45, '#fff0d0'); freeze = .14; slowmo = .4; bossEl.classList.remove('on'); $('#top').classList.remove('off'); buzz([60, 40, 120]); break
    case 'hex': fx.hexFire(x, -f); view.shake(.35); buzz(n > 0 ? 40 : 15); break
    case 'lane': fx.slam(x, -f + 1, .8); for (let i = 0; i < 6; i++) fx.dust(x, -f - i * 2.2, 4, 6, 1.2); view.bossSlam(); view.shake(.9); view.punch(.8); freeze = .05; buzz(n > 0 ? [70, 30, 50] : 40); if (!n) float('Ausgewichen!', game.x, game.dist - 3.5, '#c8ff8a', 32); break
    case 'hit': fx.hit(x, .9, -f + .3, game.fury > 0 ? 3 : n); break
    case 'kill': {
      const big = ref === 'brute'; view.ragdoll(ref as string, x, f, big ? 1.1 : game.fury > 0 ? 1.35 : 1)
      if (big) { fx.explosion(x, .8, -f, 1.05); fx.chips(x, 1.2, -f, 14, [2, 3, 2], 9, 1.1); view.shake(.55); view.punch(.7); freeze = CFG.feel.hitStop * 1.5; flash(.18, '#ffe9c0'); buzz(35) }
      else if (!(String(ref) in TROOPS)) { fx.puffKill(x, -f); view.shake(.03) } else fx.smoke(x, .5, -f, 1, .8, 0x9adbe0, .6, 1.4, .5)
      break }
    case 'spawn': fx.spawn(x, -f); break
    case 'lose': hurtV = Math.min(.75, hurtV + .05 + n / 60); view.shake(Math.min(.35, .05 + n / 90)); pop = -1; lostSum += n; if (n > 4) buzz(25); break
    case 'gain': pop = 1; fx.wave(x, -f, 2.6, 0x6fe8ff, .45); fx.light(x, -f, 9, 0x3fd0ff, .5, .8); break
    case 'gateGood': { const p = ref as Panel, w = p.x1 - p.x0, c = p.def.op === 'mul' ? 0xa86bff : p.def.op === 'weapon' ? 0xffb43a : 0x46cfff
      fx.gate(x, -f, w, c); view.punch(w > 3 ? .8 : .22); view.shake(w > 3 ? .28 : .1); if (w > 3) flash(.2, '#' + c.toString(16)); buzz(w > 3 ? 22 : 10)
      if (n) float('+' + n, x + (x > 0 ? -2.3 : 2.3), f - 1, '#8ff3ff', w > 3 ? 50 : 28); break }
    case 'gateBad': { const p = ref as Panel; fx.shards(x, -f, p.x1 - p.x0, 0xff3a55, 44); fx.light(x, -f, 11, 0xff2a4a, .5); fx.flash(x, 1.2, -f, 6, 0xff5a6a); fx.smoke(x, .8, -f, 5, 1.3, 0x6b3a48, 2); view.shake(.75); view.tilt(.035); flash(.3, '#ff2a4a'); freeze = CFG.feel.hitStop; buzz([40, 30, 40]); break }
    case 'gateHit': fx.flash(x, 1.3, -f + .2, 1.1, n > 0 ? 0x9fefff : 0xff8a9a, .1, 1.2); if (Math.random() < .4) fx.shards(x, -f, .6, n > 0 ? 0x8fe6ff : 0xff8a9a, 1); break
    case 'barrelHit': fx.flash(x + (Math.random() - .5), .9, -f + .7, 1.2, 0xffd28a, .09, 1.2); if (Math.random() < .45) fx.chips(x, 1, -f + .6, 1, [0, 1], 5, .7); break
    case 'barrelBreak': fx.explosion(x, .8, -f, 1.15); fx.chips(x, 1, -f, 24, [0, 1, 0, 2], 9, 1.15); fx.embers(x, 1, -f, 10, 1); view.shake(.55); view.punch(.65); flash(.16, '#ffe2a0'); freeze = CFG.feel.hitStop; buzz(28); break
    case 'crash': fx.explosion(x, .7, -f, .8); fx.chips(x, 1, -f, 20, [0, 1, 2], 8); view.shake(.65); view.tilt(.03); buzz([30, 20, 30]); break
    case 'bomb': fx.explosion(x, .9, -f, 2.05); fx.wave(x, -f, 6.5, 0xff9a4a, .55, .7); fx.light(x, -f, 26, 0xff7a20, .7, .9); fx.chips(x, 1, -f, 26, [2, 3, 0, 2], 13, 1.2); fx.beam(x, -f, 4, 9, 0xffa040, .35); for (let k = 0; k < 5; k++) fx.fire(x + (Math.random() - .5) * 5, .5, -f + (Math.random() - .5) * 4, .42, .6, .12 + k * .06)
      view.shake(1); view.punch(1.2); view.tilt(x > 0 ? .05 : -.05); flash(.36, '#ffe2b0'); freeze = CFG.feel.hitStop * 1.4; buzz([45, 20, 70]); break
    case 'armor': { const ax = x + (n ? -1.7 : 1.7); fx.explosion(ax, 4, -f + .8, 1); fx.chips(ax, 4, -f + 1, 26, [5, 2, 3, 2], 10, 1.7); fx.sparks(ax, 4, -f + 1, 26, 13); fx.beam(ax, -f + 1, 3, 7, 0xffc070, .4); view.shake(.85); view.punch(1); view.tilt(n ? -.05 : .05); flash(.35, '#fff0d0'); freeze = CFG.feel.hitStop * 1.8; buzz(70); float('Panzer gebrochen!', x, f + 1, '#ffd23d', 40); break }
    case 'perfect': slowmo = CFG.perfect.slow; fx.upgrade(x, -f, 0xffc02e); view.punch(1.1); flash(.35, '#ffe08a'); float('Perfekt!', x, f - 3, '#ffe14a', 54); buzz([15, 25, 60]); break
    case 'arrive': { const r = ref as Reward; view.punch(.6); const c = 'troops' in r ? 0x6fe8ff : 0xffc040; fx.flash(x, 1, -f, 4, c, .16); fx.wave(x, -f, 3.4, c, .45); fx.sparks(x, .6, -f, 16, 8, c); if ('troops' in r) float('+' + r.troops, x + (x > 0 ? -2.6 : 2.6), f - 1, '#ffe27a', 50); buzz(15); break }
    case 'upgrade': fx.upgrade(x, -f, n > 1 ? 0x6f9bff : 0xffa030); view.shake(.35); view.punch(1.2); flash(.35, '#ffd890'); slowmo = .22; float(CFG.weapons[n].name + '!', 0, f + 11, '#ffd23d', 46); buzz([20, 30, 40]); break
    case 'streak': float(n + ' besiegt!', 0, game.dist + 13, '#fff', 42); break
    case 'bossIn': $('#bn').textContent = game.boss!.name; $('#top').classList.add('off'); bossEl.classList.add('on'); if (game.boss!.kind === 'horde') break; view.shake(.6); buzz([30, 380, 30, 380, 40]); fx.dust(x, -f, 18, 10, 1.6); fx.decal('crack', x, -f + 1, 8, 0xffffff, .9); break
    case 'roar': view.shake(.85); view.punch(.9); for (let k = 0; k < 4; k++) setTimeout(() => fx.wave(x, -f, 5 + k * 2, 0xffa070, .6, .8), k * 110); fx.dust(x, -f, 16, 13, 1.4); buzz(120); break
    case 'slam': case 'half': view.bossSlam(); view.shake(1); view.punch(1); view.tilt(x > 0 ? .045 : -.045); flash(.3, '#ffe0b0'); freeze = .075; buzz(n > 0 ? [70, 30, 50] : 40)
      if (e === 'slam') fx.slam(x, -f); else { fx.slam(x, -f - 7, .8); for (let i = 0; i < 9; i++) fx.eruption(x + (i % 2 ? 1 : -1) * (.7 + Math.random() * .7), -(f + 7 - i * 1.7), i * .035) }
      if (!n) float('Ausgewichen!', game.x, game.dist - 3.5, '#c8ff8a', 32); break
    case 'bossHit': if (Math.random() < .5) fx.hit(x + (Math.random() - .5) * 2, 1.4 + Math.random() * 3, -f + 1.4, game.fury > 0 ? 3 : game.weapon); if (Math.random() < .12) fx.chips(x, 2 + Math.random() * 2, -f + 1.3, 1, game.boss?.kind === 'fort' ? [0, 1] : game.boss?.kind === 'king' ? [2, 3] : [4, 5], 5, .8); break
    case 'bossDead': fx.slam(x, -f, 1.4); fx.explosion(x, 2.5, -f + 1, 2.2); fx.beam(x, -f, 7, 13, 0xffb050, 1.2); view.shake(1); view.punch(1.3); flash(.65, '#fff0d0'); freeze = .18; slowmo = 1; bossEl.classList.remove('on'); buzz([80, 60, 80, 60, 200]); break
    case 'win': endTimer = 9; bossEl.classList.remove('on'); for (let k = 0; k < 6; k++) setTimeout(() => { if (game.phase === 'win') { fx.motes(game.x + (Math.random() - .5) * 6, 3, -game.dist - 4, 10, 2, [0xffd23d, 0x6fe8ff, 0xff7ad0][k % 3]); fx.sparks(game.x + (Math.random() - .5) * 8, 3.5, -game.dist - 3, 26, 9, [0xffd23d, 0x6fe8ff, 0xff7ad0][k % 3], 1.3); fx.flash((Math.random() - .5) * 8, 4, -game.dist - 3, 3.5, 0xffe9a0) } }, 700 + k * 380); break
    case 'defeat': endTimer = .55; view.shake(.8); slowmo = .3; flash(.4, '#ff2a4a'); buzz(180); break
  }
}
// Kurzer Lichtblitz über das ganze Bild
const flashEl = $('#flash'); let flashV = 0
function flash(v: number, c: string) { if (v < flashV) return; flashV = v; flashEl.style.background = c }

// ── Ablauf ── Start → Level → Ende → Rune → Start
const sheet = (id: string, on: boolean) => $('#' + id).classList.toggle('on', on)
const img = import.meta.glob('./gfx/{port,icon}-*.webp', { eager: true, import: 'default' }) as Record<string, string>
const pic = (k: string) => img[`./gfx/port-${k}.webp`], ico = (k: string) => `<img src="${img[`./gfx/icon-${k}.webp`]}" alt="">`
/** Tagesschlacht: für alle an einem Tag dasselbe Level, jeden Tag ein anderes */
const heute = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() }
let tagLauf = false
const tagLevel = () => { let h = heute(); h = Math.imul(h ^ (h >>> 9), 2654435761) >>> 0; return 11 + h % FELD }
const lauf = (): Level => tagLauf ? { ...levelFor(tagLevel(), done() > 9 ? 2 : done() > 5 ? 1 : 0), n: 0 } : levelOf(save.cur)
const metaNow = (): Meta => ({ squad: save.squad, lv: save.lv, camp: save.camp, runes: Object.fromEntries(save.aktiv.map(r => [r, 1])) })
function reset() {
  paused = false; ende(game, true); const meta = metaNow(), L = veteran(lauf(), meta)
  game.reset(L, meta); view.squad = save.squad; view.reset(); view.setMood(L.mood, L.bossAt); void view.setPlace(L.place ?? 'damm'); ended = false; endTimer = 0; slowmo = freeze = 0; shown = game.count; hurtV = 0; lostSum = 0; drag = null; gross = 0
  for (const f of floats) f.t = 9
  for (const id of ['end', 'runes', 'setup']) sheet(id, false); bossEl.classList.remove('on'); $('#top').classList.remove('off'); snd.mood = 'off'
}
function begin() { if (game.phase !== 'ready' || $('#load')) return; game.start(); anfang(game, metaNow(), __V__, tagLauf ? 9 : save.stufe); view.stage = false; page0(''); snd.mood = 'march'; if (!done()) { sheet('hint', true); setTimeout(() => sheet('hint', false), 3200) } }
function home() { tagLauf = false; reset(); page0('menu'); view.stage = true }
// ── Aufträge ──
let gross = 0
const melde: string[] = []
function zaehle(id: string, n = 1) {
  if (view.stage || game.phase === 'ready') return
  for (const z of save.ziele) if (z.id === id && z.ist < z.soll) { z.ist = id === 'gross' ? Math.max(z.ist, Math.min(n, z.soll)) : Math.min(z.soll, z.ist + n); if (z.ist >= z.soll && !ended) { float('Auftrag geschafft!', 0, game.dist + 12, '#ffc42e', 40); snd.play('streak') } }
}
/** Fertige Aufträge auszahlen, liefert die Zeilen fürs Ende */
function zahle() { melde.length = 0; save.ziele = save.ziele.filter(z => { if (z.ist < z.soll) return true; save.coins += z.lohn; save.fertig[z.id] = (save.fertig[z.id] ?? 0) + 1; melde.push(`${ZIELE[z.id].text(z.soll)}: +${z.lohn}`); return false }); fuellen(save.ziele, save.fertig) }
function finish() {
  ended = true; sheet('hint', false); const win = game.phase === 'win', n = save.cur, L = game.level, first = win && !tagLauf && !save.stars[n - 1], b = game.boss, sk = tagLauf ? 0 : save.stufe
  const stars = win ? 1 + (game.count >= L.par * .7 ? 1 : 0) + (game.count >= L.par * 1.15 ? 1 : 0) : 0, had = tagLauf ? 3 : save.stars[n - 1] ?? 0, wert = tagLauf ? 12 : n
  const way = b ? .6 + .4 * (1 - b.hp / b.max) : .6 * game.dist / L.bossAt, tag1 = tagLauf && win && save.tag.sieg !== heute(), sk1 = win && sk > (save.sk[n - 1] ?? 0)
  const coins = Math.max(3, Math.round(((win ? META.win(wert) * (first ? 1 : META.repeat) * (1 + .5 * sk) + Math.max(0, stars - had) * META.star : META.win(wert) * META.failShare * way) + (tag1 ? 150 : 0) + (sk1 ? 60 * sk : 0))))
  if (win) { zaehle('stern', Math.max(0, stars - had)); if (!game.lost.gate) zaehle('rein') } zaehle('gross', gross); ende(game)
  save.coins += coins; if (tagLauf) { if (save.tag.d !== heute()) { save.tag.d = heute(); save.tag.best = 0 } if (win) { save.tag.best = Math.max(save.tag.best, game.count); save.tag.sieg = heute() } }
  else if (win) { save.stars[n - 1] = Math.max(had, stars); if (sk1) save.sk[n - 1] = sk; if (first) { if ((n < 5 || n % 2 === 0) && Object.keys(save.runes).length + save.owed < Object.keys(RUNES).length) save.owed++; save.cur = n + 1; save.stufe = 0 } }
  zahle(); store(); $('#end').classList.toggle('aus', !win)
  $('#et').textContent = win ? 'Sieg!' : 'Gefallen'
  $('#es').textContent = win ? `${game.count} Leute übrig` : b ? b.kind === 'horde' ? `Nur noch ${b.hp} Gegner` : `${b.name} hatte noch ${Math.ceil(b.hp / b.max * 100)} %` : `${Math.round(game.dist / L.bossAt * 100)} % geschafft`
  $('#stars').innerHTML = win && !tagLauf ? starRow(stars) : ''
  const neu = first ? TROOP_IDS.filter(k => TROOPS[k].unlock > 0 && TROOPS[k].unlock === done()) : [], two = first && done() === META.secondSlot
  $('#loot').innerHTML = `<b>${ico('muenze')}+${coins}</b>${neu.length ? `Neue Truppe: ${TROOPS[neu[0]].name}` : two ? 'Du kannst jetzt zwei Truppen mitnehmen' : tagLauf && win ? `Bester Lauf heute: ${save.tag.best} Leute` : sk1 ? `Schädelstufe ${sk} geschafft` : win && stars < 3 ? `Drei Sterne ab ${Math.ceil(L.par * 1.15)} Leuten` : ''}`
  const L0 = (Object.entries(game.lost) as [Cause, number][]).sort((a, b) => b[1] - a[1])[0]; $('#tip').hidden = win || !L0; if (!win && L0) $('#tip').innerHTML = `<b>${WHY[L0[0]][0]}: ${Math.round(L0[1])} Leute verloren</b>${WHY[L0[0]][1]}`
  $('#ez').innerHTML = melde.map(m => `<div>${m}</div>`).join('')
  $('#again').textContent = win ? 'Weiter' : 'Nochmal'; $('#toTroops').classList.toggle('neu', canBuy() || neu.length > 0 || two); sheet('end', true); snd.mood = 'off'
}
const price = (l: number, list: number[]) => l >= META.maxLevel ? 0 : list[l - 1]
const canBuy = () => TROOP_IDS.some(k => open(k) && price(save.lv[k], META.cost) && save.coins >= price(save.lv[k], META.cost)) || (!!price(save.camp, META.campCost) && save.coins >= price(save.camp, META.campCost))
const starRow = (n: number) => [1, 2, 3].map(i => `<svg class="${i <= n ? 'y' : ''}" viewBox="0 0 24 24"><path d="M12 2l3 6.500 7 .9-5.200 4.900 1.400 7L12 17.900l-6.200 3.400 1.400-7L2 9.400l7-.9z"/></svg>`).join('')
const WHY: Record<Cause, [string, string]> = {
  foe: ['Gegner', 'Deine Armee war zu klein. Nimm am Anfang die Tore, die am meisten bringen.'], gate: ['Rote Tore', 'Halbiert wird die ganze Armee. Früh auf die andere Seite.'], saw: ['Sägen', 'Warte, bis das Blatt zur Seite fährt, dann dahinter vorbei.'], rock: ['Felsen', 'Die rote Spur zeigt, wo der Felsen rollt.'], fire: ['Feuerroste', 'Sie glühen kurz vor, bevor sie brennen.'],
  fence: ['Sperren', 'Früh darauf schießen oder um sie herum.'], barrel: ['Gerammte Fässer', 'Nur ansteuern, was du rechtzeitig zerschießen kannst.'], bomb: ['Pulverfässer', 'Von weitem sprengen oder Abstand halten.'], log: ['Rollende Stämme', 'Die rote Fläche meiden. Die Lücke wechselt jedes Mal die Seite.'], pit: ['Offene Gräber', 'Die ganze Breite der Armee muss vorbeipassen. Auf dem Steg in der Mitte bleiben.'],
  hex: ['Flüche', 'Raus aus dem lila Kreis oder den Hexer zuerst treffen.'], guard: ['Der Wächter', 'Er bricht durch, wenn er zu langsam fällt. Du brauchst vorher mehr Leute.'], chase: ['Seelensturm', 'Er holt auf, sobald dich eine Horde bremst. Fässer sprengen und stärker ankommen.'], boss: ['Der Boss', 'Rote Flächen verlassen, bevor sie sich füllen.'],
  shot: ['Beschuss', 'Bleib in Bewegung. Jeder Schuss zielt auf den Punkt, an dem du gerade stehst.'], breach: ['Durchbruch', 'Bei drei Bahnen: rechtzeitig dorthin wechseln, wo die Horde durchkommt.'], cart: ['Pulverkarren', 'Er platzt, wenn die Armee zu viele Treffer kassiert.'],
}
/** Wer stärker ausgebaut ist als für das Level gedacht, trifft auf zähere Gegner. Aufwerten lohnt trotzdem */
function veteran(L: Level, m: Meta): Level {
  const typ = 1 + .1 * Math.floor(((L.n || done() + 1) - 1) * .5), own = m.squad.reduce((s, k) => s + 1 + .1 * (m.lv[k] - 1), 0) / m.squad.length, k = 1 + .9 * Math.max(0, own / typ - 1)
  return k === 1 ? L : { ...L, power: L.power * k, end: { ...L.end, hp: Math.round(L.end.hp * k) }, events: L.events.map(e => e.type === 'guard' || e.type === 'flee' ? { ...e, hp: Math.round(e.hp * k) } : e) }
}

// ── Menü ── drei Seiten: Start, Lager, Karte. Dazu Aufträge
let paused = false
const SEITEN = ['menu', 'lager', 'karte', 'ziele']
function page0(id: string) {
  for (const p of SEITEN) sheet(p, p === id); if (!id) return; for (const g of document.querySelectorAll('.geld b')) g.textContent = String(save.coins)
  ;({ menu: drawHome, lager: drawLager, karte: drawMap, ziele: drawZiele } as Record<string, () => void>)[id]()
}
const maxStufe = (n: number) => save.stars[n - 1] ? Math.min(3, (save.sk[n - 1] ?? 0) + 1) : 0
/** Womit man rechnen muss, in höchstens zwei kurzen Schildern */
function vorschau(l: Level) {
  const k: Record<string, number> = {}; for (const e of l.events) { if (e.type === 'pack') k[e.kind] = (k[e.kind] ?? 0) + e.n; else if (e.type === 'hold') for (const w of e.waves) k[w.kind] = (k[w.kind] ?? 0) + w.n; else k[e.type] = (k[e.type] ?? 0) + 1 }
  const all = (k.grunt ?? 0) + (k.spear ?? 0) + (k.shield ?? 0) + (k.runner ?? 0), T: [boolean, string][] = [[(k.spear ?? 0) > all * .16, 'Speere: nimm Schützen'], [(k.shield ?? 0) > all * .06, 'Schilde: nimm Schwerter'], [!!k.shaman, 'Hexer'], [(k.saw ?? 0) + (k.log ?? 0) > 5, 'Viele Fallen'], [!!k.siege, 'Beschuss'], [!!k.chase, 'Seelensturm']]
  return T.filter(x => x[0]).slice(0, 2).map(x => `<span>${x[1]}</span>`).join('')
}
const stufen = (n: number) => { const m = maxStufe(n); return m ? `<button class="stufe" aria-label="Schädelstufe ${save.stufe}">${[1, 2, 3].map(i => img[`./gfx/icon-schaedel.webp`] ? ico('schaedel').replace('<img', `<img class="${i <= save.stufe ? 'an' : ''}"`) : '').join('')}</button>` : '' }
function drawHome() {
  const n = save.cur, l = levelOf(n), d = done()
  $('#lt').textContent = `${n}. ${l.name}`; $('#lp').textContent = l.idee ?? ''; $('#chips').innerHTML = (save.stars[n - 1] ? `<div class="stars">${starRow(save.stars[n - 1])}</div>` : '') + (maxStufe(n) ? stufen(n) : vorschau(l))
  $<HTMLButtonElement>('#prev').disabled = n < 2; $<HTMLButtonElement>('#next').disabled = !avail(n + 1)
  $('#squad').innerHTML = save.squad.map(k => `<button data-s="lager" aria-label="${TROOPS[k].name}"><img src="${pic(k)}" alt=""></button>`).join('') + (save.squad.length < 2 && d >= META.secondSlot ? '<button class="leer neu" data-s="lager">Zweite Truppe wählen</button>' : '')
  $('#fuss [data-s=lager]').classList.toggle('neu', canBuy()); $('#tag').hidden = d < 2; $('#tag').classList.toggle('neu', save.tag.sieg !== heute()); $('#extra [data-s=ziele]').classList.toggle('neu', false)
}
const go = (dir: number) => { const n = save.cur + dir; if (n < 1 || !avail(n)) return; save.cur = n; save.stufe = 0; store(); snd.play('ui'); home() }
const wechsle = () => { save.stufe = (save.stufe + 1) % (maxStufe(save.cur) + 1); store(); snd.play('ui') }
$('#prev').addEventListener('click', () => { snd.unlock(); go(-1) }); $('#next').addEventListener('click', () => { snd.unlock(); go(1) })
$('#play').addEventListener('click', () => { snd.unlock(); reset(); begin() })
$('#tag').addEventListener('click', () => { snd.unlock(); tagLauf = true; reset(); begin() })
$('#menu').addEventListener('click', e => { const t = e.target as HTMLElement; if (t.closest('.stufe')) { wechsle(); drawHome(); return } const s = t.closest<HTMLElement>('[data-s]')?.dataset.s; if (s) { snd.unlock(); snd.play('ui'); page0(s) } })
for (const b of document.querySelectorAll('.zur')) b.addEventListener('click', () => { snd.play('ui'); home() })

const FARBE = { bow: '#2f7a4d', sword: '#2470a0', knight: '#b9791b', mage: '#8a3570', camp: '#b0432c' }
function drawLager() {
  const two = done() >= META.secondSlot, kauf = (k: string, l: number, list: number[], t: string) => { const p = price(l, list); return p ? `<button class="kauf" data-buy="${k}" ${save.coins < p ? 'disabled' : ''}>${t}${ico('muenze')}${p}</button>` : '<button class="kauf" disabled>Voll</button>' }, pips = (l: number) => `<div class="st">${Array.from({ length: META.maxLevel }, (_, i) => `<i class="${i < l ? 'y' : ''}"></i>`).join('')}</div>`
  $('#lager .roll').innerHTML = `<p>${two ? 'Zwei Truppen ziehen mit dir in die Schlacht.' : 'Eine Truppe zieht mit. Ab dem ersten Sieg sind es zwei.'}</p>` + TROOP_IDS.map(k => { const T = TROOPS[k], ok = open(k), l = save.lv[k], da = save.squad.includes(k), nx = T.perks.map((x, i) => [x, META.perkAt[i]] as const).find(x => l < x[1])
    return `<section class="trupp${ok ? '' : ' zu'}${da ? ' da' : ''}" style="--c:${FARBE[k]}"><img src="${pic(k)}" alt=""><div><h1>${T.name}</h1>${ok ? pips(l) : ''}<p>${ok ? T.text + (nx ? ` Stufe ${nx[1]}: ${nx[0]}.` : '') : `Kommt nach Level ${T.unlock} dazu.`}</p>${ok ? `<div class="tasten"><button class="pick${da ? ' da' : ''}" data-pick="${k}">${da ? 'Dabei' : 'Nehmen'}</button>${kauf(k, l, META.cost, '')}</div>` : ''}</div></section>` }).join('') +
    `<section class="trupp" style="--c:${FARBE.camp}"><img src="${pic('camp')}" alt=""><div><h1>Hauptmann</h1>${pips(save.camp)}<p>Bringt je Stufe einen Kämpfer mehr zum Start mit.</p><div class="tasten">${kauf('camp', save.camp, META.campCost, '')}</div></div></section>` +
    `<h2>Runen</h2><p>Zwei sind im Kampf aktiv. Tippe zum Tauschen. Neue bekommst du für Siege.</p><div class="runen">${(Object.keys(RUNES) as RuneId[]).sort((a, b) => (save.runes[b] ? 1 : 0) - (save.runes[a] ? 1 : 0)).map(r => `<button ${save.runes[r] ? `data-rune="${r}"` : 'disabled'} class="${save.runes[r] ? save.aktiv.includes(r) ? 'an' : '' : 'fehlt'}"><svg viewBox="0 0 24 40"><path d="${GLYPH[r]}"/></svg><h1>${RUNES[r].name}</h1><p>${RUNES[r].text}</p>${save.aktiv.includes(r) ? '<b>aktiv</b>' : ''}</button>`).join('')}</div>`
}
$('#lager .roll').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!b) return; snd.unlock(); const k = b.dataset.buy, t = b.dataset.pick as TroopId | undefined, y = $('#lager .roll').scrollTop
  if (k) { const camp = k === 'camp', p = camp ? price(save.camp, META.campCost) : price(save.lv[k as TroopId], META.cost); if (!p || save.coins < p) return; save.coins -= p; if (camp) save.camp++; else save.lv[k as TroopId]++; snd.play('buy') }
  const ru = b.dataset.rune as RuneId | undefined; if (ru) { save.aktiv = save.aktiv.includes(ru) ? save.aktiv.filter(x => x !== ru) : [...save.aktiv, ru].slice(-RUNEN_AKTIV); snd.play('ui') }
  if (t) { const max = done() >= META.secondSlot ? 2 : 1; if (save.squad.includes(t)) { if (save.squad.length > 1) save.squad = save.squad.filter(x => x !== t) } else save.squad = [...save.squad, t].slice(-max); snd.play('ui') }
  store(); page0('lager'); $('#lager .roll').scrollTop = y
})
function drawMap() {
  const d = done(), r = $('#karte .roll'), n = save.cur
  r.innerHTML = `<div id="feld"><h2>Feldzug</h2><p>${d < 10 ? 'Öffnet sich, wenn Wurzelgrimm gefallen ist' : `Level ${Math.max(11, d + 1)} wartet. Jedes hat eine eigene Lage, es wird immer schwerer`}</p>${d < 10 ? '' : `<div><button class="pick" data-l="${Math.max(11, n - 1)}">Zurück</button><button class="kauf pick" data-l="${d + 1}">Neuestes</button><button class="pick" data-l="${Math.min(d + 1, Math.max(11, n + 1))}">Vor</button></div>`}</div><div class="welt"><img src="${karteUrl}" alt="" width="780" height="3362">${orte.map(([x, y], i) => { const k = i + 1, ok = avail(k), s = save.stars[i] ?? 0; return `<button class="ort${ok ? '' : ' zu'}" data-l="${k}" ${ok ? '' : 'disabled'} style="left:${x}%;top:${y}%"><span>${k}</span>${s ? `<div class="stars">${starRow(s)}</div>` : ''}${save.sk[i] ? `<div class="sk">${ico('schaedel').repeat(save.sk[i])}</div>` : ''}${k === n ? `<img class="held" src="${pic('camp')}" alt="">` : ''}</button>` }).join('')}</div>`
  drawWahl(); const w = r.querySelector<HTMLElement>('.welt')!, h = w.clientWidth * 3362 / 780; r.scrollTop = n > 10 ? 0 : w.offsetTop + h * orte[n - 1][1] / 100 - r.clientHeight * .42
}
function drawWahl() { const n = save.cur, l = levelOf(n); $('#wahl').innerHTML = `<h1>${n}. ${l.name}</h1><p>${l.idee ?? ''}</p><div id="chips">${maxStufe(n) ? stufen(n) : ''}${vorschau(l)}</div><button class="los">Los!</button>` }
$('#karte .roll').addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-l]'); if (!b) return; snd.unlock(); snd.play('ui'); const n = +b.dataset.l!, y = $('#karte .roll').scrollTop; if (!avail(n)) return; save.cur = n; save.stufe = 0; store(); drawMap(); $('#karte .roll').scrollTop = y })
$('#wahl').addEventListener('click', e => { const t = e.target as HTMLElement; if (t.closest('.stufe')) { wechsle(); drawWahl() } else if (t.closest('.los')) { snd.unlock(); reset(); begin() } })
function drawZiele() {
  $('#ziele .roll').innerHTML = '<p>Zählen über alle Läufe. Der Lohn kommt am Ende des Laufs.</p>' + save.ziele.map(z => `<div class="ziel"><span><b>${ZIELE[z.id].text(z.soll)}</b><small>${z.ist} von ${z.soll}</small><span class="balken"><i style="width:${Math.round(z.ist / z.soll * 100)}%"></i></span></span><em>${ico('muenze')}${z.lohn}</em></div>`).join('') +
    (done() < 2 ? '' : `<h2>Tagesschlacht</h2><p>Jeden Tag ein anderes Level. Der erste Sieg des Tages bringt 150 Münzen extra.${save.tag.d === heute() && save.tag.best ? ` Dein bester Lauf heute: ${save.tag.best} Leute.` : ''}</p>`)
}
// Seitliches Wischen wechselt auf dem Startbild das Level
{ let x0 = 0; $('#tafel').addEventListener('pointerdown', e => { x0 = e.clientX }); $('#tafel').addEventListener('pointerup', e => { const d = e.clientX - x0; if (Math.abs(d) > 45) go(d < 0 ? 1 : -1) }) }

$('#toTroops').addEventListener('click', () => { snd.unlock(); if (save.owed) showRunes(); else { home(); page0('lager') } }); $('#toMap').addEventListener('click', () => { snd.unlock(); if (save.owed) showRunes(); else { home(); page0('karte') } })

// Runen: 1 von 3
const GLYPH: Record<RuneId, string> = { herz: 'M6 2V38M6 14L19 3M6 26L19 15', donner: 'M6 2V38M6 10L18 20L6 30', kette: 'M12 2V38M4 14L20 26', ruf: 'M6 2V38M6 2L18 11L6 20L18 29L6 38', schild: 'M7 38V2L18 13', glut: 'M18 3L6 20L18 37', zugabe: 'M3 4L21 36M21 4L3 36', rausch: 'M6 2V38M6 3L18 13M6 15L18 25' }
function showRunes() {
  const free = (Object.keys(RUNES) as RuneId[]).filter(r => !save.runes[r]); if (!free.length) { save.owed = 0; save.coins += 80; store(); home(); return }
  const pick: RuneId[] = []; while (pick.length < 3 && free.length) pick.push(free.splice(Math.floor(Math.random() * free.length), 1)[0])
  $('#runes').innerHTML = pick.map(r => `<button data-r="${r}" style="--c:${['#2470a0', '#b0432c', '#8a3570'][pick.indexOf(r)]}"><h1>${RUNES[r].name}</h1><p>${RUNES[r].text}</p><svg viewBox="0 0 24 40"><path d="${GLYPH[r]}"/></svg></button>`).join(''); $('#runes').insertAdjacentHTML('afterbegin', '<h1>Wähle eine Rune</h1><p>Zwei können gleichzeitig aktiv sein. Tauschen kannst du im Lager.</p>'); sheet('end', false); sheet('runes', true); snd.play('ui')
}
$('#runes').addEventListener('click', e => { const r = (e.target as HTMLElement).closest<HTMLElement>('[data-r]')?.dataset.r as RuneId; if (!r) return; save.runes[r] = 1; if (save.aktiv.length < RUNEN_AKTIV) save.aktiv.push(r); else { save.aktiv = [save.aktiv[1], r] } save.owed = Math.max(0, save.owed - 1); store(); snd.play('buy'); if (save.owed) showRunes(); else home() })
$('#again').addEventListener('click', () => { snd.unlock(); if (game.phase === 'win') { if (save.owed) showRunes(); else home() } else { reset(); begin() } })
// Zurück-Taste in der App: schließt das Oberste. false = ganz oben, dann verlässt sie das Spiel
Object.assign(window, { zurueck: () => {
  const on = (id: string) => $('#' + id).classList.contains('on')
  if (on('setup')) setup(false); else if (on('runes')) return false; else if (on('end')) { if (save.owed) showRunes(); else home() } else if (running()) setup(true); else if (on('lager') || on('karte') || on('ziele')) home(); else return false
  return true
} })
const fpsEl = $('#fps'), showFps = () => { fpsEl.hidden = !save.fps }; showFps()
// Einstellungen, im Lauf zugleich Pause
const running = () => (game.phase === 'run' || game.phase === 'boss') && !view.stage
function setup(on: boolean) {
  const run = running(); paused = on && run; $('#st').textContent = run ? 'Pause' : 'Einstellungen'; $('#back').textContent = run ? 'Weiter' : 'Fertig'; $('#quit').hidden = !run; $('#ver').textContent = `Version ${__V__}`; $('#ver').hidden = $('#daten').hidden = run; $('#daten span').textContent = anzahl() ? `${anzahl()} Läufe` : 'noch keine'; drawSetup(); sheet('setup', on); drag = null; if (run) snd.mood = on ? 'off' : 'march'
}
const drawSetup = () => { for (const b of document.querySelectorAll<HTMLElement>('#setup [data-o]')) { const k = b.dataset.o as 'muted' | 'still' | 'fps', an = k === 'fps' ? save.fps : !save[k]; b.classList.toggle('an', an); b.setAttribute('aria-pressed', String(an)) } }
$('#setup').addEventListener('click', e => { const k = (e.target as HTMLElement).closest<HTMLElement>('[data-o]')?.dataset.o as 'muted' | 'still' | 'fps' | undefined; if (!k) return; save[k] = !save[k]; snd.unlock(); snd.setMuted(save.muted); showFps(); if (k === 'still') buzz(40); snd.play('ui'); store(); drawSetup() })
$('#daten').addEventListener('click', async () => { if (!anzahl()) return; snd.play('ui'); const { ziele: _z, muted: _m, still: _s, ...stand } = save, w = await teilen(await packen(stand)); $('#daten span').textContent = w === 'kopiert' ? 'Kopiert, jetzt einfügen' : w ? 'Bereit' : 'Ging leider nicht' })
$('#pause').addEventListener('click', () => { snd.play('ui'); setup(true) }); $('#gear').addEventListener('click', () => { snd.unlock(); snd.play('ui'); setup(true) }); $('#back').addEventListener('click', () => { snd.unlock(); setup(false) }); $('#quit').addEventListener('click', () => { snd.play('ui'); home() })

// ── Steuerung: relativ zum Finger, an der Fahrbahnkante sofort umkehrbar ──
let drag: { id: number; x: number } | null = null
const keys = new Set<string>()
const move = (px: number) => { game.targetX = Math.max(-game.limit, Math.min(game.limit, game.targetX + px * view.unitsPerPixel * CFG.steer.sensitivity)) }
canvas.addEventListener('pointerdown', e => { snd.unlock(); drag = { id: e.pointerId, x: e.clientX }; try { canvas.setPointerCapture(e.pointerId) } catch { /* egal */ } })
canvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' && game.phase !== 'ready') { game.targetX = Math.max(-game.limit, Math.min(game.limit, (e.clientX - innerWidth / 2) * view.unitsPerPixel * 1.1)); return }
  if (!drag || drag.id !== e.pointerId) return
  move(e.clientX - drag.x); drag.x = e.clientX
})
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (drag?.id === (e as PointerEvent).pointerId) drag = null })
addEventListener('keydown', e => {
  if (['a', 'd', 'A', 'D', 'ArrowLeft', 'ArrowRight'].includes(e.key)) { snd.unlock(); keys.add(e.key.toLowerCase()); e.preventDefault() }
  if ((e.key === ' ' || e.key === 'Enter') && !(document.activeElement instanceof HTMLButtonElement)) { snd.unlock(); if (ended && game.phase === 'lose') { reset(); begin() } else if ($('#menu').classList.contains('on') && !$('#setup').classList.contains('on') ) begin() }
})
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear())
addEventListener('resize', () => view.resize()); addEventListener('contextmenu', e => e.preventDefault())
document.addEventListener('visibilitychange', () => { if (document.hidden && running() && !paused) setup(true); if (document.hidden) void snd.ctx?.suspend(); else void snd.ctx?.resume() })

const timeScale = () => freeze > 0 ? .08 : slowmo > 0 ? .35 : 1
let prev = performance.now()
function frame(now: number) {
  requestAnimationFrame(frame)
  const real = Math.max(0, Math.min(.1, (now - prev) / 1000)); prev = now
  if (!paused) tick(real); view.render(game, paused ? 0 : real * timeScale(), real); hud(paused ? 0 : real)
}
function tick(real: number) {
  const k = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0)
  if (k) game.targetX += k * CFG.steer.keySpeed * real
  const dt = real * timeScale(); freeze = Math.max(0, freeze - real); slowmo = Math.max(0, slowmo - real)
  for (let left = dt; left > 1e-5; left -= 1 / 60) game.step(Math.min(left, 1 / 60))
  gross = Math.max(gross, game.count); takt(game, view.fps); if (game.phase === 'boss') snd.mood = 'boss'
  snd.power = Math.min(1, game.count / 160); snd.tick()
  if (endTimer > 1 && game.phase === 'win' && game.dist - game.rz > game.gateF + 3.4) endTimer = Math.min(endTimer, .5) // erst wenn der Letzte drin ist
  if (endTimer > 0) { endTimer -= real; if (endTimer <= 0 && !ended) finish() }
}
function hud(dt: number) {
  if (save.fps) { const t = `${view.fps} Bilder/s (tiefster Wert ${view.low}) · Stufe ${5 - view.quality} von 5`; if (fpsEl.textContent !== t) fpsEl.textContent = t }
  const d = game.count - shown; shown = Math.abs(d) < 1 ? game.count : shown + d * (1 - Math.exp(-14 * dt))
  pop *= Math.exp(-7 * dt)
  const p = view.project(game.x, 2.5, game.dist + game.rz * .8), t = String(Math.round(shown))
  if (t !== lastText) countTxt.textContent = lastText = t
  countEl.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y - 6).toFixed(1)}px)`; countEl.style.visibility = game.count > 0 && !ended && !(game.phase === 'win' && game.dist + game.rz > game.gateF - 6) ? 'visible' : 'hidden'
  countTxt.style.setProperty('--s', (1 + Math.abs(pop) * (pop > 0 ? .6 : .18)).toFixed(3)); countTxt.style.color = pop > .12 ? '#8ff3ff' : pop < -.12 ? '#ff8a9a' : '#fff'
  bar.style.transform = `scaleX(${Math.min(1, game.dist / game.level.bossAt).toFixed(3)})`
  if (flashV > 0) { flashV = flashV < .01 ? 0 : flashV * Math.exp(-11 * dt); flashEl.style.opacity = flashV.toFixed(3) }
  hurtV *= Math.exp(-5 * dt); hurt.style.opacity = hurtV.toFixed(2)
  { const h = game.hold, el = $('#ziel'); if (el.hidden === !!h) el.hidden = !h; if (h) { const eis = h.prize?.look === 'eis', t = h.prize ? eis ? 'Riese befreien' : 'Truhe knacken' : 'Bahnen halten', z = Math.max(0, Math.ceil(h.dur - h.t)) + ' s'; if ($('#ziel b').textContent !== t) { $('#ziel b').textContent = t; $<HTMLImageElement>('#ziel img').src = img[`./gfx/icon-${eis ? 'schaedel' : 'truhe'}.webp`] } if ($('#ziel i').textContent !== z) $('#ziel i').textContent = z } }
  if (game.prey) { const k = `scaleX(${Math.max(0, game.prey.hp / game.prey.max).toFixed(3)})`; $('#bh').style.transform = k; $('#bl').style.transform = k }
  if (game.elite && !game.boss) { const k = `scaleX(${Math.max(0, game.elite.hp / game.elite.max).toFixed(3)})`; $('#bh').style.transform = k; $('#bl').style.transform = k }
  if (game.boss) { const k = `scaleX(${Math.max(0, game.boss.hp / game.boss.max).toFixed(3)})`; $('#bh').style.transform = k; $('#bl').style.transform = k; if (game.boss.kind === 'horde') { const q = `Letzte Horde: ${game.boss.hp}`; if ($('#bn').textContent !== q) $('#bn').textContent = q } }
  lostT += dt; if (lostT > .3) { if (lostSum >= 1) float('−' + Math.round(lostSum), game.x + 1, game.dist, '#ff8a9a', 34); lostSum = 0; lostT = 0 }
  for (const f of floats) { f.t += dt; const k = f.t / .9; f.el.style.opacity = k >= 1 ? '0' : String(Math.min(1, (1 - k) * 2.5)); if (k < 1) f.el.style.transform = `translate(${f.x}px,${f.y - 70 * k}px) translate(-50%,-50%) scale(${(k < .15 ? .5 + k * 5 : 1.25 - Math.min(.25, (k - .15))).toFixed(2)})` }
}
if (new URLSearchParams(location.search).has('test')) Object.assign(window, { G: { page0, setup, lane, save, home, levelOf, finish, packen, begin2: () => { reset(); begin() }, showRunes, snd, game, view, tick, hud, reset, begin } })
// Erst alles laden, dann loslegen
Promise.race([Promise.all([document.fonts.load('40px Schrift'), document.fonts.load('40px Logo')]), new Promise(r => setTimeout(r, 1200))]).catch(() => 0).then(() => view.load()).then(() => view.setPlace(levelOf(save.cur).place ?? 'damm')).then(() => {
  for (const [q, k] of [['.geld img', 'muenze'], ['[data-s=lager] img, #toTroops img', 'lager'], ['[data-s=karte] img, #toMap img', 'karte'], ['[data-s=ziele] img', 'truhe'], ['#tag img', 'fahne']]) for (const i of document.querySelectorAll<HTMLImageElement>(q)) if (!i.closest('#squad')) i.src = img[`./gfx/icon-${k}.webp`]
  $('#load').remove(); if (save.owed) { reset(); showRunes() } else home(); prev = performance.now(); requestAnimationFrame(frame); (window as unknown as { ready: boolean }).ready = true
}).catch(e => { $('#load').textContent = 'Das Spiel konnte nicht laden. Bitte Seite neu öffnen.'; console.error(e) })
