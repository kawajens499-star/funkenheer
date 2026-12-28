import './style.css'
declare const __V__: number, __N__: string // fortlaufende Nummer und angezeigter Name (24.0.0) aus app/version.json, eingesetzt beim Bauen
import { wache } from './passt'
import { rege, ruhig, type Regung } from './regung'
import { CFG, META, RUNES, RUNEN_AB, HERZ_RUHE, TROOPS, TROOP_IDS, newMeta, runenPlatz, type Level, type Meta, type Reward, type RuneId, type TroopId, type PlaceId } from './config.ts'
import { FELD, bau, levelFor, nachsicht, zaeher } from './hand.ts'
import { ANZAHL, JE_ORT, ORTE, ortVon } from './feldzug.ts'
import { grenzen, sterne } from './sterne.ts'
import { erlaube, erlaubt, kannSenden, senden, zuFragen } from './senden.ts'
import { lesen, sauber } from './stand.ts'
import { ZIELE, fuellen, type Ziel } from './ziele.ts'
import { anfang, anzahl, ende, ereignis, geteilt, packen, takt, tat, teilen, urteil } from './protokoll.ts'
import { Nebel, AUFRISS, WELLE, type Auf } from './nebel.ts'
import karteUrl from './gfx/karte.webp'
import orte from './karte.json'
import { lane } from '../tests/bots.ts'
import { Game, type Cause, type Panel } from './game.ts'
import { View } from './view.ts'
import { Sound, type Stueck } from './audio.ts'

const $ = <E extends HTMLElement = HTMLElement>(s: string) => document.querySelector<E>(s)!
// ── Spielstand ── bleibt auf dem Gerät. stars[n-1] = Sterne je Level, frei = Truppen aus dem alten Feldzug, mit = Überlebende fürs nächste Level, neu = noch zu zeigende Neuheiten
const leer = () => ({ ...newMeta(), stars: [] as number[], coins: 0, fz: 0, sr: 0, frei: [] as TroopId[], mit: { n: 0, k: 0 }, neu: [] as string[], muted: false, still: false, fps: false, cur: 1, stufe: 0, sk: [] as number[], aktiv: [] as RuneId[], alt: [] as RuneId[], ruh: 0, serie: 0, pech: 0, zw: 0, rv: 0, tv: 1, ziele: [] as Ziel[], fertig: {} as Record<string, number>, tag: { d: 0, best: 0, sieg: 0 } })
const save = leer()
try { const old = JSON.parse(localStorage.getItem('funkenheer.v2') ?? 'null') ?? (({ muted, fps }) => ({ muted: !!muted, fps: !!fps }))(JSON.parse(localStorage.getItem('funkenheer.v1') ?? '{}')); Object.assign(save, old); save.lv = { ...newMeta().lv, ...save.lv }; save.squad = save.squad.filter(k => k in TROOPS); if (!save.squad.length) save.squad = ['bow']; save.ziele = save.ziele.filter(z => z.id in ZIELE)
  // Ab Version 6 zählen Treffer statt Heeresgröße: geschaffte Level bleiben geschafft, der zweite und dritte Stern sind neu zu holen
  if (save.sr !== 6) { if (save.stars.some(x => x > 1)) { save.stars = save.stars.map(x => Math.min(1, x)); save.neu.push('sterne') } save.sr = 6 }
  // Umstieg auf den Feldzug mit sechs Orten: Truppen, Stufen und Münzen bleiben. Runen gibt es neu der Reihe nach, die alten werden ausgezahlt
  if (save.fz !== 3) { let d = 0; while (save.stars[d]) d++; if (d) { save.frei = (['knight', 'mage'] as TroopId[]).filter((_, i) => d >= [3, 6][i]); save.coins += 100 * Object.values(save.runes).reduce((a, b) => a + (b ?? 0), 0); save.neu = ['feldzug'] } else save.neu = []; save.runes = {}; save.aktiv = []; save.stars = []; save.sk = []; save.cur = 1; save.stufe = 0; delete (save as { owed?: number }).owed; save.fz = 3 }
  // Ab Version 10 zwölf Runen: verdiente bleiben, die dazwischen kommen nach
  if (save.rv !== 2) { let d = 0; while (save.stars[d]) d++; const R = Object.keys(RUNES) as RuneId[], frueher: Partial<Record<RuneId, number>> = { herz: 3, zugabe: 8, kette: 14, schild: 20, donner: 26, ruf: 33, glut: 41, rausch: 48 }; save.alt = R.filter(r => d >= (frueher[r] ?? 99)); save.neu.push(...R.filter(r => d >= RUNEN_AB[r] && !save.alt.includes(r))); save.rv = 2 }
  // Ab Version 11 kommen Ritter und Magier später. Wer sie schon hatte, behält sie
  if (!old.tv) { let d = 0; while (save.stars[d]) d++; for (const [k, ab] of [['knight', 5], ['mage', 12]] as [TroopId, number][]) if (d >= ab && !save.frei.includes(k)) save.frei.push(k); save.tv = 1 }
} catch { /* ohne Speicher spielbar */ }
const store = () => { try { localStorage.setItem('funkenheer.v2', JSON.stringify(save)) } catch { /* egal */ } }
fuellen(save.ziele, save.fertig)
const levels = new Map<string, Level>()
const levelOf = (n: number, st = n === save.cur ? save.stufe : 0): Level => { const k = n + '/' + st; let l = levels.get(k); if (!l) levels.set(k, l = levelFor(n, st)); return l }
// Geschafft zählt nur ohne Lücke
const done = () => { let i = 0; while (save.stars[i]) i++; return i }, avail = (n: number) => n >= 1 && n <= done() + 1, open = (k: TroopId) => done() >= TROOPS[k].unlock || save.frei.includes(k), zwei = () => done() >= META.secondSlot || save.frei.length > 0, hat = (r: RuneId) => done() >= RUNEN_AB[r] || save.alt.includes(r)

const canvas = $<HTMLCanvasElement>('#c'), game = new Game(), view = new View(canvas), snd = new Sound()
const countEl = $('#count'), countTxt = $('#count i'), bar = $('#top div'), hurt = $('#hurt'), bossEl = $('#boss')
let shown = 0, pop = 0, hurtV = 0, freeze = 0, endTimer = 0, ended = false, lastText = ''
snd.setMuted(save.muted)

// ── Schwebende Zahlen (Pool) ──
wache([...document.querySelectorAll('.panel'), $('#bn')])
const floats = Array.from({ length: 14 }, () => { const el = document.createElement('div'); el.className = 'float'; $('#hud').append(el); return { el, t: 9, x: 0, y: 0 } })
const messer = document.createElement('canvas').getContext('2d')!, breit = new Map<string, number>()
function float(text: string, x: number, f: number, color: string, size = 28) {
  // Schriftbreite messen: Die Meldung wächst kurz auf 1,25 und muss auch dann ganz ins Bild passen
  let w = breit.get(text); if (w === undefined) { messer.font = '100px Schrift, sans-serif'; w = messer.measureText(text).width / 100; if (breit.size > 400) breit.clear(); breit.set(text, w) }
  size = Math.min(size, (innerWidth - 20) / (w * 1.25)); const halb = w * size * .625 + 8
  const o = floats.reduce((a, b) => a.t > b.t ? a : b), p = view.project(x, 1.6, f)
  if (size >= 40) for (const q of floats) if (q !== o && q.t < .9 && Math.abs(q.x - p.x) < 170 && q.y > p.y - 190 && q.y <= p.y + 20) q.y -= size * 1.05 // Platz machen statt übereinander
  o.t = 0; o.x = Math.max(halb, Math.min(innerWidth - halb, p.x)); o.y = p.y; o.el.textContent = text; o.el.style.color = color; o.el.style.fontSize = size + 'px'
}

