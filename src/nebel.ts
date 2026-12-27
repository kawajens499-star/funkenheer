// Karte: unentdeckte Gebiete liegen im Dunkeln unter Wolken. Nach dem Endgegner reißt die Decke auf und das neue Land wird hell
import w0 from './gfx/wolke-0.webp'
import w1 from './gfx/wolke-1.webp'
import w2 from './gfx/wolke-2.webp'

const TAG: HTMLImageElement[] = [w0, w1, w2].map(s => { const i = new Image(); i.src = s; return i }), NACHT: HTMLCanvasElement[] = []
/** Nachtfassung: dieselbe Wolke, dunkelblau eingefärbt */
function nacht(k: number) {
  if (NACHT[k]) return NACHT[k]; const i = TAG[k]; if (!i.complete || !i.naturalWidth) return null
  const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = i.naturalWidth; c.height = i.naturalHeight; x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-atop'
  x.globalCompositeOperation = 'multiply'; const g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, '#6f86c4'); g.addColorStop(1, '#33407a'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(i, 0, 0)
  return NACHT[k] = c
}
const zufall = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }
const sanft = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
interface Wolke { x: number; y: number; k: number; s: number; p: number; weg: number }
export interface Lage { /** Oberkante je Gebiet in Prozent der Kartenhöhe, [0] = 100 */ kante: number[]; /** so viele Gebiete sind offen */ offen: number; /** Farbe der Lichter, die nachts in jedem Gebiet schweben */ glut: string[] }
/** t läuft in Sekunden, von = Endgegner-Feld (Bruchteile von Breite und Höhe der Karte) */
export interface Auf { t: number; von: [number, number] }
export const AUFRISS = .95, WELLE = 2.3 // erst staut sich das Licht, dann läuft es über das Land

