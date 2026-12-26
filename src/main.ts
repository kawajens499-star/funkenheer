import './style.css'
declare const __V__: number // Versionsnummer aus app/version.json, eingesetzt beim Bauen
import { CFG, META, RUNES, TROOPS, TROOP_IDS, newMeta, type Level, type Meta, type Reward, type RuneId, type TroopId, type PlaceId } from './config.ts'
import { HAND, handmade } from './hand.ts'
import { build, endless, WORLD1 } from './gen.ts'
import fixed from './levels.json'
const ports = import.meta.glob('./gfx/port-*.webp', { eager: true, import: 'default' }) as Record<string, string>
import { lane } from '../tests/bots.ts'
import { Game, type Cause, type Panel } from './game.ts'
import { View } from './view.ts'
import { Sound } from './audio.ts'

const $ = <E extends HTMLElement = HTMLElement>(s: string) => document.querySelector<E>(s)!
// ── Spielstand ── bleibt auf dem Gerät. stars[n-1] = Sterne je Level, owed = Runen, die noch gewählt werden dürfen
const save = { ...newMeta(), stars: [] as number[], coins: 0, owed: 0, muted: false, still: false, fps: false, cur: 1, neu: [2, 3] }
try { const old = JSON.parse(localStorage.getItem('funkenheer.v2') ?? 'null') ?? (({ muted, fps }) => ({ muted: !!muted, fps: !!fps }))(JSON.parse(localStorage.getItem('funkenheer.v1') ?? '{}')); Object.assign(save, old); save.lv = { ...newMeta().lv, ...save.lv }; save.squad = save.squad.filter(k => k in TROOPS); if (!save.squad.length) save.squad = ['bow'] } catch { /* ohne Speicher spielbar */ }
const store = () => { try { localStorage.setItem('funkenheer.v2', JSON.stringify(save)) } catch { /* egal */ } }
const levels = new Map<number, Level>()
const levelOf = (n: number): Level => { let l = levels.get(n); if (!l) levels.set(n, l = n > 10 ? endless(n) : HAND.some(h => h.n === n) ? handmade(HAND.find(h => h.n === n)!) : (fixed as unknown as Level[]).find(x => x.n === n) ?? build(WORLD1[n - 1], 3)); return l }
// Geschafft zählt nur ohne Lücke. Die beiden neuen Musterlevel sind zum Ausprobieren immer offen
const done = () => { let i = 0; while (save.stars[i]) i++; return i }, avail = (n: number) => n >= 1 && (n <= done() + 1 || n <= 3), open = (k: TroopId) => done() >= TROOPS[k].unlock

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
  const fx = view.fx
  if (e === 'kill' && ref === 'brute') snd.play('bigKill', x); else if (!(e === 'kill' && String(ref) in TROOPS)) snd.play(e, x, n)
  switch (e) {
    case 'slash': { if (game.count > 60 && Math.random() < .55) break; const c = game.fury > 0 ? 0xffd24a : [0xe8f8ff, 0xffa040, 0xa9c4ff][n]; fx.slash(x, -f, c, ref === 'knight' ? 1.15 : 1); break }
    case 'burst': fx.burst(x, -f, game.fury > 0 ? 0xffc02e : [0x59d8ff, 0xff8a2a, 0x8fa8ff][n]); view.shake(.04); break
    case 'block': fx.block(x, -f); break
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
    case 'win': endTimer = 5.2; setTimeout(() => snd.play('gateOpen'), 700); bossEl.classList.remove('on'); for (let k = 0; k < 6; k++) setTimeout(() => { if (game.phase === 'win') { fx.motes(game.x + (Math.random() - .5) * 6, 3, -game.dist - 4, 10, 2, [0xffd23d, 0x6fe8ff, 0xff7ad0][k % 3]); fx.sparks(game.x + (Math.random() - .5) * 8, 3.5, -game.dist - 3, 26, 9, [0xffd23d, 0x6fe8ff, 0xff7ad0][k % 3], 1.3); fx.flash((Math.random() - .5) * 8, 4, -game.dist - 3, 3.5, 0xffe9a0) } }, 700 + k * 380); break
    case 'defeat': endTimer = .55; view.shake(.8); slowmo = .3; flash(.4, '#ff2a4a'); buzz(180); break
  }
}
// Kurzer Lichtblitz über das ganze Bild
const flashEl = $('#flash'); let flashV = 0
function flash(v: number, c: string) { if (v < flashV) return; flashV = v; flashEl.style.background = c }

