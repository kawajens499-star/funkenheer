// ─────────────────────────────────────────────────────────────
//  ZENTRALE KONFIGURATION: alle Balancing-Werte und Level
//  Entfernungen in Metern, Zeiten in Sekunden.
// ─────────────────────────────────────────────────────────────

export type TroopId = 'bow' | 'sword' | 'knight' | 'mage'
export type EnemyKind = 'grunt' | 'brute' | 'shield' | 'runner' | 'shaman' | 'guard' | 'spear' | 'bes' // bes = der besondere Gegner des Ortes
/** bier = Sekunden doppelt so schnell schießen, suppe = Anteil der zuletzt Gefallenen, der wieder aufsteht, horn = Sekunden, die die nächste Horde erstarrt, balliste = rollt mit und schießt */
export type Reward = { troops: number } | { weapon: number } | { ally: 1 } | { bier: number } | { suppe: number } | { horn: number } | { balliste: 1 }
export type PanelDef =
  | { op: 'add'; n: number; hits?: number; max?: number } // hits = Schaden pro +1, max = Obergrenze
  | { op: 'mul'; n: number }
  | { op: 'weapon'; n: number }
export type LevelEvent = { e?: number } & ( // e = geplante Armeegröße an dieser Stelle
  | { at: number; type: 'gates'; panels: { def: PanelDef; x0: number; x1: number }[]; slide?: number } // slide = Meter, die das Tor hin und her fährt
  | { at: number; type: 'barrel'; x: number; hp: number; reward: Reward }
  | { at: number; type: 'bomb'; x: number; hp: number; roll?: number } // explodiert und reißt Gegner und andere Fässer mit
  | { at: number; type: 'pack'; e?: number; kind: EnemyKind; n: number; x?: number; width?: number; rise?: boolean; hp?: number; art?: PlaceId } // art = besonderer Gegner eines anderen Ortes; rise = steigt erst kurz vor der Armee aus dem Boden
  | { at: number; type: 'banners'; x: number; n: number; count: number; gap: number } // Sammelspur
  | { at: number; type: 'saw'; x: number; amp: number; speed: number; ph: number }     // Sägeblatt fährt quer
  | { at: number; type: 'rock'; x: number; roll: number }                             // Felsbrocken rollt entgegen
  | { at: number; type: 'fire'; x: number; w: number; per: number; ph: number }        // Feuerrost: an/aus im Takt
  | { at: number; type: 'log'; x: number; w: number; roll: number }                   // Baumstamm rollt entgegen, w = Breite
  | { at: number; type: 'pit'; x: number; w: number; len: number }                    // Loch im Boden: offenes Grab oder Abgrund neben einem Steg
  | { at: number; type: 'fork'; len: number; ways?: 3 }                                         // Weg teilt sich, danach gibt es kein Zurück
  | { at: number; type: 'sign'; x: number; danger: boolean; text?: string; art?: string }                          // Wegweiser
  | { at: number; type: 'guard'; hp: number; name: string; troops: number }           // Wächter: hält die Armee auf, bis er fällt
  | { at: number; type: 'chase'; len: number; speed: number }                         // Verfolger von hinten
  | { at: number; type: 'hold'; e?: number; dur: number; prize: { x: number; hp: number; half: number; reward: Reward; look: 'eis' | 'truhe' }; waves: HoldWave[] } // Armee hält an, drei Bahnen: abwehren oder am Brocken arbeiten
  | { at: number; type: 'cage'; x: number; hp: number; troops: number }                // Käfig mit Gefangenen: aufschießen
  | { at: number; type: 'siege'; len: number; every: number }                          // Katapultbeschuss über eine Strecke
  | { at: number; type: 'gitter'; x: number; w: number; per: number; ph: number }      // Fallgitter: im Takt offen und zu
  | { at: number; type: 'axt'; x: number; amp: number; speed: number; ph: number }     // Pendelaxt schwingt quer über den Weg
  | { at: number; type: 'platte'; x: number; w: number; len: number }                 // Bodenplatte: bricht, wenn man zu lange darauf steht
  | { at: number; type: 'bruecke'; sec: number; hp: number }                          // Zugbrücke: klappt nach sec Sekunden hoch, dann muss man die Ketten zerschießen
  | { at: number; type: 'reiter' }                                                    // Sturmreiter: nimmt die Bahn, auf der die Armee gerade steht
  | { at: number; type: 'wall'; hp: number; every: number }                            // Mauer quer über den Weg: anhalten und stürmen
  | { at: number; type: 'cart'; hp: number }                                           // Pulverkarren, der heil ankommen soll
  | { at: number; type: 'flee'; len: number; hp: number }                              // der Boss flieht vor der Armee und wirft
  | { at: number; type: 'fence'; x: number; w: number; hp: number }) // Sperre: zerschießen oder umgehen
