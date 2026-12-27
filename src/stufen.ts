// Von Hand gesetzte Level: jeder Schritt steht hier einzeln, nichts wird aufgefüllt. Regeln dafür:
// höchstens zwei neue Sachen je Level (erst allein, dann mit Gegnern, dann im Finale), nichts zweimal in derselben Form, höchstens drei Fässer am Stück.
// Zahlen richten sich nach der erwarteten Armee c.E. c.g = Leute, die der Schritt bringen soll. Rückgabe = Länge in Metern. a = Anfang, s = Seite
import type { EnemyKind, PanelDef, Wave } from './config.ts'
import { banner, barrel, bomb, foes, hp, pack, pair, pump, type Ctx } from './gen.ts'
import { bahnen } from './hand.ts'
import type { Bau } from './level/bau.ts'
import { MUEHLE } from './level/muehle.ts'
import { FRIEDHOF } from './level/friedhof.ts'
import { BERGWERK } from './level/bergwerk.ts'
import { VERLIES } from './level/verlies.ts'
import { BURG } from './level/burg.ts'

const add = (n: number): PanelDef => ({ op: 'add', n: Math.round(n) }), mal = (n: number): PanelDef => ({ op: 'mul', n })
const rot = (c: Ctx, teil: number) => add(-Math.max(2, c.E * teil))
/** Tor aus beliebigen Feldern: [Inhalt, links, rechts] */
const tor = (c: Ctx, at: number, ...P: [PanelDef, number, number][]) => c.ev.push({ at, type: 'gates', panels: P.map(([def, x0, x1]) => ({ def, x0, x1 })).sort((p, q) => p.x0 - q.x0) })
/** Feld auf Seite s: von innen a bis außen b */
const feld = (d: PanelDef, s: number, a: number, b: number): [PanelDef, number, number] => s > 0 ? [d, a, b] : [d, -b, -a]
/** Trupp mit fester Obergrenze: so viele wie sec Sekunden Beschuss, höchstens max */
const trupp = (c: Ctx, at: number, sec: number, x = 0, w = 9, kind: EnemyKind = 'grunt', max = 999) => pack(c, at, kind, Math.max(1, Math.min(max, foes(c, sec))), x, w)
const trommler = (c: Ctx, at: number, x: number) => c.ev.push({ at, type: 'pack', e: +c.E.toFixed(1), kind: 'bes', n: 1, x, width: 1, hp: Math.round(Math.max(8, 3 + c.E * .9)) })
const beschuss = (c: Ctx, at: number, len: number, every: number) => c.ev.push({ at, type: 'siege', len, every })
const welle = (c: Ctx, sec: number, x = 0, width = 9, kind: EnemyKind = 'grunt'): Wave => ({ kind, n: Math.max(1, Math.min(200, foes(c, sec))), x, width })