let lostSum = 0, lostT = 0
const buzz = (ms: number | number[]) => { if (CFG.feel.vibrate && !save.still) try { navigator.vibrate?.(ms) } catch { /* nicht überall erlaubt */ } }
let slowmo = 0, streakT = 0
game.emit = (e, x, f, n, ref) => {
  const fx = view.fx; ereignis(e, game, n)
  if (e === 'kill') { if (!(String(ref) in TROOPS)) zaehle('kill') } else if (e === 'gateHit') { const p = ref as Panel, d = p.def as { max?: number }; if (d.max && n > d.max) zaehle('zugabe') } else if (e in ZIELE) zaehle(e)
  if (e === 'kill' && ref === 'brute') snd.play('bigKill', x); else if (e === 'gateGood' && (ref as Panel)?.def?.op === 'mul') snd.play('gateMal', x, n); else if (!(e === 'kill' && String(ref) in TROOPS)) snd.play(e, x, n)
  switch (e) {
    case 'slash': { if (game.count > 60 && Math.random() < .55) break; const c = game.fury > 0 ? 0xffd24a : [0xe8f8ff, 0xffa040, 0xa9c4ff][n]; fx.slash(x, -f, c, ref === 'knight' ? 1.15 : 1); break }
    case 'burst': fx.burst(x, -f, game.fury > 0 ? 3 : n); view.shake(.04); break
    case 'block': fx.block(x, -f); break
    case 'schild': fx.wave(x, -f, 6, 0xbff4ff, .5, .9); fx.light(x, -f, 14, 0x9fe8ff, .5, .9); fx.shards(x, -f, 5, 0xbff4ff, 26); float('Abgeprallt!', x, f + 2, '#bff4ff', 38); view.punch(.5); buzz(20); break
    case 'trotz': fx.wave(x, -f, 6, 0xff8a9a, .4, .8); float('Jetzt erst recht!', x, f + 3, '#ff9aa8', 34); break
    case 'herz': save.ruh = HERZ_RUHE; store(); fx.beam(x, -f, 6, 14, 0xffd060, 1.2); fx.wave(x, -f, 11, 0xffd060, .7, 1); fx.sparks(x, 1, -f, 50, 14, 0xffe29a, 1.4); flash(.6, '#fff0c0'); slowmo = .8; view.shake(.7); float('Zweites Leben!', 0, f + 7, '#ffc42e', 50); buzz([60, 60, 60, 60, 200]); break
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
    case 'besIn': { const w = (ref as { art: PlaceId }).art; float(BES[w].name + '!', x, f + 2.5, '#ffd27a', 34); fx.wave(x, -f, 4, 0xffb050, .5, .7); break }
    case 'kugel': fx.slam(x, -f, .6); fx.decal('crack', x, -f, 3, 0xffffff, .7); view.shake(n > 0 ? .5 : .3); if (n > 0) flash(.15, '#ff2a4a'); buzz(n > 0 ? 40 : 15); break
    case 'wurf': fx.dust(x, -f, 8, 6); view.shake(.18); break
    case 'wieder': if (n) { fx.dust(x, -f, 8, 4, .9, 0x7f9a86); fx.light(x, -f, 7, 0x3dff7e, .6, .9); fx.chips(x, .3, -f, 6, [3], 5, .7) } else { fx.puffKill(x, -f); fx.light(x, -f, 5, 0x3dff7e, .5, .6) } break
    case 'besTot': fx.wave(x, -f, 6, 0xffc060, .45, .8); fx.sparks(x, 1, -f, 14, 8, 0xffd68a); view.shake(.2); view.punch(.3); break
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
    case 'bier': fx.wave(x, -f, 7, 0xffb52e, .5, .9); fx.motes(x, 1.2, -f, 24, 3, 0xfff6e2); view.punch(.9); flash(.3, '#ffd890'); float('Prost!', 0, f + 5, '#ffc42e', 58); buzz([20, 30, 60]); break
    case 'suppe': fx.upgrade(x, -f, 0xffa24a); view.punch(1); flash(.3, '#ffd0a0'); float(`${n} stehen wieder auf`, 0, f + 5, '#ffd890', 40); buzz([20, 30, 60]); break
    case 'horn': float('Das Horn gehört dir!', 0, f + 5, '#bfeaff', 40); buzz(25); break
    case 'hornStoss': for (let k = 0; k < 4; k++) setTimeout(() => fx.wave(x, -f - 4 - k * 5, 7 + k * 2, 0x8fd8ff, .6, .9), k * 90); view.shake(.5); view.punch(1.2); flash(.4, '#bfeaff'); float('Sie erstarren!', 0, f + 9, '#bfeaff', 50); buzz([40, 30, 160]); break
    case 'balliste': fx.wave(x, -f, 6, 0xffc42e, .5, .9); view.punch(.9); float('Die Balliste gehört dir!', 0, f + 5, '#ffc42e', 36); buzz([20, 30, 60]); break
    case 'bolzen': view.bolzen.push({ x, f, tx: n, t: 0 }); if (view.bolzen.length > 4) view.bolzen.shift(); fx.dust(x, -f, 4, 4, .6); view.shake(.14); buzz(12); break
    case 'gitter': fx.dust(x, -f, 6, 5, .8); fx.sparks(x, .4, -f, 6, 6, 0xffd9a0); view.shake(.12); break
    case 'axt': fx.sparks(x, .7, -f, 10, 9, 0xe8f2ff); view.shake(.35); buzz(30); break
    case 'knirsch': fx.dust(x, -f, 5, 3, .6); view.shake(.08); buzz(10); break
    case 'bricht': fx.dust(x, -f, 14, 7, 1.2); fx.chips(x, .3, -f, 12, [3], 6, 1.1); view.shake(.3); buzz(25); break
    case 'bruecke': float(`Die Brücke geht hoch: ${Math.round(n)} Sekunden!`, 0, game.dist + 11, '#ffd23d', 30); buzz([30, 40, 30]); break
    case 'brueckeZu': fx.dust(x, -f, 16, 8, 1.2); view.shake(.6); if (game.things.some(t => t.type === 'wall')) float('Zu spät! Schießt die Ketten durch', 0, game.dist + 10, '#ff9aa8', 32); buzz([80, 40, 80]); break
    case 'reiterIn': float('Sturmreiter!', 0, game.dist + 10, '#ff8a7a', 48); view.shake(.3); buzz([40, 40, 40, 40]); break
    case 'reiter': fx.dust(x, -f, 14, 9, 1.4); view.shake(.7); view.tilt(x > game.x ? .03 : -.03); flash(.2, '#ff2a4a'); buzz(60); break
    case 'patzer': zeigeSterne(true); break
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
    case 'perfect': slowmo = CFG.perfect.slow; fx.upgrade(x, -f, 0xffc02e); view.punch(1.1); flash(.35, '#ffe08a'); float(n > 1 ? `Perfekt ×${n}` : 'Perfekt!', x, f + 4, '#ffe14a', 50 + Math.min(4, n) * 4); buzz([15, 25, 60]); break
    case 'arrive': { const r = ref as Reward; view.punch(.6); const c = 'troops' in r ? 0x6fe8ff : 0xffc040; fx.flash(x, 1, -f, 4, c, .16); fx.wave(x, -f, 3.4, c, .45); fx.sparks(x, .6, -f, 16, 8, c); if ('troops' in r) float('+' + r.troops, x + (x > 0 ? -2.6 : 2.6), f - 1, '#ffe27a', 50); buzz(15); break }
    case 'upgrade': fx.upgrade(x, -f, n > 1 ? 0x6f9bff : 0xffa030); view.shake(.35); view.punch(1.2); flash(.35, '#ffd890'); slowmo = .22; float(CFG.weapons[n].name + '!', 0, f + 11, '#ffd23d', 46); buzz([20, 30, 40]); break
    case 'streak': if (n % 100 || performance.now() - streakT < 3000) break; streakT = performance.now(); float(n + ' besiegt!', 0, game.dist + 13, '#fff', 42); break
    case 'bossIn': $('#bn').textContent = game.boss!.name; $('#top').classList.add('off'); bossEl.classList.add('on'); if (game.boss!.kind === 'horde') break; view.shake(.6); buzz([30, 380, 30, 380, 40]); fx.dust(x, -f, 18, 10, 1.6); fx.decal('crack', x, -f + 1, 8, 0xffffff, .9); break
    case 'roar': view.shake(.85); view.punch(.9); for (let k = 0; k < 4; k++) setTimeout(() => fx.wave(x, -f, 5 + k * 2, 0xffa070, .6, .8), k * 110); fx.dust(x, -f, 16, 13, 1.4); buzz(120); break
    case 'zacken': view.zacken(x, f); fx.light(x, -f, 9, 0xff7a2e, .5); fx.wave(x, -f, 4.4, 0xffb870, .4, .6); fx.decal('crack', x, -f - 1.6, 4.4, 0xffffff, .6); fx.decal('crack', x, -f + 1.6, 4.4, 0xffffff, .6); fx.chips(x, .3, -f, 14, [3, 4, 4], 10, .75); fx.dust(x, -f, 9, 8, .9); view.bossSlam(); view.shake(1); view.punch(1); view.tilt(x > 0 ? .04 : -.04); flash(.22, '#ffd0a0'); freeze = .06; buzz(n > 0 ? [70, 30, 50] : 40); if (!n) float('Ausgewichen!', game.x, game.dist - 3.5, '#c8ff8a', 32); break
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

// ── Sterne im Lauf ── drei Sterne unter der Pause-Taste. Wer zu oft getroffen wird, sieht sofort, dass einer weg ist
const jetztEl = $('#jetzt'); let jetztN = 3
function zeigeSterne(patz = false) {
  jetztEl.hidden = tagLauf; const n = sterne(game.level, game.patzer), [zwei, drei] = grenzen(game.level), rest = (n > 2 ? drei : zwei) - game.patzer
  jetztEl.innerHTML = `<div class="stars">${starRow(n)}</div>${n > 1 ? `<small>${rest ? `noch ${rest}` : 'letzter'}</small>` : ''}`
  if (patz) { jetztEl.classList.remove('weg', 'zuck'); void jetztEl.offsetWidth; jetztEl.classList.add(n < jetztN ? 'weg' : 'zuck'); if (n < jetztN && !tagLauf) snd.play('sternWeg') } jetztN = n
}

// ── Ablauf ── Start → Level → Ende → Rune → Start
const sheet = (id: string, on: boolean) => $('#' + id).classList.toggle('on', on)
const img = import.meta.glob('./gfx/{port,icon,rune}-*.webp', { eager: true, import: 'default' }) as Record<string, string>
const runeBild = (k: string) => `<img src="${img[`./gfx/rune-${k}.webp`]}" alt="">`, pic = (k: string) => img[`./gfx/port-${k}.webp`], ico = (k: string) => `<img src="${img[`./gfx/icon-${k}.webp`]}" alt="">`
/** Tagesschlacht: für alle an einem Tag dasselbe Level, jeden Tag ein anderes */
const heute = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() }
let tagLauf = false
const tagLevel = () => { let h = heute(); h = Math.imul(h ^ (h >>> 9), 2654435761) >>> 0; return 111 + h % FELD }
const lauf = (): Level => tagLauf ? { ...levelFor(tagLevel(), done() > 30 ? 2 : done() > 12 ? 1 : 0, true), n: 0 } : levelOf(save.cur)
/** Überlebende des letzten Siegs ziehen innerhalb eines Ortes mit */
const mitN = () => !tagLauf && save.mit.n === save.cur ? save.mit.k : 0
const metaNow = (): Meta => ({ squad: save.squad, lv: save.lv, camp: save.camp, runes: Object.fromEntries(save.aktiv.filter(r => r !== 'herz' || !save.ruh).map(r => [r, 1])) })
function reset() {
  paused = false; ende(game, true); const meta = metaNow(), L0 = nachsicht(zaeher(lauf(), meta, tagLauf ? Math.min(25, done() + 1) : save.cur, tagLauf || save.cur < vorne() ? 0 : save.serie), tagLauf ? 0 : save.pech), L = { ...L0, mit: mitN() }
  game.reset(L, meta); view.squad = save.squad; view.reset(); view.setMood(L.mood, L.bossAt, L.tor); view.strecke(L); void view.setPlace(L.place ?? 'damm'); ended = false; jetztN = 3; zeigeSterne(); endTimer = 0; slowmo = freeze = 0; shown = game.count; hurtV = 0; lostSum = 0; drag = null; gross = 0
  for (const f of floats) f.t = 9
  for (const id of ['end', 'runes', 'setup']) sheet(id, false); bossEl.classList.remove('on'); $('#top').classList.remove('off'); snd.musikstueck = null
}
const MUSIK: Record<PlaceId, Stueck> = { damm: 'marsch', dorf: 'gasthof', friedhof: 'gruft', mine: 'berge', verlies: 'kerker', burg: 'burg' } // jedes Gebiet klingt anders
function begin() { if (game.phase !== 'ready' || $('#load')) return; game.start(); anfang(game, metaNow(), __V__, tagLauf ? 9 : save.stufe); view.stage = false; page0(''); snd.play('los'); snd.leise(false); snd.musikstueck = MUSIK[game.level.place ?? 'damm']; if (!done()) { sheet('hint', true); setTimeout(() => sheet('hint', false), 3200) } }
/** Vorne = das erste Level, das noch nicht geschafft ist. Startbild und „Los!“ zeigen immer darauf, ältere Level spielt man über die Karte */
const vorne = () => done() + 1, nachVorne = () => { if (save.cur !== vorne()) { save.cur = vorne(); save.stufe = 0; store() } }
/** Herbert sagt auf dem Startbild etwas: Sprechblase, dazu die Stimme. Reihenfolge wie h-hallo0 bis 3 */
const HALLO = ['Tach. Ich bin der Herbert.', 'Hat jemand meinen Topf gesehen?', 'Fünf Minuten noch.', 'Riecht das hier nach Braten?']; let hallo = Math.floor(Math.random() * 4), blaseZeit = 0
/** Nach einem Update begrüßt Herbert einmal mit der neuen Version */
let neuSeit = ''
try { const v = localStorage.getItem('funkenheer.ver'); if (v !== String(__V__)) { if (v || save.stars.length) neuSeit = `Frisch gebacken: Version ${__N__}!`; localStorage.setItem('funkenheer.ver', String(__V__)) } } catch { /* egal */ }
/** Die App oder der Browser hat eine neue Version fertig geladen und legt den Neustart in window.neuDa ab. Gemeldet wird nur im Hauptmenü, nie mitten im Lauf */
let neuZeit = 0
function neueVersion() {
  const W = window as unknown as { neuDa?: () => void }; if (!W.neuDa || neuZeit || !imMenue() || $('#setup').classList.contains('on')) return
  const los = () => { clearTimeout(neuZeit); const f = W.neuDa; if (!f) return; delete W.neuDa; store(); tat('update', __V__); f() }
  sheet('neuda', true); neuZeit = window.setTimeout(los, 4000); $('#neujetzt').onclick = () => { snd.play('ui'); los() }
}
/** Läufe an den eigenen Speicher schicken, wenn der Spieler Ja gesagt hat */
const schick = () => { const { ziele: _z, muted: _m, still: _s, ...stand } = save; void senden(__V__, __N__, stand) }
/** Fragt einmal im Hauptmenü. Beide Antworten sind gleich leicht */
const mitfrage = () => { if (!zuFragen() || !imMenue() || $('#neuda').classList.contains('on') || $('#setup').classList.contains('on')) return; sheet('mitfrage', true) }
for (const [id, ja] of [['#mitja', true], ['#mitnein', false]] as const) $(id).addEventListener('click', () => { snd.unlock(); snd.play('ui'); erlaube(ja); sheet('mitfrage', false) })
$('#mitsch').addEventListener('click', () => { erlaube(!erlaubt()); snd.unlock(); snd.play('ui'); drawSetup(); schick() })
addEventListener('online', schick)
Object.assign(window, { kannNeu: true }); addEventListener('neueversion', neueVersion)
function plausch(laut: boolean) {
  const b = document.querySelector<HTMLElement>('.blase'); if (!b) return
  const frisch = neuSeit; neuSeit = ''; hallo = (hallo + 1) % HALLO.length; b.textContent = frisch || HALLO[hallo]; b.hidden = true; b.style.marginBottom = ''; void b.offsetWidth; b.hidden = false; const zuHoch = $('#logo').getBoundingClientRect().bottom + 2 - ($('#squad').getBoundingClientRect().top + b.offsetTop); if (zuHoch > 0) b.style.marginBottom = `${-Math.round(zuHoch)}px`; clearTimeout(blaseZeit); blaseZeit = window.setTimeout(() => { b.hidden = true }, 3600); if (laut) snd.play('hallo', .3, hallo)
  regen(PASST[hallo], laut)
}
/** Zu jedem Spruch die passende Regung: grüßt mit Zwinkern, sucht den Topf, reibt sich den Bauch, beißt in die Keule */
const PASST: Regung[] = ['zwinkern', 'topf', 'bauch', 'beissen']
const imMenue = () => $('#menu').classList.contains('on')
let regZeit = 0, zuletzt: Regung = 'zwinkern'
function regen(was: Regung, laut = false) {
  clearTimeout(regZeit); regZeit = window.setTimeout(vonSelbst, 6500 + Math.random() * 4000); const h = document.querySelector<HTMLElement>('#squad .leib'); if (!h || document.hidden || !imMenue()) return
  if (was !== 'blinzeln') { ruhig(); zuletzt = was }
  void rege(h, was, i => { if (was === 'topf' && laut) { if (i === 7 || i === 10) snd.play('topfklopf'); if (i === 13) snd.play('ertappt') } })
}
/** Zwischendurch von allein: meist nur blinzeln, ab und zu etwas Größeres, nie zweimal dasselbe */
let blinzler = 0
function vonSelbst() {
  if (!imMenue()) return; if (blinzler++ % 3 < 2) { regen('blinzeln'); clearTimeout(regZeit); regZeit = window.setTimeout(vonSelbst, 1800 + Math.random() * 1800); return }
  const w = PASST.filter(r => r !== zuletzt); regen(w[Math.floor(Math.random() * w.length)])
}
document.addEventListener('visibilitychange', () => { if (document.hidden) ruhig(); else if (imMenue()) { clearTimeout(regZeit); regZeit = window.setTimeout(vonSelbst, 2500) } })
$('#squad').addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-stufen]')) { snd.unlock(); snd.play('ui'); page0('stufen'); return } if ((e.target as HTMLElement).closest('.held')) { snd.unlock(); plausch(true) } })
function home() { tagLauf = false; nachVorne(); reset(); page0('menu'); neueVersion(); mitfrage(); schick(); view.stage = true; snd.leise(false); snd.musikstueck = 'lager'; setTimeout(() => { if (view.stage) plausch(false) }, 900) }
/** Zwei Marschstücke wechseln sich von Ort zu Ort ab */
const ortNr = () => Math.floor((save.cur - 1) / JE_ORT)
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
  const stars = win ? sterne(L, game.patzer) : 0, had = tagLauf ? 3 : save.stars[n - 1] ?? 0, wert = tagLauf ? 12 : n
  const way = b ? .6 + .4 * (1 - b.hp / b.max) : .6 * game.dist / L.bossAt, tag1 = tagLauf && win && save.tag.sieg !== heute(), sk1 = win && sk > (save.sk[n - 1] ?? 0)
  const coins = Math.max(3, Math.round(((win ? META.win(wert) * (first ? 1 : META.repeat) * (1 + .5 * sk) + Math.max(0, stars - had) * META.star : META.win(wert) * META.failShare * way) + (tag1 ? 150 : 0) + (sk1 ? 60 * sk : 0)) * (save.aktiv.includes('geld') ? 1.2 : 1)))
  if (win) { zaehle('stern', Math.max(0, stars - had)); if (!game.lost.gate) zaehle('rein') } zaehle('gross', gross); ende(game)
  save.coins += coins; if (tagLauf) { if (save.tag.d !== heute()) { save.tag.d = heute(); save.tag.best = 0 } if (win) { save.tag.best = Math.max(save.tag.best, game.count); save.tag.sieg = heute() } }
  if (win && save.ruh) save.ruh--
  if (win) save.pech = 0; else if (!tagLauf) save.pech++
  if (first) save.serie = Math.min(7, save.serie + 1); else if (!win && !tagLauf) save.serie >>= 1
  if (win && !tagLauf) {
    const vor = done(); save.stars[n - 1] = Math.max(had, stars); if (sk1) save.sk[n - 1] = sk; const d = done()
    if (first) save.mit = n % JE_ORT ? { n: n + 1, k: Math.min(Math.round(game.count * .08), 4 + Math.round(Math.min(40, bau(n % ANZAHL + 1).start ?? 5) * .35)) } : { n: 0, k: 0 }
    save.cur = d + 1; save.stufe = 0
    if (first) { const besNeu = ({ 8: 'damm', 14: 'dorf', 26: 'friedhof', 35: 'mine', 42: 'verlies', 50: 'burg' } as Record<number, PlaceId>)[n]; if (n % JE_ORT === 0) { save.coins += META.tor; save.neu.push('ort' + n) } if (besNeu) save.neu.push('bes' + besNeu); for (const k of TROOP_IDS) if (TROOPS[k].unlock === d && d > vor && !save.frei.includes(k)) { save.neu.push(k); save.lv[k] = Math.max(save.lv[k], Math.round(save.squad.reduce((s, q) => s + save.lv[q], 0) / save.squad.length) - 1) } // Neue sind fast so gut wie die alten, sonst nähme sie keiner mit
      for (const r of Object.keys(RUNES) as RuneId[]) if (RUNEN_AB[r] === d && d > vor && !save.alt.includes(r)) { save.neu.push(r); if (save.aktiv.length < runenPlatz(d)) save.aktiv.push(r) } if (d > vor && runenPlatz(d) > runenPlatz(vor)) save.neu.push('platz') }
  }
  if (win) zweite(); zahle(); store(); $('#end').classList.toggle('aus', !win)
  $('#et').textContent = !win ? 'Gefallen' : L.tor && !tagLauf ? 'Erobert!' : 'Sieg!'; tat(win ? 'sieg' : 'gefallen', tagLauf ? 'tag' : n)
  $('#es').textContent = win ? `${game.count} Leute übrig${tagLauf ? '' : `, ${trefferText(game.patzer)}`}` : b ? b.kind === 'horde' ? `Nur noch ${Math.ceil(b.hp)} Gegner` : `${b.name} hatte noch ${Math.ceil(b.hp / b.max * 100)} %` : `${Math.round(game.dist / L.bossAt * 100)} % geschafft`
  $('#stars').innerHTML = win && !tagLauf ? starRow(stars) : ''
  const two = first && done() === META.secondSlot, mit = win && !tagLauf && save.mit.n === n + 1 ? save.mit.k : 0
  $('#loot').innerHTML = `<b>${ico('muenze')}+${coins}</b>${two ? 'Ab jetzt ziehen zwei Truppen mit' : mit && first ? `${mit} Überlebende ziehen mit ins nächste Level` : tagLauf && win ? `Bester Lauf heute: ${save.tag.best} Leute` : sk1 ? `Schädelstufe ${sk} geschafft` : ''}`
  const L0 = (Object.entries(game.lost) as [Cause, number][]).sort((a, b) => b[1] - a[1])[0]; $('#tip').hidden = win ? tagLauf || stars > 2 : !L0; if (win) { const F = (Object.entries(game.fehler) as [Cause, number][]).sort((a, b) => b[1] - a[1])[0], [zwei, drei] = grenzen(L); if (F) $('#tip').innerHTML = `<b>${stars < 2 ? `Zwei Sterne: höchstens ${zwei} Treffer` : `Drei Sterne: höchstens ${drei} Treffer`}</b>Am meisten getroffen: ${WHY[F[0]][0]}. ${WHY[F[0]][1]}` } if (!win && L0) $('#tip').innerHTML = `<b>${WHY[L0[0]][0]}: ${Math.round(L0[1])} Leute verloren</b>${WHY[L0[0]][1]}`
  if (!win && canBuy() && !tagLauf) { $('#tip').hidden = false; $('#tip').innerHTML = `<b>Du hast ${save.coins} Münzen</b>Tippe unten auf „Heer“ und mach deine Truppen stärker.` }
  $('#ez').innerHTML = melde.map(m => `<div>${m}</div>`).join(''); for (const b of document.querySelectorAll('#urteil button')) b.classList.remove('an')
  schick(); $('#again').textContent = win ? 'Weiter' : 'Nochmal'; $('#toTroops').classList.toggle('neu', canBuy() || two); sheet('end', true); snd.musikstueck = null
}
const price = (l: number, list: number[]) => l >= META.maxLevel ? 0 : list[l - 1]
const canBuy = () => (['camp', ...TROOP_IDS] as Wer[]).some(kann)
const trefferText = (n: number) => n ? `${n} Treffer kassiert` : 'kein einziger Treffer'
const starRow = (n: number) => [1, 2, 3].map(i => `<svg class="${i <= n ? 'y' : ''}" viewBox="0 0 24 24"><path d="M12 2l3 6.500 7 .9-5.200 4.900 1.400 7L12 17.900l-6.200 3.400 1.400-7L2 9.400l7-.9z"/></svg>`).join('')
const WHY: Record<Cause, [string, string]> = {
  foe: ['Gegner', 'Deine Armee war zu klein. Nimm am Anfang die Tore, die am meisten bringen.'], gate: ['Rote Tore', 'Halbiert wird die ganze Armee. Früh auf die andere Seite.'], saw: ['Sägen', 'Warte, bis das Blatt zur Seite fährt, dann dahinter vorbei.'], rock: ['Felsen', 'Die rote Spur zeigt, wo der Felsen rollt.'], fire: ['Feuerroste', 'Sie glühen kurz vor, bevor sie brennen.'],
  fence: ['Sperren', 'Früh darauf schießen oder um sie herum.'], barrel: ['Gerammte Fässer', 'Nur ansteuern, was du rechtzeitig zerschießen kannst.'], bomb: ['Pulverfässer', 'Fässer und Sprengmeister von weitem treffen oder Abstand halten.'], log: ['Rollende Stämme', 'Die rote Fläche meiden. Die Lücke wechselt jedes Mal die Seite.'], pit: ['Offene Gräber', 'Die ganze Breite der Armee muss vorbeipassen. Auf dem Steg in der Mitte bleiben.'],
  hex: ['Flüche', 'Raus aus dem lila Kreis oder den Hexer zuerst treffen.'], guard: ['Der Wächter', 'Blitzt es unter dir aus dem Boden, sofort zur Seite. Und er bricht durch, wenn er zu langsam fällt.'], chase: ['Seelensturm', 'Er holt auf, sobald dich eine Horde bremst. Fässer sprengen und stärker ankommen.'], kugel: ['Eisenkugeln', 'Der Kugelschwinger zielt dorthin, wo du stehst. Raus aus dem Schatten oder ihn zuerst treffen.'], boss: ['Der Boss', 'Rote Flächen verlassen, bevor sie sich füllen.'],
  gitter: ['Fallgitter', 'Es zittert kurz, bevor es fällt. Dann durch die offene Seite.'], axt: ['Pendeläxte', 'Lauf auf der Seite vorbei, von der die Axt gerade wegschwingt.'], platte: ['Bröckelnder Boden', 'Eine Platte hält nur kurz. Bleib in Bewegung und wechsle auf eine heile.'], bruecke: ['Die Zugbrücke', 'Sobald die Zahl erscheint, läuft die Zeit. Lass Beute lieber liegen.'], reiter: ['Sturmreiter', 'Er zielt auf dich und legt sich dann fest. Erst im letzten Moment ausweichen.'],
  shot: ['Beschuss', 'Bleib in Bewegung. Jeder Schuss zielt auf den Punkt, an dem du gerade stehst.'], breach: ['Durchbruch', 'Bei drei Bahnen: rechtzeitig dorthin wechseln, wo die Horde durchkommt.'], cart: ['Pulverkarren', 'Er platzt, wenn die Armee zu viele Treffer kassiert.'],
}

