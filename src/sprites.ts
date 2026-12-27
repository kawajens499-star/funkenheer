// Zeichnet ALLE Figuren, Tore, Texte und Partikel in einem einzigen Zeichenaufruf, von hinten nach vorne sortiert.
import * as T from 'three'
import figUrl from './gfx/fig.webp'
import fxUrl from './gfx/fx.webp'
import atlas from './gfx/atlas.json'
import orte from './gfx/gegner.json'
export interface Frame { t: number; u: number; v: number; uw: number; vh: number; ox: number; oy: number; w: number; h: number }
export const frames: Record<string, Frame[]> = {}
const TAU = Math.PI * 2, FONT = "Schrift, sans-serif"
const load = async (url: string) => { const i = new Image(); i.src = url; await i.decode(); return i }
export async function loadTexture(url: string, premult = false) {
  const t = new T.Texture(await load(url)); t.colorSpace = T.NoColorSpace; t.premultiplyAlpha = premult; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; return t
}
export const textures: T.Texture[] = []
type Bild = number[]
const lies = (t: number, size: number[], l: Bild[]): Frame[] => l.map(([x, y, w, h, ox, oy, sw, sh]) => ({ t, u: x / size[0], v: 1 - (y + h) / size[1], uw: w / size[0], vh: h / size[1], ox, oy, w: sw, h: sh }))
/** Gegner des aktuellen Ortes: eigene Bilder, wo es welche gibt, sonst die vom Damm */
export let gegner: Record<string, Frame[]> = frames
const t3 = { value: null as T.Texture | null }
export function setGegner(ort: string, tex: T.Texture) {
  const o = (orte as unknown as Record<string, { size: number[]; bilder: Record<string, Bild[]> }>)[ort]; gegner = { ...frames }; for (const [k, l] of Object.entries(o.bilder)) gegner[k] = lies(3, o.size, l)
  for (const k of ['g0', 'g1', 'g2', 'brute']) if (o.bilder[k + '-run'] && !o.bilder[k + '-runfar']) delete gegner[k + '-runfar']
  t3.value?.dispose(); t3.value = tex
}
export async function loadSprites() {
  textures[0] = await loadTexture(figUrl, true); textures[2] = await loadTexture(fxUrl, true); textures[1] = painted()
  for (const [src, t, size] of [[atlas.fig, 0, atlas.figSize], [atlas.fx, 2, atlas.fxSize]] as [Record<string, number[][]>, number, number[]][])
    for (const [k, l] of Object.entries(src)) frames[k] = lies(t, size, l)
}