export const STUFEN: Record<number, Bau> = {
  ...Object.fromEntries([...MUEHLE, ...FRIEDHOF, ...BERGWERK, ...VERLIES, ...BURG]),
  // ── 1 Der Aufbruch ── neu: Fahnen, Plus-Tor, Fußvolk
  1: { start: 1, stufen: [
    { k: 'fahnen', g: 5, d: .6, run: (c, a, s) => { banner(c, a, 2.4 * s, 2, 2); banner(c, a + 14, -2.4 * s, 3, 3); return 34 } },
    { k: 'plustor', g: 9, d: .6, run: (c, a) => { tor(c, a, [pump(c, 1, 5, 1.6), -2.2, 2.2]); return 34 } },
    { k: 'dreimann', d: .7, run: (c, a) => { pack(c, a + 4, 'grunt', 5, 0, 5); return 32 } },
    { k: 'grossklein', g: 15, d: .7, run: (c, a, s) => { pair(c, pump(c, -2, 8, 1.9), add(3), a); return 38 } },                       // sofort wenig oder heißschießen
    { k: 'querreihe', g: 18, d: .75, run: (c, a, s) => { trupp(c, a, 1.8, 0, 9); banner(c, a + 7, -3 * s, 2, 2); return 38 } },
    { k: 'fahnenschlange', g: 24, d: .75, run: (c, a, s) => { for (let i = 0; i < 6; i++) { const x = 3.3 * Math.sin(i * 1.05 + .5) * s; banner(c, a + i * 7, x, 1, 1); if (i % 2) pack(c, a + i * 7 + 3, 'grunt', 3, -x * .7, 2.4) } return 48 } },
    { k: 'haufen', g: 30, d: .8, s: -1, run: (c, a, s) => { trupp(c, a + 6, 3, 1.7 * s, 5.6); banner(c, a + 14, 2.8 * s, c.g, 4); return 42 } },   // die Leute stehen hinter dem Haufen
    { k: 'torwache1', g: 40, d: .8, run: (c, a, s) => { trupp(c, a - 4, 1, -3 * s, 3); trupp(c, a - 4, 1, 3 * s, 3); tor(c, a + 10, [pump(c, 3, c.g * 1.1, 2.4), -2, 2]); return 42 } },
    { k: 'fluegel', d: .9, run: (c, a, s) => { trupp(c, a, 1.8, -3 * s, 3.4); trupp(c, a + 15, 1.8, 3 * s, 3.4); trupp(c, a + 34, 4, 0, 8.6); return 52 } },
  ] },
  // ── 2 Fass um Fass ── neu: Leutefass
  2: { start: 1, ende: c => [[welle(c, 2.4)], [welle(c, 1.6, -3, 3.6), welle(c, 1.6, 3, 3.6)], [welle(c, 4.4)]], stufen: [
    { k: 'fahnenreihe', g: 4, d: .6, run: (c, a, s) => { banner(c, a, -2.8 * s, 4, 4); pack(c, a + 18, 'grunt', 2, 0, 2.4); return 30 } },
    { k: 'einfass', g: 9, d: .6, run: (c, a, s) => { barrel(c, a + 4, 1.6 * s, 1.1, 1.3); return 36 } },
    { k: 'keil', d: .7, run: (c, a) => { for (let i = 0; i < 3; i++) pack(c, a + i * 3, 'grunt', 1 + i, 0, 1 + i * 2); return 34 } },
    { k: 'plusdrei', g: 17, d: .7, run: (c, a, s) => { tor(c, a, feld(add(2), -s, 1.8, 4.7), [pump(c, 0, 6, 1.7), -1.5, 1.5], feld(add(3), s, 1.8, 4.7)); trupp(c, a + 16, 1.4, 2.6 * s, 4); return 40 } },
    { k: 'entweder', g: 21, d: .8, run: (c, a, s) => { barrel(c, a + 6, -3.4 * s, 1.5, .55); barrel(c, a + 6, 3.4 * s, 2.4, 1); trupp(c, a + 22, 2.4, 0, 7); return 48 } },          // zwei Fässer nebeneinander, die Zeit reicht für eins
    { k: 'fassodertor', g: 27, d: .8, s: 1, run: (c, a, s) => { barrel(c, a + 4, -3 * s, 2, 1); tor(c, a + 4, feld(pump(c, 1, c.g * .7, 1.6), s, 1, 4.7)); trupp(c, a + 18, 1.6, -2 * s, 5); return 42 } },
    { k: 'gasse', g: 30, d: .85, run: (c, a, s) => { trupp(c, a, 1.7, -3.2 * s, 3); trupp(c, a, 1.7, 3.2 * s, 3); banner(c, a + 2, 0, c.g, 3); return 40 } },
    { k: 'dickfass', g: 40, d: .95, s: -1, run: (c, a, s) => { trupp(c, a, 1.8, 2.6 * s, 4); barrel(c, a + 9, 2.6 * s, 3, 1); trupp(c, a + 13, 1.8, -2.6 * s, 4); return 44 } },
  ] },
  // ── 3 Die falsche Seite ── neu: rotes Tor, ×2
  3: { start: 2, stufen: [
    { k: 'tormitte', g: 7, d: .6, run: (c, a, s) => { tor(c, a, feld(pump(c, 2, 6, 1.4), s, .2, 4.7)); pack(c, a + 14, 'grunt', 2, -2 * s, 3); return 36 } },
    { k: 'rotblau', g: 13, d: .65, s: -1, run: (c, a, s) => { pair(c, pump(c, 2, 6, 1.7), rot(c, .3), a); trupp(c, a + 7, 1.6, 2.4 * s, 4); return 34 } },
    { k: 'haufenlinks', g: 15, d: .8, run: (c, a, s) => { trupp(c, a, 3.4, -2.2 * s, 4.8); banner(c, a + 10, -3 * s, c.g, 3); return 38 } },
    { k: 'fassreihe', g: 21, d: .8, run: (c, a, s) => { trupp(c, a + 18, 2.4, 0, 8); barrel(c, a, -3.2 * s, .8, .3); barrel(c, a + 7, 0, 1.2, .4); barrel(c, a + 14, 3.2 * s, 1.7, .6); return 40 } },
    { k: 'rotmitte', g: 27, d: .8, run: (c, a, s) => { trupp(c, a - 7, 2.4, 1.6 * s, 5); tor(c, a + 6, feld(add(c.g * .4), -s, 1.8, 4.7), [rot(c, .35), -1.6, 1.6], feld(pump(c, 0, c.g, 1.8), s, 1.8, 4.7)); return 38 } },
    { k: 'rotschlange', g: 32, d: .85, run: (c, a, s) => { for (let i = 0; i < 4; i++) { const t = (i % 2 ? -s : s); tor(c, a + i * 11, feld(rot(c, .2), t, -1, 4.7)); banner(c, a + 1 + i * 11, -3 * t, c.g / 4, 2) } return 56 } },
    { k: 'kleinesuebel', d: .85, run: (c, a, s) => { trupp(c, a - 6, 1.8, -2.4 * s, 4.6); tor(c, a + 6, [add(-3), 1.1 * s > 0 ? 1.1 : -4.7, 1.1 * s > 0 ? 4.7 : -1.1], [rot(c, .35), s > 0 ? -4.7 : -1, s > 0 ? 1 : 4.7]); return 36 } },
    { k: 'zweireihen', d: .9, run: (c, a, s) => { trupp(c, a, 2, 2 * s, 5); trupp(c, a + 14, 2.4, -2 * s, 5); return 40 } },
    { k: 'nadeloehr', g: 42, d: .9, s: -1, run: (c, a, s) => { const x = 1.9 * s; trupp(c, a - 6, 2.4, 0, 8); tor(c, a, ...([[rot(c, .4), -4.7, x - 1], [mal(2), x - .9, x + .9], [rot(c, .4), x + 1, 4.7]] as [PanelDef, number, number][]).filter(p => p[2] - p[1] > .6)); return 32 } },    // ×2 genau zwischen Rot
    { k: 'schlusshaufen', d: 1, run: (c, a, s) => { trupp(c, a - 4, 6, 0, 9); trupp(c, a + 8, 5, 2.4 * s, 5); return 28 } },
  ] },
  // ── 4 Der Brückenwächter ── neu: Wächter
  4: { start: 2, ende: c => [[welle(c, 2.6, -2, 5)], [welle(c, 2.6, 2, 5)], [welle(c, 1.4, -3.4, 2.6), welle(c, 1.4, 3.4, 2.6), welle(c, 2, 0, 3)], [welle(c, 4.6)]], stufen: [
    { k: 'wachen', g: 7, d: .6, run: (c, a, s) => { for (let i = 0; i < 3; i++) { const x = (i % 2 ? -2.9 : 2.9) * s; pack(c, a + i * 13, 'grunt', 1 + (i > 1 ? 1 : 0), x, 1.5); banner(c, a + 4 + i * 13, x, 2, 2) } return 46 } },
    { k: 'fasswache', g: 14, d: .7, s: -1, run: (c, a, s) => { trupp(c, a, 1.4, 2.4 * s, 4); barrel(c, a + 7, 2.8 * s, 1.5, 1); return 38 } },
    { k: 'schraegreihe', d: .75, run: (c, a, s) => { for (let i = 0; i < 4; i++) trupp(c, a + i * 6, .8, (-3 + i * 2) * s, 2); return 38 } },
    { k: 'hochschiessen', g: 25, d: .75, run: (c, a) => { tor(c, a, [pump(c, -c.E * .4, c.g * 1.1, 3.4), -4.7, 4.7]); return 36 } },      // rot, bis man es blau schießt
    { k: 'zweimal', g: 38, d: .8, s: -1, run: (c, a, s) => { trupp(c, a - 8, 1.6, 2.6 * s, 4); pair(c, mal(2), add(c.g * .35), a + 6); return 36 } },
    { k: 'waechter', g: 46, d: 1, run: (c, a) => { trupp(c, a, 1.6, 0, 6); c.ev.push({ at: a + 14, type: 'guard', hp: hp(c, 3.9 * (.55 + .45 * c.d)), name: 'Der Brückenwächter', troops: Math.round(c.g) }); return 42 } },
    { k: 'fassschraege', g: 54, d: .8, run: (c, a, s) => { for (let i = 0; i < 3; i++) barrel(c, a + i * 6, (3.1 - i * 3.1) * s, .8, .36); return 38 } },
  ] },
  // ── 5 Letztes Aufgebot ── neu: Läufer. 24 Mann, fast kein Nachschub
  5: { start: 24, ende: c => [[welle(c, 1.4, -3.4, 2.4, 'runner'), welle(c, 2.6, 1.5, 5)], [welle(c, 1.4, 3.4, 2.4, 'runner'), welle(c, 2.6, -1.5, 5)], [welle(c, 5.4), welle(c, 1, 0, 3, 'runner')]], stufen: [
    { k: 'laeuferlinks', d: .7, run: (c, a, s) => { trupp(c, a, .6, -3.2 * s, 2.4, 'runner'); trupp(c, a + 14, .8, -3.2 * s, 2.4, 'runner'); return 36 } },
    { k: 'rotluecke', d: .75, run: (c, a, s) => { tor(c, a, feld(rot(c, .25), -s, -1.2, 4.7), feld(rot(c, .25), s, 3.6, 4.7)); trupp(c, a + 16, 1.4, -2.4 * s, 4.4); return 38 } },
    { k: 'zangenlauf', d: .8, run: (c, a) => { trupp(c, a, .8, -3.6, 2.2, 'runner'); trupp(c, a, .8, 3.6, 2.2, 'runner'); return 32 } },
    { k: 'zweifaesser', d: .8, run: (c, a, s) => { barrel(c, a, 3 * s, 1.4, .9); trupp(c, a + 5, 1.5, -2.4 * s, 4); barrel(c, a + 20, -3 * s, 1.4, .9); return 42 } },
    { k: 'hakenlauf', d: .85, run: (c, a, s) => { for (let i = 0; i < 5; i++) trupp(c, a + i * 7, .5, (-3.6 + i * 1.8) * s, 1.8, 'runner'); trupp(c, a + 38, 1.6, 2.4 * s, 4.4); return 56 } },
    { k: 'mitte', d: .85, run: (c, a) => { trupp(c, a, 4.4, 0, 6); return 34 } },
    { k: 'hinterfussvolk', d: .95, s: -1, run: (c, a, s) => { trupp(c, a, 2.8, 0, 8.6); for (let i = 0; i < 3; i++) trupp(c, a + 8 + i * 7, .8, [3.4, -3.4, 0][i] * s, 2, 'runner'); return 46 } },
    { k: 'letztefahnen', d: .9, run: (c, a, s) => { banner(c, a, 3.4 * s, 6, 3); trupp(c, a + 3, 3.4, -1 * s, 6.4); return 34 } },
  ] },
  // ── 6 Speere voraus ── neu: Speerträger, Pulverfass
  6: { start: 2, stufen: [
    { k: 'torzwei', g: 8, d: .6, run: (c, a, s) => { pair(c, pump(c, 1, 6, 1.4), add(2), a); pack(c, a + 14, 'grunt', 3, 0, 5); return 36 } },
    { k: 'spitzen', g: 14, d: .65, run: (c, a, s) => { for (let i = 0; i < 4; i++) { const x = (i % 2 ? 2.7 : -2.7) * s; pack(c, a + i * 10, 'spear', 1, x, 1); banner(c, a + 3 + i * 10, -x, Math.max(1, c.g / 4), 1) } return 48 } },
    { k: 'pulverhaufen', g: 20, d: .75, run: (c, a, s) => { trupp(c, a, 4.4, .8 * s, 6.4); bomb(c, a, .8 * s, .7); banner(c, a + 14, .8 * s, c.g, 2); return 40 } },          // ein Fass, ein Schuss, alle weg
    { k: 'fassspitzen', g: 26, d: .8, run: (c, a, s) => { pack(c, a, 'spear', 5, 2.8 * s, 3.4); barrel(c, a + 6, 2.8 * s, 1.6, 1); trupp(c, a + 18, 2, -1.6 * s, 6); return 42 } },
    { k: 'fahnenjagd', g: 33, d: .8, s: -1, run: (c, a, s) => { banner(c, a, 3.4 * s, c.g, 5); trupp(c, a + 4, .8, 3.2 * s, 2.4, 'runner'); trupp(c, a + 16, .8, 3.2 * s, 2.4, 'runner'); return 40 } },
    { k: 'speerwall', d: .85, run: (c, a, s) => { trupp(c, a, 1.7, 0, 9, 'spear'); bomb(c, a - 1, -2.4 * s, 1); trupp(c, a + 8, 1.6, 0, 8); return 42 } },
    { k: 'rotpulver', d: .85, run: (c, a, s) => { tor(c, a, feld(rot(c, .35), s, -.6, 4.7)); trupp(c, a + 10, 3.4, 2 * s, 5.4); bomb(c, a + 10, 3.2 * s, 1); trupp(c, a + 12, .8, -3.4 * s, 2.4, 'spear'); return 42 } },
    { k: 'malplus', g: 56, d: .85, run: (c, a, s) => { pair(c, mal(2), pump(c, c.g * .3, c.g * 1.1, 2.2), a); trupp(c, a + 14, 1.4, 2.6 * s, 4); return 40 } },
    { k: 'speergasse', g: 64, d: .95, s: -1, run: (c, a, s) => { trupp(c, a, 1.4, -2.2 * s, 5.4, 'spear'); trupp(c, a + 14, 1.4, 2.2 * s, 5.4, 'spear'); banner(c, a + 2, 3.8 * s, c.g / 2, 2); banner(c, a + 16, -3.8 * s, c.g / 2, 2); return 40 } },
    { k: 'speerflug', d: .95, run: (c, a, s) => { trupp(c, a, .6, -3.5 * s, 2.4, 'runner'); trupp(c, a + 5, .8, 0, 3, 'spear'); trupp(c, a + 10, .6, 3.5 * s, 2.4, 'runner'); trupp(c, a + 24, 3, .8 * s, 7); return 42 } },
    { k: 'letzterwall', d: 1.05, run: (c, a) => { trupp(c, a, 1.8, 0, 9, 'spear'); trupp(c, a + 14, 2.8, 0, 9); return 42 } },
  ] },
  // ── 7 Schatz auf drei Bahnen ── neu: Truhe, drei Bahnen
  7: { start: 1, ende: c => [[welle(c, 2.8), welle(c, .8, 3.4, 2.4, 'runner')], [welle(c, 1.6, 0, 9, 'spear')], [welle(c, 2.4, -2.4, 4.6), welle(c, 2.4, 2.4, 4.6)], [welle(c, 5)]], stufen: [
    { k: 'fassfrueh', g: 7, d: .6, run: (c, a, s) => { banner(c, a, 0, 2, 2); barrel(c, a + 10, -2.2 * s, 1.5, 1); return 40 } },
    { k: 'einzellaeufer', g: 12, d: .65, run: (c, a, s) => { for (let i = 0; i < 4; i++) pack(c, a + i * 7, 'runner', 1, [-3, -1, 1, 3][i] * s, 1); banner(c, a + 8, 3.2 * s, c.g, 3); return 42 } },
    { k: 'torspeer', g: 22, d: .7, s: -1, run: (c, a, s) => { trupp(c, a - 8, .8, 2.4 * s, 3.6, 'spear'); pair(c, pump(c, c.g * .5, c.g * 1.1, 1.8), rot(c, .25), a + 6); return 38 } },
    { k: 'truhe', g: 38, d: .85, run: (c, a, s) => bahnen(c, { x: 3.5 * s, sec: 9, look: 'truhe', reward: { weapon: 1 } }, 22, .85, true) },
    { k: 'neuewaffe', d: 1, run: (c, a) => { trupp(c, a + 4, 5, 0, 9); return 42 } },                                                 // mit der Waffe aus der Truhe ein Fest
    { k: 'doppelrot', g: 56, d: .9, run: (c, a, s) => { pair(c, mal(2), rot(c, .4), a); pair({ ...c, s: -s } as Ctx, add(c.g * .3), rot(c, .3), a + 17); return 44 } },
    { k: 'pulverpaar', d: 1, s: -1, run: (c, a, s) => { trupp(c, a, 3, 2.4 * s, 4.4); bomb(c, a, 2.4 * s, .7); trupp(c, a + 13, 3, -2.4 * s, 4.4, 'grunt'); bomb(c, a + 13, -2.4 * s, .7); return 40 } },
  ] },
  // ── 8 Hagelschlag ── neu: Beschuss
  8: { start: 2, stufen: [
    { k: 'ruhe', g: 8, d: .6, run: (c, a, s) => { banner(c, a, 3 * s, 3, 3); pack(c, a + 12, 'grunt', 3, -1 * s, 4); banner(c, a + 16, -3 * s, 3, 3); return 38 } },
    { k: 'nurbeschuss', g: 14, d: .65, run: (c, a, s) => { beschuss(c, a, 44, 1.7); banner(c, a + 8, -3 * s, c.g / 2, 2); banner(c, a + 28, 3 * s, c.g / 2, 2); return 52 } },
    { k: 'tortreppe', g: 26, d: .7, run: (c, a, s) => { tor(c, a, feld(pump(c, 1, c.g * .6, 1.3), s, .1, 4.7)); tor(c, a + 15, feld(pump(c, 1, c.g * .7, 1.5), -s, .1, 4.7)); return 38 } },
    { k: 'speerkeil', d: .8, run: (c, a, s) => { trupp(c, a, .5, 0, 2, 'spear'); trupp(c, a + 4, 1, 0, 6, 'spear'); trupp(c, a + 10, 1.4, 0, 8); return 38 } },
    { k: 'pulverkeil', g: 30, d: .8, run: (c, a, s) => { trupp(c, a, 4, -1.8 * s, 5.6); bomb(c, a - .5, -.6 * s, .9); banner(c, a + 3, 3.6 * s, c.g, 3); return 40 } },
    { k: 'fassimhagel', g: 40, d: .85, run: (c, a, s) => { beschuss(c, a - 6, 46, 1.6); barrel(c, a + 10, 3 * s, 2.2, .6); barrel(c, a + 26, -3 * s, 2.2, .7); return 48 } },     // stehen bleiben lohnt, kostet aber
    { k: 'malunterdruck', g: 58, d: .85, s: -1, run: (c, a, s) => { trupp(c, a - 8, .9, -3 * s, 3, 'runner'); pair(c, mal(2), pump(c, -c.g * .3, c.g * .9, 2), a + 4); return 38 } },
    { k: 'waechter8', g: 66, d: .95, run: (c, a, s) => { trupp(c, a, 1.6, -2.4 * s, 4.6); c.ev.push({ at: a + 14, type: 'guard', hp: hp(c, 3.2 * (.55 + .45 * c.d)), name: 'Der Schützenhauptmann', troops: Math.round(c.g) }); return 44 } },
    { k: 'hageltor', g: 80, d: .9, run: (c, a, s) => { beschuss(c, a - 8, 44, 1.6); tor(c, a + 14, feld(rot(c, .35), -s, .6, 4.7), feld(pump(c, 2, c.g * 1.1, 2.2), s, -.5, 4.7)); trupp(c, a + 26, 1.2, 3 * s, 3, 'runner'); return 48 } },
    { k: 'hagelhorde', d: 1.05, run: (c, a, s) => { beschuss(c, a - 4, 58, 1.7); trupp(c, a + 4, 2.6, 0, 9); trupp(c, a + 26, 1.4, 1.8 * s, 6, 'spear'); return 56 } },
    { k: 'letztersturm', d: 1, run: (c, a, s) => { trupp(c, a, 1, -3.6, 2.2, 'runner'); trupp(c, a, 1, 3.6, 2.2, 'runner'); trupp(c, a + 10, 3.2, 0, 7); return 34 } },
  ] },
  // ── 9 Der lange Damm ── neu: Trommler, halbierendes Tor. Sonst alles, was man schon kennt
  9: { start: 1, ende: c => [[welle(c, 2.6), { kind: 'bes', n: 1, x: 0, width: 1 }], [welle(c, 1.2, -3.4, 2.4, 'runner'), welle(c, 1.8, 1.6, 6, 'spear')], [welle(c, 2.4, -2.6, 4.2), welle(c, 2.4, 2.6, 4.2)], [welle(c, 4.8), { kind: 'bes', n: 2, x: 0, width: 5 }]], stufen: [
    { k: 'aufbau', g: 10, d: .6, run: (c, a, s) => { tor(c, a, [pump(c, 1, 4, 1.2), -1.6, 1.6]); pack(c, a + 16, 'grunt', 2, 2 * s, 3); banner(c, a + 20, 2.6 * s, 4, 2); return 40 } },
    { k: 'ersttrommler', g: 16, d: .7, run: (c, a, s) => { trupp(c, a, 1.2, -1.4 * s, 4); trommler(c, a + 3, -1.4 * s); banner(c, a + 10, 3.4 * s, c.g, 3); return 42 } },
    { k: 'halb', g: 30, d: .75, s: -1, run: (c, a, s) => { pair(c, mal(2), mal(.5), a); return 32 } },
    { k: 'pulvertrommel', d: .85, run: (c, a, s) => { trupp(c, a, 4.6, 1.4 * s, 6); trommler(c, a + 4, 1.4 * s); bomb(c, a + 1, 2.6 * s, 1); return 44 } },
    { k: 'trommellauf', g: 38, d: .85, run: (c, a, s) => { barrel(c, a, -3 * s, 1.6, 1); trupp(c, a + 8, 1.1, 3 * s, 3, 'runner'); trommler(c, a + 10, 3 * s); return 40 } },
    { k: 'speerrot', g: 44, d: .85, run: (c, a, s) => { tor(c, a, feld(rot(c, .3), -s, 1.4, 4.7), feld(rot(c, .3), s, 1.4, 4.7)); trupp(c, a + 10, 1.2, 0, 4, 'spear'); banner(c, a + 14, 3.2 * s, c.g, 4); return 40 } },
    { k: 'waechter9', g: 56, d: 1, run: (c, a, s) => { trupp(c, a, 1.4, 2.6 * s, 4, 'spear'); c.ev.push({ at: a + 14, type: 'guard', hp: hp(c, 3 * (.55 + .45 * c.d)), name: 'Der Dammwächter', troops: Math.round(c.g) }); return 42 } },
    { k: 'hagelfahnen', g: 64, d: .85, run: (c, a, s) => { beschuss(c, a, 48, 1.8); for (let i = 0; i < 3; i++) banner(c, a + 6 + i * 14, (i % 2 ? 3.2 : -3.2) * s, c.g / 3, 2); return 54 } },
    { k: 'halbspalt', g: 80, d: .9, run: (c, a, s) => { tor(c, a, feld(mal(.5), -s, 1.5, 4.7), [pump(c, -c.g * .2, c.g * 1.1, 2.2), -1.3, 1.3], feld(mal(.5), s, 1.5, 4.7)); return 34 } },
    { k: 'dammhorde', d: 1.05, run: (c, a, s) => { trupp(c, a, 1.6, 0, 9, 'spear'); trupp(c, a + 8, 3, 0, 9); trommler(c, a + 11, 1.6 * s); return 38 } },
  ] },
  // ── 10 Der Dornenwall ── neu: Pulverkarren, Burgtor
  10: { start: 4, at: 30, stufen: [
    { k: 'karren', d: .6, run: (c, a) => { c.ev.push({ at: Math.max(2, a - 22), type: 'cart', hp: 44 }); return 0 } },
    { k: 'geleit', g: 12, d: .6, run: (c, a, s) => { pack(c, a, 'grunt', 3, 2.4 * s, 3); banner(c, a + 6, 2.8 * s, 4, 2); tor(c, a + 22, feld(pump(c, 1, 6, 1.3), -s, .1, 4.7)); return 44 } },
    { k: 'karrenjagd', d: .7, run: (c, a, s) => { for (let i = 0; i < 3; i++) trupp(c, a + i * 10, .6, (i % 2 ? 3 : -3) * s, 2.4, 'runner'); return 42 } },
    { k: 'fassgeleit', g: 24, d: .75, run: (c, a, s) => { barrel(c, a, 3 * s, 1.2, .5); trupp(c, a + 8, 1.4, 0, 6); barrel(c, a + 14, -3 * s, 1.6, .6); return 42 } },
    { k: 'karrenfahnen', g: 30, d: .8, run: (c, a, s) => { for (let i = 0; i < 4; i++) { const x = (i < 2 ? 3.2 : -3.2) * s; banner(c, a + i * 9, x, c.g / 4, 2); pack(c, a + 4 + i * 9, 'grunt', 4, -x * .6, 3) } return 48 } },
    { k: 'speerkarren', d: .85, s: -1, run: (c, a, s) => { trupp(c, a, 1.6, 1.4 * s, 6.4, 'spear'); bomb(c, a, 2.2 * s, .9); trupp(c, a + 9, 1.4, -2 * s, 5); return 40 } },
    { k: 'halbmal', g: 54, d: .8, run: (c, a, s) => { tor(c, a, feld(mal(.5), -s, .6, 4.7), feld(mal(2), s, -.4, 2.4), feld(rot(c, .3), s, 2.6, 4.7)); return 34 } },
    { k: 'karrenhagel', g: 62, d: .9, run: (c, a, s) => { beschuss(c, a, 50, 1.5); trupp(c, a + 10, 1.8, -2 * s, 5); banner(c, a + 16, 3 * s, c.g, 4); return 54 } },
    { k: 'zangenspeer', g: 72, d: .95, run: (c, a, s) => { trupp(c, a, .6, -3.6 * s, 2.2, 'spear'); trupp(c, a, .6, 3.6 * s, 2.2, 'spear'); banner(c, a + 2, 0, c.g, 6); trupp(c, a + 18, .7, 0, 3, 'runner'); return 42 } },
    { k: 'seitenhaufen', d: .95, run: (c, a, s) => { trupp(c, a, 3.4, 2 * s, 5); bomb(c, a, .8 * s, .7); trupp(c, a + 17, 3, -2 * s, 5); trommler(c, a + 18, -2 * s); return 44 } },
    { k: 'trommelwall', d: 1, run: (c, a, s) => { trupp(c, a, 4.4, 0, 9); trommler(c, a + 3, -2.4 * s); trupp(c, a + 12, 1.6, 3.2 * s, 2.8, 'runner'); return 42 } },
    { k: 'letztestor', g: 98, d: .85, s: -1, run: (c, a, s) => { pair(c, pump(c, c.g * .3, c.g * 1.1, 2.4), mal(.5), a); return 34 } },
    { k: 'torwache', d: 1.1, run: (c, a, s) => { trupp(c, a, 2.2, -2.4 * s, 4.6, 'spear'); trupp(c, a, 2.6, 2.4 * s, 4.6); trupp(c, a + 12, 4.4, 0, 9); return 40 } },
  ] },
}
