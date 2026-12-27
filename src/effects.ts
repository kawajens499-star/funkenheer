// Alle Effekte: Feuerbälle (vorberechnete Bildfolgen), Rauch, Funken, Glut, Druckwellen, Lichtflecken, Risse, Trümmer, Scherben.
import { frames, type Sprites } from './sprites.ts'
const rand = (a: number, b: number) => a + Math.random() * (b - a), TAU = Math.PI * 2
interface P {
  k: string; x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; dr: number; t: number; life: number
  s: number; e: number; asp: number; rot: number; vr: number; c: number; c2: number; a: number; add: number; flat: boolean; str: number; bounce: boolean; home: number; hot: number; v: number; bias: number; pow: number
}
const D: P = { k: 'glow', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, dr: 0, t: 0, life: 1, s: 1, e: 1, asp: 1, rot: 0, vr: 0, c: 0xffffff, c2: -1, a: 1, add: 0, flat: false, str: 0, bounce: false, home: 0, hot: 1, v: -1, bias: 1.2, pow: 1 }
const MAX = 900
export class Effects {
  licht = { r: 1, g: 1, b: 1 } // Licht des Levels: Zauber nehmen es an
  private list: P[] = []; private pool: P[] = []; private time = 0; leafy = 1; luft: 'laub' | 'schnee' | 'glut' | 'irrlicht' = 'laub'; amount = 1 // amount = Partikelmenge je nach Grafikstufe
  private leaves = Array.from({ length: 34 }, () => ({ x: rand(-11, 11), y: rand(0, 9), z: rand(-42, 8), s: rand(.16, .3), p: Math.random() * 9, c: [0xf0962b, 0xd9531f, 0xf2c53a][Math.floor(Math.random() * 3)] }))
  clear() { this.pool.push(...this.list); this.list.length = 0 }
  add(o: Partial<P>) { if (this.list.length >= MAX) return; const p = this.pool.pop() ?? {} as P; Object.assign(p, D, o); if (p.c2 < 0) p.c2 = p.c; this.list.push(p) }
  private many(n: number) { return Math.max(1, Math.round(n * this.amount)) }