export interface HoldWave { t: number; lane: -1 | 0 | 1; kind: EnemyKind; n: number }
export type EndKind = 'ziel' | 'horde' | 'fort' | 'king' | 'grimm'
export interface Wave { kind: EnemyKind; n: number; x: number; width: number; art?: PlaceId }
export interface EndDef { kind: EndKind; hp: number; e?: number; waves: Wave[][]; name?: string; bild?: string; order?: string[] }
export type MoodId = 'gold' | 'morgen' | 'mittag' | 'regen' | 'abend' | 'nebel' | 'nacht' | 'glut'
export type PlaceId = 'damm' | 'dorf' | 'friedhof' | 'mine' | 'verlies' | 'burg'
export interface Level { place?: PlaceId; hart?: boolean; grad: number; tor: boolean; horde?: number; idee?: string; n: number; name: string; mood: MoodId; start: number; mit?: number; bossAt: number; power: number; rough: number; par: number; end: EndDef; chunks: string[]; events: LevelEvent[] }

// Stimmung eines Levels: Himmel, Lichtfarbe auf Welt und Figuren, Sichtweite, Wetter, Laternenlicht
export interface Mood { sky: number; oben: number;  world: number; fig: number; fog: [number, number]; rain: number; leaves: number; lamp: number }
export const MOODS: Record<MoodId, Mood> = {
  gold:   { sky: 0xe9b98c, oben: 0x7f9fc8, world: 0xfff6ea, fig: 0xffffff, fog: [58, 100], rain: 0, leaves: 1, lamp: 1 },
  morgen: { sky: 0xf3d3c4, oben: 0x8fb4e6, world: 0xf2ecff, fig: 0xffffff, fog: [46, 94], rain: 0, leaves: .7, lamp: .6 },
  mittag: { sky: 0xa9d8ee, oben: 0x3f93dc, world: 0xffffff, fig: 0xffffff, fog: [62, 104], rain: 0, leaves: .5, lamp: .25 },
  regen:  { sky: 0x7f93a6, oben: 0x46566c, world: 0x9fb2c9, fig: 0xe2ebf8, fog: [44, 90], rain: 1, leaves: .4, lamp: 1.1 },
  abend:  { sky: 0xd97a5c, oben: 0x5a4a86, world: 0xffc09a, fig: 0xfff0e2, fog: [54, 98], rain: 0, leaves: 1, lamp: 1.3 },
  nebel:  { sky: 0xc3ccc4, oben: 0x93a6a2, world: 0xd3dcd2, fig: 0xf4f8f4, fog: [30, 74], rain: 0, leaves: .6, lamp: 1.2 },
  nacht:  { sky: 0x27305c, oben: 0x0c1236, world: 0x6a78b8, fig: 0xd2dcff, fog: [46, 92], rain: 0, leaves: .5, lamp: 1.7 },
  glut:   { sky: 0x5a2432, oben: 0x1c0c22, world: 0xc98078, fig: 0xffe4d8, fog: [46, 92], rain: 0, leaves: 1.6, lamp: 1.6 },
}

