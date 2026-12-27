// Klänge aus echten Aufnahmen (siehe tools/klangbank.py), Musik und Stimmen siehe QUELLEN.md. Melodien entstehen aus einer aufgenommenen Glocke.
const files = import.meta.glob('./sfx/*.mp3', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>
const stuecke = import.meta.glob('./sfx/musik/*.mp3', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>
const roh = (url: string) => { const bin = atob(url.slice(url.indexOf(',') + 1)), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a.buffer }
export type Stueck = 'lager' | 'marsch' | 'gasthof' | 'gruft' | 'berge' | 'kerker' | 'burg' | 'schlacht'
const LAUT: Record<Stueck, number> = { lager: .7, marsch: .4, gasthof: .4, gruft: .44, berge: .4, kerker: .44, burg: .43, schlacht: .46 }, RAND = .2 // die Dateien haben vorn und hinten je .2 s Überlappung für eine nahtlose Schleife
interface Opt { nr?: number; v?: number; rate?: number; pan?: number; at?: number; big?: boolean }
const semi = (n: number) => 2 ** (n / 12)

export class Sound {
  ctx: AudioContext | null = null; muted = false
  private buf: Record<string, AudioBuffer> = {}; private sets: Record<string, string[]> = {}; private prev: Record<string, number> = {}
  private master!: GainNode; private small!: GainNode; private large!: GainNode; private last: Record<string, number> = {}; private voices = 0
  private want: Stueck | null = null; private mus: { k: Stueck; n: AudioBufferSourceNode; g: GainNode } | null = null; private noten: Partial<Record<Stueck, AudioBuffer>> = {}; private musik!: GainNode; private holt = ''; private climb = 0; private climbT = 0

  constructor() {
    // Vorab dekodieren, damit beim ersten Tippen nichts ruckelt
    const off = new OfflineAudioContext(1, 1, 44100)
    for (const [path, url] of Object.entries(files)) {
      const name = path.match(/([^/]+)\.mp3/)![1]
      ;(this.sets[name.replace(/\d+$/, '')] ??= []).push(name)
      off.decodeAudioData(roh(url)).then(b => { this.buf[name] = b }, () => { /* dieser Klang bleibt stumm */ })
    }
  }
  get loaded() { return Object.keys(this.buf).length }
  private seit = 0; private uhr = -1; private uhrT = 0; private leer: HTMLAudioElement | null = null
  /** iPhone: Ohne diese Anmeldung schaltet der Stummschalter am Gerät den ganzen Spielton ab. Bei Ton aus läuft fremde Musik weiter */
  private anmelden() {
    const a = (navigator as unknown as { audioSession?: { type: string } }).audioSession, an = !this.muted && !document.hidden
    if (a) { try { a.type = this.muted ? 'ambient' : 'playback' } catch { /* egal */ } return }
    if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) return
    if (!this.leer) { // ältere iPhones: eine lautlose Schleife bewirkt dasselbe
      const n = 8000, w = new Uint8Array(44 + n).fill(128), d = new DataView(w.buffer), s = (o: number, x: string) => { for (let i = 0; i < 4; i++) w[o + i] = x.charCodeAt(i) }
      s(0, 'RIFF'); d.setUint32(4, 36 + n, true); s(8, 'WAVE'); s(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); s(36, 'data'); d.setUint32(40, n, true)
      this.leer = new Audio(URL.createObjectURL(new Blob([w], { type: 'audio/wav' }))); this.leer.loop = true; this.leer.setAttribute('playsinline', '')
    }
    if (!an) this.leer.pause(); else if (this.leer.paused) this.leer.play().catch(() => { /* erst beim nächsten Tippen */ })
  }
  /** Beim Verlassen und Zurückkommen */
  sicht() { if (document.hidden) { this.leer?.pause(); this.ctx?.suspend().catch(() => {}) } else { this.uhr = -1; this.ctx?.resume().then(() => this.spiele(), () => {}); if (this.leer) this.anmelden() } }
  private neu() { const C = this.ctx; this.ctx = null; this.mus = null; this.holt = ''; this.voices = 0; this.seit = 0; this.uhr = -1; C?.close().catch(() => {}) }
  unlock(getippt = true) {
    this.anmelden()
    if (this.ctx) {
      const C = this.ctx, t = performance.now()
      if (C.state === 'running') { // läuft angeblich, aber die Uhr steht: nach Anruf oder App-Wechsel auf dem iPhone
        this.seit = 0; if (this.uhr < 0 || C.currentTime !== this.uhr) { this.uhr = C.currentTime; this.uhrT = t; return } if (t - this.uhrT < 1000) return
      } else if (!getippt || !this.seit || t - this.seit < 1000) { if (getippt) this.seit ||= t; C.resume().then(() => this.spiele(), () => {}); return }
      this.neu() // lässt sich nicht wecken, also frisch aufbauen
    }
    try {
      const C = this.ctx = new AudioContext({ latencyHint: 'interactive' }), comp = C.createDynamicsCompressor()
      comp.threshold.value = -16; comp.ratio.value = 2.5; comp.attack.value = .008; comp.release.value = .18
      // Luft nach oben: Summe leiser, dahinter ein Begrenzer nur für Spitzen. So bleiben Schläge deutlich lauter als das Gewusel
      const room = C.createGain(), lim = C.createDynamicsCompressor(); room.gain.value = .5; lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08
      this.master = C.createGain(); this.musik = C.createGain(); this.musik.connect(this.master); this.small = C.createGain(); this.large = C.createGain(); this.master.gain.value = this.muted ? 0 : 1
      this.small.connect(comp); this.large.connect(comp)
      // Nachhall der großen Schläge: Echo von den Mauern und vom See
      const e1 = C.createDelay(1), e2 = C.createDelay(1), lp = C.createBiquadFilter(), eg = C.createGain(), fb = C.createGain(); e1.delayTime.value = .13; e2.delayTime.value = .21; lp.type = 'lowpass'; lp.frequency.value = 1500; eg.gain.value = .12; fb.gain.value = .2
      this.large.connect(e1); e1.connect(e2); e2.connect(lp); lp.connect(fb).connect(e1); lp.connect(eg).connect(comp); comp.connect(room).connect(lim).connect(this.master).connect(C.destination); this.spiele()
    } catch { this.ctx = null }
  }
  setMuted(m: boolean) { this.muted = m; if (this.ctx) this.master.gain.value = m ? 0 : 1; if (this.ctx) this.anmelden() }

  /** Musik wechseln. Läuft das Stück schon, spielt es einfach weiter */
  set musikstueck(k: Stueck | null) { if (this.want === k) return; this.want = k; queueMicrotask(() => this.spiele()) }
  /** In der Pause leiser */
  leise(an: boolean) { if (this.ctx) this.musik.gain.setTargetAtTime(an ? .35 : 1, this.ctx.currentTime, .15) }
  get spielt() { return this.mus?.k ?? null }
  private spiele() {
    const C = this.ctx, k = this.want; if (!C || (this.mus?.k ?? null) === k) return
    if (this.mus) { const { n, g } = this.mus; g.gain.cancelScheduledValues(C.currentTime); g.gain.setTargetAtTime(0, C.currentTime, .22); n.stop(C.currentTime + 1.4); n.onended = () => g.disconnect(); this.mus = null }
    if (!k) return
    const b = this.noten[k]
    if (!b) { if (this.holt === k) return; this.holt = k; const u = stuecke[`./sfx/musik/${k}.mp3`]; if (u) C.decodeAudioData(roh(u)).then(b => { this.noten = { lager: this.noten.lager, [k]: b }; this.holt = ''; this.spiele() }, () => { this.holt = '' }); return } // nur Menümusik und das aktuelle Stück im Speicher
    const n = C.createBufferSource(), g = C.createGain(); n.buffer = b; n.loop = true; n.loopStart = RAND; n.loopEnd = b.duration - RAND; g.gain.value = 0; g.gain.setTargetAtTime(LAUT[k], C.currentTime, .25)
    n.connect(g).connect(this.musik); n.start(0, RAND); this.mus = { k, n, g }
  }

  private s(set: string, o: Opt = {}) {
    const C = this.ctx, names = this.sets[set]; if (!C || !names || C.state !== 'running' || (this.voices > 30 && !o.big)) return
    let i = Math.floor(Math.random() * names.length); if (names.length > 1 && i === this.prev[set]) i = (i + 1) % names.length; if (o.nr !== undefined) i = o.nr % names.length; this.prev[set] = i // nie zweimal dieselbe Aufnahme
    const b = this.buf[names[i]]; if (!b) return
    const n = C.createBufferSource(), g = C.createGain(), t = C.currentTime + (o.at ?? 0); n.buffer = b; n.playbackRate.value = o.rate ?? 1; g.gain.value = o.v ?? .5
    let out: AudioNode = n.connect(g); if (o.pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = Math.max(-.6, Math.min(.6, o.pan)); out = out.connect(p) }
    out.connect(o.big ? this.large : this.small); n.start(t); this.voices++; n.onended = () => { this.voices--; out.disconnect() }
  }
  // Große Ereignisse drücken das Kampfgeräusch kurz weg, dadurch wirken sie wuchtiger
  private duck(to: number, s: number) { const g = this.small.gain, t = this.ctx!.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(to, t); g.setTargetAtTime(1, t + s, .12) }
  private gate(k: string, s: number) { const t = this.ctx!.currentTime; if (t - (this.last[k] ?? -9) < s) return false; this.last[k] = t; return true }
  private bells(notes: number[], gap: number, v: number, at = 0, oct = .5) { notes.forEach((n, i) => this.s('bell', { v: v * (i === notes.length - 1 ? 1.2 : 1), rate: oct * semi(n), at: at + i * gap, big: true })) }

  /** Leiser Plopp: jemand kommt dazu. n = Tonhöhe in Halbtönen */
  private plopp(n: number, v: number, at = 0, pan = 0) { this.s('plopp', { v, rate: semi(n) * (1 + (Math.random() - .5) * .04), at, pan, big: true }) }
  /** Kurzer Ruf der eigenen Leute. Höchstens alle paar Sekunden, sonst nervt es */
  private ruf(set: string, v: number, pause = 5, at = 0) { if (this.gate('ruf', pause)) this.s(set, { v, rate: 1 + (Math.random() - .5) * .08, at, big: true }) }

  /** Herbert nuschelt etwas. pause = so lange muss er vorher still gewesen sein */
  private herbert(was: string, pause: number, at = 0, nr?: number) {
    if (!this.gate('herbert', pause)) return
    this.last.ruf = this.ctx!.currentTime + at + .5; const m = this.musik.gain, t = this.ctx!.currentTime + at, laut = m.value; m.setTargetAtTime(laut * .55, t, .08); m.setTargetAtTime(laut, t + 1.8, .3) // Musik und Rufe machen ihm Platz
    this.s('h-' + was, { v: .85, at, big: true, nr })
  }

  play(k: string, x = 0, n = 0) {
    const C = this.ctx; if (!C || this.muted) return
    const pan = x / 8, r = (w: number) => 1 + (Math.random() - .5) * w
    switch (k) {
      // ── Dauergeräusche: leise und schlicht ──
      case 'volley': if (this.gate(k, .075)) this.s('shot', { v: Math.min(.2, .1 + n * .002), rate: r(.16), pan }); break
      case 'hit': if (this.gate(k, .045)) this.s('hit', { v: .2, rate: r(.25), pan }); break
      case 'slash': if (this.gate(k, .07)) this.s('slash', { v: .22, rate: r(.22), pan }); break
      case 'burst': if (this.gate(k, .08)) this.s('orb', { v: .32, rate: r(.2), pan }); break
      case 'block': if (this.gate(k, .1)) this.s('clang', { v: .2, rate: 1.1 * r(.2), pan }); break
      case 'kill': if (this.gate(k, .05)) { this.s('kill', { v: .34, rate: r(.24), pan }); if (Math.random() < .2 && this.gate('quiek', .25)) this.s('quiek', { v: .26, rate: r(.24), pan }) } break
      case 'lose': if (this.gate(k, .12)) this.s('kill', { v: .3, rate: .85 * r(.1), pan }); break
      case 'bossHit': if (this.gate(k, .085)) this.s('bossHit', { v: .24, rate: r(.2), pan }); break
      case 'barrelHit': case 'cartHit': if (this.gate(k, .05)) this.s('wood', { v: .32, rate: r(.2), pan }); break
      case 'gateHit': if (this.gate(k, .09)) this.plopp(Math.min(12, Math.abs(n)), .1, 0, pan); break // jede Stufe etwas höher
      case 'spawn': { const t = C.currentTime; if (t - this.climbT > .5) this.climb = 0; this.climbT = t; if (this.gate(k, .1)) this.plopp(4 + Math.min(8, this.climb++), .05); break }
      // ── Gewinn: aufwärts, dazu ein Ruf ──
      case 'gateGood': this.plopp(0, .34, 0, pan); break // kleines Tor: ein Plopp
      case 'gateMal': (n >= 40 ? [0, 2, 4, 7, 9] : n >= 10 ? [0, 3, 7] : [0, 5]).forEach((q, i) => this.plopp(q, .3, i * .085, pan)); if (n >= 4 && Math.random() < .4) this.herbert('mehr', 11, .35); else this.ruf('ruf', .3, 6, .3); break // Multiplikator: leise Plopps nach oben, je mehr Leute, desto mehr
      case 'arrive': this.s('land', { v: .4, big: true }); this.bells([0, 7, 12], .05, .2); break
      case 'upgrade': this.duck(.6, .4); this.s('land', { v: .5, big: true }); this.s('ignite', { v: .35, big: true }); this.bells([0, 4, 7, 12, 16, 19], .07, .26, .04); break
      case 'streak': if (this.gate(k, 2.5)) { this.bells([0, 7], .1, .07, 0, .25); this.ruf('ruf', .4, 5, .05) } break // Kill-Serie: tief und leise, kommt oft
      case 'perfect': this.duck(.6, .3); this.s('fly', { v: .5, big: true }); this.bells([0, 7, 12, 19, 24], .045, .28, .02); break
      case 'chaseEnd': case 'holdOut': case 'cartHome': case 'fleeOut': this.bells([0, 7, 12], .07, .25, .04); this.ruf('jubel', .4, 3, .1); break
      case 'trotz': this.ruf('ruf', .45, 4); break
      case 'schild': this.duck(.6, .2); this.s('clang', { v: .5, big: true }); this.s('boing', { v: .4, big: true }); break
      case 'herz': this.duck(.4, .7); this.s('ignite', { v: .5, big: true }); this.bells([0, 4, 7, 12, 16, 19], .08, .3, .05); this.ruf('jubel', .5, 0, .3); break
      case 'ruf': this.ruf('ruf', .7, 0); this.s('land', { v: .35, at: .1, big: true }); break
      case 'buy': this.s('geld', { v: .6, big: true }); this.bells([0, 7, 12], .07, .24, .06); this.herbert('kauf', 4, .3); break
      // ── Holz, Stein, Pulver ──
      case 'barrelBreak': this.duck(.6, .2); this.s('boom', { v: .6, rate: 1.05 * r(.1), pan, big: true }); this.s('fly', { v: .35, at: .25, big: true }); break
      case 'bomb': case 'cartDead': this.duck(.45, .3); this.s('blast', { v: .7, rate: 1.05 * r(.14), pan, big: true }); this.s('ignite', { v: .3, at: .04, rate: r(.2), pan, big: true }); break
      case 'crash': this.duck(.6, .2); this.s('boom', { v: .55, big: true }); this.s('gateBad', { v: .35, big: true }); break
      case 'fenceBreak': this.duck(.6, .2); this.s('boom', { v: .6, big: true }); this.s('wood', { v: .45, rate: .9, at: .05, big: true }); break
      case 'ram': case 'gateRam': this.duck(.5, .3); this.s('slam', { v: .65, big: true }); this.s('boom', { v: .6, rate: k === 'ram' ? 1.1 : .92, big: true }); if (k === 'gateRam') { this.s('crack', { v: .5, at: .05, big: true }); this.ruf('ruf', .6, 1, .1) } break
      case 'log': if (this.gate(k, .25)) this.s('boom', { v: .42, rate: 1.1 * r(.1), pan, big: true }); break
      case 'rock': if (this.gate(k, .2)) this.s('brocken', { v: .24, rate: 1.1 * r(.1), pan, big: true }); break
      case 'saw': if (this.gate(k, .15)) this.s('saw', { v: .3, rate: 1.15 * r(.15), pan, big: true }); break
      case 'burn': if (this.gate(k, .3)) this.s('ignite', { v: .35, rate: 1.1 * r(.1), pan, big: true }); break
      case 'shot': if (this.gate(k, .1)) this.s('brocken', { v: .3, rate: r(.14), pan, big: true }); break
      case 'rise': if (this.gate(k, .2)) this.s('erupt', { v: .2, rate: 1.2 * r(.2), pan }); break
      case 'half50': case 'armor': this.duck(.6, .2); this.s('crack', { v: .55, rate: 1.1, pan, big: true }); if (k === 'half50') this.s('glass', { v: .4, rate: .8, pan }); break
      case 'ally': this.duck(.5, .4); this.s('shatter', { v: .6, pan, big: true }); this.s('troll', { v: .6, rate: 1.05, at: .25, big: true }); this.ruf('jubel', .4, 1, .4); break
      case 'allyHit': if (this.gate(k, .25)) this.s('slam', { v: .32, rate: 1.1 * r(.12), pan, big: true }); break
      case 'gateOpen': this.s('wood', { v: .5, rate: .7, big: true }); this.s('slam', { v: .35, at: .75, big: true }); break
      // ── Gegner: kleine Kerle quieken, große brummeln ──
      case 'wave': this.duck(.6, .3); this.s('horde', { v: .55, rate: r(.08), big: true }); if (Math.random() < .6) this.herbert('feind', 14, .8); break
      case 'chase': this.duck(.5, .5); this.s('horde', { v: .6, rate: .96, big: true }); this.s('hex', { v: .3, at: .25, big: true }); break
      case 'chaseBite': if (this.gate(k, .45)) { this.s('hex', { v: .28, rate: 1.1 * r(.1), big: true }); this.s('quiek', { v: .25, rate: r(.3) }) } break
      // Besondere Gegner
      case 'schlag': this.s('trommel', { v: .55, nr: n % 2, rate: n % 2 ? 1 : .92, pan, big: true }); break // Trommler: genau im Takt, abwechselnd tief und hell
      case 'besIn': if (this.gate(k, 1)) this.s('troll', { v: .3, rate: 1.35 * r(.1), pan, big: true }); break
      case 'kugel': this.s('clang', { v: .3, rate: .7 * r(.08), pan, big: true }); this.s('brocken', { v: .3, rate: r(.1), pan, big: true }); if (!n) this.s('miss', { v: .3, at: .05, pan }); break
      case 'wurf': this.s('wood', { v: .5, rate: .7, pan, big: true }); this.s('boom', { v: .3, rate: 1.1, at: .05, pan, big: true }); break
      case 'wieder': if (n) { this.s('erupt', { v: .35, rate: 1.1 * r(.1), pan, big: true }); this.s('kichern', { v: .3, rate: .75, at: .1, pan, big: true }) } else this.s('kill', { v: .35, rate: .85, pan, big: true }); break
      case 'besTot': this.s('kill', { v: .4, rate: .8, pan, big: true }); this.s('land', { v: .22, pan, big: true }); break
      case 'guardIn': this.duck(.5, .5); this.s('troll', { v: .65, big: true }); this.s('slam', { v: .4, at: .1, big: true }); this.herbert('boss', 6, 1); break
      case 'guardHit': this.duck(.5, .3); this.s('slam', { v: .6, big: true }); this.s('boing', { v: .35, at: .04, big: true }); break
      case 'guardDead': this.duck(.5, .4); this.s('troll', { v: .5, rate: 1.15, big: true }); this.s('boom', { v: .6, big: true }); this.ruf('jubel', .45, 1, .35); break
      case 'holdIn': case 'fleeIn': this.duck(.6, .4); this.s('horde', { v: .55, big: true }); this.s('slam', { v: .35, big: true }); break
      case 'breach': if (this.gate(k, .3)) this.s('gateBad', { v: .35, rate: 1.1 * r(.1), pan }); break
      case 'hex': this.s('hex', { v: .4, pan, big: true }); break
      case 'bigKill': this.s('kill', { v: .5, rate: .8, big: true }); this.s('troll', { v: .4, rate: 1.2, big: true }); this.s('boom', { v: .3, rate: 1.1, big: true }); break
      case 'fallIn': if (this.gate(k, .3)) this.s('quiek', { v: .3, rate: .9 * r(.15), pan, big: true }); break
      // ── Späte Sachen ──
      case 'bier': this.duck(.6, .4); this.s('prost', { v: .6, big: true }); this.s('prost', { v: .4, rate: 1.15, at: .14, big: true }); this.ruf('jubel', .5, 0, .15); this.herbert('mehr', 9, .7); break
      case 'suppe': this.s('land', { v: .4, big: true }); this.bells([0, 4, 7, 12], .08, .24, .04); this.ruf('jubel', .4, 1, .2); break
      case 'horn': case 'balliste': this.s('wood', { v: .45, rate: .8, big: true }); this.bells([0, 7, 12], .06, .22, .05); break
      case 'hornStoss': this.duck(.35, 1.2); this.s('horn', { v: .8, big: true }); break
      case 'bolzen': this.s('wood', { v: .5, rate: .75 * r(.08), pan, big: true }); this.s('shot', { v: .45, rate: .7, at: .02, pan, big: true }); break
      case 'gitter': if (this.gate(k, .12)) this.s('clang', { v: .3, rate: .62 * r(.08), pan, big: true }); break
      case 'axt': if (this.gate(k, .2)) this.s('slash', { v: .5, rate: .7 * r(.1), pan, big: true }); break
      case 'knirsch': if (this.gate(k, .2)) this.s('crack', { v: .22, rate: 1.25 * r(.1), pan, big: true }); break
      case 'bricht': if (this.gate(k, .15)) this.s('brocken', { v: .32, rate: .95 * r(.12), pan, big: true }); break
      case 'bruecke': this.s('wood', { v: .5, rate: .65, big: true }); this.s('clang', { v: .25, rate: .6, at: .15, big: true }); break
      case 'brueckeZu': this.duck(.5, .3); this.s('slam', { v: .5, big: true }); this.s('wood', { v: .55, rate: .6, big: true }); break
      case 'reiterIn': this.duck(.6, .6); this.s('hufe', { v: .75, big: true }); break
      case 'reiter': this.s('slam', { v: .4, rate: 1.1, pan, big: true }); this.s('brocken', { v: .3, pan, big: true }); break
      // ── Boss ──
      case 'bossIn': this.duck(.6, .5); for (let i = 0; i < 4; i++) this.s('slam', { v: .22 + i * .07, rate: 1.15, at: i * .42, big: true }); this.herbert('boss', 3, 1.9); break
      case 'roar': this.duck(.5, .5); this.s('troll', { v: .7, rate: n ? .94 : 1, big: true }); break
      case 'zacken': this.duck(.55, .3); this.s('erupt', { v: .6, big: true }); this.s('brocken', { v: .42, rate: .8, big: true }); this.s('crack', { v: .3, at: .04, rate: .8, big: true }); if (!n) this.s('miss', { v: .4, at: .12, big: true }); break
      case 'slam': case 'lane': case 'half': this.duck(.6, .25); this.s('brocken', { v: .38, rate: .92, big: true }); this.s('slam', { v: .28, big: true }); if (k === 'half') this.s('erupt', { v: .45, at: .03, big: true }); if (!n) this.s('miss', { v: .4, at: .12, big: true }); break
      case 'bossDead': this.duck(.4, .9); this.s('troll', { v: .6, rate: 1.1, big: true }); for (let i = 0; i < 4; i++) this.s('boom', { v: .4, rate: 1 + i * .06, at: .1 + i * .2, big: true }); this.s('crack', { v: .5, at: .7, big: true }); this.ruf('jubel', .65, 0, 1); break
      // ── Oberfläche, Anfang und Ende ──
      case 'warn': if (n === 2) { if (this.gate('fall', .3)) { this.duck(.75, .5); this.s('fall', { v: .4, rate: .9 * r(.05), pan, big: true }) } } else if (n === 1) this.s('hex', { v: .2, rate: 1.15, pan, big: true }); else if (n === 3) { this.s('warn', { v: .3, rate: r(.08), big: true }); this.s('brocken', { v: .3, rate: .55, big: true }) } else this.s('warn', { v: .42, rate: r(.08), big: true }); break // Brocken in der Luft, Hexer, Boss holt aus
      case 'gateBad': this.duck(.6, .2); this.s('gateBad', { v: .6, big: true }); break
      case 'sternWeg': this.s('kichern', { v: .4, big: true }); break // ein Gegner kichert, wenn ein Stern weg ist
      // Neues Gebiet: Grollen, die Wolkendecke reißt auf, die Felder ploppen steigend auf, der Name schlägt ein
      case 'beben': this.s('brocken', { v: .4, rate: .55, big: true }); this.s('brocken', { v: .5, rate: .65, at: .4, big: true }); this.s('fly', { v: .4, rate: .7, at: .35, big: true }); break
      case 'aufriss': this.s('ignite', { v: .6, rate: .85, big: true }); this.s('horn', { v: .5, big: true }); this.bells([0, 4, 7, 12, 16, 19, 24], .09, .22, .1); break
      case 'feld': this.s('plopp', { v: .3, rate: .85 + n * .06, big: true }); break
      case 'topfklopf': this.s('clang', { v: .16, rate: .8 * r(.05), big: true }); break
      case 'ertappt': this.s('kichern', { v: .45, big: true }); break
      case 'stempel': this.s('land', { v: .6, big: true }); this.s('slam', { v: .3, rate: 1.15, big: true }); this.ruf('jubel', .5, 0, .15); break
      case 'ui': this.s('wood', { v: .28, rate: 1.5, big: true }); break
      case 'no': this.s('wood', { v: .3, rate: .8, big: true }); break
      case 'los': this.herbert('los', 0, .1); break
      case 'bereit': this.herbert('kauf', 2.5); break
      case 'hallo': this.herbert('hallo', x, 0, n); break
      case 'win': this.ruf('jubel', .7, 0, .2); this.herbert('sieg', 0, 2.2); this.bells([0, 0, 0, 5, 4, 5, 7, 12], .15, .26, .9); break
      case 'defeat': this.duck(.4, .6); this.s('boing', { v: .5, rate: .9, big: true }); this.bells([7, 5, 4, 0], .17, .2, .15, .5); this.herbert('aus', 0, .9); break
    }
  }
}