// ── Ablauf ── Karte → Level → Ende → Rune → Karte
const sheet = (id: string, on: boolean) => $('#' + id).classList.toggle('on', on)
function reset() {
  paused = false; const meta: Meta = { squad: save.squad, lv: save.lv, camp: save.camp, runes: save.runes }, L = veteran(levelOf(save.cur), meta)
  game.reset(L, meta); view.squad = save.squad; view.reset(); view.setMood(L.mood, L.bossAt); void view.setPlace(L.place ?? 'damm'); ended = false; endTimer = 0; slowmo = freeze = 0; shown = game.count; hurtV = 0; lostSum = 0; drag = null
  for (const f of floats) f.t = 9
  sheet('end', false); sheet('troops', false); sheet('runes', false); sheet('setup', false); bossEl.classList.remove('on'); $('#top').classList.remove('off'); snd.mood = 'off'
}
function begin() { if (game.phase !== 'ready' || $('#load')) return; game.start(); view.stage = false; page0(''); snd.mood = 'march'; if (!done()) { sheet('hint', true); setTimeout(() => sheet('hint', false), 3200) } }
function home() { reset(); drawHome(); page0('menu'); view.stage = true }
function finish() {
  ended = true; sheet('hint', false); const win = game.phase === 'win', n = save.cur, L = game.level, first = win && !save.stars[n - 1], b = game.boss
  const stars = win ? 1 + (game.count >= L.par * .7 ? 1 : 0) + (game.count >= L.par * 1.15 ? 1 : 0) : 0, had = save.stars[n - 1] ?? 0
  const way = b ? .6 + .4 * (1 - b.hp / b.max) : .6 * game.dist / L.bossAt
  const coins = Math.max(3, Math.round((win ? META.win(n) * (first ? 1 : META.repeat) + Math.max(0, stars - had) * META.star : META.win(n) * META.failShare * way) * (1 + .2 * (save.runes.beute ?? 0))))
  save.coins += coins; if (win) { save.neu = save.neu.filter(k => k !== n); save.stars[n - 1] = Math.max(had, stars); if (first) { save.owed++; if (avail(n + 1)) save.cur = n + 1 } } store()
  $('#et').textContent = win ? 'Sieg' : 'Gefallen'
  $('#es').textContent = win ? `${game.count} Leute übrig` : b ? b.kind === 'horde' ? `Nur noch ${b.hp} Gegner` : `${b.name} hatte noch ${Math.ceil(b.hp / b.max * 100)} %` : `${Math.round(game.dist / L.bossAt * 100)} % geschafft`
  $('#stars').innerHTML = win ? starRow(stars) : ''
  const neu = first ? TROOP_IDS.filter(k => TROOPS[k].unlock > 0 && TROOPS[k].unlock === done()) : [], two = first && done() === META.secondSlot
  $('#loot').innerHTML = `<b><i class="fk"></i>${coins}</b>${neu.length ? `Neu: ${TROOPS[neu[0]].name}` : two ? 'Du kannst jetzt zwei Truppen mitnehmen' : win && stars < 3 ? `Drei Sterne ab ${Math.ceil(L.par * 1.15)} Leuten` : ''}`
  const L0 = (Object.entries(game.lost) as [Cause, number][]).sort((a, b) => b[1] - a[1])[0]; $('#tip').hidden = win || !L0; if (!win && L0) $('#tip').innerHTML = `<b>${WHY[L0[0]][0]}: ${Math.round(L0[1])} Leute verloren</b>${WHY[L0[0]][1]}`
  $('#again').textContent = win ? 'Weiter' : 'Nochmal'; $('#toTroops').classList.toggle('new', canBuy() || neu.length > 0 || two)
  sheet('end', true); snd.mood = 'off'
}
const price = (l: number, list: number[]) => l >= META.maxLevel ? 0 : list[l - 1]
const canBuy = () => TROOP_IDS.some(k => open(k) && price(save.lv[k], META.cost) && save.coins >= price(save.lv[k], META.cost)) || (!!price(save.camp, META.campCost) && save.coins >= price(save.camp, META.campCost))