// ── Menü ── drei Seiten: Start, Lager, Karte. Dazu Aufträge
let paused = false
const SEITEN = ['menu', 'lager', 'trupp', 'karte', 'ziele', 'stufen']
function page0(id: string) {
  for (const p of SEITEN) sheet(p, p === id); if (!id) return; for (const g of document.querySelectorAll('.geld b')) g.textContent = String(save.coins)
  ;({ menu: drawHome, lager: drawLager, trupp: drawTrupp, karte: drawMap, ziele: drawZiele, stufen: drawStufen } as Record<string, () => void>)[id]()
}
const maxStufe = (n: number) => save.stars[n - 1] ? Math.min(3, (save.sk[n - 1] ?? 0) + 1) : 0
/** Die besonderen Gegner der sechs Orte */
const BES: Record<PlaceId, { name: string; text: string }> = {
  damm: { name: 'Trommler', text: 'Bei jedem Schlag stürmt sein ganzer Trupp ein Stück vor. Triff ihn, dann kommen alle aus dem Takt und stolpern.' },
  dorf: { name: 'Stammträger', text: 'Er lässt dir seinen Baumstamm entgegenrollen. Weich zur Seite aus, dann ist er harmlos.' },
  friedhof: { name: 'Wiedergänger', text: 'Fällt er um, steht er noch einmal auf. Bleib nicht auf ihm stehen.' },
  mine: { name: 'Sprengmeister', text: 'Er platzt, wenn er fällt. Triff ihn früh, dann reißt er seine eigenen Leute mit.' },
  verlies: { name: 'Kugelschwinger', text: 'Seine Eisenkugel trifft dort, wo der Schatten liegt. Weich aus oder erledige ihn, bevor er zuschlägt.' },
  burg: { name: 'Bannerträger', text: 'Unter seinem Banner halten alle mehr als doppelt so viel aus. Hol zuerst ihn.' },
}
/** Womit man rechnen muss, in höchstens zwei kurzen Schildern */
function vorschau(l: Level) {
  const k: Record<string, number> = {}; for (const e of l.events) { if (e.type === 'pack') k[e.kind] = (k[e.kind] ?? 0) + e.n; else if (e.type === 'hold') for (const w of e.waves) k[w.kind] = (k[w.kind] ?? 0) + w.n; else k[e.type] = (k[e.type] ?? 0) + 1 }
  const all = (k.grunt ?? 0) + (k.spear ?? 0) + (k.shield ?? 0) + (k.runner ?? 0), T: [boolean, string][] = [[(k.spear ?? 0) > all * .16, 'Speere: nimm Schützen'], [(k.shield ?? 0) > all * .06, 'Schilde: nimm Schwerter'], [!!k.bes, BES[l.place ?? 'damm'].name], [!!k.shaman, 'Hexer'], [!!k.reiter, 'Sturmreiter'], [!!k.bruecke, 'Zugbrücke'], [(k.axt ?? 0) > 2, 'Pendeläxte'], [(k.gitter ?? 0) > 3, 'Fallgitter'], [(k.saw ?? 0) + (k.log ?? 0) > 5, 'Viele Fallen'], [!!k.siege, 'Beschuss'], [!!k.chase, 'Seelensturm']]
  return T.filter(x => x[0]).slice(0, 2).map(x => `<span>${x[1]}</span>`).join('')
}
const stufen = (n: number) => { const m = maxStufe(n); return m ? `<button class="stufe" aria-label="Schädelstufe ${save.stufe}">${[1, 2, 3].map(i => img[`./gfx/icon-schaedel.webp`] ? ico('schaedel').replace('<img', `<img class="${i <= save.stufe ? 'an' : ''}"`) : '').join('')}</button>` : '' }
/** Alles, was es mit der Zeit zu holen gibt, nach Stufe. Stufe = das Level, vor dem man gerade steht */
interface Frei { ab: number; art: string; name: string; bild: string; da: boolean; farbe: string }
const freiListe = (): Frei[] => { const s = vorne(), F: Frei[] = [{ ab: META.secondSlot + 1, art: 'Heer', name: 'Zweite Truppe mitnehmen', bild: `<img src="${pic('sword')}" alt="">`, da: zwei(), farbe: '#4fb3cf' }]
  for (const k of TROOP_IDS) if (TROOPS[k].unlock) F.push({ ab: TROOPS[k].unlock + 1, art: 'Neue Truppe', name: TROOPS[k].name, bild: `<img src="${pic(k)}" alt="">`, da: open(k), farbe: FARBE[k] })
  for (const r of Object.keys(RUNES) as RuneId[]) F.push({ ab: RUNEN_AB[r] + 1, art: 'Neue Rune', name: RUNES[r].name, bild: runeBild(r), da: hat(r), farbe: RUNEN_FARBE[r] })
  for (const [ab, n] of [[21, 'Zwei'], [41, 'Drei']] as const) F.push({ ab, art: 'Platz', name: `${n} Runen zugleich`, bild: '<em>+1</em>', da: s >= ab, farbe: '#ffc42e' })
  ORTE.forEach((o, i) => { if (i) { const ab = i * JE_ORT + 1, da = s >= ab; F.push({ ab, art: 'Neues Gebiet', name: da ? o.name : 'Unentdeckt', bild: `<img ${da ? '' : 'class="riss" '}src="${pic('bes-' + o.id)}" alt="">`, da, farbe: GEGEND[i] }) } })
  return F.sort((a, b) => a.ab - b.ab) }