  // ── Bausteine ──
  /** Hellster Blitz gerade, färbt die Figuren ringsum */
  blitz = { x: 0, z: 0, r: 1, c: 0, k: 0, ab: 1 }
  light(x: number, z: number, s: number, c: number, life: number, hot = 1) { const k = Math.min(1, s / 13) * hot; if (k > this.blitz.k) this.blitz = { x, z, r: s * .6, c, k, ab: k / life }; this.add({ k: 'glow', x, y: .03, z, s, e: 1.25, c, life, a: .6, add: 1, flat: true, hot }) }
  flash(x: number, y: number, z: number, s: number, c: number, life = .11, hot = 1.15) { this.add({ k: 'star', x, y, z, s, e: 1.35, rot: Math.random() * TAU, c, life, add: 1, hot, bias: 2.4, v: Math.floor(Math.random() * 2) }); this.add({ k: 'glow', x, y, z, s: s * 1.5, e: 1.1, c, life: life * 1.6, add: 1, a: .4, bias: 2.4 }) }
  wave(x: number, z: number, r: number, c: number, life = .42, a = 1) { this.add({ k: 'ring', x, y: .04, z, s: r * .5, e: 4, c, life, a, add: 1, flat: true, hot: 1.05, pow: .8 }) }
  sparks(x: number, y: number, z: number, n: number, power: number, c = 0xffc65a, size = 1) {
    for (let i = this.many(n); i--;) { const a = Math.random() * TAU, p = power * rand(.35, 1.15); this.add({ k: 'spark', x, y, z, vx: Math.cos(a) * p, vy: rand(.3, 1.2) * power, vz: Math.sin(a) * p * .8, g: 20, dr: 1.2, life: rand(.3, .85), s: .16 * size, e: .5, str: .055, c, c2: 0xff4a12, add: 1, hot: 1.25, bounce: true, bias: 1.6 }) }
  }
  embers(x: number, y: number, z: number, n: number, spread: number, c = 0xffa23a) { for (let i = this.many(n); i--;) this.add({ k: 'glow', x: x + rand(-spread, spread), y: y + rand(0, .6), z: z + rand(-spread, spread) * .7, vx: rand(-.8, .8), vy: rand(1.2, 4), vz: rand(-.6, .6), dr: .6, t: -rand(0, .25), life: rand(.8, 1.9), s: rand(.1, .24), e: .2, c, c2: 0xff3a10, add: 1, hot: 1.3, home: -1 }) }
  smoke(x: number, y: number, z: number, n: number, size: number, c = 0x8b7a78, spread = 1, up = 1.6, a = .62) { for (let i = this.many(n); i--;) { const q = Math.random() * TAU, p = rand(.4, 2.4) * spread; this.add({ k: 'smoke', x: x + Math.cos(q) * .3 * spread, y, z: z + Math.sin(q) * .3 * spread, vx: Math.cos(q) * p, vy: rand(.5, 1) * up, vz: Math.sin(q) * p, dr: 2.6, t: -rand(0, .1), life: rand(.7, 1.35), s: size * rand(.32, .6), e: 1.7, rot: Math.random() * TAU, vr: rand(-.7, .7), c, a, bias: 1.1 }) } }
  dust(x: number, z: number, n: number, power: number, size = 1, c = 0xd9c3a4) { for (let i = this.many(n); i--;) { const a = i / n * TAU + rand(-.2, .2); this.add({ k: 'smoke', x: x + Math.cos(a) * .5, y: .3, z: z + Math.sin(a) * .4, vx: Math.cos(a) * power * rand(.7, 1.1), vy: rand(.3, 1.3), vz: Math.sin(a) * power * .75, dr: 3.4, life: rand(.5, 1), s: size * rand(.26, .46), e: 1.9, rot: Math.random() * TAU, vr: rand(-1, 1), c, a: .6 }) } }
  /** kinds: 0/1 Holz, 2 Eisen, 3 Stein, 4 Rinde, 5 Moos */
  chips(x: number, y: number, z: number, n: number, kinds: number[], power: number, size = 1) { for (let i = this.many(n); i--;) { const a = Math.random() * TAU, p = rand(.35, 1.1) * power; this.add({ k: 'chip' + kinds[i % kinds.length], x: x + Math.cos(a) * .4, y: y + rand(-.3, .4), z, vx: Math.cos(a) * p, vy: rand(.55, 1.45) * power, vz: Math.sin(a) * p, g: 26, dr: .3, life: rand(1.1, 2.3), s: size * rand(.35, .85), e: 1, rot: Math.random() * TAU, vr: rand(-15, 15), bounce: true, bias: 1.3, pow: 0 }) } }
  decal(k: string, x: number, z: number, s: number, c: number, a: number, life = 14) { this.add({ k, x, y: .015, z, s, rot: Math.random() * TAU, c, a, life, flat: true, pow: 0, v: Math.floor(Math.random() * 2) }) }
  beam(x: number, z: number, w: number, h: number, c: number, life = .4, delay = 0) { this.add({ k: 'beam', x, y: h * .5, z, s: h, asp: w / h, e: 1.25, c, life, t: -delay, add: 1, a: .55, hot: 1, bias: 1.5 }) }
  motes(x: number, y: number, z: number, n: number, spread: number, c: number) { for (let i = this.many(n); i--;) this.add({ k: 'glow', x: x + rand(-spread, spread), y: y + rand(-.7, .7), z, vx: rand(-4, 4), vy: rand(2, 7), vz: rand(-5, 1), dr: 1.6, t: -rand(0, .08), life: rand(.55, .95), s: rand(.22, .42), e: .4, c, add: 1, hot: 1.2, home: rand(16, 26) }) }
  fire(x: number, y: number, z: number, s: number, life = .6, delay = 0, bias = 1.6) { this.add({ k: 'fire', x, y, z, s, e: 1.15, vy: .8 * s, rot: rand(-.5, .5) + (Math.random() < .5 ? Math.PI : 0), vr: rand(-.4, .4), life, t: -delay, hot: 1.12, add: .06, bias, pow: 0 }) }