export class Nebel {
  private c: HTMLCanvasElement; private x: CanvasRenderingContext2D; private W: Wolke[] = []; private lichter: { x: number; y: number; p: number; s: number; c: string }[] = []; private funken: { x: number; y: number; vx: number; vy: number; t: number; d: number }[] = []; private zeit = 0; private stand = ''
  private roll: HTMLElement; private welt: HTMLElement; private lage: Lage
  constructor(roll: HTMLElement, welt: HTMLElement, lage: Lage) {
    this.roll = roll; this.welt = welt; this.lage = lage
    const d = document.createElement('div'); d.className = 'decke'; this.c = document.createElement('canvas'); d.append(this.c); roll.prepend(d); this.x = this.c.getContext('2d')!
    const unten = lage.kante[lage.offen]; let n = 0
    // Reihen versetzter Wolken über alles Unentdeckte. Die Reihe an der Grenze ist dicht, dahinter bleiben Lücken für die Umrisse. Einheit: Kartenbreite
    if (unten > 0) { const H = this.hoch(), yU = unten / 100 * H; for (let r = 0, y = yU - .13; y > -.2; y -= r ? .27 : .2, r++) for (let i = 0; i < 4; i++) { n++; if (r > 0 && zufall(n * 3.3) < .74) continue; this.W.push({ x: (i + .5 + (r % 2 ? .5 : 0) - .25 + (zufall(n) - .5) * .5) / 3.6, y: y + (zufall(n + 50) - .5) * .12, k: Math.floor(zufall(n + 9) * 3), s: (r ? .34 : .4) + zufall(n + 77) * .2, p: zufall(n + 5) * 6.3, weg: -1 }) }
      for (let j = lage.offen; j < lage.kante.length - 1; j++) for (let i = 0; i < 26; i++) { const q = zufall(j * 91 + i * 7.7); this.lichter.push({ x: zufall(j * 13 + i * 3.1), y: (lage.kante[j + 1] + (lage.kante[j] - lage.kante[j + 1]) * q) / 100 * H, p: zufall(i + j * 5) * 6.3, s: .5 + zufall(i * 2.3 + j) * .8, c: lage.glut[j] }) } }
  }
  private hoch() { return this.welt.clientHeight / Math.max(1, this.welt.clientWidth) }
  /** Wie weit das Licht gerade reicht, in Kartenbreiten */
  weite(a: Auf) { const q = Math.max(0, Math.min(1, (a.t - AUFRISS) / WELLE)); return a.t < AUFRISS ? .1 * sanft(a.t / AUFRISS) : .1 + 2.3 * (1 - (1 - q) ** 1.7) }
  zeichne(dt: number, a: Auf | null) {
    const { c, x, roll, lage } = this, B = roll.clientWidth, H = roll.clientHeight, dpr = Math.min(1.5, devicePixelRatio || 1); if (!B || !H) return
    if (c.width !== Math.round(B * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(B * dpr); c.height = Math.round(H * dpr); c.style.width = B + 'px'; c.style.height = H + 'px'; this.stand = '' }
    this.zeit += dt; const top = roll.scrollTop, h = this.welt.clientHeight, y = (pct: number) => pct / 100 * h - top, u = y(lage.kante[lage.offen]) // Unterkante des Dunkels
    if (u < -B * .3 && !a) { if (this.stand !== 'leer') { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); this.stand = 'leer' } return }
    this.stand = ''; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, B, H)
    const dunkel = (bis: number, von = -10) => { const s = B * .16; x.fillStyle = '#0a16449e'; if (bis - s > von) x.fillRect(0, von, B, bis - s - von); const g = x.createLinearGradient(0, bis - s, 0, bis + s * .5); g.addColorStop(0, '#0a16449e'); g.addColorStop(1, '#0a164400'); x.fillStyle = g; x.fillRect(0, Math.max(von, bis - s), B, s * 1.5) }
    dunkel(Math.min(u, H + B * .2)); const R = a ? this.weite(a) * B : 0, ox = a ? a.von[0] * B : 0, oy = a ? a.von[1] * h - top : 0, zu = a ? y(lage.kante[lage.offen + 1] ?? -20) : 0
    if (a) { // Loch ins Dunkel, das nächste Gebiet bleibt zu
      x.globalCompositeOperation = 'destination-out'; const g = x.createRadialGradient(ox, oy, R * .72, ox, oy, R); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.beginPath(); x.arc(ox, oy, R, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'
      if (zu > -B * .2) dunkel(zu)
      if (a.t > AUFRISS) { const v = 1 - Math.min(1, (a.t - AUFRISS) / WELLE), k = Math.min(1, v * 1.6); if (k > 0) { // heller Saum an der Lichtkante und Funken darin
        x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(ox, oy, R * .74, ox, oy, R * 1.06); g.addColorStop(0, '#ffb84000'); g.addColorStop(.62, `rgba(255,176,64,${.5 * k})`); g.addColorStop(.8, `rgba(255,236,180,${.85 * k})`); g.addColorStop(1, '#ffcf7000'); x.fillStyle = g; x.beginPath(); x.arc(ox, oy, R * 1.06, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'
        for (let i = 0; i < 5; i++) { const w = -Math.random() * Math.PI, r = R * .92; this.funken.push({ x: ox + Math.cos(w) * r, y: oy + top + Math.sin(w) * r, vx: Math.cos(w) * B * (.2 + Math.random() * .5), vy: Math.sin(w) * B * (.2 + Math.random() * .5), t: 0, d: .5 + Math.random() * .7 }) } } }
    }
    const strahl = () => { if (!a || a.t > AUFRISS + .5) return; const k = a.t < AUFRISS ? sanft(a.t / AUFRISS) : 1 - (a.t - AUFRISS) / .5, g = x.createRadialGradient(ox, oy, 0, ox, oy, B * (.12 + .3 * k)); x.globalCompositeOperation = 'lighter'; g.addColorStop(0, `rgba(255,240,190,${.95 * k})`); g.addColorStop(.35, `rgba(255,170,60,${.55 * k})`); g.addColorStop(1, '#ff8a2000'); x.fillStyle = g; x.fillRect(0, 0, B, H) // Strahlenkranz dreht sich langsam
      x.save(); x.translate(ox, oy); x.rotate(this.zeit * .35); for (let i = 0; i < 11; i++) { x.rotate(Math.PI * 2 / 11); const l = B * (.3 + .55 * zufall(i)) * k, f = x.createLinearGradient(0, 0, l, 0); f.addColorStop(0, `rgba(255,226,150,${.5 * k})`); f.addColorStop(1, '#ffc04000'); x.fillStyle = f; x.beginPath(); x.moveTo(0, -3); x.lineTo(l, -l * .09); x.lineTo(l, l * .09); x.lineTo(0, 3); x.fill() } x.restore(); x.globalCompositeOperation = 'source-over' }
    // Lichter schweben über dem dunklen Land: Funken an der Säge, Irrlichter auf dem Friedhof, Lampen im Bergwerk
    x.globalCompositeOperation = 'lighter'; for (const l of this.lichter) { const X = (l.x + Math.sin(this.zeit * .3 * l.s + l.p) * .05) * B, Y = l.y * B - top + Math.sin(this.zeit * .5 * l.s + l.p * 2) * B * .03; if (Y < -20 || Y > Math.min(u, H + 20) - B * .05 || (a && Y > zu && Math.hypot(X - ox, Y - oy) < R)) continue; const k = (.45 + .55 * Math.sin(this.zeit * (1.1 + l.s) + l.p)) ** 2, r = B * .035 * l.s, g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, l.c); g.addColorStop(.18, l.c + '99'); g.addColorStop(1, l.c + '00'); x.globalAlpha = .25 + .75 * k; x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2) }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'
    // Wolken: hinten zuerst. Trifft das Licht eine, wird sie hell und weht davon
    for (let i = this.W.length - 1; i >= 0; i--) {
      const w = this.W[i], px = w.x * B + Math.sin(this.zeit * .22 + w.p) * B * .035, py = w.y * B - top + Math.sin(this.zeit * .3 + w.p * 2) * B * .008; if (w.weg < 0 && (py < -B * .4 || py > H + B * .4)) { if (a && py > zu + B * .06 && Math.hypot(px - ox, py - oy) < R) w.weg = 9; continue } if (w.weg > 1) continue
      if (a && w.weg < 0 && py > zu + B * .06 && Math.hypot(px - ox, py - oy) < R * 1.02 && a.t > AUFRISS) w.weg = 0; const beb = a && a.t < AUFRISS ? sanft(a.t / AUFRISS) * Math.max(0, 1 - Math.hypot(px - ox, py - oy) / (B * .9)) : 0
      let X = px + Math.sin(this.zeit * 47 + w.p) * beb * B * .012, Y = py + Math.cos(this.zeit * 41 + w.p) * beb * B * .012, s = w.s * B, al = 1, hell = beb * .4
      if (w.weg >= 0) { w.weg += dt / .95; const q = Math.min(1, w.weg), seite = px < B / 2 ? -1 : 1, f = q * q * (1.6 - .6 * q); X += seite * f * B * (.85 + .3 * Math.abs(px / B - .5)); Y -= f * B * .22; s *= 1 + .4 * f; al = 1 - sanft((q - .45) / .55); hell = Math.min(1, q * 6) }
      const n = nacht(w.k), t = TAG[w.k]; if (!n || al <= 0) continue; const hh = s * t.naturalHeight / t.naturalWidth
      if (hell < 1) { x.globalAlpha = al; x.drawImage(n, X - s / 2, Y - hh / 2, s, hh) } if (hell > 0) { x.globalAlpha = al * hell; x.drawImage(t, X - s / 2, Y - hh / 2, s, hh) }
    }
    x.globalAlpha = 1; strahl()
    if (this.funken.length) { x.globalCompositeOperation = 'lighter'; for (let i = this.funken.length - 1; i >= 0; i--) { const f = this.funken[i]; f.t += dt; if (f.t > f.d) { this.funken.splice(i, 1); continue } f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - 2 * dt; f.vy = f.vy * (1 - 2 * dt) + B * .25 * dt; const q = 1 - f.t / f.d, l = .05; x.strokeStyle = `rgba(255,${150 + 90 * q | 0},${60 + 90 * q | 0},${q})`; x.lineWidth = B * .009 * q + .5; x.lineCap = 'round'; x.beginPath(); x.moveTo(f.x, f.y - top); x.lineTo(f.x - f.vx * l, f.y - top - f.vy * l); x.stroke() } x.globalCompositeOperation = 'source-over' }
  }
}
