// ─────────────────────────────────────────────────────────────
//  ZENTRALE KONFIGURATION: alle Balancing-Werte und Level
//  Entfernungen in Metern, Zeiten in Sekunden.
// ─────────────────────────────────────────────────────────────

export type TroopId = 'bow' | 'sword' | 'knight' | 'mage'
export type EnemyKind = 'grunt' | 'brute' | 'shield' | 'runner' | 'shaman' | 'guard'
export type Reward = { troops: number } | { weapon: number }
export type PanelDef =
  | { op: 'add'; n: number; hits?: number; max?: number } // hits = Schaden pro +1, max = Obergrenze
  | { op: 'mul'; n: number }
  | { op: 'weapon'; n: number }
export type LevelEvent =
  | { at: number; type: 'gates'; panels: { def: PanelDef; x0: number; x1: number }[]; slide?: number } // slide = Meter, die das Tor hin und her fährt
  | { at: number; type: 'barrel'; x: number; hp: number; reward: Reward }
  | { at: number; type: 'bomb'; x: number; hp: number; roll?: number } // explodiert und reißt Gegner und andere Fässer mit
  | { at: number; type: 'pack'; kind: EnemyKind; n: number; x?: number; width?: number; rise?: boolean } // rise = steigt erst kurz vor der Armee aus dem Boden
  | { at: number; type: 'banners'; x: number; n: number; count: number; gap: number } // Sammelspur
  | { at: number; type: 'saw'; x: number; amp: number; speed: number; ph: number }     // Sägeblatt fährt quer
  | { at: number; type: 'rock'; x: number; roll: number }                             // Felsbrocken rollt entgegen
  | { at: number; type: 'fire'; x: number; w: number; per: number; ph: number }        // Feuerrost: an/aus im Takt
  | { at: number; type: 'log'; x: number; w: number; roll: number }                   // Baumstamm rollt entgegen, w = Breite
  | { at: number; type: 'pit'; x: number; w: number; len: number }                    // Loch im Boden: offenes Grab oder Abgrund neben einem Steg
  | { at: number; type: 'fork'; len: number }                                         // Weg teilt sich, danach gibt es kein Zurück
  | { at: number; type: 'sign'; x: number; danger: boolean }                          // Wegweiser
  | { at: number; type: 'guard'; hp: number; name: string; troops: number }           // Wächter: hält die Armee auf, bis er fällt
  | { at: number; type: 'chase'; len: number; speed: number }                         // Verfolger von hinten
  | { at: number; type: 'fence'; x: number; w: number; hp: number }                    // Sperre: zerschießen oder umgehen
export type EndKind = 'horde' | 'fort' | 'king' | 'grimm'
export interface Wave { kind: EnemyKind; n: number; x: number; width: number }
export interface EndDef { kind: EndKind; hp: number; waves: Wave[][] }
export type MoodId = 'gold' | 'morgen' | 'mittag' | 'regen' | 'abend' | 'nebel' | 'nacht' | 'glut'
export type PlaceId = 'damm' | 'dorf' | 'friedhof'
export interface Level { place?: PlaceId; hart?: boolean; n: number; name: string; mood: MoodId; start: number; bossAt: number; power: number; rough: number; par: number; end: EndDef; chunks: string[]; events: LevelEvent[] }

// Stimmung eines Levels: Himmel, Lichtfarbe auf Welt und Figuren, Sichtweite, Wetter, Laternenlicht
export interface Mood { sky: number; world: number; fig: number; fog: [number, number]; rain: number; leaves: number; lamp: number }
export const MOODS: Record<MoodId, Mood> = {
  gold:   { sky: 0xe9b98c, world: 0xfff6ea, fig: 0xffffff, fog: [46, 96], rain: 0, leaves: 1, lamp: 1 },
  morgen: { sky: 0xf3d3c4, world: 0xf2ecff, fig: 0xffffff, fog: [34, 82], rain: 0, leaves: .7, lamp: .6 },
  mittag: { sky: 0xa9d8ee, world: 0xffffff, fig: 0xffffff, fog: [50, 100], rain: 0, leaves: .5, lamp: .25 },
  regen:  { sky: 0x7f93a6, world: 0x9fb2c9, fig: 0xe2ebf8, fog: [34, 80], rain: 1, leaves: .4, lamp: 1.1 },
  abend:  { sky: 0xd97a5c, world: 0xffc09a, fig: 0xfff0e2, fog: [42, 90], rain: 0, leaves: 1, lamp: 1.3 },
  nebel:  { sky: 0xc3ccc4, world: 0xd3dcd2, fig: 0xf4f8f4, fog: [22, 60], rain: 0, leaves: .6, lamp: 1.2 },
  nacht:  { sky: 0x27305c, world: 0x6a78b8, fig: 0xd2dcff, fog: [36, 84], rain: 0, leaves: .5, lamp: 1.7 },
  glut:   { sky: 0x5a2432, world: 0xc98078, fig: 0xffe4d8, fog: [36, 84], rain: 0, leaves: 1.6, lamp: 1.6 },
}