// Startbild: die Spielwelt selbst, davor die gewählten Truppen. Wischen oder Pfeile wechseln das Level
const starRow = (n: number) => [1, 2, 3].map(i => `<svg class="${i <= n ? 'y' : ''}" viewBox="0 0 24 24"><path d="M12 1l3.3 7.2 7.7.9-5.700 5.300 1.500 7.700L12 18.300l-6.800 3.800 1.500-7.700L1 9.100l7.700-.9z"/></svg>`).join('')
const pic = (k: string) => ports[`./gfx/port-${k}.webp`]
function drawHome() {
  const n = save.cur, l = levelOf(n), d = done()
  $('#ln').textContent = d || n > 1 ? `Level ${n}` : 'Funkenheer'; $('#lt').textContent = l.name; $('#ls').innerHTML = n <= d ? starRow(save.stars[n - 1]) : ''
  $('#lp').textContent = PLACE[l.place ?? 'damm'][0]; $<HTMLButtonElement>('#prev').hidden = n < 2; $<HTMLButtonElement>('#next').hidden = !avail(n + 1)
  $('#coins b').textContent = String(save.coins)
  const two = d >= META.secondSlot, plus = '<svg viewBox="0 0 40 40"><path d="M20 4v32M4 20h32"/></svg>'
  $('#squad').innerHTML = save.squad.map(k => `<button data-t="${k}" class="${save.coins >= (price(save.lv[k], META.cost) || 1e9) ? 'neu' : ''}"><img src="${pic(k)}" alt=""><b>${TROOPS[k].name}</b><small>Stufe ${save.lv[k]}</small></button>`).join('') + (save.squad.length < 2 ? `<button class="leer${two ? ' neu' : ''}" ${two ? 'data-t=""' : 'disabled'}>${two ? plus : ''}<b>${two ? 'Zweite Truppe' : ''}</b><small>${two ? 'wählen' : ''}</small></button>` : '')
  if (save.squad.length < 2 && !two) $('#squad .leer').remove()
}
const go = (dir: number) => { const n = save.cur + dir; if (!avail(n)) return; save.cur = n; store(); snd.play('ui'); home() }
$('#prev').addEventListener('click', () => { snd.unlock(); go(-1) }); $('#next').addEventListener('click', () => { snd.unlock(); go(1) })
$('#play').addEventListener('click', () => { snd.unlock(); reset(); begin() })