function drawStufen() {
  const s = vorne(), F = freiListe(), nx = F.find(f => !f.da)
  $('#stufen .roll').innerHTML = `<div class="gross"><b>${s}</b><span>Deine Stufe<small>Jedes neue Level bringt dich eine Stufe höher.</small></span></div>` + F.map(f => `<div class="frei${f.da ? ' da' : ''}${f === nx ? ' next' : ''}" style="--r:${f.farbe}"><b>${f.ab}</b><i>${f.bild}</i><span><strong>${f.name}</strong><small>${f.da ? f.art : f === nx ? `Noch ${f.ab - s} Level` : f.art}</small></span>${f.da ? '<svg viewBox="0 0 24 24"><path d="M5 12.500l5 5L19.500 7"/></svg>' : ''}</div>`).join('')
  const e = $('#stufen .next'); if (e) $('#stufen .roll').scrollTop = Math.max(0, e.offsetTop - $('#stufen .roll').clientHeight * .45); else $('#stufen .roll').scrollTop = 0
}
function drawHome() {
  const n = save.cur, l = levelOf(n), d = done()
  $('#lt').textContent = `${n}. ${l.name}`; $('#lp').textContent = l.idee ?? ''; $('#wo').textContent = ortVon(n).name; $('#chips').innerHTML = vorschau(l) + (mitN() ? `<span>+${mitN()} Überlebende</span>` : '') + save.aktiv.map(r => `<span class="ru">${runeBild(r)}${RUNES[r].name}${r === 'herz' && save.ruh ? ' ruht' : ''}</span>`).join('')
  $('#squad').innerHTML = `<i class="kegel"></i><i class="boden"></i><button class="held" aria-label="Herbert"><span class="leib"><img src="${pic('held')}" alt=""><canvas hidden></canvas></span></button><i class="staub"></i><p class="blase" hidden></p>${stufenSchild()}`
  $('#fuss [data-s=lager]').classList.toggle('neu', canBuy() || (save.squad.length < 2 && zwei()) || freieRune()); $('#tag').hidden = d < 2; $('#tag').classList.toggle('neu', save.tag.sieg !== heute()); $('#extra [data-s=ziele]').classList.toggle('neu', false)
}
const wechsle = () => { save.stufe = (save.stufe + 1) % (maxStufe(save.cur) + 1); store(); snd.play('ui') }
$('#play').addEventListener('click', () => { snd.unlock(); reset(); begin() })
$('#tag').addEventListener('click', () => { snd.unlock(); tagLauf = true; reset(); begin() })
$('#menu').addEventListener('click', e => { const t = e.target as HTMLElement; const ru = !!t.closest('.ru'), s = ru ? 'lager' : t.closest<HTMLElement>('[data-s]')?.dataset.s; if (s) { fach = ru ? 'runen' : 'truppen'; snd.unlock(); snd.play('ui'); page0(s) } })
for (const b of document.querySelectorAll<HTMLElement>('.zur')) b.addEventListener('click', () => { snd.play('ui'); if (b.closest('#trupp')) page0('lager'); else home() })