// ── Truppen ── dmg/rate = Schaden und Tempo, hp = Standfestigkeit, sweep/arc = wie viele Gegner ein Hieb trifft
export interface Troop { name: string; one: string; melee: boolean; text: string; rate: number; dmg: number; hp: number; sweep: number; arc: number; guard: number; splash: number; unlock: number; perks: [string, string] }
export const TROOPS: Record<TroopId, Troop> = {
  bow:    { name: 'Schützen', one: 'Schütze', melee: false, text: 'Große Reichweite, stark gegen Fässer, Tore und Bosse.', rate: 1.35, dmg: 1.04, hp: 1, sweep: 1, arc: 0, guard: 0, splash: 0, unlock: 0, perks: ['Pfeile durchschlagen einen Gegner', 'Jeder vierte Schuss ist ein Doppelschuss'] },
  sword:  { name: 'Schwertkämpfer', one: 'Schwertkämpfer', melee: true, text: 'Stürmen weit vor und mähen Horden nieder. Schilde halten sie nicht auf.', rate: 1.9, dmg: 2.1, hp: 7.2, sweep: 3, arc: 1.25, guard: .35, splash: 0, unlock: 0, perks: ['Hiebe treffen zwei Gegner mehr', 'Kampfrausch: 30 % schnellere Hiebe'] },
  knight: { name: 'Ritter', one: 'Ritter', melee: true, text: 'Gehen als Schildwall vor der Armee her und stoßen zurück, was dagegenrennt.', rate: 1.35, dmg: 2.4, hp: 13.5, sweep: 3, arc: 1.4, guard: .6, splash: 0, unlock: 15, perks: ['Schildwall schützt auch vor Fallen', 'Rammstoß schleudert Gegner doppelt so weit'] },
  mage:   { name: 'Magier', one: 'Magier', melee: false, text: 'Langsame Lichtkugeln, die ganze Gruppen treffen.', rate: .675, dmg: 1.12, hp: 1, sweep: 1, arc: 0, guard: 0, splash: 1.25, unlock: 27, perks: ['Größere Explosionen', 'Einschläge halten Gegner kurz fest'] },
}
export const TROOP_IDS = Object.keys(TROOPS) as TroopId[]
export const META = {
  maxLevel: 20, perkAt: [4, 8],
  dmgPerLevel: .1, hpPerLevel: .12,                         // je Truppenstufe
  cost: [40, 60, 90, 130, 180, 240, 310, 390, 480, 580, 690, 810, 940, 1080, 1230, 1390, 1560, 1740, 1930],         // Funken für Stufe 2 … 10
  campCost: [50, 80, 120, 170, 230, 300, 380, 470, 570, 680, 800, 930, 1070, 1220, 1380, 1550, 1730, 1920, 2120], campMehr: .03, // Hauptmann: je Stufe 3 % mehr Leute aus Toren, Fässern und Käfigen
  secondSlot: 1,                                            // zweiter Trupp ab so vielen geschafften Leveln
  win: (n: number) => 45 + n * 8, tor: 120, star: 25, failShare: .55, repeat: .5,
}
// Runen: jede ändert sichtbar etwas. Sie kommen einzeln, in dieser Reihenfolge, nach den Leveln in RUNEN_AB. wann = woran man sie im Lauf merkt
export const RUNES = {
  weit:   { name: 'Adlerauge', text: 'Deine Leute schießen ein Stück weiter.' },
  zugabe: { name: 'Zugabe', text: 'Triff ein Plus-Tor mit Pfeilen, dann zählt es hoch. Das geht jetzt bei jedem.' },
  dick:   { name: 'Dickkopf', text: 'Fallen kosten dich ein Viertel weniger Leute.' },
  geld:   { name: 'Trinkgeld', text: 'Nach jedem Lauf gibt es ein Fünftel mehr Münzen.' },
  kette:  { name: 'Kettenknall', text: 'Jedes Fass, das du zerschießt, explodiert und reißt Gegner mit.' },
  trotz:  { name: 'Trotzkopf', text: 'Ist mehr als die Hälfte gefallen, kämpft der Rest etwas schneller.' },
  donner: { name: 'Donnerstoß', text: 'Läufst du ungebremst in eine Horde, fliegen mehr Gegner durch die Luft.' },
  ruf:    { name: 'Kriegsruf', text: 'Alle 100 besiegten Gegner laufen ein paar zu dir über.' },
  schild: { name: 'Lichtschild', text: 'Die erste Falle schadet dir nicht. Nach 25 Sekunden schützt er wieder.' },
  rausch: { name: 'Feuerrausch', text: 'Weichst du im letzten Moment aus, dauert der Rausch etwas länger.' },
  glut:   { name: 'Feuerwaffen', text: 'In den ersten 40 Sekunden brennen die Waffen deiner Leute.' },
  herz:   { name: 'Zweites Leben', text: 'Fällt dein letzter Mann, stehen 20 wieder auf. Danach ruht die Rune 5 Siege lang.' },
} as const
export const RUNEN_AB: Record<keyof typeof RUNES, number> = { weit: 3, zugabe: 6, dick: 10, geld: 13, kette: 17, trotz: 21, donner: 25, ruf: 29, schild: 34, rausch: 39, glut: 44, herz: 50 }
/** So lange ruht „Zweites Leben“ nach dem Einsatz, in gewonnenen Leveln */
export const HERZ_RUHE = 5
/** Eine Rune zuerst, die zweite gleichzeitig ab dem dritten Ort, die dritte ab dem fünften */
export const runenPlatz = (done: number) => done >= 40 ? 3 : done >= 20 ? 2 : 1
export type RuneId = keyof typeof RUNES
export interface Meta { squad: TroopId[]; lv: Record<TroopId, number>; camp: number; runes: Partial<Record<RuneId, number>> }
export const newMeta = (): Meta => ({ squad: ['bow'], lv: { bow: 1, sword: 1, knight: 1, mage: 1 }, camp: 1, runes: {} })