// ── Truppen ── dmg/rate = Schaden und Tempo, hp = Standfestigkeit, sweep/arc = wie viele Gegner ein Hieb trifft
export interface Troop { name: string; one: string; melee: boolean; text: string; rate: number; dmg: number; hp: number; sweep: number; arc: number; guard: number; splash: number; unlock: number; perks: [string, string] }
export const TROOPS: Record<TroopId, Troop> = {
  bow:    { name: 'Schützen', one: 'Schütze', melee: false, text: 'Große Reichweite, stark gegen Fässer, Tore und Bosse.', rate: 1.35, dmg: 1.12, hp: 1, sweep: 1, arc: 0, guard: 0, splash: 0, unlock: 0, perks: ['Pfeile durchschlagen einen Gegner', 'Jeder vierte Schuss ist ein Doppelschuss'] },
  sword:  { name: 'Schwertkämpfer', one: 'Schwertkämpfer', melee: true, text: 'Stürmen vor und mähen Horden nieder. Schilde halten sie nicht auf.', rate: 1.9, dmg: 2.1, hp: 6.5, sweep: 3, arc: 1.25, guard: .35, splash: 0, unlock: 0, perks: ['Hiebe treffen zwei Gegner mehr', 'Kampfrausch: 30 % schnellere Hiebe'] },
  knight: { name: 'Ritter', one: 'Ritter', melee: true, text: 'Schildwall: Die ganze Armee verliert weniger Leute.', rate: 1.15, dmg: 2.1, hp: 10, sweep: 2, arc: 1.2, guard: .6, splash: 0, unlock: 3, perks: ['Schildwall schützt auch vor Fallen', 'Rammstoß schleudert Gegner zurück'] },
  mage:   { name: 'Magier', one: 'Magier', melee: false, text: 'Langsame Lichtkugeln, die ganze Gruppen treffen.', rate: .675, dmg: 1.3, hp: 1, sweep: 1, arc: 0, guard: 0, splash: 1.25, unlock: 6, perks: ['Größere Explosionen', 'Einschläge halten Gegner kurz fest'] },
}
export const TROOP_IDS = Object.keys(TROOPS) as TroopId[]
export const META = {
  maxLevel: 10, perkAt: [4, 8],
  dmgPerLevel: .1, hpPerLevel: .12,                         // je Truppenstufe
  cost: [40, 60, 90, 130, 180, 240, 310, 390, 480],         // Funken für Stufe 2 … 10
  campCost: [50, 80, 120, 170, 230, 300, 380, 470, 570], campStart: 1, // Heerlager: +1 Starttruppe je Stufe
  secondSlot: 1,                                            // zweiter Trupp ab so vielen geschafften Leveln
  win: (n: number) => 45 + n * 12, star: 15, failShare: .55, repeat: .5,
}
// Runen: nach jedem neu geschafften Level eine von dreien, gelten für immer
export const RUNES = {
  tempo:  { name: 'Eile', text: 'Alle greifen 8 % schneller an', max: 5 },
  kraft:  { name: 'Kraft', text: '8 % mehr Schaden', max: 5 },
  schar:  { name: 'Schar', text: '3 Leute mehr beim Start', max: 4 },
  tore:   { name: 'Torglück', text: 'Blaue Tore geben 12 % mehr', max: 4 },
  riese:  { name: 'Riesentöter', text: '15 % mehr Schaden gegen Bosse und Brocken', max: 3 },
  pulver: { name: 'Pulver', text: 'Pulverfässer sprengen 25 % weiter', max: 2 },
  schutz: { name: 'Schutz', text: '12 % weniger Verluste', max: 4 },
  rausch: { name: 'Feuerrausch', text: 'Perfektes Ausweichen wird leichter und wirkt 2 s länger', max: 2 },
  axt:    { name: 'Spaltaxt', text: 'Fässer und Sperren halten 20 % weniger aus', max: 3 },
  glut:   { name: 'Glutstart', text: 'Du startest mit Feuerwaffen', max: 1 },
  beute:  { name: 'Beute', text: '20 % mehr Funken', max: 2 },
} as const
export type RuneId = keyof typeof RUNES
export interface Meta { squad: TroopId[]; lv: Record<TroopId, number>; camp: number; runes: Partial<Record<RuneId, number>> }
export const newMeta = (): Meta => ({ squad: ['bow'], lv: { bow: 1, sword: 1, knight: 1, mage: 1 }, camp: 1, runes: {} })