const karteMass = [640, 6792], GEGEND = ['#a8391f', '#8a6414', '#3f6350', '#4f6f80', '#574a70', '#6f7420'] // Schildfarbe je Gegend, passend zum Boden der Karte
const FARBE = { bow: '#2f7a4d', sword: '#2470a0', knight: '#b9791b', mage: '#8a3570', camp: '#b0432c' }
type Wer = TroopId | 'camp'
let wer: Wer = 'bow'
const stufeVon = (k: Wer) => k === 'camp' ? save.camp : save.lv[k], preis = (k: Wer) => price(stufeVon(k), k === 'camp' ? META.campCost : META.cost)
const kann = (k: Wer) => { const p = preis(k); return (k === 'camp' || open(k)) && !!p && save.coins >= p }
/** Das Heer-Menü hat zwei Fächer: Truppen (wer da ist und wer mitkommt) und Runen. Verbessert wird auf der Seite der Truppe */
let fach: 'truppen' | 'runen' = 'truppen'
/** Startbild: links die eigene Stufe, rechts was als Nächstes kommt. Der Ring zeigt den Weg dorthin */
function stufenSchild() {
  const s = vorne(), F = freiListe(), nx = F.find(f => !f.da), vor = F.filter(f => f.ab <= s).at(-1)?.ab ?? 1, q = nx ? Math.max(.06, (s - vor) / Math.max(1, nx.ab - vor)) : 1
  return `<button class="rang" data-stufen style="--q:${(q * 100).toFixed(0)}%" aria-label="Stufe ${s}, Übersicht öffnen"><b class="${s > 99 ? 'klein' : ''}">${s}</b><small>Stufe</small></button>${nx ? `<button class="naechst" data-stufen style="--r:${nx.farbe}" aria-label="Als Nächstes: ${nx.name} ab Stufe ${nx.ab}"><i>${nx.bild}</i><small>ab Stufe ${nx.ab}</small></button>` : ''}`
}
const freieRune = () => save.aktiv.length < runenPlatz(done()) && (Object.keys(RUNES) as RuneId[]).some(r => hat(r) && !save.aktiv.includes(r))
function drawLager() {
  for (const b of document.querySelectorAll<HTMLElement>('.wahl2 button')) { const an = b.dataset.fach === fach; b.classList.toggle('an', an); b.ariaSelected = String(an); b.classList.toggle('neu', !an && (b.dataset.fach === 'runen' ? freieRune() : canBuy() || (save.squad.length < 2 && zwei()))) } $('.wahl2').classList.toggle('re', fach === 'runen')
  if (fach === 'runen') { $('#lager .roll').innerHTML = runenTeil(); return }
  const karte = (k: Wer) => { const ok = k === 'camp' || open(k), da = k !== 'camp' && save.squad.includes(k); return `<button class="wer${ok ? '' : ' zu'}${da ? ' da' : ''}${kann(k) ? ' neu' : ''}${k === 'camp' ? ' chef' : ''}" data-wer="${k}" style="--c:${FARBE[k]}"><img src="${pic(k)}" alt=""><span><b>${k === 'camp' ? 'Herbert' : TROOPS[k].name}</b><small>${ok ? `Rang ${stufeVon(k)}` : `Ab Stufe ${TROOPS[k as TroopId].unlock + 1}`}</small></span>${da ? '<em>dabei</em>' : ''}</button>` }
  $('#lager .roll').innerHTML = `${zwei() ? `<p>${save.squad.length < 2 ? 'Du hast Platz für eine zweite Truppe. Tippe eine an.' : 'Zwei Truppen ziehen mit. Tippe eine an, um zu tauschen.'}</p>` : ''}<div class="werte">${(['camp', ...TROOP_IDS] as Wer[]).map(karte).join('')}</div>`
}
function drawTrupp() {
  const k = wer, camp = k === 'camp', T = camp ? null : TROOPS[k], l = stufeVon(k), p = preis(k), da = !camp && save.squad.includes(k), auf = camp || open(k as TroopId)
  const zeile = (name: string, f: (l: number) => number, max: number, ein = '') => { const a = f(l), b = f(Math.min(META.maxLevel, l + 1)); return `<div class="wert"><span>${name}</span><b>${a}${ein}${p && b > a ? `<u>+${b - a}</u>` : ''}</b><i><s style="width:${Math.min(100, b / max * 100)}%"></s><q style="width:${Math.min(100, a / max * 100)}%"></q></i></div>` }
  const dmg = (q: TroopId) => (x: number) => Math.round(TROOPS[q].dmg * TROOPS[q].rate * 10 * (1 + META.dmgPerLevel * (x - 1))), hp = (q: TroopId) => (x: number) => Math.round(TROOPS[q].hp * 10 * (1 + META.hpPerLevel * (x - 1))), top = 1 + META.dmgPerLevel * (META.maxLevel - 1)
  $('#trupp h1').textContent = T ? T.name : 'Herbert'; $('#trupp').style.setProperty('--c', FARBE[k])
  $('#trupp .roll').innerHTML = `<div class="buehne"><img src="${pic(camp ? 'held' : k)}" alt=""></div><div class="blatt"><p class="stufe">Rang ${l}<small> von ${META.maxLevel}</small></p><p>${T ? T.text : 'Wirt, Hauptmann und eigentlich schon im Feierabend. Auf dem Kopf der gute Kochtopf, in der Hand eine Hähnchenkeule. Je höher sein Rang, desto mehr Leute kommen aus Toren, Fässern und Käfigen dazu.'}</p>` +
    (T ? zeile('Schaden', dmg(k as TroopId), 40 * top) + zeile('Ausdauer', hp(k as TroopId), 100 * (1 + META.hpPerLevel * (META.maxLevel - 1))) + `<ul>${T.perks.map((x, i) => `<li class="${l >= META.perkAt[i] ? 'an' : ''}"><em>${l >= META.perkAt[i] ? '<svg viewBox="0 0 24 24"><path d="M5 12.500l5 5L19.500 7"/></svg>' : META.perkAt[i]}</em>${x}</li>`).join('')}</ul>` : zeile('Mehr Leute', x => Math.round(META.campMehr * (x - 1) * 100), META.campMehr * (META.maxLevel - 1) * 100, ' %')) + '</div>'
  $('#trupp .unten').innerHTML = !auf ? `<p>Kommt ab Stufe ${T!.unlock + 1} dazu.</p>` : (camp ? '' : `<button class="pick${da ? ' da' : ''}" data-pick="${k}">${da ? 'Ist dabei' : 'Mitnehmen'}</button>`) + (p ? `<button class="kauf" data-buy="${k}" ${save.coins < p ? 'disabled' : ''}>Verbessern<span>${ico('muenze')}${p}</span></button>` : '<button class="kauf" disabled>Höchster Rang</button>')
}
function runenTeil() {
  const d = done(), p = runenPlatz(d), R = Object.keys(RUNES) as RuneId[], n = R.filter(hat).length
  const t = !n ? `Eine Rune ist ein Zauber, der im ganzen Lauf wirkt. Deine erste bekommst du nach Level ${RUNEN_AB.weit}.` : p === 1 ? 'Ein Zauber, der im ganzen Lauf wirkt. Tippe die an, die mitkommen soll.' : `${p === 2 ? 'Zwei' : 'Drei'} Zauber wirken zugleich. Tippe an, welche mitkommen.`
  const plaetze = n ? `<div class="plaetze">${[0, 1, 2].map(i => { const r = save.aktiv[i]; return i < p ? r ? `<button data-rune="${r}" style="--r:${RUNEN_FARBE[r]}" aria-label="${RUNES[r].name} ablegen">${runeBild(r)}<span>${RUNES[r].name}</span></button>` : '<i>frei</i>' : `<i class="zu">Ab Stufe ${i === 1 ? 21 : 41}</i>` }).join('')}</div>` : ''
  return `<p>${t}</p>${plaetze}<div class="runen">${[...R.filter(hat), ...R.filter(r => !hat(r))].map(r => { const da = hat(r), an = save.aktiv.includes(r); return `<button ${da ? `data-rune="${r}"` : 'disabled'} style="--r:${RUNEN_FARBE[r]}" class="${da ? an ? 'an' : '' : 'fehlt'}">${runeBild(r)}<h1>${RUNES[r].name}</h1><p>${da ? r === 'herz' && save.ruh ? `Ruht noch ${save.ruh === 1 ? 'einen Sieg' : save.ruh + ' Siege'} lang.` : RUNES[r].text : `Ab Stufe ${RUNEN_AB[r] + 1}`}</p>${an ? '<b>dabei</b>' : ''}</button>` }).join('')}</div>`
}
const zeigeFach = (f: typeof fach) => { if (f === fach) return; fach = f; snd.play('ui'); drawLager(); $('#lager .roll').scrollTop = 0 }
$('.wahl2').addEventListener('click', e => { const f = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset.fach; if (f) { snd.unlock(); zeigeFach(f as typeof fach) } })
{ let x = 0, y = 0; const r = $('#lager .roll'); r.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY }, { passive: true }); r.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.8) zeigeFach(dx < 0 ? 'runen' : 'truppen') }, { passive: true }) }
$('#lager .roll').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!b) return; snd.unlock(); snd.play('ui'); const y = $('#lager .roll').scrollTop
  if (b.dataset.wer) { wer = b.dataset.wer as Wer; page0('trupp'); $('#trupp .roll').scrollTop = 0; return }
  const ru = b.dataset.rune as RuneId | undefined; if (ru) { save.aktiv = save.aktiv.includes(ru) ? save.aktiv.filter(x => x !== ru) : [...save.aktiv, ru].slice(-runenPlatz(done())); tat('rune', save.aktiv.join('+')) }
  store(); page0('lager'); $('#lager .roll').scrollTop = y
})
$('#trupp .unten').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!b) return; snd.unlock(); const k = b.dataset.buy as Wer | undefined, t = b.dataset.pick as TroopId | undefined, y = $('#trupp .roll').scrollTop
  if (k) { if (!kann(k)) return; save.coins -= preis(k); if (k === 'camp') save.camp++; else save.lv[k]++; tat('kauf', k + stufeVon(k)); snd.play('buy') }
  if (t) { const max = zwei() ? 2 : 1; if (save.squad.includes(t)) { if (save.squad.length > 1) save.squad = save.squad.filter(x => x !== t) } else save.squad = [...save.squad, t].slice(-max); snd.play('bereit'); tat('trupp', save.squad.join('+')); snd.play('ui') }
  store(); page0('trupp'); $('#trupp .roll').scrollTop = y; if (k) { const q = $('#trupp .buehne img'); q.classList.add('hoch') }
})
/** Was man über ein Gebiet munkelt, solange es noch im Dunkeln liegt */
const AHNUNG: Record<PlaceId, string> = { damm: 'Hier fängt alles an', dorf: 'Man hört es sägen', friedhof: 'Nachts graben sie sich aus', mine: 'Tief unten brennt Licht', verlies: 'Im Dunkeln rasseln Ketten', burg: 'Da oben wartet jemand' }
const GLUT = ['#ff9a2a', '#ffb54a', '#5dff9a', '#ffa84a', '#ff5a4a', '#ff4a50']
/** Schattenriss des besonderen Gegners, auf der freien Seite neben dem Weg. Nur Umriss und Glühen, damit man rätselt */
const riss = (i: number, oben: number, unten: number) => [.36, .74].slice(0, 1).map(q => { const y = oben + (unten - oben) * q, nah = orte.reduce((a, b) => Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a); return `<div class="lauert" style="top:${y.toFixed(2)}%;left:${nah[0] > 50 ? 25 : 75}%;--c:${GLUT[i]}"><img src="${pic('bes-' + ORTE[i].id)}" alt=""><b>?</b></div>` }).join('')
let nebel: Nebel | null = null, enth: (Auf & { ort: number; laut: number; ziel: [number, number, number]; fertig: boolean }) | null = null, karteZeit = 0
/** Grenze unter dem Gebiet j in Prozent der Kartenhöhe */
const grenze = (j: number) => j <= 0 ? 100 : j >= ORTE.length ? 0 : (orte[j * JE_ORT][1] + orte[j * JE_ORT - 1][1]) / 2
function karteTakt(now: number) {
  const an = $('#karte').classList.contains('on'); if (!an || !nebel) { karteZeit = 0; if (!an && enth) enthEnde(); return } const dt = karteZeit ? Math.min(.05, (now - karteZeit) / 1000) : 0; karteZeit = now
  if (enth) enthTakt(dt); nebel?.zeichne(dt, enth && !enth.fertig ? enth : null)
}
/** Nach dem Endgegner: Licht staut sich an seinem Feld, reißt die Wolkendecke auf und läuft über das neue Gebiet. Kamera fährt mit, dann zieht Herbert auf das erste Level */
function enthuelle(n: number) {
  const i = (n % ANZAHL) / JE_ORT; save.cur = n + 1; save.stufe = 0; for (const id of ['end', 'runes']) sheet(id, false); page0(''); sheet('karte', true); $('#karte').classList.add('auf', 'neu'); enth = null; drawMap(i)
  const r = $('#karte .roll'), w = r.querySelector<HTMLElement>('.welt')!, h = w.clientHeight, [vx, vy] = orte[i * JE_ORT - 1], [zx, zy] = orte[i * JE_ORT], rand = (p: number) => Math.max(0, Math.min(h, p / 100 * h - r.clientHeight / 2)), held = r.querySelector<HTMLElement>('.held')
  enth = { t: 0, von: [vx / 100, vy / 100], ort: i, laut: 0, fertig: false, ziel: [rand(vy), Math.max(0, Math.min(rand(vy), grenze(i + 1) / 100 * h - r.clientHeight * .12)), rand(zy)] }
  if (held) held.style.translate = `${(vx - zx) / 100 * w.clientWidth}px ${(vy - zy) / 100 * h}px`; r.scrollTop = enth.ziel[0]; snd.leise(false); snd.musikstueck = null
}
function enthTakt(dt: number) {
  const e = enth!, r = $('#karte .roll'), R = r.clientWidth; if (e.fertig) return; e.t += dt; const t = e.t, f = (a: number, b: number) => { const q = Math.max(0, Math.min(1, (t - a) / (b - a))); return q * q * (3 - 2 * q) }, laut = (k: number, ab: number, s: () => void) => { if (e.laut === k && t >= ab) { e.laut++; s() } }
  laut(0, .05, () => snd.play('beben')); laut(1, AUFRISS, () => { snd.play('aufriss'); buzz([40, 30, 90]); r.classList.add('ruck'); snd.musikstueck = MUSIK[ORTE[e.ort].id] })
  laut(2, AUFRISS + 1.75, () => { $('#neuland').innerHTML = `<small>Neues Gebiet</small><h1 style="--g:${GEGEND[e.ort]}">${ORTE[e.ort].name}</h1>`; $('#neuland').classList.add('on'); snd.play('stempel'); buzz(40) })
  const zurueck = AUFRISS + WELLE + 1.1; r.scrollTop = e.ziel[0] + (e.ziel[1] - e.ziel[0]) * f(AUFRISS + .15, AUFRISS + 2) + (e.ziel[2] - e.ziel[1]) * f(zurueck, zurueck + 1.1)
  const weit = nebel!.weite(e) * R, h = r.querySelector<HTMLElement>('.welt')!.clientHeight; { const l = r.querySelector<HTMLElement>('.lauert'), y = l ? parseFloat(l.style.top) / 100 * h : 0; if (l && !l.classList.contains('hell') && y > grenze(e.ort + 1) / 100 * h && t > AUFRISS && Math.hypot(parseFloat(l.style.left) / 100 * R - e.von[0] * R, y - e.von[1] * h) < weit * .85) { l.classList.add('hell'); snd.play('ertappt') } } for (const b of r.querySelectorAll<HTMLElement>('.ort.warte')) { const x = parseFloat(b.style.left) / 100 * R, y = parseFloat(b.style.top) / 100 * h; if (t > AUFRISS && Math.hypot(x - e.von[0] * R, y - e.von[1] * h) < weit * .9) { b.classList.remove('warte'); b.classList.add('plopp'); snd.play('feld', 0, (+b.dataset.l! - 1) % JE_ORT) } }
  laut(3, zurueck, () => $('#neuland').classList.remove('on')); laut(4, zurueck + .75, () => { const k = r.querySelector<HTMLElement>('.held'); if (k) { k.style.transition = 'translate .75s cubic-bezier(.5,0,.3,1)'; k.style.translate = '0 0' } snd.play('ui') }); if (t > zurueck + 1.65) enthEnde()
}
/** Schluss der Enthüllung, auch wenn jemand sie wegtippt: alles offen, Tafel mit „Weiter“ */
function enthEnde() {
  const e = enth; if (!e || e.fertig) return; e.fertig = true; if (!$('#karte').classList.contains('on')) { enth = null; $('#karte').classList.remove('auf', 'neu'); return }
  $('#neuland').classList.remove('on'); drawMap(); $('#karte .roll').scrollTop = e.ziel[2]; $('#karte').classList.remove('auf'); snd.musikstueck = MUSIK[ORTE[e.ort].id]
  $('#wahl').innerHTML = `<small>Neues Gebiet entdeckt</small><h1>${ORTE[e.ort].name}</h1><p>${META.tor} Münzen Beute. Hier sieht alles anders aus und wehrt sich anders.</p><button class="los" data-neu>Weiter</button>`
}
function drawMap(neu = 0) {
  if (!neu && enth?.fertig === false) return
  const r = $('#karte .roll'), n = save.cur, runde = Math.floor((n - 1) / ANZAHL) * ANZAHL, offen = Math.min(ORTE.length - 1, Math.max(0, Math.floor((vorne() - 1 - runde) / JE_ORT)) - (neu ? 1 : 0))
  r.innerHTML = `<div class="welt"><img src="${karteUrl}" alt="" width="${karteMass[0]}" height="${karteMass[1]}">${ORTE.map((o, i) => { const g = grenze, oben = g(i + 1), z = orte[i * JE_ORT + JE_ORT - 1][0] > 50; return `<div class="gegend${z ? '' : ' re'}" style="top:${oben.toFixed(2)}%;height:${(g(i) - oben).toFixed(2)}%;--g:${GEGEND[i]}"><h2${i > offen ? ' class="dunkel"' : ''}>${i > offen ? AHNUNG[o.id] : o.name + (runde ? ' ' + 'I'.repeat(1 + runde / ANZAHL) : '')}<small>${i > offen ? `Ab Stufe ${runde + i * JE_ORT + 1}` : `Level ${runde + i * JE_ORT + 1}–${runde + (i + 1) * JE_ORT}`}</small></h2></div>${i > offen ? riss(i, oben, g(i)) : ''}` }).join('')}${orte.map(([x, y], i) => { const k = runde + i + 1, ok = avail(k), s = save.stars[k - 1] ?? 0; const og = Math.floor(i / JE_ORT); if (og > offen && !(neu && og === neu)) return ''; return `<button class="ort${neu && og === neu ? ' warte' : ''}${ok ? '' : ' zu'}${(i + 1) % JE_ORT ? '' : ' gross'}${k === n && n !== vorne() ? ' an' : ''}" data-l="${k}" ${ok ? '' : 'disabled'} style="left:${x}%;top:${y}%"><span>${k}</span>${s ? `<div class="stars">${starRow(s)}</div>` : ''}${save.sk[k - 1] ? `<div class="sk">${ico('schaedel').repeat(save.sk[k - 1])}</div>` : ''}${k === vorne() ? `<img class="held" src="${pic('camp')}" alt="">` : ''}</button>` }).join('')}</div>`
  nebel = new Nebel(r, r.querySelector<HTMLElement>('.welt')!, { kante: Array.from({ length: ORTE.length + 1 }, (_, j) => grenze(j)), offen: offen + 1, glut: GLUT }); drawWahl(); const w = r.querySelector<HTMLElement>('.welt')!, h = w.clientWidth * karteMass[1] / karteMass[0]; r.scrollTop = h * orte[n - 1 - runde][1] / 100 - r.clientHeight * .42
}
/** Was es für zwei und drei Sterne braucht */
const regel = (l: Level) => { const [z, d] = grenzen(l), s = (n: number) => `<span class="stars">${starRow(3).split('</svg>').slice(0, n).join('</svg>')}</svg></span>`; return `<div class="regel"><span>${s(3)} max. ${d} Treffer</span><span>${s(2)} max. ${z}</span></div>` }
function drawWahl() { const n = save.cur, l = levelOf(n); $('#wahl').innerHTML = `<small>${n < vorne() ? 'Schon geschafft' : 'Dein nächstes Level'}</small><h1>${n}. ${l.name}</h1><p>${l.idee ?? ''}</p>${regel(l)}<div id="chips">${maxStufe(n) ? stufen(n) : ''}${vorschau(l)}</div><button class="los">${n < vorne() ? 'Nochmal spielen' : 'Los!'}</button>` }
$('#karte .roll').addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-l]'); if (!b || enth) return; snd.unlock(); snd.play('ui'); const n = +b.dataset.l!, y = $('#karte .roll').scrollTop; if (!avail(n)) return; if (n !== save.cur) save.pech = 0; save.cur = n; save.stufe = 0; store(); drawMap(); $('#karte .roll').scrollTop = y })
$('#karte').addEventListener('pointerdown', () => { if (enth && !enth.fertig && enth.t > .6) enthEnde() })
$('#wahl').addEventListener('click', e => { const t = e.target as HTMLElement; if (t.closest('[data-neu]')) { enth = null; save.neu.shift(); store(); $('#karte').classList.remove('neu'); snd.unlock(); snd.play('ui'); sheet('karte', false); showNeu(); return } if (t.closest('.stufe')) { wechsle(); drawWahl() } else if (t.closest('.los')) { snd.unlock(); reset(); begin() } })
function drawZiele() {
  $('#ziele .roll').innerHTML = '<p>Zählen über alle Läufe. Der Lohn kommt am Ende des Laufs.</p>' + save.ziele.map(z => `<div class="ziel"><span><b>${ZIELE[z.id].text(z.soll)}</b><small>${z.ist} von ${z.soll}</small><span class="balken"><i style="width:${Math.round(z.ist / z.soll * 100)}%"></i></span></span><em>${ico('muenze')}${z.lohn}</em></div>`).join('') +
    (done() < 2 ? '' : `<h2>Tagesschlacht</h2><p>Jeden Tag ein anderes Level. Der erste Sieg des Tages bringt 150 Münzen extra.${save.tag.d === heute() && save.tag.best ? ` Dein bester Lauf heute: ${save.tag.best} Leute.` : ''}</p>`)
}