// ── Seiten der Leiste ──
const PLACE: Record<PlaceId, [string, string]> = { damm: ['Herbstdamm', '#17606b'], dorf: ['Mühldorf', '#8a5a1e'], friedhof: ['Alter Friedhof', '#3b4d5e'] }, ENDS = { horde: 'Letzte Horde', fort: 'Dornenwall', king: 'Dornenkönig', grimm: 'Wurzelgrimm' }
const WHY: Record<Cause, [string, string]> = {
  foe: ['Gegner', 'Deine Armee war zu klein. Nimm am Anfang die Tore, die am meisten bringen.'], gate: ['Rote Tore', 'Halbiert wird die ganze Armee. Früh auf die andere Seite.'], saw: ['Sägen', 'Warte, bis das Blatt zur Seite fährt, dann dahinter vorbei.'], rock: ['Felsen', 'Die rote Spur zeigt, wo der Felsen rollt.'], fire: ['Feuerroste', 'Sie glühen kurz vor, bevor sie brennen.'],
  fence: ['Sperren', 'Früh darauf schießen oder um sie herum.'], barrel: ['Gerammte Fässer', 'Nur ansteuern, was du rechtzeitig zerschießen kannst.'], bomb: ['Pulverfässer', 'Von weitem sprengen oder Abstand halten.'], log: ['Rollende Stämme', 'Die rote Fläche meiden. Die Lücke wechselt jedes Mal die Seite.'], pit: ['Offene Gräber', 'Die ganze Breite der Armee muss vorbeipassen. Auf dem Steg in der Mitte bleiben.'],
  hex: ['Flüche', 'Raus aus dem lila Kreis oder den Hexer zuerst treffen.'], guard: ['Der Wächter', 'Er bricht durch, wenn er zu langsam fällt. Du brauchst vorher mehr Leute.'], chase: ['Seelensturm', 'Er holt auf, sobald dich eine Horde bremst. Fässer sprengen und stärker ankommen.'], boss: ['Der Boss', 'Rote Flächen verlassen, bevor sie sich füllen.'],
}
/** Wer stärker ausgebaut ist als für das Level gedacht, trifft auf zähere Gegner. Aufwerten lohnt trotzdem */
function veteran(L: Level, m: Meta): Level {
  if (!L.hart) return L
  const typ = 1 + .1 * Math.floor((L.n - 1) * .5), own = m.squad.reduce((s, k) => s + 1 + .1 * (m.lv[k] - 1), 0) / m.squad.length * (1 + .08 * (m.runes.kraft ?? 0)) * (1 + .08 * (m.runes.tempo ?? 0)), k = 1 + .7 * Math.max(0, own / typ - 1)
  return k === 1 ? L : { ...L, power: L.power * k, end: { ...L.end, hp: Math.round(L.end.hp * k) }, events: L.events.map(e => e.type === 'guard' ? { ...e, hp: Math.round(e.hp * k) } : e) }
}
let paused = false, seite = 'menu'
/** Eine der vier Seiten zeigen, '' = keine (im Lauf) */
function page0(id: string) {
  if (id) seite = id; for (const p of ['menu', 'truppen', 'besitz', 'karte']) sheet(p, p === id); sheet('leiste', !!id); if (!id) return
  for (const b of document.querySelectorAll<HTMLElement>('#leiste [data-s]')) { b.classList.toggle('on', b.dataset.s === id); if (b.dataset.s === 'truppen') b.classList.toggle('neu', canBuy()); if (b.dataset.s === 'besitz') b.classList.toggle('neu', save.owed > 0); if (b.dataset.s === 'karte') b.classList.toggle('neu', done() > 0 && save.neu.length > 0) }
  $('#coins b').textContent = String(save.coins); if (id === 'menu') drawHome(); else if (id === 'truppen') drawList(); else if (id === 'besitz') drawOwned(); else drawMap()
}
$('#leiste nav').addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-s]'); if (!b) return; snd.unlock(); snd.play('ui'); page0(b.dataset.s!) })
function drawList() {
  $('#truppen').innerHTML = PAGES.map((k, i) => { const camp = k === 'camp', T = camp ? null : TROOPS[k], ok = camp || open(k), l = camp ? save.camp : save.lv[k], p = price(l, camp ? META.campCost : META.cost)
    return `<button data-p="${i}" class="${ok ? '' : 'zu'}" style="--c:${FIELD[k]}"><h1>${T ? T.name : 'Hauptmann'}</h1><p>${ok ? `Stufe ${l}` : `Frei nach Level ${T!.unlock}`}</p><div>${ok ? `<span class="pr ${p && save.coins >= p ? 'kann' : ''}">${p ? `<i class="fk"></i>${p}` : 'Höchste Stufe'}</span>` : ''}${!camp && save.squad.includes(k) ? '<em>dabei</em>' : ''}</div><img src="${pic(k)}" alt=""></button>` }).join('')
}
$('#truppen').addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-p]'); if (b) { snd.unlock(); snd.play('ui'); showTroops(+b.dataset.p!) } })
$('#squad').addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-t]'); if (!b) return; snd.unlock(); snd.play('ui'); const k = b.dataset.t as TroopId; if (k) showTroops(PAGES.indexOf(k)); else page0('truppen') })
function drawOwned() {
  const ids = (Object.keys(RUNES) as RuneId[]).sort((a, b) => (save.runes[b] ? 1 : 0) - (save.runes[a] ? 1 : 0))
  $('#besitz').innerHTML = `<p>Nach jedem neuen Sieg wählst du eine von drei. Sie wirken immer.</p>` + ids.map(r => { const n = save.runes[r] ?? 0; return `<div class="${n ? '' : 'fehlt'}"><svg viewBox="0 0 24 40"><path d="${GLYPH[r]}"/></svg><span><h1>${RUNES[r].name}</h1><p>${RUNES[r].text}</p></span><b>${n} / ${RUNES[r].max}</b></div>` }).join('')
}
function drawMap() {
  const top = Math.max(10, done() + 1)
  $('#karte').innerHTML = Array.from({ length: top }, (_, i) => { const n = i + 1, l = levelOf(n), [ort, c] = PLACE[l.place ?? 'damm'], ok = avail(n), s = save.stars[i] ?? 0; return `<button data-l="${n}" ${ok ? '' : 'disabled'} class="${ok ? '' : 'zu'}${n === save.cur ? ' hier' : ''}" style="--c:${c}"><span class="nr">${n}</span><span><h1>${l.name}</h1><p>${ort}, ${ENDS[l.end.kind]}</p></span>${save.neu.includes(n) ? '<em>Neu</em>' : s ? `<span class="stars">${starRow(s)}</span>` : ''}</button>` }).join('')
  $('#karte .hier')?.scrollIntoView({ block: 'center' })
}
$('#karte').addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-l]'); if (!b) return; snd.unlock(); snd.play('ui'); save.cur = +b.dataset.l!; store(); home() })