  // ── Zusammengesetzte Effekte ──
  explosion(x: number, y: number, z: number, s: number) {
    this.light(x, z, 9 * s, 0xff8a2a, .4, 1.1); this.flash(x, y + .3, z, 4.2 * s, 0xffb85a, .09, 1.3); this.wave(x, z, 2.7 * s, 0xffb060, .38, .65)
    this.fire(x, y + .35 * s, z, .92 * s, .72); for (let i = 0; i < 3; i++) { const a = i * 2.1 + Math.random(); this.fire(x + Math.cos(a) * .95 * s, y + rand(.1, .6) * s, z + Math.sin(a) * .7 * s, rand(.4, .6) * s, rand(.45, .62), .05 + i * .045) }
    this.smoke(x, y + .6 * s, z, 6, 1.3 * s, 0x5b4c50, 1.5 * s, 2.6 * s, .7); this.sparks(x, y + .3, z, 24 * s, 9.5 * Math.sqrt(s), 0xffd67a, 1.15); this.embers(x, y, z, 12 * s, 1.3 * s); this.dust(x, z, 9, 7 * s, s); this.decal('scorch', x, z, 3.4 * s, 0xffffff, .85)
  }
  puffKill(x: number, z: number) { this.add({ k: 'star', x, y: .8, z, s: 1.5, e: 1.3, rot: Math.random() * TAU, c: 0xfff0c8, life: .1, add: 1, hot: 1.3, bias: 2, v: 0 }); this.smoke(x, .5, z, 1, .85, 0xd8c4b4, .7, 1.2, .55); this.chips(x, .8, z, 1, [3], 4, .4) }
  hit(x: number, y: number, z: number, w: number) {
    const c = [0xfff4d8, 0xffa63a, 0x9db8ff, 0xffdc5a][w]; this.add({ k: 'star', x, y, z, s: w ? 1.35 : 1, e: 1.3, rot: Math.random() * TAU, c, life: .09, add: 1, hot: 1.6, bias: 2.2, v: 1 })
    if (w && Math.random() < .5) this.fire(x, y, z, .24, .3, 0, 2); if (Math.random() < .55) this.sparks(x, y, z, 2, 5, c, .8)
  }
  shards(x: number, z: number, w: number, c: number, n = 34) { for (let i = this.many(n); i--;) this.add({ k: 'shard', x: x + rand(-w / 2, w / 2), y: rand(.3, 2), z, vx: rand(-3.5, 3.5), vy: rand(1, 8), vz: rand(-10, 1), g: 15, life: rand(.5, 1.15), s: rand(.18, .55), e: .8, rot: Math.random() * TAU, vr: rand(-12, 12), c: i % 3 ? c : 0xffffff, a: .95, add: .55, hot: 1.3, bounce: true, v: i % 3, pow: 2 }) }
  gate(x: number, z: number, w: number, c: number) { this.shards(x, z, w, c); this.beam(x, z, w * 1.35, 5.5, c, .42); this.light(x, z, w * 2.1, c, .45); this.wave(x, z, w * .62, c, .4); this.flash(x, 1.2, z, w + 1.4, c, .16); this.motes(x, 1.1, z, w > 3 ? 26 : 11, w / 2, c); this.sparks(x, 1, z, 9, 7, 0xffffff) }
  slash(x: number, z: number, c: number, s = 1) { const l = Math.random() < .5 ? -1 : 1; this.add({ k: 'slash', x, y: .75, z, s: 1.5 * s, asp: 1.7, e: 1.35, rot: rand(-.5, .5), vz: -3, vx: l, c, life: .16, add: .8, a: .95, bias: 1.9 }) }
  /** Einschlag einer Magierkugel. w = Waffe: 1 und 3 brennen gold, sonst blau */
  burst(x: number, z: number, w: number, s = 1) {
    const gold = w === 1 || w === 3, k = gold ? 'knallg' : 'knallb', c = gold ? 0xe8924a : w === 2 ? 0x9a86d8 : 0x5fb2d6, li = this.licht, m = (q: number) => Math.round(255 * (.5 + .5 * q)), t = m(li.r) << 16 | m(li.g) << 8 | m(li.b)
    this.add({ k, x, y: .75, z, s: .95 * s, e: 1.3, rot: Math.random() * TAU, c: w === 2 ? 0xd8c8f4 : t, life: .46, add: .22, a: .86, pow: 0, bias: 2, hot: 1 }); this.add({ k, x, y: .05, z, s: 1.2 * s, e: 1.35, rot: Math.random() * TAU, c: t, life: .55, add: .35, a: .5, flat: true, pow: 0 })
    this.light(x, z, 5.5 * s, c, .34, .55); this.sparks(x, .8, z, 4, 6, c, .7); if (Math.random() < .5) this.embers(x, .5, z, 2, .7, c); if (Math.random() < .3) this.decal('scorch', x, z, 1.9, 0xffffff, .5, 3)
  }
  block(x: number, z: number) { this.sparks(x, 1, z + .4, 2, 5, 0xffe9b0, .6) }
  hexFire(x: number, z: number) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, r = i ? 1.1 : 0; this.beam(x + Math.cos(a) * r, z + Math.sin(a) * r, .9, 4, 0xb03cff, .4, i * .02) } this.light(x, z, 9, 0xa030ff, .5); this.wave(x, z, 2.6, 0xc46bff, .45); this.sparks(x, .8, z, 18, 9, 0xd58bff); this.decal('scorch', x, z, 3.6, 0xffffff, .8, 4) }
  spawn(x: number, z: number) { this.beam(x, z, .55, 2.5, 0x6fe8ff, .34); this.add({ k: 'ring', x, y: .04, z, s: .35, e: 3.4, c: 0x8ff3ff, life: .32, add: 1, flat: true, a: .8 }) }
  upgrade(x: number, z: number, c = 0xffb43a) {
    this.add({ k: 'rune', x, y: .05, z, s: 5.4, e: 1.35, vr: 2.2, c, life: 1.15, add: 1, flat: true, hot: 1.2, pow: 1.2 }); this.light(x, z, 12, c, .8, .7); this.beam(x, z, 4.5, 9, c, .55); for (let i = 0; i < 3; i++) this.add({ k: 'ring', x, y: .05, z, s: 1.6, e: 5.4, c, life: .55, t: -i * .13, a: .7, add: 1, flat: true, hot: 1 })
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; this.beam(x + Math.cos(a) * 2.5, z + Math.sin(a) * 2.2, .42, rand(2.6, 4.8), c, rand(.4, .7), i * .018) }
    this.sparks(x, .4, z, 34, 10, 0xffe08a, 1.2); this.embers(x, .2, z, 28, 2.6, 0xffc84a); this.flash(x, 1.2, z, 5, c, .1, .8)
  }
  slam(x: number, z: number, s = 1) {
    this.decal('crack', x, z, 6 * s, 0xffffff, .62, 9); this.add({ k: 'crackGlow', x, y: .025, z, s: 6.6 * s, rot: this.list[this.list.length - 1]?.rot ?? 0, c: 0xff7a22, c2: 0xc01a08, life: 1.5, add: 1, flat: true, hot: 1.9, pow: 1.4 })
    this.light(x, z, 10 * s, 0xff7a2e, .5); this.wave(x, z, 4.4 * s, 0xffb870, .45, .6); this.wave(x, z, 2.4 * s, 0xffe0b0, .3, .6); this.flash(x, .8, z, 6 * s, 0xffc890, .13, 1.8); this.dust(x, z, 20, 12 * s, 1.5 * s); this.smoke(x, .5, z, 6, 1.7 * s, 0xb7a088, 1.4, 3.2, .7); this.chips(x, .3, z, 24, [3, 3, 4], 10 * s, (1.25) * .62); this.sparks(x, .4, z, 20, 10, 0xffb45a); this.embers(x, .2, z, 12, 2 * s)
  }
  eruption(x: number, z: number, delay: number) { // Wurzeln schlagen durch den Boden
    this.add({ k: 'crackGlow', x, y: .025, z, s: 3.6, rot: Math.random() * TAU, c: 0xff7a22, c2: 0xc01a08, t: -delay, life: 1.1, add: 1, flat: true, hot: 1.7 }); this.add({ k: 'crack', x, y: .015, z, s: 3.2, rot: Math.random() * TAU, t: -delay, life: 6, a: .55, flat: true, pow: 0 })
    for (let i = this.many(5); i--;) this.add({ k: 'smoke', x: x + rand(-.8, .8), y: .3, z: z + rand(-.6, .6), vx: rand(-2.5, 2.5), vy: rand(2, 6), vz: rand(-2, 2), dr: 2.6, t: -delay, life: rand(.6, 1.1), s: rand(.4, .75), e: 1.6, rot: Math.random() * TAU, vr: rand(-1, 1), c: 0xb7a088, a: .7 })
    for (let i = this.many(8); i--;) this.add({ k: 'chip' + [3, 4, 4][i % 3], x: x + rand(-.6, .6), y: .2, z, vx: rand(-5, 5), vy: rand(6, 13), vz: rand(-4, 4), g: 26, t: -delay, life: rand(1, 1.8), s: rand(.6, 1.3), rot: Math.random() * TAU, vr: rand(-14, 14), bounce: true, bias: 1.3, pow: 0 }); this.light(x, z, 5, 0xff7a2e, .5)
  }
  fury(x: number, z: number, dt: number, rx: number, rz: number) { for (let n = dt * 60 * this.amount; n > 0; n--) if (Math.random() < n) { const a = Math.random() * TAU; this.add({ k: Math.random() < .3 ? 'fire' : 'glow', x: x + Math.cos(a) * rx * rand(.7, 1.1), y: .2, z: z + Math.sin(a) * rz * rand(.7, 1.1), vy: rand(2, 5), dr: .8, life: rand(.4, .8), s: rand(.16, .34), e: .5, c: 0xffd04a, c2: 0xff5a12, add: 1, hot: 1.05, a: .7 }) } }

  update(dt: number, behind: number, S: Sprites, G: Sprites, ax: number, az: number) {
    this.time += dt; const L = this.list; let k = 0
    for (let i = 0; i < L.length; i++) {
      const p = L[i]; p.t += dt; if (p.t > p.life || p.z > behind) { this.pool.push(p); continue } L[k++] = p; if (p.t < 0) continue
      const dr = p.dr ? Math.exp(-p.dr * dt) : 1; p.vx *= dr; p.vy *= dr; p.vz *= dr; p.vy -= p.g * dt
      if (p.home > 0 && p.t > .16) { const f = p.home * dt * (1 + p.t * 5), dx = ax - p.x, dy = .9 - p.y, dz = az - p.z, d = Math.hypot(dx, dy, dz) + .01; p.vx += dx / d * f * 3; p.vy += dy / d * f * 3; p.vz += dz / d * f * 3; if (d < .8) { p.t = p.life; continue } } else if (p.home < 0) p.vx += Math.sin(this.time * 7 + p.life * 40) * dt * 7
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt
      if (p.bounce && p.y < .1 && p.vy < 0) { p.y = .1; p.vy *= -.38; p.vx *= .6; p.vz *= .6; p.vr *= .5; if (Math.abs(p.vy) < .9) p.vy = 0 }
      const q = p.t / p.life, F = frames[p.k]; if (!F) continue; const f = F[p.k === 'fire' || p.k === 'smoke' || p.k.startsWith('knall') ? Math.min(F.length - 1, Math.floor(q * F.length)) : p.v >= 0 ? p.v % F.length : 0]
      const ease = 1 - (1 - q) * (1 - q), s = p.s * (1 + (p.e - 1) * ease), al = p.a * (p.pow ? Math.pow(1 - q, p.pow) : Math.min(1, (1 - q) * 5)), h = p.hot, m = (a: number, b: number) => (a + (b - a) * q) / 255 * h
      const r = m(p.c >> 16 & 255, p.c2 >> 16 & 255), g = m(p.c >> 8 & 255, p.c2 >> 8 & 255), b = m(p.c & 255, p.c2 & 255)
      if (p.str) { const vu = (p.vy - p.vz) * .7071, v = Math.hypot(p.vx, vu); S.put(f, p.x, p.y, p.z, s, s + v * p.str, Math.atan2(-p.vx, vu), r, g, b, al, p.add, 0, 0, p.bias) }
      else (p.flat ? G : S).put(f, p.x, p.y, p.z, s * p.asp, s, p.rot, r, g, b, al, p.add, 0, 0, p.bias)
    }
    L.length = k
    this.blitz.k = Math.max(0, this.blitz.k - this.blitz.ab * dt); const zc = behind - 9, art = this.luft // Laub, Schnee, Glut oder Irrlichter treiben mit und wiederholen sich
    for (let li = Math.min(34, Math.round(22 * this.leafy)); li--;) { const l = this.leaves[li]; if (art !== 'laub') {
        const auf = art !== 'schnee', w = Math.sin(this.time * (auf ? .9 : 1.5) + l.p * 3); l.y += dt * (auf ? .35 + l.s * 1.6 : -1.1 - l.s * 3); l.x += dt * w * (auf ? .7 : 1); if (l.y > 9) l.y = 0; else if (l.y < 0) { l.y = 9; l.x = rand(-11, 11) } const z = zc - 42 + ((((l.z - zc) % 50) + 50) % 50)
        if (art === 'schnee') S.hex(frames.soft[0], l.x, l.y, z, l.s * .55, l.s * .55, 0, 0xf2f8ff, 1, .85); else { const p = .55 + .45 * Math.sin(this.time * 2.1 + l.p * 5), irr = art === 'irrlicht'; S.hex(frames.glow[0], l.x, irr ? l.y * .35 + .3 : l.y, z, irr ? .9 : l.s, irr ? .9 : l.s * 1.3, 0, irr ? 0x5dffa0 : 0xff8a34, 1.1, p * (irr ? .6 : .9), 1) } continue }
      l.y -= dt * (.6 + l.s * 2); l.x += dt * (1.1 + Math.sin(this.time * 1.3 + l.p) * 1.4); if (l.y < 0) { l.y = 9; l.x = rand(-12, 9) } if (l.x > 12) l.x -= 24; const z = zc - 42 + ((((l.z - zc) % 50) + 50) % 50); S.hex(frames.leaf[0], l.x, l.y, z, l.s * Math.cos(this.time * 2.3 + l.p), l.s, this.time * 1.1 + l.p, l.c) }
  }
}