$('#toTroops').addEventListener('click', () => { snd.unlock(); direkt = false; if (save.neu.length) showNeu(); else { home(); fach = 'truppen'; page0('lager') } }); $('#toMap').addEventListener('click', () => { snd.unlock(); direkt = false; if (save.neu.length) showNeu(); else { home(); page0('karte') } })

const RUNEN_FARBE: Record<RuneId, string> = { weit: '#c8f04a', dick: '#d5deee', geld: '#2fe0b4', trotz: '#ff8a9a', herz: '#3dff6e', zugabe: '#ffb01e', kette: '#ff7a24', schild: '#5ce0ff', donner: '#7e88ff', ruf: '#ff4a55', glut: '#ff5a18', rausch: '#ff3fc0' }
/** „Weiter“ nach einem Sieg geht nach den Neuheiten direkt ins nächste Level, der Home-Knopf ins Hauptmenü */
let direkt = false
/** Zeigt nacheinander, was neu dazugekommen ist: Ort, Truppe, Rune */
/** Der zweite Platz füllt sich beim ersten Mal von selbst: wer nur mit Schützen weiterzog, hing in Level 2 fest */
function zweite() { if (save.zw || !zwei()) return; save.zw = 1; if (save.squad.length > 1) return; const k: TroopId = save.squad[0] === 'sword' ? 'bow' : 'sword'; save.squad = [...save.squad, k]; save.neu.unshift(k) }
function showNeu() {
  const k = save.neu[0]; if (k?.startsWith('ort') && +k.slice(3) % ANZAHL) { enthuelle(+k.slice(3)); return } if (!k) { if (direkt) { nachVorne(); reset(); begin() } else home(); direkt = false; return } let kopf = '', titel = '', text = '', bild = '', farbe = ''
  if (k === 'feldzug') { kopf = 'Neuer Feldzug'; titel = 'Sechs Orte, sechzig Level'; text = 'Deine Truppen, Ränge und Münzen hast du noch. Runen bekommst du jetzt der Reihe nach, die alten sind als Münzen ausgezahlt.'; bild = `<img src="${pic('camp')}" alt="">` }
  else if (k === 'sterne') { kopf = 'Neue Regel'; titel = 'Sterne gibt es für Können'; text = 'Es zählt, wie oft dich Fallen, rote Tore und rote Flächen treffen. Drei Sterne bekommt nur, wer fast fehlerfrei spielt. Deine geschafften Level bleiben, den zweiten und dritten Stern kannst du dir neu holen.'; bild = `<div class="stars">${starRow(3)}</div>` }
  else if (k === 'platz') { kopf = 'Platz für mehr'; titel = runenPlatz(done()) === 2 ? 'Zwei Runen zugleich' : 'Drei Runen zugleich'; text = 'Such dir im Heer-Menü aus, welche zusammen am besten zu deinen Truppen passen.'; bild = `<div class="reihe">${save.aktiv.concat((Object.keys(RUNES) as RuneId[]).filter(r => hat(r) && !save.aktiv.includes(r))).slice(0, runenPlatz(done())).map(runeBild).join('')}</div>` }
  else if (k.startsWith('ort')) { const n = +k.slice(3), nx = ortVon(n + 1); kopf = `${ortVon(n).name} erobert`; titel = n % ANZAHL ? `Weiter zum Ort ${nx.name}` : 'Du hast die Krone'; text = n % ANZAHL ? `${META.tor} Münzen Beute. Dort sieht alles anders aus und wehrt sich anders.` : `${META.tor} Münzen Beute. Der Feldzug beginnt von vorn, mit deutlich zäheren Gegnern.`; bild = `<img src="${pic('camp')}" alt="">` }
  else if (k.startsWith('bes')) { const w = k.slice(3) as PlaceId; kopf = 'Neuer Gegner'; titel = BES[w].name; text = BES[w].text; bild = `<img src="${pic('bes-' + w)}" alt="">` }
  else if (k in TROOPS) { const T = TROOPS[k as TroopId]; kopf = 'Neue Truppe'; titel = T.name; text = T.text + (save.squad.includes(k as TroopId) ? ' Sie ziehen ab jetzt mit.' : ''); bild = `<img src="${pic(k)}" alt="">` }
  else { const R = RUNES[k as RuneId]; if (!R) { save.neu.shift(); showNeu(); return } kopf = (Object.keys(RUNES) as RuneId[]).filter(hat).length === 1 ? 'Deine erste Rune' : 'Neue Rune'; titel = R.name; text = R.text + (save.aktiv.includes(k as RuneId) ? ' Sie ist schon dabei.' : ' Im Heer-Menü kannst du sie gegen eine andere tauschen.'); bild = runeBild(k); farbe = RUNEN_FARBE[k as RuneId] }
  $('#runes').style.setProperty('--r', farbe || '#4fb3cf'); $('#runes').innerHTML = `<p>${kopf}</p><div class="neubild${farbe ? ' stein' : ''}">${bild}</div><h1>${titel}</h1><p>${text}</p><button class="los">Weiter</button>`; sheet('end', false); sheet('runes', true); snd.play('upgrade')
}
$('#runes').addEventListener('click', e => { if (!(e.target as HTMLElement).closest('.los')) return; save.neu.shift(); store(); snd.play('ui'); showNeu() })
$('#again').addEventListener('click', () => { snd.unlock(); if (game.phase === 'win') { direkt = !tagLauf; showNeu() } else { reset(); begin() } })
$('#heim').addEventListener('click', () => { snd.unlock(); snd.play('ui'); direkt = false; showNeu() })
// Zurück-Taste in der App: schließt das Oberste. false = ganz oben, dann verlässt sie das Spiel
Object.assign(window, { zurueck: () => {
  if ($('#neuda').classList.contains('on')) return true
  if ($('#mitfrage').classList.contains('on')) return false
  const on = (id: string) => $('#' + id).classList.contains('on'); if (enth && on('karte')) { if (!enth.fertig) enthEnde(); else $('#wahl .los').click(); return }
  if (on('setup')) { if ($('#sicher').hidden && $('#laden').hidden) setup(false); else frage(false) } else if (on('runes')) return false; else if (on('end')) { direkt = false; showNeu() } else if (running()) setup(true); else if (on('trupp')) page0('lager'); else if (on('lager') || on('karte') || on('ziele') || on('stufen')) home(); else return false
  return true
} })
const fpsEl = $('#fps'), showFps = () => { fpsEl.hidden = !save.fps }; showFps()
// Einstellungen, im Lauf zugleich Pause
const running = () => (game.phase === 'run' || game.phase === 'boss') && !view.stage
function setup(on: boolean) {
  const run = running(); paused = on && run; if (run || !on) snd.leise(on); $('#st').textContent = run ? 'Pause' : 'Einstellungen'; $('#back').textContent = run ? 'Weiter' : 'Fertig'; $('#quit').hidden = $('#neustart').hidden = !run; $('#ver').textContent = `Version ${__N__}`; $('#mitsch').hidden = run || !kannSenden(); $('#ver').hidden = $('#holen').hidden = $('#daten').hidden = $('#vorn').hidden = run; frage(false); $('#daten span').textContent = anzahl() ? `${anzahl()} ${anzahl() === 1 ? 'Lauf' : 'Läufe'}` : 'noch keine'; drawSetup(); sheet('setup', on); if (!on) neueVersion(); drag = null; if (run && on) tat('pause')
}
const drawSetup = () => { for (const b of document.querySelectorAll<HTMLElement>('#setup [data-o]')) { const k = b.dataset.o as 'muted' | 'still' | 'fps', an = k === 'fps' ? save.fps : !save[k]; b.classList.toggle('an', an); b.setAttribute('aria-pressed', String(an)) } const m = $('#mitsch'); m.classList.toggle('an', erlaubt()); m.setAttribute('aria-pressed', String(erlaubt())) }
$('#setup').addEventListener('click', e => { const k = (e.target as HTMLElement).closest<HTMLElement>('[data-o]')?.dataset.o as 'muted' | 'still' | 'fps' | undefined; if (!k) return; save[k] = !save[k]; snd.unlock(); snd.setMuted(save.muted); showFps(); if (k === 'still') buzz(40); snd.play('ui'); store(); drawSetup() })
$('#daten').addEventListener('click', async () => { if (!anzahl()) return; snd.play('ui'); const { ziele: _z, muted: _m, still: _s, ...stand } = save, w = await teilen(await packen(stand)); if (w) geteilt(); $('#daten span').textContent = w === 'kopiert' ? 'Kopiert, jetzt einfügen' : w ? 'Bereit' : 'Ging leider nicht' })
$('#pause').addEventListener('click', () => { snd.play('ui'); setup(true) }); $('#gear').addEventListener('click', () => { snd.unlock(); snd.play('ui'); setup(true) }); $('#back').addEventListener('click', () => { snd.unlock(); setup(false) }); $('#neustart').addEventListener('click', () => { snd.unlock(); snd.play('ui'); tat('neustart', save.cur); reset(); begin() }); $('#quit').addEventListener('click', () => { snd.play('ui'); tat('aufgegeben', save.cur); home() })
// Alles auf Anfang: erst fragen, dann löschen. Ton, Vibration und Bildrate bleiben, die Spieldaten auch
const frage = (an: boolean) => { $('#laden').hidden = true; $('#sicher').hidden = !an; $('#wahlen').hidden = an; if (an) $('#st').textContent = 'Wirklich von vorn?'; else if (!running()) $('#st').textContent = 'Einstellungen' }
$('#vorn').addEventListener('click', () => { snd.unlock(); snd.play('ui'); frage(true) }); $('#nein').addEventListener('click', () => { snd.play('ui'); frage(false) })
$('#ja').addEventListener('click', () => { const { muted, still, fps, fz } = save; tat('vonvorn', done()); Object.assign(save, leer(), { muted, still, fps, fz }); fuellen(save.ziele, save.fertig); store(); snd.play('upgrade'); setup(false); home() })
// Spielstand aus einem anderen Browser holen. Auf dem iPhone hat das Symbol auf dem Home-Bildschirm einen eigenen Speicher, Safari auch
let geholt: ReturnType<typeof sauber> | null = null
const LT = 'Öffne das Spiel dort, wo dein alter Stand ist. Tippe in den Einstellungen auf „Spieldaten teilen“ und füge den Text hier ein.'
const holen = () => { geholt = null; $('#sicher').hidden = true; $('#wahlen').hidden = true; $('#laden').hidden = false; $('#st').textContent = 'Spielstand laden'; $('#ladetext').textContent = LT; $<HTMLTextAreaElement>('#ladefeld').value = ''; $('#ladefeld').hidden = false; $('#ladejetzt').textContent = 'Einfügen' }
const pruefe = async (text: string) => {
  try { geholt = sauber(await lesen(text)) } catch (e) { geholt = null; $('#ladetext').textContent = (e as Error).message; return }
  let d = 0; while (geholt.stars[d]) d++; $('#ladetext').textContent = `Gefunden: Stufe ${d + 1} mit ${geholt.coins} Münzen. Das ersetzt deinen jetzigen Stand, Stufe ${done() + 1} mit ${save.coins} Münzen.`; $('#ladefeld').hidden = true; $<HTMLElement>('#ladefeld').blur(); $('#ladejetzt').textContent = 'Übernehmen'
}
$('#holen').addEventListener('click', () => { snd.unlock(); snd.play('ui'); holen() }); $('#ladenein').addEventListener('click', () => { snd.play('ui'); frage(false) })
$('#ladefeld').addEventListener('input', () => { const v = $<HTMLTextAreaElement>('#ladefeld').value; $('#ladejetzt').textContent = v.trim() ? 'Laden' : 'Einfügen'; if (/:ENDE\s*$/.test(v)) void pruefe(v) })
$('#ladejetzt').addEventListener('click', async () => {
  snd.play('ui'); const f = $<HTMLTextAreaElement>('#ladefeld')
  if (!geholt) { let v = f.value; if (!v.trim()) try { v = await navigator.clipboard.readText() } catch { /* nicht erlaubt: von Hand einfügen */ } if (v.trim()) await pruefe(v); else { $('#ladetext').textContent = 'Halte den Finger auf das Feld und tippe auf „Einfügen“.'; f.focus() } return }
  const { muted, still, fps } = save; Object.assign(save, leer(), geholt, { muted, still, fps }); geholt = null; save.ziele = []; fuellen(save.ziele, save.fertig); tat('geladen', done()); zweite(); store(); snd.play('upgrade'); setup(false); if (save.neu.length) showNeu(); else home()
})
$('#urteil').addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!b) return; urteil(+b.dataset.u!); snd.play('ui'); for (const q of document.querySelectorAll('#urteil button')) q.classList.toggle('an', q === b) })