// Truppen: eine Truppe je Seite, das Feld trägt ihre Farbe
const PAGES = [...TROOP_IDS, 'camp'] as const, FIELD = { bow: '#3f7048', sword: '#23607f', knight: '#c08a24', mage: '#743457', camp: '#9c3f2c' }; let page = 0
function drawTroops(dir = 0) {
  const k = PAGES[page], two = done() >= META.secondSlot, camp = k === 'camp', l = camp ? save.camp : save.lv[k], p = price(l, camp ? META.campCost : META.cost), ok = camp || open(k), T = camp ? null : TROOPS[k], sel = !camp && save.squad.includes(k)
  $('#troops').style.setProperty('--c', FIELD[k]); $('#troops .fkn b').textContent = $('#coins b').textContent = String(save.coins)
  $('#tt').innerHTML = T ? `<h1>${T.name}</h1><p>${ok ? `${T.melee ? 'Nahkampf' : 'Fernkampf'}, Stufe ${l}` : `Frei nach Level ${T.unlock}`}</p>` : `<h1>Hauptmann</h1><p>Du startest mit ${levelOf(save.cur).start + (l - 1) * META.campStart + 3 * (save.runes.schar ?? 0)} Leuten</p>`
  if (dir || !$('#tp').firstChild) { $('#tp').style.setProperty('--d', dir * 60 + 'px'); $('#tp').innerHTML = `<img src="${pic(k)}" alt="" class="${camp ? '' : 'big'}${ok ? '' : ' lock'}">` }
  $('#tl').innerHTML = T ? `<p>${T.text}</p>` + (ok ? [T.perks.map((x, i) => [x, META.perkAt[i]] as const).find(x => l < x[1])].map(x => x ? `<p class="no">Ab Stufe ${x[1]}: ${x[0]}</p>` : '').join('') : '') : `<p>${(Object.keys(save.runes) as RuneId[]).map(r => RUNES[r].name + (save.runes[r]! > 1 ? ` ×${save.runes[r]}` : '')).join(', ') || 'Nach jedem neuen Sieg wählst du eine Rune.'}</p>`
  $('#tabs').innerHTML = PAGES.map((q, i) => `<button data-p="${i}" class="${i === page ? 'on' : ''}" aria-label="${q === 'camp' ? 'Hauptmann' : TROOPS[q].name}"><img src="${pic(q)}" alt=""></button>`).join('')
  $('#ta').innerHTML = !ok ? '<button disabled>Noch gesperrt</button>' : (T ? `<button data-pick="${k}" ${sel && save.squad.length < 2 ? 'disabled' : ''}>${sel ? save.squad.length > 1 ? 'Zu Hause lassen' : 'Ist dabei' : two && save.squad.length > 1 ? 'Eintauschen' : two ? 'Mitnehmen' : 'Auswählen'}</button>` : '') + (p ? `<button class="buy" data-buy="${k}" ${save.coins < p ? 'disabled' : ''}>${camp ? '1 Kämpfer mehr' : 'Aufwerten'}<br><i class="fk"></i>${p}</button>` : '<button disabled>Höchste Stufe</button>')
}
const turn = (to: number) => { const q = (to + PAGES.length) % PAGES.length; if (q === page) return; const d = to > page ? 1 : -1; page = q; snd.play('ui'); drawTroops(d) }
$('#tabs').addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-p]'); if (b) turn(+b.dataset.p!) })
$('#ta').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!b) return; snd.unlock(); const k = b.dataset.buy, t = b.dataset.pick as TroopId | undefined
  if (k) { const camp = k === 'camp', p = camp ? price(save.camp, META.campCost) : price(save.lv[k as TroopId], META.cost); if (!p || save.coins < p) return; save.coins -= p; if (camp) save.camp++; else save.lv[k as TroopId]++; snd.play('buy') }
  if (t) { const max = done() >= META.secondSlot ? 2 : 1; if (save.squad.includes(t)) { if (save.squad.length > 1) save.squad = save.squad.filter(x => x !== t) } else save.squad = [...save.squad, t].slice(-max); snd.play('ui') }
  store(); drawTroops()
})
const showTroops = (to = Math.max(0, PAGES.indexOf(save.squad[0]))) => { snd.unlock(); page = to; $('#tp').innerHTML = ''; drawTroops(); sheet('troops', true) }
$('#toTroops').addEventListener('click', () => { if (save.owed) { showRunes(); return } home(); page0('truppen') })
$('#shut').addEventListener('click', () => { snd.play('ui'); if (ended) sheet('troops', false); else if (seite === 'menu') home(); else { sheet('troops', false); page0(seite) } }); $('#toMap').addEventListener('click', () => { snd.unlock(); if (save.owed) showRunes(); else { home(); page0('karte') } })
// Seitliches Wischen blättert auf Startbild und Truppenseite
for (const [id, f] of [['menu', (d: number) => go(d)], ['troops', (d: number) => turn(page + d)]] as const) { let x0 = 0; const el = id === 'menu' ? window : $('#troops'), on = () => $('#' + id).classList.contains('on') && !$('#setup').classList.contains('on') && (id === 'troops' || !$('#troops').classList.contains('on')); el.addEventListener('pointerdown', e => { x0 = (e as PointerEvent).clientX }); el.addEventListener('pointerup', e => { const d = (e as PointerEvent).clientX - x0; if (on() && Math.abs(d) > 45) f(d < 0 ? 1 : -1) }) }

