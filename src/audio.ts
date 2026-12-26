// Klänge aus echten Aufnahmen (siehe tools/klangbank.py). Melodien entstehen aus einer aufgenommenen Glocke.
const files = import.meta.glob('./sfx/*.mp3', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>
interface Opt { v?: number; rate?: number; pan?: number; at?: number; big?: boolean }
const semi = (n: number) => 2 ** (n / 12)

export class Sound {
  ctx: AudioContext | null = null; muted = false; mood: 'off' | 'march' | 'boss' = 'off'; power = 0
  private buf: Record<string, AudioBuffer> = {}; private sets: Record<string, string[]> = {}; private prev: Record<string, number> = {}
  private master!: GainNode; private small!: GainNode; private large!: GainNode; private last: Record<string, number> = {}; private voices = 0
  private nextBeat = 0; private beat = 0; private climb = 0; private climbT = 0

  constructor() {
    // Vorab dekodieren, damit beim ersten Tippen nichts ruckelt
    const off = new OfflineAudioContext(1, 1, 44100)
    for (const [path, url] of Object.entries(files)) {
      const name = path.match(/([^/]+)\.mp3/)![1], bin = atob(url.slice(url.indexOf(',') + 1)), a = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i)
      ;(this.sets[name.replace(/\d+$/, '')] ??= []).push(name)
      off.decodeAudioData(a.buffer).then(b => { this.buf[name] = b }, () => { /* dieser Klang bleibt stumm */ })
    }
  }
  get loaded() { return Object.keys(this.buf).length }
  unlock() {
    if (this.ctx) { if (this.ctx.state !== 'running') void this.ctx.resume(); return }
    try {
      const C = this.ctx = new AudioContext({ latencyHint: 'interactive' }), comp = C.createDynamicsCompressor()
      comp.threshold.value = -16; comp.ratio.value = 2.5; comp.attack.value = .008; comp.release.value = .18
      // Luft nach oben: Summe leiser, dahinter ein Begrenzer nur für Spitzen. So bleiben Schläge deutlich lauter als das Gewusel
      const room = C.createGain(), lim = C.createDynamicsCompressor(); room.gain.value = .5; lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08
      this.master = C.createGain(); this.small = C.createGain(); this.large = C.createGain(); this.master.gain.value = this.muted ? 0 : 1
      this.small.connect(comp); this.large.connect(comp)
      // Nachhall der großen Schläge: Echo von den Mauern und vom See
      const e1 = C.createDelay(1), e2 = C.createDelay(1), lp = C.createBiquadFilter(), eg = C.createGain(), fb = C.createGain(); e1.delayTime.value = .13; e2.delayTime.value = .21; lp.type = 'lowpass'; lp.frequency.value = 1500; eg.gain.value = .24; fb.gain.value = .34
      this.large.connect(e1); e1.connect(e2); e2.connect(lp); lp.connect(fb).connect(e1); lp.connect(eg).connect(comp); comp.connect(room).connect(lim).connect(this.master).connect(C.destination)
    } catch { this.ctx = null }
  }
  setMuted(m: boolean) { this.muted = m; if (this.ctx) this.master.gain.value = m ? 0 : 1 }

  private s(set: string, o: Opt = {}) {
    const C = this.ctx, names = this.sets[set]; if (!C || !names || C.state !== 'running' || (this.voices > 30 && !o.big)) return
    let i = Math.floor(Math.random() * names.length); if (names.length > 1 && i === this.prev[set]) i = (i + 1) % names.length; this.prev[set] = i // nie zweimal dieselbe Aufnahme
    const b = this.buf[names[i]]; if (!b) return
    const n = C.createBufferSource(), g = C.createGain(), t = C.currentTime + (o.at ?? 0); n.buffer = b; n.playbackRate.value = o.rate ?? 1; g.gain.value = o.v ?? .5
    let out: AudioNode = n.connect(g); if (o.pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = Math.max(-.6, Math.min(.6, o.pan)); out = out.connect(p) }
    out.connect(o.big ? this.large : this.small); n.start(t); this.voices++; n.onended = () => { this.voices--; out.disconnect() }
  }
  // Große Ereignisse drücken das Kampfgeräusch kurz weg, dadurch wirken sie wuchtiger
  private duck(to: number, s: number) { const g = this.small.gain, t = this.ctx!.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(to, t); g.setTargetAtTime(1, t + s, .12) }
  private gate(k: string, s: number) { const t = this.ctx!.currentTime; if (t - (this.last[k] ?? -9) < s) return false; this.last[k] = t; return true }
  private bells(notes: number[], gap: number, v: number, at = 0, oct = .5) { notes.forEach((n, i) => this.s('bell', { v: v * (i === notes.length - 1 ? 1.2 : 1), rate: oct * semi(n), at: at + i * gap, big: true })) }

  play(k: string, x = 0, n = 0) {
    const C = this.ctx; if (!C || this.muted) return
    const pan = x / 8, r = (w: number) => 1 + (Math.random() - .5) * w
    switch (k) {
      case 'volley': if (this.gate(k, .075)) this.s('shot', { v: Math.min(.26, .13 + n * .0025), rate: r(.16), pan }); break
      case 'hit': if (this.gate(k, .035)) this.s('hit', { v: .3, rate: r(.25), pan }); break
      case 'slash': if (this.gate(k, .06)) this.s('slash', { v: .34, rate: r(.22), pan }); break
      case 'burst': if (this.gate(k, .07)) this.s('orb', { v: .42, rate: r(.2), pan }); break
      case 'block': if (this.gate(k, .09)) this.s('clang', { v: .3, rate: r(.2), pan }); break
      case 'saw': if (this.gate(k, .12)) this.s('saw', { v: .6, rate: r(.15), pan, big: true }); break
      case 'rock': if (this.gate(k, .15)) this.s('slam', { v: .6, rate: 1.3 * r(.1), pan, big: true }); break
      case 'burn': if (this.gate(k, .3)) this.s('ignite', { v: .5, rate: 1.2 * r(.1), pan, big: true }); break
      case 'fenceBreak': this.duck(.25, .3); this.s('boom', { v: .9, rate: .8, big: true }); this.s('wood', { v: .6, rate: .7, at: .05, big: true }); break
      case 'wave': this.duck(.4, .4); this.s('roar', { v: .45, rate: 1.35, big: true }); for (let i = 0; i < 3; i++) this.s('slam', { v: .3 + i * .1, rate: 1.4, at: i * .2, big: true }); break
      case 'rise': if (this.gate(k, .16)) { this.s('crack', { v: .3, rate: .8 * r(.2), pan }); this.s('wood', { v: .25, rate: .6 * r(.2), pan }) } break
      case 'log': if (this.gate(k, .25)) { this.duck(.4, .25); this.s('boom', { v: .6, rate: 1.2 * r(.1), pan, big: true }); this.s('wood', { v: .6, rate: .6, pan, big: true }) } break
      case 'fallIn': if (this.gate(k, .2)) { this.s('yelp', { v: .5, rate: .7 * r(.15), pan, big: true }); this.s('gateBad', { v: .35, rate: .8, pan }) } break
      case 'chase': this.duck(.25, .8); this.s('roar', { v: .8, rate: .65, big: true }); this.s('hex', { v: .5, at: .3, big: true }); break
      case 'chaseBite': if (this.gate(k, .35)) { this.s('hex', { v: .55, rate: .8 * r(.1), big: true }); this.s('yelp', { v: .3, rate: r(.3) }) } break
      case 'chaseEnd': this.bells([0, 7, 12], .08, .24, .1); break
      case 'guardIn': this.duck(.25, .7); this.s('roar', { v: .8, rate: 1.1, big: true }); this.s('slam', { v: .8, rate: 1.1, big: true }); break
      case 'guardHit': this.duck(.15, .5); this.s('slam', { v: 1, rate: .9, big: true }); this.s('gateBad', { v: .6, big: true }); break
      case 'guardDead': this.duck(.15, .8); this.s('roar', { v: .7, rate: .85, big: true }); this.s('boom', { v: .9, big: true }); this.s('blast', { v: .6, at: .18, big: true }); break
      case 'ram': case 'gateRam': this.duck(.15, .5); this.s('slam', { v: 1, rate: k === 'ram' ? 1.05 : .75, big: true }); this.s('boom', { v: .9, rate: k === 'ram' ? 1 : .7, big: true }); this.s('wood', { v: .7, rate: .5, at: .04, big: true }); if (k === 'gateRam') { this.s('crack', { v: .8, rate: .7, at: .05, big: true }); this.s('fly', { v: .6, rate: .8, at: .3, big: true }) } break
      case 'shot': if (this.gate(k, .08)) { this.duck(.4, .2); this.s('slam', { v: .7, rate: 1.15 * r(.1), pan, big: true }); this.s('boom', { v: .45, rate: 1.2 * r(.15), pan, big: true }) } break
      case 'holdIn': case 'fleeIn': this.duck(.3, .6); this.s('roar', { v: .7, rate: k === 'holdIn' ? 1.25 : .9, big: true }); this.s('slam', { v: .7, big: true }); break
      case 'half50': this.s('crack', { v: .8, rate: 1.2, pan, big: true }); this.s('glass', { v: .5, rate: .7, pan }); break
      case 'holdOut': case 'cartHome': case 'fleeOut': this.bells([0, 7, 12], .07, .25, .04); break
      case 'breach': if (this.gate(k, .2)) this.s('gateBad', { v: .5, rate: 1.1 * r(.1), pan }); break
      case 'ally': this.duck(.15, .8); this.s('shatter', { v: 1, rate: .6, pan, big: true }); this.s('crack', { v: .9, rate: .75, big: true }); this.s('roar', { v: .9, rate: .9, at: .25, big: true }); break
      case 'allyHit': if (this.gate(k, .2)) this.s('slam', { v: .5, rate: 1.1 * r(.12), pan, big: true }); break
      case 'cartHit': if (this.gate(k, .12)) this.s('wood', { v: .4, rate: .8 * r(.1), pan }); break
      case 'cartDead': this.duck(.12, .6); this.s('blast', { v: 1, rate: .85, big: true }); this.s('ignite', { v: .6, at: .04, big: true }); break
      case 'schild': this.duck(.4, .3); this.s('clang', { v: .8, rate: .8, big: true }); this.s('glass', { v: .5, rate: .8, big: true }); break
      case 'herz': this.duck(.1, 1); this.s('ignite', { v: 1, rate: .8, big: true }); this.s('roar', { v: .5, rate: 1.4, at: .1, big: true }); this.bells([0, 4, 7, 12, 16, 19], .08, .3, .1); break
      case 'ruf': this.s('roar', { v: .5, rate: 1.5, big: true }); this.s('land', { v: .5, at: .1, big: true }); break
      case 'gateOpen': this.s('wood', { v: .7, rate: .45, big: true }); this.s('slam', { v: .5, rate: .7, at: .75, big: true }); break
      case 'hex': this.s('hex', { v: .7, pan, big: true }); break
      case 'ui': this.s('wood', { v: .4, rate: 1.5, big: true }); break
      case 'no': this.s('wood', { v: .4, rate: .7, big: true }); break
      case 'buy': this.s('land', { v: .6, big: true }); this.bells([0, 7, 12], .07, .25, .04); break
      case 'kill': if (this.gate(k, .04)) { this.s('kill', { v: .5, rate: r(.24), pan }); if (Math.random() < .14 && this.gate('yelp', .22)) this.s('yelp', { v: .2, rate: r(.3), pan }) } break
      case 'bigKill': this.s('kill', { v: .8, rate: .6, big: true }); this.s('yelp', { v: .5, rate: .5, big: true }); this.s('boom', { v: .5, rate: 1.1, big: true }); break
      case 'lose': if (this.gate(k, .1)) this.s('kill', { v: .5, rate: .7 * r(.1), pan }); break
      case 'gateHit': if (this.gate(k, .045)) this.s('glass', { v: .26, rate: .62 * semi(Math.min(24, Math.abs(n))), pan }); break // jede Stufe einen Halbton höher
      case 'gateGood': this.duck(.35, .25); this.s('shatter', { v: .75, rate: r(.08), pan, big: true }); this.bells([0, 4, 7, 12], .055, .22, .05); break
      case 'gateBad': this.duck(.3, .25); this.s('gateBad', { v: .85, big: true }); this.s('shatter', { v: .45, rate: .7, big: true }); break
      case 'spawn': { const t = C.currentTime; if (t - this.climbT > .5) this.climb = 0; this.climbT = t; if (this.gate(k, .035)) this.s('glass', { v: .13, rate: .8 * semi([0, 2, 4, 7, 9][this.climb % 5] + 12 * Math.min(1, Math.floor(this.climb / 5))) }); this.climb++; break }
      case 'barrelHit': if (this.gate(k, .045)) this.s('wood', { v: .4, rate: r(.2), pan }); break
      case 'barrelBreak': this.duck(.25, .3); this.s('boom', { v: 1, rate: r(.1), pan, big: true }); this.s('fly', { v: .5, at: .32, big: true }); break
      case 'bomb': this.duck(.12, .5); this.s('blast', { v: 1, rate: r(.14), pan, big: true }); this.s('ignite', { v: .5, at: .04, rate: r(.2), pan, big: true }); break
      case 'armor': this.duck(.25, .4); this.s('crack', { v: 1, big: true }); this.s('roar', { v: .4, rate: 1.15, at: .15, big: true }); break
      case 'perfect': this.duck(.2, .5); this.s('ignite', { v: .9, rate: 1.15, big: true }); this.s('fly', { v: .7, rate: .8, big: true }); this.bells([0, 7, 12, 19, 24], .045, .3, .04); break
      case 'crash': this.duck(.3, .3); this.s('boom', { v: .9, rate: .85, big: true }); this.s('gateBad', { v: .4, big: true }); break
      case 'arrive': this.s('land', { v: .55, big: true }); this.bells([0, 7, 12], .05, .22); break
      case 'upgrade': this.duck(.25, .5); this.s('land', { v: .8, rate: .85, big: true }); this.s('ignite', { v: .8, big: true }); this.bells([0, 4, 7, 12, 16, 19], .07, .28, .04); break
      case 'streak': this.bells([7, 12, 16], .06, .2); break
      case 'warn': this.s('warn', { v: .7, big: true }); break
      case 'slam': case 'lane': case 'half': this.duck(.15, .4); this.s('slam', { v: 1, rate: k === 'half' ? .88 : 1, big: true }); if (k === 'half') this.s('erupt', { v: .9, at: .03, big: true }); if (!n) this.s('miss', { v: .4, at: .12, big: true }); break
      case 'bossIn': this.duck(.3, .6); for (let i = 0; i < 4; i++) this.s('slam', { v: .35 + i * .1, rate: 1.25, at: i * .42, big: true }); break
      case 'roar': this.duck(.25, .9); this.s('roar', { v: .85, rate: n ? .85 : 1, big: true }); break
      case 'bossHit': if (this.gate(k, .085)) this.s('bossHit', { v: .3, rate: r(.2), pan }); break
      case 'bossDead': this.duck(.1, 1.4); this.s('roar', { v: .9, rate: .75, big: true }); for (let i = 0; i < 5; i++) this.s('boom', { v: .6, rate: r(.4), at: .15 + i * .24, big: true }); this.s('slam', { v: 1, rate: .8, at: 1, big: true }); this.s('blast', { v: 1, rate: .8, at: .02, big: true }); this.s('crack', { v: .8, rate: .85, at: .9, big: true }); break
      case 'win': this.bells([0, 0, 0, 5, 4, 5, 7, 12], .15, .3, 1.2); break
      case 'defeat': this.duck(.1, 1); this.s('slam', { v: .7, rate: .8, big: true }); this.bells([7, 3, 0, -5], .2, .24, .1, .25); break
    }
  }
  // Marschtrommeln, im Bosskampf schneller und dichter
  tick() {
    const C = this.ctx; if (!C || this.muted || this.mood === 'off' || C.state !== 'running') { this.nextBeat = 0; return }
    const boss = this.mood === 'boss', step = boss ? .165 : .205; if (this.nextBeat < C.currentTime) this.nextBeat = C.currentTime + .05
    while (this.nextBeat < C.currentTime + .15) {
      const at = this.nextBeat - C.currentTime, i = this.beat++ % 16, p = this.power, D = boss ? 'X.xxX.x.X.xxX.xx' : p > .6 ? 'X.xxX.x.X..xX.xx' : p > .2 ? 'X..xX...X..xX.x.' : 'X.......X..x....' // Trommeln wachsen mit der Armee
      if (D[i] === 'X') this.drum(0, boss ? .46 : .32 + p * .2, at); else if (D[i] === 'x') this.drum(1, boss ? .3 : .3, at)
      if (i % 2 === 0 && (boss || p > .1)) this.drum(2, i % 4 === 2 ? .14 : .07, at)
      const m = boss ? [0, , , , 3, , , , -2, , , , 1, , , ,] : [0, , , , , , 7, , 3, , , , 5, , , ,]
      if (m[i] !== undefined) this.s('bell', { v: boss ? .16 : .11, rate: .125 * semi(m[i]!), at })
      this.nextBeat += step
    }
  }
  private drum(i: number, v: number, at: number) {
    const C = this.ctx!, b = this.buf['drum' + i]; if (!b) return
    const n = C.createBufferSource(), g = C.createGain(); n.buffer = b; n.playbackRate.value = .97 + Math.random() * .06; g.gain.value = v; n.connect(g).connect(this.small); n.start(C.currentTime + at)
  }
}