export const CFG = {
  road: { half: 5.2 },
  run: { speed: 7.2, hordeSpeed: 3.4, hordeTrigger: 22, hordeRange: 17 },
  steer: { sensitivity: 1.25, follow: 30, keySpeed: 11 },
  army: {
    maxShown: 420,       // so viele Figuren werden höchstens gezeichnet, der Rest steckt im Schaden
    area: [8, .17],      // Fläche in m²: Grundfläche + je Figur. So wächst der Haufen bis zur letzten gezeichneten Figur sichtbar weiter
    halfWidth: [3, 3.6], front: [3.2, 4.2], // Breite und Länge nach vorn bei 120 und bei 400 Leuten, der Rest zieht hinterher
    bossHalfWidth: [2.25, 2.75], // vor dem Boss rückt die Armee enger zusammen, damit man ausweichen kann
    reach: 4.25, squeeze: .32, // so weit nach außen kommt der Hauptmann, so viel schmaler wird die Armee dort
    range: 27, arrowSpeed: 34, orbSpeed: 22,
    ranks: [12, 40],     // ab so vielen Figuren schießen 2 bzw. 3 Reihen abwechselnd (dichter Pfeilregen)
  },
  // Nahkämpfer stürmen auf Gegner los, die näher als "reach" sind. Gegen Fässer und Tore werfen sie Klingenwellen.
  melee: { allein: .6, wall: 2.6, reach: 11, leash: 14, speed: 12, bladeRange: 14, bladeDmg: 1.15, bossDmg: .62, regen: .2, hold: .15, wear: .4 },
  weapons: [
    { name: 'Stahl', dmg: 1, pierce: 0 },
    { name: 'Feuerwaffen', dmg: 1.6, pierce: 0 },
    { name: 'Sternwaffen', dmg: 2.2, pierce: 1 },
  ],
  enemies: {
    grunt: { hp: 2, speed: 3.1, dmg: 1, radius: 0.42, wake: 34 },
    brute: { hp: 45, speed: 2.4, dmg: 9, radius: 0.9, wake: 34 },
    shield: { hp: 9, speed: 2.2, dmg: 2, radius: 0.5, wake: 34 },   // Schild hält Pfeile zu 70 % ab
    runner: { hp: 1.4, speed: 7, dmg: 1, radius: 0.42, wake: 30 },  // schnell, rennt gezielt auf dich zu
    guard: { hp: 100, speed: 1.7, dmg: 0, radius: 1.5, wake: 24 },  // Wächter auf halber Strecke, Leben kommt aus dem Level
    spear: { hp: 5, speed: 2.7, dmg: 1.4, radius: 0.46, wake: 34 }, // Speerträger: Nahkämpfer laufen ihm in die Spitze, Pfeile treffen ihn voll
    bes: { hp: 20, speed: 2.3, dmg: 2, radius: .7, wake: 38 },
    shaman: { hp: 16, speed: 0.4, dmg: 3, radius: 0.5, wake: 30 },  // zaubert Fluchkreise auf den Boden
  },
  // Schwung: ohne Verluste wird die Armee schneller und rammt in die nächste Horde
  flow: { rise: 4.2, speed: .26, ram: .5, reach: 3.6, dmg: .3 },
  hold: { lane: 3.5, breach: 1.3 }, ally: { every: 1.15, radius: 3.2, dmg: .8, speed: 9.5, rise: 1.5 }, crowd: { up: .75, max: 3.2, down: .85, min: .35 }, siege: { warn: 1.35, radius: 1.75, share: .42 },
  // Besondere Gegner: Trommler schlägt alle schlag Sekunden, dann stürmt sein Trupp sturm Sekunden lang stoss-mal so schnell; fällt er, stolpert der Trupp, Stammträger wirft, Wiedergänger steht wieder auf, Sprengmeister platzt, Kugelschwinger schlägt, Bannerträger schützt
  bes: { kreis: 5.5, schlag: 1.05, sturm: .45, stoss: 2.2, hinten: .4, stolpert: 1.2, schutz: .4, wurf: 24, wurfW: 3.4, wurfSp: 6.5, liegt: 1.5, nochmal: .55, knall: 3.4, knallTeil: .22, kugelAb: 15, kugelAlle: 3.4, kugelWarn: 1.25, kugelR: 1.7, kugelTeil: .3 },
  shieldBlock: 0.8, hex: { every: 2.9, warn: 1.1, radius: 1.5, share: 0.3, range: 27 },
  // Hindernisse: share = höchster Anteil der Armee, den eines kosten kann
  saw: { radius: 1.35, share: 0.24 }, rock: { radius: 1.15, share: 0.28, wake: 34 }, fire: { share: 0.2, len: 1.5, duty: 0.5 }, fence: { share: 0.3, perHp: 0.25 },
  log: { share: 0.34, thick: 0.95, wake: 36 }, pit: { share: 0.3, long: 0.55 },
  // Späte Sachen: Gitter fällt mit kurzem Zittern vorher; Platte hält dauer Sekunden plus je Meter Heerlänge etwas mehr; Brücke meldet sich vor Meter vorher; Reiter zielt warn Sekunden lang und legt sich dann fest
  gitter: { share: .3, len: 1.3, duty: .5, warn: .16 }, axt: { radius: 1.25, share: .3 }, platte: { dauer: .95, jeMeter: .1, share: .34 }, bruecke: { len: 9, vor: 40, every: 2.4, share: .4 }, reiter: { vor: 62, warn: 1.1, speed: 24, width: 2.3, share: .32 }, balliste: { every: 1.7, dmg: 1.5, width: .95, weit: 32 },
  guard: { every: 2.7, warn: 1.0, smash: 0.42, back: 6, stop: 0.6 },   // smash = Anteil der Armee, wenn er sie erreicht
  chase: { lead: 17, eat: 0.2 },                                       // Vorsprung in Metern, Verlust je Sekunde
  barrel: { radius: 0.95, crashPerHp: 0.3, crashMaxShare: 0.25 },
  bomb: { radius: 3.4, dmg: 40, barrelDmg: 60, chain: 0.13, crashShare: 0.18, crashMin: 6 },
  // Wer erst in den letzten "window" Sekunden ausweicht, bekommt Zeitlupe und einen Feuerrausch
  perfect: { falle: .5, window: 0.25, slow: 0.55, fury: 4, rate: 1.5, dmg: 1.5 },
  boss: {
    armorAt: [0.7, 0.4],    // hier bricht beim Wurzelgrimm je eine Schulterplatte ab
    maxSeconds: 46,         // länger als so dauert ein Bosskampf auch mit kleiner Armee nicht
    distance: 15, intro: 1.8, radius: 2.3,
    pause: 1.1, pauseRage: 0.5, rageAt: 0.6,
    rageWarn: 0.87, comboPause: 0.12, // in Wut: Warnzeit × Wert, und jeder Hammerschlag kommt doppelt
    slam: { warn: 1.05, radius: 1.75, share: 0.65 },   // share = Anteil der getroffenen Figuren, der fällt
    half: { warn: 1.25, share: 0.55 },
    lane: { warn: 1.0, width: 1.5, share: 0.6 },       // Sturmlauf des Dornenkönigs
    stomp: 1.3,                                        // Schaden an Nahkämpfern bei jedem Schlag
    adds: 20, wave: 22,
    volley: { every: 3.3, rage: 2.3, warn: 1.1 }, // letzte Horde: Speerhagel auf die Armee, hier muss man ausweichen
    supplyEvery: 9, supplyTroops: 14, supplyHp: 0.55, // Nachschubfass: Lebenspunkte = Truppen × Wert
    order: {
      grimm: ['slam', 'half', 'slam', 'adds', 'half', 'slam'],
      king: ['slam', 'lane', 'adds', 'lane', 'half', 'slam'],
      fort: ['wave', 'slam', 'bombs', 'wave', 'slam', 'elite'],
      horde: [], ziel: [],
    } as Record<EndKind, string[]>,
    names: { grimm: 'Wurzelgrimm', king: 'Dornenkönig', fort: 'Dornenwall', horde: 'Letzte Horde', ziel: '' } as Record<EndKind, string>,
  },
  pickup: { hover: 0.42, fly: 0.28 }, // Belohnung schwebt kurz, dann fliegt sie zur Armee
  feel: { shake: 1, hitStop: 0.06, streakEvery: 50, vibrate: true },
}