export const CFG = {
  road: { half: 5.2 },
  run: { speed: 7.2, hordeSpeed: 3.4, hordeTrigger: 22, hordeRange: 17 },
  steer: { sensitivity: 1.25, follow: 30, keySpeed: 11 },
  army: {
    maxShown: 150,       // so viele Figuren werden höchstens gezeichnet, der Rest steckt im Schaden
    spacing: 0.5, maxHalfWidth: 2.3, maxHalfLength: 3.7,
    bossHalfWidth: 1.75, // vor dem Boss rückt die Armee enger zusammen, damit man ausweichen kann
    range: 27, arrowSpeed: 34, orbSpeed: 22,
    ranks: [12, 40],     // ab so vielen Figuren schießen 2 bzw. 3 Reihen abwechselnd (dichter Pfeilregen)
  },
  // Nahkämpfer stürmen auf Gegner los, die näher als "reach" sind. Gegen Fässer und Tore werfen sie Klingenwellen.
  melee: { reach: 11, leash: 14, speed: 12, bladeRange: 14, bladeDmg: 1.15, bossDmg: .62, regen: .5, hold: .3 },
  weapons: [
    { name: 'Stahl', dmg: 1, pierce: 0 },
    { name: 'Feuerwaffen', dmg: 1.6, pierce: 0 },
    { name: 'Sternwaffen', dmg: 2.2, pierce: 1 },
  ],
  enemies: {
    grunt: { hp: 2, speed: 3.1, dmg: 1, radius: 0.42, wake: 34 },
    brute: { hp: 45, speed: 2.4, dmg: 9, radius: 0.9, wake: 34 },
    shield: { hp: 9, speed: 2.2, dmg: 2, radius: 0.5, wake: 34 },   // Schild hält Pfeile zu 70 % ab
    runner: { hp: 1.4, speed: 7, dmg: 1, radius: 0.42, wake: 30 },  // schnell, rennt gezielt auf dich zu
    guard: { hp: 100, speed: 1.7, dmg: 0, radius: 1.5, wake: 24 },  // Wächter auf halber Strecke, Leben kommt aus dem Level
    shaman: { hp: 16, speed: 0.4, dmg: 3, radius: 0.5, wake: 30 },  // zaubert Fluchkreise auf den Boden
  },
  shieldBlock: 0.7, hex: { every: 2.9, warn: 1.1, radius: 1.5, share: 0.3, range: 27 },
  // Hindernisse: share = höchster Anteil der Armee, den eines kosten kann
  saw: { radius: 1.35, share: 0.24 }, rock: { radius: 1.15, share: 0.28, wake: 34 }, fire: { share: 0.2, len: 1.5, duty: 0.5 }, fence: { share: 0.3, perHp: 0.25 },
  log: { share: 0.34, thick: 0.95, wake: 36 }, pit: { share: 0.3, long: 0.55 },
  guard: { every: 2.7, warn: 1.0, smash: 0.42, back: 6, stop: 0.6 },   // smash = Anteil der Armee, wenn er sie erreicht
  chase: { lead: 17, eat: 0.2 },                                       // Vorsprung in Metern, Verlust je Sekunde
  barrel: { radius: 0.95, crashPerHp: 0.3, crashMaxShare: 0.25 },
  bomb: { radius: 3.4, dmg: 40, barrelDmg: 60, chain: 0.13, crashShare: 0.18, crashMin: 6 },
  // Wer erst in den letzten "window" Sekunden ausweicht, bekommt Zeitlupe und einen Feuerrausch
  perfect: { window: 0.25, slow: 0.55, fury: 4, rate: 1.5, dmg: 1.5 },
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
    supplyEvery: 9, supplyTroops: 14, supplyHp: 0.55, // Nachschubfass: Lebenspunkte = Truppen × Wert
    order: {
      grimm: ['slam', 'half', 'slam', 'adds', 'half', 'slam'],
      king: ['slam', 'lane', 'adds', 'lane', 'half', 'slam'],
      fort: ['wave', 'slam', 'bombs', 'wave', 'slam', 'elite'],
      horde: [],
    } as Record<EndKind, ('slam' | 'half' | 'lane' | 'adds' | 'wave' | 'bombs' | 'elite')[]>,
    names: { grimm: 'Wurzelgrimm', king: 'Dornenkönig', fort: 'Dornenwall', horde: 'Letzte Horde' } as Record<EndKind, string>,
  },
  pickup: { hover: 0.42, fly: 0.28 }, // Belohnung schwebt kurz, dann fliegt sie zur Armee
  feel: { shake: 1, hitStop: 0.06, streakEvery: 50, vibrate: true },
}