// Runen: 1 von 3
const GLYPH: Record<RuneId, string> = { tempo: 'M6 2V38M6 3L18 10L6 19L18 38', kraft: 'M5 38V4L19 14V38', schar: 'M6 2V38M6 2L18 11L6 20L18 29L6 38', tore: 'M3 4L21 36M21 4L3 36', riese: 'M6 2V38M6 10L18 20L6 30', pulver: 'M12 2V38M4 14L20 26', schutz: 'M7 38V2L18 13', rausch: 'M6 2V38M6 3L18 13M6 15L18 25', axt: 'M4 38V4L12 15L20 4V38', glut: 'M18 3L6 20L18 37', beute: 'M6 2V38M6 14L19 3M6 26L19 15' }
function showRunes() {
  const free = (Object.keys(RUNES) as RuneId[]).filter(r => (save.runes[r] ?? 0) < RUNES[r].max); if (!free.length) { save.owed = 0; save.coins += 80; store(); home(); return }
  const pick: RuneId[] = []; while (pick.length < 3 && free.length) pick.push(free.splice(Math.floor(Math.random() * free.length), 1)[0])
  $('#runes').innerHTML = pick.map(r => `<button data-r="${r}"><h1>${RUNES[r].name}</h1><p>${RUNES[r].text}</p><svg viewBox="0 0 24 40"><path d="${GLYPH[r]}"/></svg></button>`).join(''); sheet('runes', true); snd.play('ui')
}
$('#runes').addEventListener('click', e => { const r = (e.target as HTMLElement).closest<HTMLElement>('[data-r]')?.dataset.r as RuneId; if (!r) return; save.runes[r] = (save.runes[r] ?? 0) + 1; save.owed = Math.max(0, save.owed - 1); store(); snd.play('buy'); home() })
$('#again').addEventListener('click', () => { snd.unlock(); if (game.phase === 'win') { if (save.owed) showRunes(); else home() } else { reset(); begin() } })
// Zurück-Taste in der App: schließt das Oberste. false = ganz oben, dann verlässt sie das Spiel
Object.assign(window, { zurueck: () => {
  const on = (id: string) => $('#' + id).classList.contains('on')
  if (on('setup')) setup(false); else if (on('troops')) $('#shut').click(); else if (on('runes')) return false; else if (on('end')) { if (save.owed) showRunes(); else home() } else if (running()) setup(true); else if (!on('menu') && on('leiste')) page0('menu'); else return false
  return true
} })
const fpsEl = $('#fps'), showFps = () => { fpsEl.hidden = !save.fps }; showFps()
let taps = 0, tapT = 0; $('#title').addEventListener('click', () => { const n = Date.now(); taps = n - tapT < 600 ? taps + 1 : 1; tapT = n; if (taps >= 3) { taps = 0; save.fps = !save.fps; showFps(); store() } }) // dreimal auf den Titel tippen: Bildrate
// Einstellungen, im Lauf zugleich Pause
const running = () => (game.phase === 'run' || game.phase === 'boss') && !view.stage
function setup(on: boolean) {
  const run = running(); paused = on && run; $('#st').textContent = run ? 'Pause' : 'Einstellungen'; $('#back').textContent = run ? 'Weiter' : 'Fertig'; $('#quit').hidden = !run; $('#ver').textContent = `Version ${__V__}`; $('#ver').hidden = run; drawSetup(); sheet('setup', on); drag = null; if (run) snd.mood = on ? 'off' : 'march'
}
const drawSetup = () => { for (const b of document.querySelectorAll<HTMLElement>('#setup [data-o]')) { const k = b.dataset.o as 'muted' | 'still' | 'fps', an = k === 'fps' ? save.fps : !save[k]; b.classList.toggle('an', an); b.setAttribute('aria-pressed', String(an)) } }
$('#setup').addEventListener('click', e => { const k = (e.target as HTMLElement).closest<HTMLElement>('[data-o]')?.dataset.o as 'muted' | 'still' | 'fps' | undefined; if (!k) return; save[k] = !save[k]; snd.unlock(); snd.setMuted(save.muted); showFps(); if (k === 'still') buzz(40); snd.play('ui'); store(); drawSetup() })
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
  if ((e.key === ' ' || e.key === 'Enter') && !(document.activeElement instanceof HTMLButtonElement)) { snd.unlock(); if (ended && game.phase === 'lose') { reset(); begin() } else if ($('#menu').classList.contains('on') && !$('#setup').classList.contains('on') && !$('#troops').classList.contains('on')) begin() }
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
  if (game.phase === 'boss') snd.mood = 'boss'
  snd.power = Math.min(1, game.count / 160); snd.tick()
  if (endTimer > 0) { endTimer -= real; if (endTimer <= 0 && !ended) finish() }
}
function hud(dt: number) {
  if (save.fps) { const t = `${view.fps} Bilder/s (tiefster Wert ${view.low}) · Stufe ${5 - view.quality} von 5`; if (fpsEl.textContent !== t) fpsEl.textContent = t }
  const d = game.count - shown; shown = Math.abs(d) < 1 ? game.count : shown + d * (1 - Math.exp(-14 * dt))
  pop *= Math.exp(-7 * dt)
  const p = view.project(game.x, 2.5, game.dist + game.rz * .8), t = String(Math.round(shown))
  if (t !== lastText) countTxt.textContent = lastText = t
  countEl.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y - 6).toFixed(1)}px)`; countEl.style.visibility = game.count > 0 && !ended && !(game.phase === 'win' && game.dist > game.level.bossAt + 24) ? 'visible' : 'hidden'
  countTxt.style.setProperty('--s', (1 + Math.abs(pop) * (pop > 0 ? .6 : .18)).toFixed(3)); countTxt.style.color = pop > .12 ? '#8ff3ff' : pop < -.12 ? '#ff8a9a' : '#fff'
  bar.style.transform = `scaleX(${Math.min(1, game.dist / game.level.bossAt).toFixed(3)})`
  if (flashV > 0) { flashV = flashV < .01 ? 0 : flashV * Math.exp(-11 * dt); flashEl.style.opacity = flashV.toFixed(3) }
  hurtV *= Math.exp(-5 * dt); hurt.style.opacity = hurtV.toFixed(2)
  if (game.elite && !game.boss) { const k = `scaleX(${Math.max(0, game.elite.hp / game.elite.max).toFixed(3)})`; $('#bh').style.transform = k; $('#bl').style.transform = k }
  if (game.boss) { const k = `scaleX(${Math.max(0, game.boss.hp / game.boss.max).toFixed(3)})`; $('#bh').style.transform = k; $('#bl').style.transform = k; if (game.boss.kind === 'horde') { const q = `Letzte Horde: ${game.boss.hp}`; if ($('#bn').textContent !== q) $('#bn').textContent = q } }
  lostT += dt; if (lostT > .3) { if (lostSum >= 1) float('−' + Math.round(lostSum), game.x + 1, game.dist, '#ff8a9a', 34); lostSum = 0; lostT = 0 }
  for (const f of floats) { f.t += dt; const k = f.t / .9; f.el.style.opacity = k >= 1 ? '0' : String(Math.min(1, (1 - k) * 2.5)); if (k < 1) f.el.style.transform = `translate(${f.x}px,${f.y - 70 * k}px) translate(-50%,-50%) scale(${(k < .15 ? .5 + k * 5 : 1.25 - Math.min(.25, (k - .15))).toFixed(2)})` }
}
if (new URLSearchParams(location.search).has('test')) Object.assign(window, { G: { page0, setup, lane, save, home, levelOf, turn, drawTroops: showTroops, showRunes, snd, game, view, tick, hud, reset, begin } })
// Erst alles laden, dann loslegen
Promise.race([document.fonts.load('800 40px Funken'), new Promise(r => setTimeout(r, 1200))]).catch(() => 0).then(() => view.load()).then(() => view.setPlace(levelOf(save.cur).place ?? 'damm')).then(() => {
  $('#load').remove(); if (save.owed) { reset(); showRunes() } else home(); prev = performance.now(); requestAnimationFrame(frame); (window as unknown as { ready: boolean }).ready = true
}).catch(e => { $('#load').textContent = 'Das Spiel konnte nicht laden. Bitte Seite neu öffnen.'; console.error(e) })