// ── Steuerung: relativ zum Finger, an der Fahrbahnkante sofort umkehrbar ──
let drag: { id: number; x: number } | null = null
const keys = new Set<string>()
const move = (px: number) => { game.targetX = Math.max(-game.limit, Math.min(game.limit, game.targetX + px * view.unitsPerPixel * CFG.steer.sensitivity)) }
// Im Browser darf Ton erst nach der ersten Berührung starten, in der App sofort
for (const e of ['pointerup', 'touchend', 'click']) addEventListener(e, () => snd.unlock(), { capture: true }) // Safari zählt nur touchend und click
canvas.addEventListener('pointerdown', e => { snd.unlock(); drag = { id: e.pointerId, x: e.clientX }; try { canvas.setPointerCapture(e.pointerId) } catch { /* egal */ } })
canvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' && game.phase !== 'ready') { game.targetX = Math.max(-game.limit, Math.min(game.limit, (e.clientX - innerWidth / 2) * view.unitsPerPixel * 1.1)); return }
  if (!drag || drag.id !== e.pointerId) return
  move(e.clientX - drag.x); drag.x = e.clientX
})
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (drag?.id === (e as PointerEvent).pointerId) drag = null })
addEventListener('keydown', e => {
  if (e.target instanceof HTMLTextAreaElement) return
  if (['a', 'd', 'A', 'D', 'ArrowLeft', 'ArrowRight'].includes(e.key)) { snd.unlock(); keys.add(e.key.toLowerCase()); e.preventDefault() }
  if ((e.key === ' ' || e.key === 'Enter') && !(document.activeElement instanceof HTMLButtonElement)) { snd.unlock(); if (ended && game.phase === 'lose') { reset(); begin() } else if ($('#menu').classList.contains('on') && !$('#setup').classList.contains('on') ) begin() }
})
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear())
addEventListener('resize', () => view.resize()); addEventListener('contextmenu', e => e.preventDefault())
document.addEventListener('visibilitychange', () => { if (document.hidden && running() && !paused) setup(true); snd.sicht() })

