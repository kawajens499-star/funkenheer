// Der Feldzug: sechs Orte mit je zehn Leveln. Je Ort: 1–3 kurz und lehrreich, 4 Wächter, 5 Sonderlevel, 6–8 Mischung, 9 Prüfung, 10 Boss und Burgtor.
// Schritte: Name, dann + = hier soll die Armee wachsen, ~ = gespiegelt, ! = härter. Zahlen und Härten werden gemessen (plan.json, haerte.json)
import type { EndKind, MoodId, PlaceId } from './config.ts'
export interface Boss { name: string; bild: string; order: string[] }
export interface Ort { id: PlaceId; name: string; waechter: string; boss?: Boss }
export const ORTE: Ort[] = [
  { id: 'damm', name: 'Herbstdamm', waechter: 'Der Brückenwächter' },
  { id: 'dorf', name: 'Sägemühle', waechter: 'Der Vorarbeiter', boss: { name: 'Der Sägemeister', bild: 'meister', order: ['slam', 'staemme', 'half', 'adds', 'staemme', 'slam'] } },
  { id: 'friedhof', name: 'Nebelfriedhof', waechter: 'Der Grufthüter', boss: { name: 'Der Totengräber', bild: 'graeber', order: ['tote', 'slam', 'hexer', 'lane', 'tote', 'half'] } },
  { id: 'mine', name: 'Bergwerk', waechter: 'Der Steinbrecher' },
  { id: 'verlies', name: 'Verlies', waechter: 'Der Kettenknecht', boss: { name: 'Der Kerkermeister', bild: 'kerker', order: ['lane', 'elite', 'slam', 'lane', 'adds', 'half'] } },
  { id: 'burg', name: 'Dornenburg', waechter: 'Der Leibwächter', boss: { name: 'Der Dornenkönig', bild: 'king', order: ['slam', 'adds', 'lane', 'half', 'elite', 'tote', 'lane'] } },
]
/** [Name, Idee, Stimmung, Ende, Start, Ziel, Schritte] */
type Zeile = [string, string, MoodId, EndKind, number, number, string]
const Z: Zeile[] = [
  // ── Herbstdamm ──
  ['Der Aufbruch', 'Aus einem Kämpfer wird eine Armee', 'gold', 'ziel', 5, 60, 'wahl+ trupp zweifass+ reihen halbtor+ kette'],
  ['Fass um Fass', 'Zerschieß die Fässer, bevor du sie rammst', 'mittag', 'horde', 6, 75, 'zweifass+ laeufer dreifass+ kette doppelt+ rast+'],
  ['Die falsche Seite', 'Rote Tore kosten dich die halbe Armee', 'gold', 'ziel', 8, 95, 'dreier+ reihen halbtor+ spur+ fallentor+ speerwall halbschieber+ brocken!'],
  ['Der Brückenwächter', 'Bring genug Leute mit, sonst bricht er durch', 'abend', 'horde', 8, 110, 'spur+ wahl+~ brocken verlockung+ waechter! zweifass+ kette'],
  ['Letztes Aufgebot', '110 Mann, kaum Nachschub', 'regen', 'horde', 110, 110, 'speerwall saegen zange felsen kette! schildwall! felsen~'],
  ['Speere voraus', 'Wer mit Nahkämpfern stürmt, zahlt drauf', 'morgen', 'ziel', 9, 130, 'trupp zickzack+ speerwall halbtor+~ speerwall! zweifass+ zange verlockung+ dreifach+ speerwall!'],
  ['Schatz auf drei Bahnen', 'Truhe knacken oder Bahnen halten?', 'gold', 'horde', 10, 140, 'zweifass+ reihen halbtor+ halttruhe+ schildwall rast+'],
  ['Hagelschlag', 'Bleib in Bewegung, sie zielen auf dich', 'regen', 'ziel', 12, 150, 'beschuss+ wahl+ beschusshorde halbschieber+ lawine+~ beschusshorde! rast+ zange!'],
  ['Der lange Damm', 'Alles, was du gelernt hast', 'abend', 'horde', 10, 180, 'fallentor+ laeufer spur+ mauer halbtor+~ saegetor+ waechter strudel+ kette! lawine+ rast+'],
  ['Der Dornenwall', 'Bring den Pulverkarren heil ans Tor', 'nacht', 'fort', 14, 200, 'karren zweifass+ kette halbtor+ rollfass spur+~ wallmauer verlockung+ zange! rast+'],
  // ── Sägemühle ──
  ['Am Mühlbach', 'Warte, bis das Sägeblatt weg ist', 'mittag', 'ziel', 8, 80, 'saege1+ trupp saegetor+ saege1+~ reihen halbtor+ saegen'],
  ['Rollende Stämme', 'Die Lücke wechselt die Seite', 'gold', 'ziel', 9, 100, 'stamm1+ wahl+ staemme+ laeufer stamm1+~ dreifach+ stammhorde!'],
  ['Zwei Wege', 'Ruhig links oder reich rechts?', 'morgen', 'horde', 9, 120, 'reihen gabel+ halbtor+ kette saegefass+ rast+'],
  ['Der Vorarbeiter', 'Er steht zwischen dir und der Mühle', 'abend', 'ziel', 10, 130, 'saegefass+ sperre+ stammhorde halbtor+~ waechter! verlockung+ dreifach+ zange'],
  ['Holzrutsche', 'Zwischen Stämmen und Sägen wird es eng', 'mittag', 'ziel', 16, 120, 'staemme+ laeufer saegewerk+ stammhorde! saegespur+ trupp! staemme+~ saegen! stammhorde!~ dreifach+ zange'],
  ['Das Sperrwerk', 'Schieß dir den Weg frei', 'regen', 'horde', 10, 150, 'sperre+ riegel zweifass+ engpass halbtor+ riegel! stammhorde rast+'],
  ['Pulverlager', 'Eine Kette reißt alles mit', 'nacht', 'ziel', 11, 160, 'rollfass zweifass+ pulverallee halbschieber+ kette! strudel+ pulverallee!~ rast+ schildwall'],
  ['Mühlengabel', 'Zweimal wählen, zweimal bereuen', 'gold', 'horde', 12, 170, 'gabel+ brocken halbtor+~ saegefass+ gabel+~ stammhorde! rast+'],
  ['Unter dem Sägeblatt', 'Zwischen den Sägen stehen Gegner', 'abend', 'horde', 12, 200, 'saegewerk+ laeufer halbschieber+ staemme+ waechter dreiwege+ stammhorde! strudel+ saegen! rast+'],
  ['Der Sägemeister', 'Er rollt dir Stämme entgegen', 'glut', 'king', 14, 220, 'stamm1+ zweifass+ stammhorde halbtor+ gabel+ schildwall saegewerk+~ kette! rast+'],
  // ── Nebelfriedhof ──
  ['Das Friedhofstor', 'Lass niemanden ins Grab fallen', 'nebel', 'ziel', 9, 90, 'grab1+ trupp strudel+ graeber+ reihen halbtor+ grab1+~ speerwall'],
  ['Sie stehen auf', 'Wo es grün glüht, steigen Tote aus dem Boden', 'nacht', 'horde', 10, 110, 'tote1 zweifass+ tote halbtor+~ totenfass+ tote! rast+'],
  ['Der schmale Steg', 'Bleib in der Mitte', 'nebel', 'ziel', 10, 130, 'steg+ tote1 halbschieber+ fluchsteg+ laeufer strudel+ steg+ tote!'],
  ['Der Grufthüter', 'Flüche treffen, wer stehen bleibt', 'nacht', 'horde', 11, 140, 'hexer zweifass+ graeber+ hexer waechter! halbtor+ rast+'],
  ['Seelensturm', 'Lauf, er holt auf', 'glut', 'ziel', 20, 150, 'zweifass+ jagd halbtor+ jagd! strudel+ jagd!~'],
  ['Offene Gräber', 'Links sicher, rechts voller Beute', 'nebel', 'horde', 11, 160, 'graebergabel+ tote halbtor+ graeber+~ schildwall zweifass+ tote! rast+'],
  ['Totenwache', 'Drei Bahnen, eine Truhe, viele Tote', 'nacht', 'ziel', 12, 170, 'totenfass+ halttruhe+ zange strudel+ graeber+ hexer! rast+ tote!'],
  ['Hexennacht', 'Triff die Hexer zuerst', 'abend', 'horde', 12, 180, 'hexer spur+ fluchsteg+ halbtor+~ hexer! graebergabel+~ laeufer rast+'],
  ['Kein Zurück', 'Der Sturm im Nacken, der Steg vor dir', 'glut', 'horde', 13, 210, 'tote zweifass+ steg+ jagd strudel+ waechter graebergabel+ fluchsteg+ halbschieber+ jagd! rast+'],
  ['Der Totengräber', 'Er ruft seine Toten', 'nacht', 'king', 14, 230, 'tote1 halbtor+ graeber+ hexer zweifass+ graebergabel+ jagd verlockung+ fluchsteg+ tote! rast+'],
  // ── Bergwerk ──
  ['Erster Schnee', 'Die roten Spuren zeigen, wo es rollt', 'morgen', 'ziel', 10, 100, 'felsfass+ felsen strudel+ lawine+ laeufer halbtor+ felsen!'],
  ['Der Bergpass', 'Mauer stürmen, während sie schießen', 'mittag', 'horde', 11, 120, 'beschuss+ mauer zweifass+ beschusshorde halbtor+~ mauer rast+'],
  ['Der gefrorene Riese', 'Hol ihn aus dem Eis, dann kämpft er für dich', 'nacht', 'horde', 12, 140, 'zweifass+ schildwall halbtor+ halt+ speerwall! brocken! rast+'],
  ['Der Steinbrecher', 'Er wartet hinter der Lawine', 'morgen', 'ziel', 12, 150, 'lawine+ felsfass+ zange halbschieber+ lawine+~ waechter! verlockung+ dreifach+ beschusshorde'],
  ['Stollenlauf', 'Drei Gänge, nur einer passt zu dir', 'nacht', 'ziel', 13, 160, 'dreiwege+ felsen dreiwege+~ schildwall! halbtor+ dreiwege+ saegen!'],
  ['Zwei Mauern', 'Halte dich nicht auf', 'regen', 'horde', 14, 170, 'mauer halbtor+ laeufer wallmauer zweifass+ hexer halttruhe+ wallmauer! rast+'],
  ['Steinschlag', 'Es hört nicht auf zu rollen', 'mittag', 'ziel', 60, 170, 'lawine+ felsen! strudel+~ lawine+~ rollfass! felsfass+ felsen!~ lawine+ zange!'],
  ['Eis und Eisen', 'Der Riese gegen die Mauer', 'nacht', 'horde', 14, 190, 'dreiwege+ halt+ wallmauer halbtor+ beschusshorde! mauer! verlockung+ rast+'],
  ['Der Gipfel', 'Wer hier oben ankommt, kann alles', 'morgen', 'horde', 14, 220, 'beschuss+ schildwall lawine+ halbtor+ waechter halt+ wallmauer! dreiwege+~ beschusshorde! strudel+ rast+'],
  ['Wurzelgrimm', 'Jag ihn, stell ihn, besieg ihn', 'abend', 'grimm', 18, 240, 'flucht+ halbtor+ speerwall lawine+ halt+ schildwall! zweifass+ beschusshorde! rast+'],
  // ── Verlies ──
  ['Zu fünft hinein', 'Befrei die Gefangenen', 'glut', 'ziel', 5, 90, 'kaefige+ trupp feuergasse kaefigwache+ halbtor+ feuertor+ zange'],
  ['Feuerroste', 'Sie glühen, bevor sie brennen', 'glut', 'horde', 12, 130, 'feuertor+ feuerkaefig+ laeufer halbtor+~ feuergasse! kaefigwache+ rast+'],
  ['Zellentrakt', 'Viele Käfige, wenig Zeit', 'nacht', 'ziel', 8, 150, 'kaefige+ jagd kaefigwache+ feuerkaefig+~ halbtor+ jagd! kaefige+~'],
  ['Der Kettenknecht', 'Er hält den Gang', 'glut', 'horde', 13, 160, 'engpass zweifass+ feuerkaefig+ waechter! halbschieber+ kaefigwache+ hexer! rast+'],
  ['Ausbruch', '140 Gefangene, ein Weg hinaus', 'nacht', 'ziel', 140, 150, 'zange feuergasse! speerwall jagd! schildwall! feuergasse!~ zange! jagd!~'],
  ['Folterkammer', 'Sägen, Feuer, Speere', 'glut', 'horde', 13, 180, 'saegetor+ feuergasse halbtor+ saegewerk+ speerwall! feuerkaefig+ saegen! rast+'],
  ['Die Wachstube', 'Halte die drei Gänge', 'nacht', 'ziel', 14, 190, 'zweifass+ halttruhe+ schildwall! halbtor+~ dreiwege+ hexer! halttruhe+~ brocken!'],
  ['Der tiefe Schacht', 'Ein Fehltritt, und sie sind weg', 'nebel', 'horde', 14, 200, 'steg+ hexer kaefigwache+ fluchsteg+ halbschieber+ graeber+ jagd! verlockung+ steg+ rast+'],
  ['Die letzte Zelle', 'Das ganze Verlies auf einmal', 'glut', 'horde', 15, 230, 'kaefige+ feuergasse! engpass halbtor+ waechter halttruhe+ feuerkaefig+ wallmauer! dreiwege+ jagd! strudel+ rast+'],
  ['Der Kerkermeister', 'Weich den Ketten aus', 'nacht', 'king', 15, 240, 'kaefigwache+ schildwall feuertor+ halbtor+ halt+ speerwall! feuerkaefig+~ hexer! kaefigwache+ rast+'],
  // ── Dornenburg ──
  ['Vor den Toren', 'Der letzte Marsch beginnt', 'morgen', 'ziel', 14, 140, 'beschuss+ speerwall halbtor+ mauer zweifass+ zange! strudel+ beschusshorde'],
  ['Der Burggraben', 'Schmal, tief, bewacht', 'abend', 'horde', 14, 160, 'steg+ schildwall halbschieber+ fluchsteg+ mauer halbtor+~ rast+'],
  ['Belagerungsring', 'Drei Mauern hintereinander', 'gold', 'horde', 24, 180, 'mauer zweifass+ wallmauer halbtor+ beschusshorde wallmauer! strudel+ rast+'],
  ['Der Leibwächter', 'Der Beste des Königs', 'nacht', 'ziel', 15, 190, 'halbtor+ hexer! spur+ wallmauer waechter! halttruhe+ zange! dreifach+ speerwall!'],
  ['Pulvernacht', 'Der Karren muss durch', 'nacht', 'fort', 16, 200, 'karren zweifass+ pulverallee halbtor+ staemme+ kette! gabel+~ pulverallee!~ strudel+ rast+'],
  ['Waffenhof', 'Alle Waffen der Burg gegen dich', 'regen', 'horde', 15, 210, 'saegetor+ schildwall! feuerkaefig+ halbtor+ lawine+ speerwall! gabel+ brocken! rast+'],
  ['Riesenwerk', 'Zwei Mauern, ein Riese', 'abend', 'ziel', 16, 220, 'dreiwege+ halt+ wallmauer! halbtor+ hexer! wallmauer!~ strudel+ zange! schildwall!'],
  ['Der Thronweg', 'Kein Schritt ohne Gefahr', 'glut', 'horde', 16, 230, 'feuertor+ gabel+ jagd halbschieber+ halttruhe+ beschusshorde! graeber+ hexer! verlockung+ rast+'],
  ['Die lange Nacht', 'Alles, was der König noch hat', 'nacht', 'horde', 17, 260, 'zweifass+ speerwall! jagd halbtor+ wallmauer waechter! halt+ dreiwege+ stammhorde! halbschieber+ beschusshorde! strudel+ rast+'],
  ['Der Dornenkönig', 'Hol dir die Krone', 'glut', 'king', 18, 280, 'mauer zweifass+ schildwall! halbtor+ halt+ hexer! gabel+ wallmauer! verlockung+ jagd! halttruhe+~ rast+'],
]
export const ANZAHL = Z.length, JE_ORT = 10
export const ortVon = (n: number) => ORTE[Math.floor(((n - 1) % ANZAHL) / JE_ORT)]
/** Schwierigkeitsgrad für Bausteine und Bosse: 1 im ersten Level, knapp 13 im letzten */
export const grad = (n: number) => 1 + (Math.min(n, ANZAHL) - 1) * .2
/** Truppenstufe, die man bis Level n ungefähr hat */
export const typLv = (n: number) => n <= 10 ? 1 + (n - 1) * .45 : 5.05 + (Math.min(n, ANZAHL + 20) - 10) * .24
/** Länge der Bausteine in Metern (gerundet) */
const LANG: Record<string, number> = {wahl:26,doppelt:26,waffe:26,zweifass:28,dreifass:40,dreier:26,schieber:28,zickzack:54,fallentor:26,trupp:28,reihen:44,brocken:32,kette:50,schildwall:36,laeufer:48,hexer:50,saegen:38,saegetor:32,saegespur:36,felsen:44,felsfass:42,feuergasse:42,feuertor:36,sperre:36,riegel:40,spur:62,hinterhalt:36,schatz:38,rollfass:54,engpass:44,halbtor:24,halbschieber:26,verlockung:26,strudel:52,dreifach:28,rast:42,waechter:34,saege1:28,stamm1:26,staemme:72,stammhorde:50,saegewerk:56,saegefass:34,gabel:102,grab1:32,graeber:62,tote1:32,tote:52,totenfass:36,steg:58,fluchsteg:64,jagd:138,graebergabel:94,halt:62,halttruhe:62,dreiwege:96,beschuss:58,beschusshorde:60,lawine:56,kaefige:42,kaefigwache:36,feuerkaefig:48,speerwall:34,zange:38,mauer:38,wallmauer:44,karren:4,pulverallee:62,flucht:132}
const VIEL = ['strudel', 'dreifach', 'verlockung', 'doppelt'], GEWINN = ['zweifass', 'dreifass', 'zickzack', 'spur', 'wahl', 'grab1', 'saege1', 'stamm1', 'saegetor', 'saegefass', 'staemme', 'graeber', 'totenfass', 'steg', 'felsfass', 'lawine', 'beschuss', 'kaefige', 'kaefigwache', 'feuerkaefig', 'gabel', 'graebergabel', 'halbtor', 'dreiwege', 'halbschieber', 'sperre', 'fallentor', 'saegewerk', 'fluchsteg'], NIE = ['karren', 'flucht', 'waechter', 'jagd', 'halt', 'halttruhe', 'rast', 'dreifach', 'strudel']
type Schritt = { k: string; plus: boolean; s: number; hart: boolean }
const lesen = (text: string): Schritt[] => text.split(' ').map(t => ({ k: t.replace(/[+~!]/g, '').replace(/^rast$/, 'dreifach'), plus: t.includes('+'), s: t.includes('~') ? -1 : 1, hart: t.includes('!') }))
/** So lang soll ein Level sein: am Anfang eines Ortes kürzer, zum Boss hin länger. Zusammen mit dem Finale zwei bis vier Minuten */
const strecke = (n: number) => { const p = (n - 1) % JE_ORT, o = Math.floor((n - 1) / JE_ORT); return o < 1 ? 930 + p * 14 : o < 2 ? 850 + p * 19 : 770 + p * 24 + o * 5 }
/** Baut aus dem Kern eines Levels drei Akte: Sammeln mit wenigen Leuten, der Kern, dazwischen und danach weitere Schritte. Genommen wird nur, was der Feldzug bis dahin gezeigt hat, am liebsten vom selben Ort */
function akte(n: number, S: Schritt[], gross: boolean): Schritt[] {
  const o = Math.floor((n - 1) / JE_ORT) * JE_ORT, kennt = new Set(['zickzack', 'dreifass', 'spur']), hier = new Set<string>(); for (let i = 1; i <= n; i++) for (const q of lesen(Z[i - 1][6])) { kennt.add(q.k); if (i > o) hier.add(q.k) }
  let seed = n * 7919; const r = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647 }, oft: Record<string, number> = {}; for (const q of S) oft[q.k] = (oft[q.k] ?? 0) + 1.5
  let fehlt = strecke(n) - S.reduce((a, q) => a + LANG[q.k], 0) - 90
  const waehle = (plus: boolean, frueh: boolean, nah: string[]) => { let b = '', v = -1e9; for (const k of kennt) { if (NIE.includes(k) || (VIEL.includes(k) && (frueh || oft[k])) || GEWINN.includes(k) !== plus && !(k === 'verlockung' && plus) || nah.includes(k) || (k.startsWith('halb') && oft[k]) || (frueh && LANG[k] > 75)) continue; const w = r() * 1.6 + (hier.has(k) ? .9 : 0) - (oft[k] ?? 0) * 1.3; if (w > v) { v = w; b = k } } if (b) { oft[b] = (oft[b] ?? 0) + 1; fehlt -= LANG[b] } return b }
  const neu = (plus: boolean, frueh: boolean, nah: string[]): Schritt | null => { const k = waehle(plus, frueh, nah); return k ? { k, plus: plus && !gross, s: r() < .5 ? -1 : 1, hart: !frueh && r() < .3 } : null }
  const vor: Schritt[] = [], kopf = S[0].k === 'karren' ? S.splice(0, 1) : [], teil = fehlt * (gross ? .3 : .5); let bis = fehlt - teil
  for (let i = 0; fehlt > bis && i < 9; i++) { const q = neu(i % 2 === 0, true, vor.slice(-2).map(x => x.k).concat(S[0].k)); if (!q) break; vor.push(q) }
  const aus = S.slice(); for (let i = 0; fehlt > 20 && i < 12; i++) { // in den Kern: dorthin, wo zwei gleiche Arten aufeinander folgen, sonst gleichmäßig verteilt
    const von = Math.ceil(aus.length * .3), a = []; for (let j = von; j < aus.length; j++) a.push([(aus[j - 1].plus === aus[j].plus ? 1 : 0) + r() * .8, j]); a.sort((x, y) => y[0] - x[0]); const j = a[0][1], q = neu(!aus[j - 1].plus, false, [aus[j - 1].k, aus[j].k]); if (!q) break; aus.splice(j, 0, q) }
  return [...kopf, ...vor, ...aus]
}
export function zeile(n: number) {
  const [name, idee, mood, end, start0, ziel0, text] = Z[n - 1], gross = start0 >= 100, start = gross ? start0 : 4 + n % 3, ziel = gross ? ziel0 : ziel0 * 1.1, S = akte(n, lesen(text), gross), m = S.filter(q => q.plus).length; let i = 0
  const beats = S.map((q, j) => ({ k: q.k, s: q.s, d: +(.74 + .2 * j / S.length + (q.hart ? .22 : 0)).toFixed(2), ...(q.plus && !gross ? { g: Math.round(start + (ziel - start) * (++i / m) ** 1.55 + 3) } : {}) }))
  return { n, name, idee, place: ortVon(n).id, mood, end, start, beats, hard: 1, rough: 1 + .005 * n, at: S[0].k === 'karren' ? 30 : S[0].k === 'flucht' ? 24 : 18 }
}
