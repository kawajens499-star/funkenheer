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
/** [Name, Idee, Stimmung, Ende, Startheer (0 = allein oder zu zweit), Schritte] */
type Zeile = [string, string, MoodId, EndKind, number, string]
const Z: Zeile[] = [
  // ── Herbstdamm ──
  ['Der Aufbruch', 'Aus einem Kämpfer wird eine Armee', 'gold', 'ziel', 0, 'wahl+ trupp zweifass+ reihen halbtor+ domino'],
  ['Fass um Fass', 'Zerschieß die Fässer, bevor du sie rammst', 'mittag', 'horde', 0, 'zweifass+ laeufer fassberg+ domino dreifass+ rollfass'],
  ['Die falsche Seite', 'Rote Tore kosten dich die halbe Armee', 'gold', 'ziel', 0, 'dreier+ reihen halbtor+ torlauf+ spiessgasse fallentor+ halbschieber+ brocken!'],
  ['Der Brückenwächter', 'Bring genug Leute mit, sonst bricht er durch', 'abend', 'horde', 0, 'spur+ reihen verlockung+ spalier+ waechter! riesen zweifass+ flut'],
  ['Letztes Aufgebot', '24 Mann, kaum Nachschub', 'regen', 'horde', 24, 'slalom welle zange spiessgasse! felsen domino schildwall! flut'],
  ['Speere voraus', 'Wer mit Nahkämpfern stürmt, zahlt drauf', 'morgen', 'ziel', 0, 'trupp zickzack+ speerwall halbtor+~ spiessgasse dreifach+ speerwall! verlockung+ zange speerwall!'],
  ['Schatz auf drei Bahnen', 'Truhe knacken oder Bahnen halten?', 'gold', 'horde', 0, 'fassberg+ reihen halttruhe+ schildwall mutprobe+ riesen rast+'],
  ['Hagelschlag', 'Bleib in Bewegung, sie zielen auf dich', 'regen', 'ziel', 0, 'beschuss+ wahl+ beschusshorde slalom+ lawine+~ beschusshorde! rast+ zange!'],
  ['Der lange Damm', 'Alles, was du gelernt hast', 'abend', 'horde', 0, 'torlauf+ laeufer welle+ mauer halbtor+~ waechter strudel+ flut! lawine+ rast+'],
  ['Der Dornenwall', 'Bring den Pulverkarren heil ans Tor', 'nacht', 'fort', 0, 'karren zweifass+ domino halbtor+ rollfass spur+~ wallmauer verlockung+ riesen! rast+'],
  // ── Sägemühle ──
  ['Am Mühlbach', 'Warte, bis das Sägeblatt weg ist', 'mittag', 'ziel', 0, 'saege1+ trupp saegetor+ saege1+~ reihen welle+ saegen'],
  ['Rollende Stämme', 'Fünf Stämme, die Lücke wechselt die Seite', 'gold', 'ziel', 0, 'stamm1+ wahl+ staemme+ laeufer slalom+ stamm1+~ dreifach+ stammhorde!'],
  ['Zwei Wege', 'Ruhig links oder reich rechts?', 'morgen', 'horde', 0, 'reihen gabel+ hetze+ kette saegefass+ rast+'],
  ['Der Vorarbeiter', 'Zwei Brocken stehen vor ihm', 'abend', 'ziel', 0, 'saegefass+ sperre+ stammhorde spalier+ waechter! verlockung+ dreifach+ zange'],
  ['Holzrutsche', 'Weich aus, wenn er den Stamm loslässt', 'mittag', 'ziel', 0, 'staemme+ laeufer saegewerk+ stammhorde! saegespur+ trupp! staemme+~ saegen! welle+ stammhorde!~ dreifach+ zange'],
  ['Das Sperrwerk', 'Freischießen oder durchzwängen', 'regen', 'horde', 0, 'sperre+ riegel zweifass+ engpass slalom+ riegel! stammhorde rast+'],
  ['Pulverlager', 'Ein Schuss, zwölf Fässer', 'nacht', 'ziel', 0, 'rollfass zweifass+ pulverallee halbschieber+ kette! fassberg+ strudel+ pulverallee!~ rast+ schildwall'],
  ['Mühlengabel', 'Ein Bier, und alle schießen doppelt so schnell', 'gold', 'horde', 0, 'gabel+ brocken mutprobe+ saegefass+ gabel+~ stammhorde! rast+'],
  ['Unter dem Sägeblatt', 'Das große Tor steht hinter den Sägen', 'abend', 'horde', 0, 'saegewerk+ laeufer halbschieber+ staemme+ waechter welle+ dreiwege+ stammhorde! strudel+ saegen! rast+'],
  ['Der Sägemeister', 'Er rollt dir Stämme entgegen', 'glut', 'king', 0, 'stamm1+ zweifass+ stammhorde halbtor+ domino gabel+ schildwall saegewerk+~ kette! rast+'],
  // ── Nebelfriedhof ──
  ['Das Friedhofstor', 'Der Weg ist plötzlich löchrig', 'nebel', 'ziel', 0, 'grab1+ trupp strudel+ graeber+ reihen torlauf+ grab1+~ speerwall'],
  ['Sie stehen auf', 'Die Straße ist leer. Noch', 'nacht', 'horde', 0, 'tote1 zweifass+ tote halbtor+~ flut totenfass+ tote! rast+'],
  ['Der schmale Steg', 'Bleib in der Mitte', 'nebel', 'ziel', 0, 'steg+ tote1 halbschieber+ fluchsteg+ laeufer hetze+ strudel+ steg+ tote!'],
  ['Der Grufthüter', 'Flüche treffen, wer stehen bleibt', 'nacht', 'horde', 0, 'hexer zweifass+ graeber+ hexer waechter! halbtor+ hexenkreis rast+'],
  ['Seelensturm', 'Lauf, er holt auf', 'glut', 'ziel', 0, 'zweifass+ jagd hetze+ jagd! strudel+ jagd!~'],
  ['Offene Gräber', 'Gräber teilen dein Heer', 'nebel', 'horde', 0, 'graebergabel+ tote spalier+ graeber+~ schildwall zweifass+ tote! rast+'],
  ['Totenwache', 'Du dachtest, die sind tot', 'nacht', 'ziel', 0, 'totenfass+ halttruhe+ zange strudel+ flut graeber+ hexer! rast+ tote!'],
  ['Hexennacht', 'Drei Hexer im Kreis', 'abend', 'horde', 0, 'hexer spur+ fluchsteg+ halbtor+~ hexenkreis hexer! graebergabel+~ laeufer rast+'],
  ['Kein Zurück', 'Der Sturm im Nacken, der Steg vor dir', 'glut', 'horde', 0, 'tote zweifass+ steg+ jagd strudel+ waechter mutprobe+ graebergabel+ fluchsteg+ halbschieber+ jagd! rast+'],
  ['Der Totengräber', 'Er ruft seine Toten', 'nacht', 'king', 0, 'tote1 halbtor+ graeber+ hexer zweifass+ hexenkreis graebergabel+ jagd verlockung+ fluchsteg+ tote! rast+'],
  // ── Bergwerk ──
  ['Erster Schnee', 'Die roten Spuren zeigen, wo es rollt', 'morgen', 'ziel', 0, 'felsfass+ felsen strudel+ lawine+ laeufer slalom+ felsen!'],
  ['Der Bergpass', 'Stürmt die Mauer, bevor es Steine hagelt', 'mittag', 'horde', 0, 'beschuss+ mauer zweifass+ riesen beschusshorde halbtor+~ mauer rast+'],
  ['Der gefrorene Riese', 'Hol ihn aus dem Eis, dann kämpft er für dich', 'nacht', 'horde', 0, 'zweifass+ schildwall halbtor+ riesen halt+ speerwall! brocken! rast+'],
  ['Der Steinbrecher', 'Sieben Felsen, immer eine Lücke', 'morgen', 'ziel', 0, 'lawine+ felsfass+ zange halbschieber+ domino lawine+~ waechter! verlockung+ dreifach+ beschusshorde'],
  ['Stollenlauf', 'Drei Gänge, nur einer passt', 'nacht', 'ziel', 0, 'dreiwege+ felsen dreiwege+~ schildwall! torlauf+ dreiwege+ saegen!'],
  ['Zwei Mauern', 'Lass ihn die Mauer für dich sprengen', 'regen', 'horde', 0, 'mauer halbtor+ laeufer wallmauer zweifass+ spiessgasse hexer halttruhe+ wallmauer! rast+'],
  ['Steinschlag', 'Blas ins Horn, dann erstarren sie', 'mittag', 'ziel', 0, 'lawine+ felsen! strudel+~ lawine+~ rollfass! slalom+ felsfass+ felsen!~ lawine+ zange!'],
  ['Eis und Eisen', 'Dein Riese gegen ihre Mauer', 'nacht', 'horde', 0, 'dreiwege+ halt+ wallmauer halbtor+ beschusshorde! mauer! verlockung+ riesen rast+'],
  ['Der Gipfel', 'Wer hier oben ankommt, kann alles', 'morgen', 'horde', 0, 'beschuss+ schildwall lawine+ halbtor+ waechter halt+ wallmauer! dreiwege+~ beschusshorde! strudel+ flut rast+'],
  ['Wurzelgrimm', 'Jag ihn, stell ihn, besieg ihn', 'abend', 'grimm', 0, 'flucht+ spalier+ speerwall lawine+ halt+ schildwall! zweifass+ beschusshorde! rast+'],
  // ── Verlies ──
  ['Zu fünft hinein', 'Fünf Mann befreien hundert', 'glut', 'ziel', 0, 'kaefige+ trupp feuergasse kaefigwache+ feuerwelle+ feuertor+ zange'],
  ['Feuerroste', 'Lauf im Takt der Flammen', 'glut', 'horde', 0, 'feuertor+ feuerkaefig+ laeufer feuerwelle+ feuergasse! kaefigwache+ rast+'],
  ['Zellentrakt', 'Er steht zwischen den Käfigen', 'nacht', 'ziel', 0, 'kaefige+ jagd kaefigwache+ feuerkaefig+~ hetze+ jagd! kaefige+~'],
  ['Der Kettenknecht', 'Wenn es zittert, fällt das Gitter', 'glut', 'horde', 0, 'engpass zweifass+ feuerkaefig+ waechter! halbschieber+ spiessgasse kaefigwache+ hexer! rast+'],
  ['Ausbruch', '140 Gefangene, ein Weg hinaus', 'nacht', 'ziel', 140, 'zange feuergasse! speerwall jagd! feuerwelle schildwall! feuergasse!~ zange! jagd!~'],
  ['Folterkammer', 'Fünf Äxte hintereinander', 'glut', 'horde', 0, 'saegetor+ feuergasse welle+ saegewerk+ speerwall! feuerkaefig+ saegen! rast+'],
  ['Die Wachstube', 'Halte drei Gänge, dann brich aus', 'nacht', 'ziel', 0, 'zweifass+ halttruhe+ schildwall! spalier+ dreiwege+ hexer! halttruhe+~ brocken!'],
  ['Der tiefe Schacht', 'Hinter dir bricht alles weg', 'nebel', 'horde', 0, 'steg+ hexer kaefigwache+ fluchsteg+ halbschieber+ graeber+ jagd! hetze+ verlockung+ steg+ rast+'],
  ['Die letzte Zelle', 'Das ganze Verlies auf einmal', 'glut', 'horde', 0, 'kaefige+ feuergasse! engpass torlauf+ waechter halttruhe+ feuerkaefig+ wallmauer! dreiwege+ jagd! strudel+ rast+'],
  ['Der Kerkermeister', 'Weich den Ketten aus', 'nacht', 'king', 0, 'kaefigwache+ schildwall feuertor+ feuerwelle+ halt+ speerwall! feuerkaefig+~ hexer! kaefigwache+ rast+'],
  // ── Dornenburg ──
  ['Vor den Toren', 'Sein Trupp hält ewig, bis er fällt', 'morgen', 'ziel', 0, 'beschuss+ speerwall halbtor+ mauer zweifass+ flut zange! strudel+ beschusshorde'],
  ['Der Burggraben', 'Rüber, bevor sie hochklappt', 'abend', 'horde', 0, 'steg+ schildwall halbschieber+ fluchsteg+ mauer slalom+ rast+'],
  ['Belagerungsring', 'Drei Mauern, jede anders', 'gold', 'horde', 0, 'mauer zweifass+ wallmauer halbtor+ beschusshorde wallmauer! strudel+ domino rast+'],
  ['Der Leibwächter', 'Reiter donnern durch dein Heer', 'nacht', 'ziel', 0, 'halbtor+ hexer! spur+ wallmauer waechter! halttruhe+ riesen zange! dreifach+ speerwall!'],
  ['Pulvernacht', 'Der Karren muss durchs Feuer', 'nacht', 'fort', 0, 'karren zweifass+ pulverallee fassberg+ staemme+ kette! gabel+~ pulverallee!~ strudel+ rast+'],
  ['Waffenhof', 'Dreh ihre eigene Waffe um', 'regen', 'horde', 0, 'saegetor+ schildwall! feuerkaefig+ welle+ lawine+ speerwall! gabel+ brocken! rast+'],
  ['Riesenwerk', 'Dein Riese gegen ihren', 'abend', 'ziel', 0, 'dreiwege+ halt+ wallmauer! halbtor+ flut hexer! wallmauer!~ strudel+ zange! schildwall!'],
  ['Der Thronweg', 'Alle sechs besonderen Gegner', 'glut', 'horde', 0, 'feuertor+ gabel+ jagd halbschieber+ halttruhe+ beschusshorde! mutprobe+ graeber+ hexer! verlockung+ rast+'],
  ['Die lange Nacht', 'Alles, was der König noch hat', 'nacht', 'horde', 0, 'zweifass+ speerwall! jagd halbtor+ wallmauer waechter! halt+ hexenkreis dreiwege+ stammhorde! halbschieber+ beschusshorde! strudel+ rast+'],
  ['Der Dornenkönig', 'Hol dir die Krone', 'glut', 'king', 0, 'mauer zweifass+ schildwall! halbtor+ halt+ hexer! gabel+ wallmauer! verlockung+ jagd! halttruhe+~ flut rast+'],
]
export const ANZAHL = Z.length, JE_ORT = 10
export const ortVon = (n: number) => ORTE[Math.floor(((n - 1) % ANZAHL) / JE_ORT)]
/** Schwierigkeitsgrad für Bausteine und Bosse: 1 im ersten Level, knapp 13 im letzten */
export const grad = (n: number) => 1 + (Math.min(n, ANZAHL) - 1) * .2
/** Truppenstufe, die man bis Level n ungefähr hat */
export const typLv = (n: number) => n <= 10 ? 1 + (n - 1) * .45 : 5.05 + (Math.min(n, ANZAHL + 20) - 10) * .24
/** Länge der Bausteine in Metern (gerundet) */
const LANG: Record<string, number> = {wahl:26,doppelt:26,waffe:26,zweifass:28,dreifass:40,dreier:26,schieber:28,zickzack:54,fallentor:26,trupp:28,reihen:44,brocken:32,kette:50,schildwall:36,laeufer:48,hexer:50,saegen:38,saegetor:32,saegespur:36,felsen:44,felsfass:42,feuergasse:42,feuertor:36,sperre:36,riegel:40,spur:62,hinterhalt:36,schatz:38,rollfass:54,engpass:44,halbtor:24,halbschieber:26,verlockung:26,strudel:52,dreifach:28,rast:42,waechter:34,saege1:28,stamm1:26,staemme:72,stammhorde:50,saegewerk:56,saegefass:34,gabel:102,grab1:32,graeber:62,tote1:32,tote:52,totenfass:36,steg:58,fluchsteg:64,jagd:138,graebergabel:94,halt:62,halttruhe:62,dreiwege:96,beschuss:58,beschusshorde:60,lawine:56,kaefige:42,kaefigwache:36,feuerkaefig:48,speerwall:34,zange:38,mauer:38,wallmauer:44,karren:4,pulverallee:62,flucht:132,slalom:58,welle:54,torlauf:50,domino:60,spalier:46,flut:62,riesen:52,hetze:86,feuerwelle:52,spiessgasse:48,mutprobe:32,fassberg:36,hexenkreis:44}
const VIEL = ['strudel', 'dreifach', 'verlockung', 'doppelt', 'mutprobe', 'torlauf'], GEWINN = ['zweifass', 'dreifass', 'zickzack', 'spur', 'wahl', 'grab1', 'saege1', 'stamm1', 'saegetor', 'saegefass', 'staemme', 'graeber', 'totenfass', 'steg', 'felsfass', 'lawine', 'beschuss', 'kaefige', 'kaefigwache', 'feuerkaefig', 'gabel', 'graebergabel', 'halbtor', 'dreiwege', 'halbschieber', 'sperre', 'fallentor', 'saegewerk', 'fluchsteg', 'slalom', 'welle', 'torlauf', 'spalier', 'hetze', 'feuerwelle', 'mutprobe', 'fassberg'], NIE = ['karren', 'flucht', 'waechter', 'jagd', 'halt', 'halttruhe', 'rast', 'hetze', 'flut', 'mutprobe', 'dreifach', 'strudel']
/** Nichts für die ersten Schritte, solange man nur eine Handvoll Leute hat */
const HARSCH = ['spiessgasse', 'riesen', 'slalom', 'welle', 'spalier', 'speerwall', 'domino', 'schildwall', 'felsen', 'rollfass', 'zange', 'hexenkreis', 'feuerwelle', 'beschusshorde', 'brocken', 'wallmauer', 'stammhorde', 'feuergasse', 'tote', 'hexer', 'pulverallee']
type Schritt = { k: string; plus: boolean; s: number; hart: boolean }
const lesen = (text: string): Schritt[] => text.split(' ').map(t => ({ k: t.replace(/[+~!]/g, ''), plus: t.includes('+'), s: t.includes('~') ? -1 : 1, hart: t.includes('!') }))
/** So lang soll ein Level sein: am Anfang eines Ortes kürzer, zum Boss hin länger. Zusammen mit dem Finale zwei bis vier Minuten */
const strecke = (n: number) => (1 + [0, -.16, .06, -.08, .1, -.2, .02, -.12, .14, .04][(n * 7) % 10]) * grund(n)
const grund = (n: number) => { const p = (n - 1) % JE_ORT, o = Math.floor((n - 1) / JE_ORT); return o < 1 ? 930 + p * 14 : o < 2 ? 850 + p * 19 : 770 + p * 24 + o * 5 }
/** Womit ein Level aufgefüllt wurde. Was in den zwei Leveln davor schon Füllung war, kommt nicht gleich wieder */
const FUELL: Record<number, Set<string>> = {}
const fuellung = (n: number): Set<string> => { if (!FUELL[n]) { FUELL[n] = new Set(); if (n > 0) akte(n, lesen(Z[n - 1][5]), Z[n - 1][4] > 0) } return FUELL[n] }
/** Baut aus dem Kern eines Levels drei Akte: Sammeln mit wenigen Leuten, der Kern, dazwischen und danach weitere Schritte. Genommen wird nur, was der Feldzug bis dahin gezeigt hat, am liebsten vom selben Ort */
function akte(n: number, S: Schritt[], gross: boolean): Schritt[] {
  const o = Math.floor((n - 1) / JE_ORT) * JE_ORT, kennt = new Set(['zickzack', 'dreifass', 'spur']), hier = new Set<string>(); for (let i = 1; i <= n; i++) for (const q of lesen(Z[i - 1][5])) { kennt.add(q.k); if (i > o) hier.add(q.k) }
  const alt = new Set(n > 1 ? [...fuellung(n - 1), ...(n > 2 ? fuellung(n - 2) : [])] : []), pal = FUELL[n] = new Set<string>(), voll = (p: boolean) => [...pal].filter(k => GEWINN.includes(k) === p).length >= (p ? 3 : 3)
  for (const q of S) if (q.k === 'rast') { const w = ['dreifach', 'mutprobe', 'strudel', 'torlauf', 'verlockung', 'fassberg', 'doppelt'], da = (k: string) => S.some(x => x.k === k); for (let i = 0; i < w.length; i++) { const k = w[(n * 3 + i) % w.length]; if (!da(k) && (kennt.has(k) || k === 'dreifach')) { q.k = k; break } } }
  let seed = n * 7919; const r = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647 }, oft: Record<string, number> = {}; for (const q of S) oft[q.k] = (oft[q.k] ?? 0) + 1.5
  let fehlt = strecke(n) - S.reduce((a, q) => a + LANG[q.k], 0) - 90
  const vor: Schritt[] = []
  const waehle = (plus: boolean, frueh: boolean, nah: string[], locker = false): string => { let b = '', v = -1e9; for (const k of kennt) { if (NIE.includes(k) || (VIEL.includes(k) && (frueh || oft[k])) || GEWINN.includes(k) !== plus && !(k === 'verlockung' && plus) || nah.includes(k) || (k.startsWith('halb') && oft[k]) || (frueh && (LANG[k] > 75 || (vor.length < 4 && HARSCH.includes(k)))) || (!locker && (pal.has(k) ? (oft[k] ?? 0) >= 2 : voll(plus) || alt.has(k)))) continue; const w = r() * 1.6 + (hier.has(k) ? .9 : 0) - (oft[k] ?? 0) * 1.3; if (w > v) { v = w; b = k } } if (b) { oft[b] = (oft[b] ?? 0) + 1; fehlt -= LANG[b]; pal.add(b); return b } return locker ? '' : waehle(plus, frueh, nah, true) }
  const neu = (plus: boolean, frueh: boolean, nah: string[]): Schritt | null => { const k = waehle(plus, frueh, nah); return k ? { k, plus: plus && !gross, s: r() < .5 ? -1 : 1, hart: !frueh && r() < .3 } : null }
  const kopf = S[0].k === 'karren' ? S.splice(0, 1) : [], teil = fehlt * (gross ? .3 : .5); let bis = fehlt - teil
  for (let i = 0; fehlt > bis && i < 9; i++) { const q = neu(i % 2 === 0, true, vor.slice(-2).map(x => x.k).concat(S[0].k)); if (!q) break; vor.push(q) }
  const aus = S.slice(); for (let i = 0; fehlt > 20 && i < 12; i++) { // in den Kern: dorthin, wo zwei gleiche Arten aufeinander folgen, sonst gleichmäßig verteilt
    const von = Math.ceil(aus.length * .3), a = []; for (let j = von; j < aus.length; j++) a.push([(aus[j - 1].plus === aus[j].plus ? 1 : 0) + r() * .8, j]); a.sort((x, y) => y[0] - x[0]); const j = a[0][1], q = neu(!aus[j - 1].plus, false, [aus[j - 1].k, aus[j].k]); if (!q) break; aus.splice(j, 0, q) }
  return [...kopf, ...vor, ...aus]
}
/** So groß wird das Heer in Level n: von einer Handvoll am Anfang bis über 600 vor dem Thron */
export const heer = (n: number) => 10 + 4.2 * n + .095 * n * n
export function zeile(n: number) {
  const [name, idee, mood, end, start0, text] = Z[n - 1], gross = start0 > 0, start = gross ? start0 : 4 + n % 3 + Math.floor(n / 8), ziel = gross ? start0 * 1.1 : heer(n), S = akte(n, lesen(text), gross), m = S.filter(q => q.plus).length; let i = 0
  const beats = S.map((q, j) => ({ k: q.k, s: q.s, d: +(.74 + .2 * j / S.length + (q.hart ? .22 : 0)).toFixed(2), ...(q.plus && !gross ? { g: Math.round(start + (ziel - start) * (++i / m) ** 1.55 + 3 + n * .22) } : {}) }))
  return { n, name, idee, place: ortVon(n).id, mood, end, start, beats, hard: 1, rough: (n > 1 && n < 5 ? .7 : n === 15 || n === 18 || n === 40 ? .78 : 1) + .005 * n, at: S[0].k === 'karren' ? 30 : S[0].k === 'flucht' ? 24 : 18 }
}