const timeScale = () => freeze > 0 ? .08 : slowmo > 0 ? .35 : 1
let prev = performance.now()
function frame(now: number) {
  karteTakt(now)
  requestAnimationFrame(frame)
  const real = Math.max(0, Math.min(.1, (now - prev) / 1000)); prev = now
  if (!paused) tick(real); view.render(game, paused ? 0 : real * timeScale(), real); hud(paused ? 0 : real)
}
function tick(real: number) {
  const k = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0)
  if (k) game.targetX += k * CFG.steer.keySpeed * real
  const dt = real * timeScale(); freeze = Math.max(0, freeze - real); slowmo = Math.max(0, slowmo - real)
  for (let left = dt; left > 1e-5; left -= 1 / 60) game.step(Math.min(left, 1 / 60))
  for (const m of [25, 50, 100, 200, 300, 500, 800]) if (gross < m && game.count >= m && gross > 0 && game.level.start < m) { float(m + ' Mann!', game.x, game.dist + 6, '#ffd23d', 54); view.punch(.9); snd.play('streak') }
  gross = Math.max(gross, game.count); takt(game, view.fps); if (game.phase === 'boss') snd.musikstueck = 'schlacht'
  if (endTimer > 1 && game.phase === 'win' && game.dist - game.rb > game.gateF + 3.4) endTimer = Math.min(endTimer, .5)
  if (endTimer > 2 && game.phase === 'win' && !game.level.tor && game.dist > game.zielF + 5) endTimer = 1.6 // erst wenn der Letzte drin ist
  if (endTimer > 0) { endTimer -= real; if (endTimer <= 0 && !ended) finish() }
}
function hud(dt: number) {
  if (save.fps) { const t = `${view.fps} Bilder/s (tiefster Wert ${view.low}) · Qualität ${7 - view.quality} von 7`; if (fpsEl.textContent !== t) fpsEl.textContent = t }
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
  if (game.boss) { const k = `scaleX(${Math.max(0, game.boss.hp / game.boss.max).toFixed(3)})`; $('#bh').style.transform = k; $('#bl').style.transform = k; if (game.boss.kind === 'horde') { const q = `Letzte Horde: ${Math.ceil(game.boss.hp)}`; if ($('#bn').textContent !== q) $('#bn').textContent = q } }
  lostT += dt; if (lostT > .3) { if (lostSum >= 1) float('−' + Math.round(lostSum), game.x + 1, game.dist, '#ff8a9a', 34); lostSum = 0; lostT = 0 }
  for (const f of floats) { f.t += dt; const k = f.t / .9; f.el.style.opacity = k >= 1 ? '0' : String(Math.min(1, (1 - k) * 2.5)); if (k < 1) f.el.style.transform = `translate(${f.x}px,${f.y - 70 * k}px) translate(-50%,-50%) scale(${(k < .15 ? .5 + k * 5 : 1.25 - Math.min(.25, (k - .15))).toFixed(2)})` }
}
if (new URLSearchParams(location.search).has('test')) Object.assign(window, { G: { page0, setup, lane, save, home, levelOf, finish, packen, showNeu, begin2: () => { reset(); begin() }, snd, game, view, tick, hud, reset, begin } })
// Erst alles laden, dann loslegen
Promise.race([Promise.all([document.fonts.load('40px Schrift'), document.fonts.load('40px Logo')]), new Promise(r => setTimeout(r, 1200))]).catch(() => 0).then(() => view.load()).then(() => nachVorne()).then(() => view.setPlace(levelOf(save.cur).place ?? 'damm')).then(() => {
  for (const [q, k] of [['.geld img', 'muenze'], ['[data-s=lager] img, #toTroops img', 'lager'], ['[data-s=karte] img, #toMap img', 'karte'], ['[data-s=ziele] img', 'truhe'], ['#tag img', 'fahne']]) for (const i of document.querySelectorAll<HTMLImageElement>(q)) if (!i.closest('#squad')) i.src = img[`./gfx/icon-${k}.webp`]
  $('#load').remove(); zweite(); if (save.neu.length) { reset(); showNeu() } else home(); snd.unlock(false); prev = performance.now(); requestAnimationFrame(frame); (window as unknown as { ready: boolean }).ready = true
}).catch(e => { $('#load').textContent = 'Das Spiel konnte nicht laden. Bitte Seite neu öffnen.'; console.error(e) })