// Gemalter Atlas: Ziffern, Glas, Licht, Funken, Risse, Runen
function painted() {
  const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d')!; let X = 0, Y = 0, R = 0
  const cell = (n: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) => {
    if (X + w + 4 > S) { X = 0; Y += R; R = 0 } R = Math.max(R, h + 4); c.save(); c.beginPath(); c.rect(X + 2, Y + 2, w, h); c.clip(); c.translate(X + 2 + w / 2, Y + 2 + h / 2); draw(c, w, h); c.restore()
    ;(frames[n] ??= []).push({ t: 1, u: (X + 2) / S, v: 1 - (Y + 2 + h) / S, uw: w / S, vh: h / S, ox: 0, oy: 0, w: 1, h: 1 }); X += w + 4
  }
  const rad = (r: number, stops: [number, string][]) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, r); for (const [p, k] of stops) g.addColorStop(p, k); return g }
  let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647
  for (const g of '0123456789+−x%') cell('g' + g, 116, 150, () => { c.font = `122px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 26; c.strokeStyle = '#2b1430'; c.strokeText(g, 0, 6); c.lineWidth = 14; c.strokeText(g, 0, 14); const l = c.createLinearGradient(0, -60, 0, 60); l.addColorStop(0, '#fff'); l.addColorStop(.6, '#fff'); l.addColorStop(1, '#d9dcec'); c.fillStyle = l; c.fillText(g, 0, 6) })
  cell('pane', 512, 220, (_, w, h) => { // leuchtendes Glas
    const l = c.createLinearGradient(0, -h / 2, 0, h / 2); l.addColorStop(0, 'rgba(255,255,255,.95)'); l.addColorStop(.5, 'rgba(225,235,255,.62)'); l.addColorStop(1, 'rgba(255,255,255,.85)'); c.fillStyle = l; c.fillRect(-w / 2, -h / 2, w, h)
    c.fillStyle = 'rgba(255,255,255,.28)'; for (const x of [-190, -120, 60, 105]) { c.beginPath(); c.moveTo(x, -h / 2); c.lineTo(x + 34, -h / 2); c.lineTo(x - 50, h / 2); c.lineTo(x - 84, h / 2); c.fill() }
    c.fillStyle = 'rgba(20,10,50,.16)'; c.fillRect(-w / 2, h / 2 - 46, w, 46); c.strokeStyle = '#fff'; c.lineWidth = 14; c.shadowColor = '#fff'; c.shadowBlur = 16; c.strokeRect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14)
  })
  cell('beamwood', 256, 40, (_, w, h) => { const l = c.createLinearGradient(0, -h / 2, 0, h / 2); l.addColorStop(0, '#c9874c'); l.addColorStop(.3, '#95592f'); l.addColorStop(1, '#4a2a1c'); c.fillStyle = l; c.fillRect(-w / 2, -h / 2 + 3, w, h - 6); c.strokeStyle = 'rgba(50,25,20,.5)'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-w / 2, -14 + i * 7); c.bezierCurveTo(-40, -18 + i * 7, 40, -8 + i * 7, w / 2, -13 + i * 7); c.stroke() } })
  cell('glow', 200, 200, () => { c.fillStyle = rad(100, [[0, 'rgba(255,255,255,1)'], [.18, 'rgba(255,255,255,.62)'], [.45, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-100, -100, 200, 200) })
  cell('soft', 200, 200, () => { c.fillStyle = rad(100, [[0, 'rgba(255,255,255,1)'], [.4, 'rgba(255,255,255,.72)'], [.75, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-100, -100, 200, 200) })
  cell('spark', 40, 200, () => { c.scale(.18, 1); c.fillStyle = rad(100, [[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-111, -100, 222, 200) })
  for (let k = 0; k < 2; k++) cell('star', 256, 256, () => { for (let i = 0; i < 11 + k * 4; i++) { const a = i / (11 + k * 4) * TAU + rnd() * .4, l = 60 + rnd() * 66, w = 5 + rnd() * 8; c.save(); c.rotate(a); const g = c.createLinearGradient(0, 0, l, 0); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -w); c.lineTo(l, 0); c.lineTo(0, w); c.fill(); c.restore() } c.fillStyle = rad(52, [[0, '#fff'], [.5, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-60, -60, 120, 120) })
  cell('rays', 300, 300, () => { for (let i = 0; i < 16; i++) { c.save(); c.rotate(i / 16 * TAU); const g = c.createLinearGradient(0, 0, 148, 0); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.4, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; const w = i % 2 ? 19 : 9; c.beginPath(); c.moveTo(0, -2); c.lineTo(148, -w); c.lineTo(148, w); c.lineTo(0, 2); c.fill(); c.restore() } })
  cell('ring', 300, 300, () => { c.fillStyle = rad(148, [[0, 'rgba(255,255,255,0)'], [.66, 'rgba(255,255,255,0)'], [.86, 'rgba(255,255,255,.5)'], [.93, 'rgba(255,255,255,1)'], [.96, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-150, -150, 300, 300) })
  cell('disc', 300, 300, () => { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(0, 0, 146, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 10; for (let i = -7; i < 8; i++) { c.save(); c.beginPath(); c.arc(0, 0, 140, 0, TAU); c.clip(); c.beginPath(); c.moveTo(i * 44 - 150, 150); c.lineTo(i * 44 + 150, -150); c.stroke(); c.restore() } })
  // Schlagschatten eines Felsens: harte Kante, leicht unrund
  cell('fels', 300, 300, () => { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, q = 146 * (.955 + .03 * Math.sin(a * 3 + 1) + .015 * Math.sin(a * 7)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q) } c.closePath(); c.fill() })
  cell('rim', 300, 300, () => { c.strokeStyle = '#fff'; c.lineWidth = 11; c.shadowColor = '#fff'; c.shadowBlur = 10; c.beginPath(); c.arc(0, 0, 134, 0, TAU); c.stroke(); for (let i = 0; i < 12; i++) { c.save(); c.rotate(i / 12 * TAU); c.beginPath(); c.moveTo(134, 0); c.lineTo(108, -8); c.lineTo(108, 8); c.fillStyle = '#fff'; c.fill(); c.restore() } })
  cell('rune', 400, 400, () => { c.strokeStyle = c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 12; for (const [r, w] of [[186, 6], [140, 4], [128, 3]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke() } c.lineWidth = 3; for (const o of [0, Math.PI / 4]) { c.beginPath(); for (let i = 0; i < 4; i++) c.lineTo(Math.cos(o + i * Math.PI / 2) * 128, Math.sin(o + i * Math.PI / 2) * 128); c.closePath(); c.stroke() } c.lineWidth = 5; for (let i = 0; i < 16; i++) { c.save(); c.rotate(i / 16 * TAU); c.translate(0, -163); c.beginPath(); c.moveTo(0, -13); c.lineTo(0, 13); c.moveTo(0, -10 + rnd() * 6); c.lineTo(9, -2 + rnd() * 8); if (rnd() < .6) { c.moveTo(0, 3); c.lineTo(-9, 10 - rnd() * 14) } c.stroke(); c.restore() } })
  const crack = (w0: number) => { c.lineJoin = 'round'; for (let i = 0; i < 11; i++) { let a = i / 11 * TAU + rnd() * .3, x = 0, y = 0, w = w0; for (let k = 0; k < 7; k++) { const l = 14 + rnd() * 22; a += (rnd() - .5) * .9; const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); if (rnd() < .4) { c.lineWidth = w * .5; c.beginPath(); c.moveTo(nx, ny); c.lineTo(nx + Math.cos(a + 1) * l, ny + Math.sin(a + 1) * l); c.stroke() } x = nx; y = ny; w *= .76 } } }
  sd = 77; cell('crackGlow', 380, 380, () => { c.lineCap = 'round'; c.strokeStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 18; crack(15) }); sd = 77; cell('crack', 380, 380, () => { c.lineCap = 'round'; c.fillStyle = rad(150, [[0, 'rgba(30,14,24,.75)'], [.4, 'rgba(30,14,24,.4)'], [1, 'rgba(30,14,24,0)']]); c.fillRect(-190, -190, 380, 380); c.strokeStyle = '#1c0d16'; crack(17) })
  // Kleine Ritze, aus denen vor dem Schlag Licht blitzt
  { sd = 77; const P: [number, number][] = []; for (let i = 0; i < 34; i++) { const a = (i + (rnd() - .5) * .7) / 34 * TAU, q = 140 - (i % 2 ? 4 + rnd() * 20 : rnd() * 7); P.push([Math.cos(a) * q, Math.sin(a) * q]) } const weg = () => { c.beginPath(); for (const q of P) c.lineTo(...q); c.closePath() }
    cell('schlund', 300, 300, () => { c.fillStyle = '#fff'; weg(); c.fill() }) // gezackte Bruchfläche und ihre glühende Kante, dieselbe Form
    cell('bruch', 300, 300, () => { c.strokeStyle = '#fff'; c.lineJoin = 'miter'; c.shadowColor = '#fff'; c.shadowBlur = 9; for (let i = 0; i < 34; i++) { const p = P[i], q = P[(i + 1) % 34]; c.lineWidth = 3 + rnd() * 6; c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke() } }) }
  sd = 41; for (let k = 0; k < 4; k++) cell('ritze', 170, 90, () => { c.lineJoin = c.lineCap = 'round'; c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 14; const o: [number, number][] = [], u: [number, number][] = []; for (let i = 0; i <= 7; i++) { const x = -62 + i * 17.7, y = (i % 2 ? 1 : -1) * (4 + rnd() * 9), w = Math.sin(i / 7 * Math.PI) * (4 + rnd() * 3.5); o.push([x, y - w]); u.unshift([x, y + w]) } c.beginPath(); for (const q of [...o, ...u]) c.lineTo(...q); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; for (const i of [2, 5]) { const [x, y] = o[i], s = i === 2 ? -1 : 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8 * s, y + 13 * s); c.lineTo(x + 4 * s, y + 22 * s); c.stroke() } })
  cell('scorch', 300, 300, () => { for (let i = 0; i < 40; i++) { const a = rnd() * TAU, r = rnd() * 88, s = 22 + rnd() * 40; c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.fillStyle = rad(s, [[0, 'rgba(24,12,18,.13)'], [1, 'rgba(24,12,18,0)']]); c.fillRect(-s, -s, 2 * s, 2 * s); c.restore() } })
  for (let k = 0; k < 2; k++) cell('splat', 150, 150, () => { c.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { const a = rnd() * TAU, r = i < 7 ? rnd() * 24 : 30 + rnd() * 36, s = i < 7 ? 16 + rnd() * 14 : 3 + rnd() * 6; c.beginPath(); c.ellipse(Math.cos(a) * r, Math.sin(a) * r, s * 1.3, s, a, 0, TAU); c.fill() } })
  cell('beam', 128, 256, () => { const g = c.createLinearGradient(0, 128, 0, -128); g.addColorStop(0, 'rgba(255,255,255,.15)'); g.addColorStop(.1, 'rgba(255,255,255,.95)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-64, -128, 128, 256); c.globalCompositeOperation = 'destination-in'; const h = c.createLinearGradient(-64, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.32, 'rgba(0,0,0,.6)'); h.addColorStop(.5, '#000'); h.addColorStop(.68, 'rgba(0,0,0,.6)'); h.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = h; c.fillRect(-64, -128, 128, 256) })
  cell('arrow', 44, 220, () => { c.lineCap = 'round'; c.strokeStyle = '#3a1d18'; c.lineWidth = 13; c.beginPath(); c.moveTo(0, 96); c.lineTo(0, -70); c.stroke(); c.strokeStyle = '#e2b07a'; c.lineWidth = 7; c.stroke(); c.fillStyle = '#fff'; c.strokeStyle = '#3a1d18'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -106); c.lineTo(17, -62); c.lineTo(0, -72); c.lineTo(-17, -62); c.closePath(); c.stroke(); c.fill(); for (const y of [54, 74]) { c.fillStyle = '#fff3d6'; c.beginPath(); c.moveTo(0, y - 6); c.lineTo(16, y + 10); c.lineTo(16, y + 26); c.lineTo(0, y + 12); c.lineTo(-16, y + 26); c.lineTo(-16, y + 10); c.closePath(); c.stroke(); c.fill() } })
  cell('flame', 72, 256, () => { for (let i = 0; i < 30; i++) { const k = i / 30, y = -86 + k * 200, r = 32 * (1 - k * .8); c.save(); c.translate((rnd() - .5) * 14 * k, y); c.fillStyle = rad(r, [[0, `rgba(255,255,255,${.5 * (1 - k)})`], [1, 'rgba(255,255,255,0)']]); c.fillRect(-r, -r, 2 * r, 2 * r); c.restore() } })
  for (let k = 0; k < 3; k++) cell('shard', 80, 80, () => { const p = [0, 1, 2, 3].slice(0, 3 + k % 2).map(i => { const a = i / (3 + k % 2) * TAU + rnd() * .6; return [Math.cos(a) * 36, Math.sin(a) * 36] }); const g = c.createLinearGradient(-30, -30, 30, 30); g.addColorStop(0, '#fff'); g.addColorStop(.5, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,.9)'); c.fillStyle = g; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); c.stroke() })
  cell('leaf', 60, 60, () => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -27); c.quadraticCurveTo(22, -4, 0, 27); c.quadraticCurveTo(-22, -4, 0, -27); c.fill(); c.strokeStyle = 'rgba(80,30,10,.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -22); c.lineTo(0, 27); c.stroke() })
  cell('up', 90, 90, () => { c.fillStyle = '#fff'; c.strokeStyle = '#2b1430'; c.lineWidth = 9; c.lineJoin = 'round'; c.beginPath(); [[0, -36], [34, 0], [14, 0], [14, 34], [-14, 34], [-14, 0], [-34, 0]].forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.stroke(); c.fill() })
  cell('slash', 260, 150, () => { c.shadowColor = '#fff'; c.shadowBlur = 12; for (const [r, a] of [[0, .35], [7, .6], [14, 1]]) { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.moveTo(-112 + r, 52); c.quadraticCurveTo(0, -122 + r, 112 - r, 52); c.quadraticCurveTo(0, -52 - r * .6, -112 + r, 52); c.fill() } })
  cell('orb', 160, 160, () => { c.fillStyle = rad(78, [[0, '#fff'], [.3, '#fff'], [.42, 'rgba(255,255,255,.55)'], [.7, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-80, -80, 160, 160); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4; for (const a of [.4, 2.5, 4.6]) { c.beginPath(); c.arc(0, 0, 50, a, a + 1.3); c.stroke() } })
  cell('hex', 400, 400, () => { c.strokeStyle = c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 14; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 182, 0, TAU); c.stroke(); c.lineWidth = 5; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU * 2 / 5; c.lineTo(Math.sin(a) * 172, -Math.cos(a) * 172) } c.stroke(); c.beginPath(); c.arc(0, 0, 62, 0, TAU); c.stroke(); c.globalAlpha = .28; c.beginPath(); c.arc(0, 0, 180, 0, TAU); c.fill() })
  cell('white', 16, 16, () => { c.fillStyle = '#fff'; c.fillRect(-8, -8, 16, 16) })
  const t = new T.CanvasTexture(cv); t.colorSpace = T.NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t
}

const N = 21, fog = { fc: { value: new T.Color() }, fr: { value: new T.Vector2(46, 96) }, amb: { value: new T.Color(1, 1, 1) }, vorn: { value: 1e6 },
  // Licht auf den Figuren, je Ecke gerechnet und damit fast umsonst: Laternen am Weg (Seite, Meter), Herberts Lampe und der hellste Blitz
  lampen: { value: Array.from({ length: 8 }, () => new T.Vector2(99, 0)) }, lampe: { value: 0 }, herbert: { value: new T.Vector3() }, blitz: { value: new T.Vector4(0, 0, 1, 0) }, blitzC: { value: new T.Color() } }
export const fogUniforms = fog
export class Sprites {
  mesh: T.Mesh; private data: Float32Array; private raw: Float32Array; private keys: Float32Array; private fach!: Uint16Array; private zahl = new Uint32Array(257); private o1!: Uint16Array; private o2!: Uint16Array; private buf: T.InstancedInterleavedBuffer; private geo = new T.InstancedBufferGeometry(); n = 0; private cap: number; private flat: boolean
  constructor(scene: T.Scene, cap: number, flat: boolean, order: number) {
    this.cap = cap; this.flat = flat; this.raw = new Float32Array(cap * N); this.data = flat ? this.raw : new Float32Array(cap * N); this.keys = new Float32Array(cap); this.fach = new Uint16Array(cap); this.o1 = new Uint16Array(cap); this.o2 = new Uint16Array(cap)
    const g = this.geo; g.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3])
    this.buf = new T.InstancedInterleavedBuffer(this.data, N); this.buf.setUsage(T.DynamicDrawUsage)
    ;[['a', 4, 0], ['b', 4, 4], ['d', 4, 8], ['e', 4, 12], ['f', 4, 16], ['bias', 1, 20]].forEach(([n, s, o]) => g.setAttribute(n as string, new T.InterleavedBufferAttribute(this.buf, s as number, o as number)))
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({
      uniforms: { t0: { value: textures[0] }, t1: { value: textures[1] }, t2: { value: textures[2] }, t3, ...fog }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
      // a = Ort + Drehung, b = Größe + Versatz, d = Bildausschnitt, e = Farbe + Deckkraft, f = Blitz, Grau, Leuchten, Textur
      vertexShader: `attribute vec4 a, b, d, e, f; attribute float bias; uniform vec2 fr, lampen[8]; uniform float vorn, lampe; uniform vec3 herbert, amb, blitzC; uniform vec4 blitz; varying vec3 li; varying vec2 u; varying vec4 vc, vf; varying float fg;
        void main(){ vec2 p = position.xy * b.xy + b.zw; float c = cos(a.w), s = sin(a.w); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
          vec3 up = ${flat ? 'vec3(0., 0., -1.)' : 'vec3(0., .7071, -.7071)'}; vec4 mv = viewMatrix * vec4(a.xyz + vec3(p.x, 0., 0.) + up * p.y, 1.); gl_Position = projectionMatrix * mv;
          ${flat ? '' : 'vec4 q = projectionMatrix * viewMatrix * vec4(a.xyz + vec3(0., .7071, .7071) * bias, 1.); gl_Position.z = q.z / q.w * gl_Position.w;'}
          u = d.xy + (position.xy + .5) * d.zw; vc = e; vf = f; vc.a *= 1. - smoothstep(55., 66., -a.z - vorn); /* Neues blendet in der Ferne weich ein */ fg = clamp((-mv.z - fr.x) / (fr.y - fr.x), 0., 1.);
          li = amb; ${flat ? '' : `if (f.w < .5 || f.w > 2.5) { float w = 0.; for (int i = 0; i < 8; i++) { vec2 q = vec2(a.x - lampen[i].x, mod(-a.z - lampen[i].y + 18., 36.) - 18.); w += max(0., 1. - dot(q, q) * .045); }
            vec2 h = a.xz - herbert.xy, k = (a.xz - blitz.xy) / blitz.z; float oben = .55 + .45 * (position.y + .5); li += oben * (vec3(1., .5, .16) * (min(1., w) * lampe + max(0., 1. - dot(h, h) * .03) * herbert.z) + blitzC * max(0., 1. - dot(k, k)) * blitz.w); }`} }`,
      fragmentShader: `uniform sampler2D t0, t1, t2, t3; uniform vec3 fc; varying vec3 li; varying vec2 u; varying vec4 vc, vf; varying float fg;
        void main(){ vec4 t = vf.w < .5 ? texture2D(t0, u, -.1) : vf.w < 1.5 ? texture2D(t1, u) : vf.w < 2.5 ? texture2D(t2, u) : texture2D(t3, u, -.1); if (t.a < .004) discard; vec3 c = t.rgb * vc.rgb;
          c = mix(c, vec3(dot(c, vec3(.33))) * .8, vf.y); if (vf.w < .5 || vf.w > 2.5) c *= li; c = mix(c, vec3(t.a), vf.x); c = mix(c, fc * t.a * (1. - vf.z), fg); gl_FragColor = vec4(c, t.a * (1. - vf.z)) * vc.a; }`,
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; scene.add(this.mesh)
  }
  begin() { this.n = 0 }
  /** Bild zeichnen. sx/sy = Meter pro Bildeinheit, add = 1 leuchtet (additiv) */
  put(fr: Frame, x: number, y: number, z: number, sx: number, sy = sx, rot = 0, r = 1, g = 1, b = 1, al = 1, add = 0, flash = 0, gray = 0, bias = 1) {
    if (this.n >= this.cap || al <= .003) return
    const o = this.n * N, d = this.raw
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = rot; d[o + 4] = fr.w * sx; d[o + 5] = fr.h * sy; d[o + 6] = fr.ox * sx; d[o + 7] = fr.oy * sy; d[o + 8] = fr.u; d[o + 9] = fr.v; d[o + 10] = fr.uw; d[o + 11] = fr.vh
    d[o + 12] = r; d[o + 13] = g; d[o + 14] = b; d[o + 15] = al; d[o + 16] = flash; d[o + 17] = gray; d[o + 18] = add; d[o + 19] = fr.t; d[o + 20] = bias; this.keys[this.n++] = z + y + bias * 1.41
  }
  hex(fr: Frame, x: number, y: number, z: number, sx: number, sy: number, rot: number, c: number, k = 1, al = 1, add = 0, bias = 1) { this.put(fr, x, y, z, sx, sy, rot, (c >> 16 & 255) / 255 * k, (c >> 8 & 255) / 255 * k, (c & 255) / 255 * k, al, add, 0, 0, bias) }
  text(s: string, x: number, y: number, z: number, h: number, c = 0xffffff, bias = 1.6) { const w = h * .54; for (let i = 0; i < s.length; i++) { const f = frames['g' + s[i]]; if (f) this.hex(f[0], x + (i - (s.length - 1) / 2) * w, y, z, h * .773, h, 0, c, 1, 1, 0, bias + i * .001) } }
  end() {
    if (!this.flat) {
      // Von hinten nach vorn, als Fachsortierung in zwei Durchgängen: ohne Vergleiche und ohne Speichermüll, der sonst ab und zu ein Bild kostet
      const n = this.n, k = this.keys, q = this.fach, z = this.zahl; let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { const v = k[i]; if (v < lo) lo = v; if (v > hi) hi = v } const f = 65535 / Math.max(1e-6, hi - lo)
      for (let i = 0; i < n; i++) q[i] = (k[i] - lo) * f; let von = this.o1, nach = this.o2; for (let i = 0; i < n; i++) von[i] = i
      for (let s = 0; s < 16; s += 8) { z.fill(0); for (let i = 0; i < n; i++) z[(q[i] >> s & 255) + 1]++; for (let i = 0; i < 256; i++) z[i + 1] += z[i]; for (let i = 0; i < n; i++) { const o = von[i]; nach[z[q[o] >> s & 255]++] = o } const t = von; von = nach; nach = t }
      const D = this.data, R = this.raw; for (let i = 0; i < n; i++) { let s = von[i] * N, d = i * N; for (const e = s + N; s < e;) D[d++] = R[s++] }
    }
    this.geo.instanceCount = this.n; this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * N); this.buf.needsUpdate = true
  }
}
