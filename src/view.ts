import * as T from 'three'
import { CFG, MOODS, TROOPS, type MoodId, type Level, type PlaceId, type TroopId } from './config.ts'
import { fireOn, gitterZu, gitterWarn, type Game, type Panel, type Pickup, type Thing, type Zone } from './game.ts'
import { Sprites, fogUniforms, frames, gegner, setGegner, loadSprites, loadTexture, textures } from './sprites.ts'
import { Effects } from './effects.ts'
import geo from './gfx/geo.json'
import roadUrl from './gfx/road.webp'
import groundUrl from './gfx/ground.webp'
import propsUrl from './gfx/props.webp'
import castleUrl from './gfx/castle.webp'
import doorUrl from './gfx/door.webp'
import road2 from './gfx/road-dorf.webp'
import ground2 from './gfx/ground-dorf.webp'
import props2 from './gfx/props-dorf.webp'
import road3 from './gfx/road-friedhof.webp'
import ground3 from './gfx/ground-friedhof.webp'
import props3 from './gfx/props-friedhof.webp'
import road4 from './gfx/road-mine.webp'
import ground4 from './gfx/ground-mine.webp'
import props4 from './gfx/props-mine.webp'
import road5 from './gfx/road-verlies.webp'
import ground5 from './gfx/ground-verlies.webp'
import props5 from './gfx/props-verlies.webp'
import road6 from './gfx/road-burg.webp'
import ground6 from './gfx/ground-burg.webp'
import props6 from './gfx/props-burg.webp'
import bossUrl from './gfx/bossTex.webp'
T.ColorManagement.enabled = false // Farben sind schon fertig berechnet und werden unverändert ausgegeben

interface Rag { on: boolean; fall: number; kind: string; x: number; y: number; z: number; vx: number; vy: number; vz: number; rot: number; vr: number; t: number }
interface Packed { s: number; p: string; u: string; i: string; w: boolean; o?: number[] }
/** Weiche, gewachsene Flächen statt gestochener Kanten: Bild mit seiner verwaschenen Fassung mischen, Fugen leicht verziehen, große Farbflecken, wandernde Lichtflecken wie unter Bäumen */
const RAU = (() => {
  const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d')!, im = x.createImageData(n, n), r = (a: number, b: number, k: number) => { const s = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s) }, w = (t: number) => t * t * (3 - 2 * t)
  const f = (u: number, v: number, g: number, k: number) => { const a = u * g / n, b = v * g / n, i = Math.floor(a), j = Math.floor(b), p = w(a - i), q = w(b - j), z = (c: number, d: number) => r((i + c) % g, (j + d) % g, k); return (z(0, 0) * (1 - p) + z(1, 0) * p) * (1 - q) + (z(0, 1) * (1 - p) + z(1, 1) * p) * q }
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) for (let k = 0; k < 3; k++) im.data[(v * n + u) * 4 + k] = 255 * (f(u, v, 6, k) * .55 + f(u, v, 13, k + 5) * .3 + f(u, v, 29, k + 9) * .15), im.data[(v * n + u) * 4 + 3] = 255
  x.putImageData(im, 0, 0); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; return t
})(), zeitU = { value: 0 }
/** Jeder Ort färbt seine Straße: Flecken aus Moos, Reif, Ruß oder Laub, am Rand mehr als in der Mitte. pf = Pfützen bei Regen, rand = dunklere Bildränder */
const wegU = { fleck: { value: new T.Color() }, fleckK: { value: 0 }, ton: { value: new T.Color(1, 1, 1) }, pf: { value: 0 }, himmelC: { value: new T.Color() }, bild: { value: new T.Vector2(1, 1) } }
const WEG: Record<PlaceId, { fleck: number; k: number; ton: number[]; luft: 'laub' | 'schnee' | 'glut' | 'irrlicht' }> = {
  damm: { fleck: 0xb8652a, k: .3, ton: [1.04, 1, .95], luft: 'laub' }, dorf: { fleck: 0x8d9a3e, k: .4, ton: [1.03, 1, .95], luft: 'laub' }, friedhof: { fleck: 0x4f7a45, k: .55, ton: [.94, 1.03, .98], luft: 'irrlicht' },
  mine: { fleck: 0xd4ecff, k: .62, ton: [.97, 1.02, 1.08], luft: 'schnee' }, verlies: { fleck: 0x7a3626, k: .6, ton: [1.14, .96, .92], luft: 'glut' }, burg: { fleck: 0x8b8f7a, k: .4, ton: [1.03, 1.01, .97], luft: 'glut' },
}
function weich(m: T.MeshBasicMaterial, mix: number, wasch: number, zieh = 0) { // zieh nur bei der Straße
  m.onBeforeCompile = s => {
    s.uniforms.rau = { value: RAU }; s.uniforms.zeit = zeitU; Object.assign(s.uniforms, wegU)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 wo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wq = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nwo = (modelMatrix * wq).xz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 wo; uniform sampler2D rau; uniform float zeit, fleckK, pf; uniform vec3 fleck, ton, himmelC; uniform vec2 bild;').replace('#include <map_fragment>', `
      vec3 rn = texture2D(rau, wo * .021).rgb; vec2 qu = vMapUv${zieh ? ` + (texture2D(rau, wo * .09).rg - .5) * vec2(${zieh.toFixed(4)}, ${(zieh * .8).toFixed(4)})` : ''};
      ${wasch < 1.5 ? 'vec4 sc = texture2D(map, qu, .35);' : `vec4 sc = texture2D(map, qu), wa = texture2D(map, qu, ${wasch.toFixed(1)}); sc.rgb = mix(sc.rgb, wa.rgb, ${mix.toFixed(2)});`}
      float li = smoothstep(.40, .62, texture2D(rau, wo * .034 + vec2(zeit * .006, zeit * .003)).g * .6 + texture2D(rau, wo * .061 - vec2(zeit * .004, 0.)).b * .4);
      sc.rgb *= mix(vec3(.90, .93, 1.), vec3(1.09, 1.04, .94), rn.r) * mix(vec3(.86, .88, .95), vec3(1.08, 1.05, .98), li);
      ${zieh ? `float hl = dot(sc.rgb, vec3(.4, .4, .2)), am = smoothstep(1., 5., abs(wo.x)); vec3 r2 = texture2D(rau, wo * vec2(.075, .06) + .37).rgb;
      sc.rgb = mix(sc.rgb * ton, fleck * (.35 + hl * 1.5), smoothstep(.52 - am * .12, .68 - am * .1, r2.b) * fleckK * (.35 + .65 * am));
      float pz = smoothstep(.55, .60, r2.r) * pf; sc.rgb = mix(sc.rgb * (1. - pf * .12), himmelC * (.55 + .35 * li) + wa.rgb * .25, pz * .55);` : ''}
      vec2 sv = gl_FragCoord.xy / bild - .5; sc.rgb *= 1.03 - dot(sv * vec2(1.05, .8), sv * vec2(1.05, .8)) * .62; diffuseColor *= sc;`)
  }; m.customProgramCacheKey = () => `weich${mix}|${wasch}|${zieh}`; return m
}
const QUALITY = [{ px: 2.2, fx: 1 }, { px: 2, fx: 1 }, { px: 1.8, fx: 1 }, { px: 1.6, fx: .9 }, { px: 1.35, fx: .75 }, { px: 1.15, fx: .55 }, { px: 1, fx: .4 }]
const GEGNER = import.meta.glob('./gfx/gegner-*.webp', { eager: true, import: 'default' }) as Record<string, string>
const HORIZONT = import.meta.glob('./gfx/horizont-*.webp', { eager: true, import: 'default' }) as Record<string, string>
// Orte: Bilder für Straße, Boden, Aufbauten und die Plätze der Laternen [Seite × Abstand, Meter, Höhe]
const PLACES: Record<PlaceId, { tex: string[]; geo: string; lamps: number[][] }> = {
  damm: { tex: [roadUrl, groundUrl, propsUrl], geo: '', lamps: [[-4.75, -13.5, 2.35], [-4.75, 4.5, 2.35], [4.75, -4.5, 2.35], [4.75, 13.5, 2.35]] },
  dorf: { tex: [road2, ground2, props2], geo: '-dorf', lamps: [[-5.2, -7, 2.1], [5.2, 1, 2.1], [-5.2, 11, 2.1]] },
  mine: { tex: [road4, ground4, props4], geo: '-mine', lamps: [[-5.9, -13.5, 2.7], [5.9, -13.5, 2.7], [-5.9, -4.5, 2.7], [5.9, -4.5, 2.7], [-5.9, 4.5, 2.7], [5.9, 4.5, 2.7], [-5.9, 13.5, 2.7], [5.9, 13.5, 2.7]] },
  verlies: { tex: [road5, ground5, props5], geo: '-verlies', lamps: [-13.5, -4.5, 4.5, 13.5].flatMap(y => [[-7.7, y, 3.3], [7.7, y, 3.3]]) },
  burg: { tex: [road6, ground6, props6], geo: '-burg', lamps: [[-5.7, -4.5, 2.4], [-5.7, 13.5, 2.4], [5.7, -13.5, 2.4], [5.7, 4.5, 2.4]] },
  friedhof: { tex: [road3, ground3, props3], geo: '-friedhof', lamps: [[-6, -9, 2.6], [6, -9, 2.6], [-6, 9, 2.6], [6, 9, 2.6]] },
}
const P = 36, STUECKE = 6 /* reicht immer bis hinter die Sichtweite von 110 */, rand = (a: number, b: number) => a + Math.random() * (b - a), white = 0xffffff
const bytes = (s: string) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer }
interface Stein { z: number; p: number[]; u: number[]; c: number[] }
/** Sucht im gebackenen Umfeld die Steine, Latten und Brocken am Straßenrand heraus. Mitte bei x = 0, Höhe auf gut einen Meter gebracht */
function steine(g: T.BufferGeometry, bild: CanvasImageSource): Stein[] {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const cx = cv.getContext('2d', { willReadFrequently: true })!; cx.drawImage(bild, 0, 0, 512, 512); const px = cx.getImageData(0, 0, 512, 512).data
  const hell = (x: number, y: number) => { const o = (Math.min(511, Math.max(0, Math.floor((1 - y) * 512))) * 512 + Math.min(511, Math.max(0, Math.floor(x * 512)))) * 4; return px[o] + px[o + 1] + px[o + 2] }
  const lies = (n: string, d: number) => { const A = g.getAttribute(n) as T.BufferAttribute, o = new Float32Array(A.count * d); for (let i = 0; i < A.count; i++) { o[i * d] = A.getX(i); o[i * d + 1] = A.getY(i); if (d > 2) o[i * d + 2] = A.getZ(i) } return o }, p = lies('position', 3), u = lies('uv', 2), I = g.index!.array, N = p.length / 3, id = new Map<string, number>(), par: number[] = [], w = new Int32Array(N)
  for (let i = 0; i < N; i++) { const k = Math.round(p[i * 3] * 400) + '|' + Math.round(p[i * 3 + 1] * 400) + '|' + Math.round(p[i * 3 + 2] * 400); let j = id.get(k); if (j === undefined) { j = id.size; id.set(k, j); par.push(j) } w[i] = j }
  const f = (a: number) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a }
  for (let i = 0; i < I.length; i += 3) { const a = f(w[I[i]]); par[f(w[I[i + 1]])] = a; par[f(w[I[i + 2]])] = f(a) }
  const T3 = new Map<number, number[]>(); for (let i = 0; i < I.length; i += 3) { const r = f(w[I[i]]); let l = T3.get(r); if (!l) T3.set(r, l = []); l.push(I[i], I[i + 1], I[i + 2]) }
  const out: Stein[] = []; let top = .4
  for (const l of T3.values()) {
    let x0 = 99, x1 = -99, y0 = 99, y1 = -99, z0 = 99, z1 = -99; for (const i of l) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
    if (x0 < 5.15 || x1 > 7 || y0 < -.6 || y1 < .3 || y1 > 1.6 || l.length !== 132 || Math.abs(z0 + z1) / 2 > P / 2) continue
    top = Math.max(top, y1); const n = l.length / 3, uv = l.flatMap(i => [u[i * 2], u[i * 2 + 1]]), q = l.flatMap(i => [p[i * 3] - 6, p[i * 3 + 1], p[i * 3 + 2]]), col: number[] = []
    // Seiten, die im Umfeld verdeckt lagen, sind schwarz gebacken: sie bekommen die Oberfläche einer hellen Seite, abgetönt nach ihrer Lage
    const L = Array.from({ length: n }, (_, k) => hell((uv[k * 6] + uv[k * 6 + 2] + uv[k * 6 + 4]) / 3, (uv[k * 6 + 1] + uv[k * 6 + 3] + uv[k * 6 + 5]) / 3)), gut = [...L.keys()].sort((a, b) => L[b] - L[a]).slice(0, Math.ceil(n * .3)), soll = L[gut[gut.length >> 1]]
    for (let k = 0; k < n; k++) {
      const o = k * 9, ax = q[o + 3] - q[o], ay = q[o + 4] - q[o + 1], az = q[o + 5] - q[o + 2], bx = q[o + 6] - q[o], by = q[o + 7] - q[o + 1], bz = q[o + 8] - q[o + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, h = Math.hypot(nx, ny, nz) || 1; let t = 1
      if (L[k] < soll * .8) { const m = gut[k % gut.length]; for (let j = 0; j < 6; j++) uv[k * 6 + j] = u[l[m * 3 + (j >> 1)] * 2 + (j & 1)]; t = .62 + .38 * Math.max(0, ny / h) + .1 * Math.max(0, nx / h) }
      for (let j = 0; j < 3; j++) { const y = Math.min(1, .72 + q[o + j * 3 + 1] * .5); col.push(t * y, t * y, t * y * 1.02) }
    }
    out.push({ z: (z0 + z1) / 2, p: q, u: uv, c: col })
  }
  const k = Math.max(1, .95 / top); if (k > 1) for (const q of out) for (let i = 1; i < q.p.length; i += 3) q.p[i] *= k
  return out
}
function unpack(d: Packed) {
  const g = new T.BufferGeometry(), q = new Int16Array(bytes(d.p)), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = q[i] / 32767 * d.s
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(bytes(d.u)), 2, true)); g.setIndex(new T.BufferAttribute(d.w ? new Uint32Array(bytes(d.i)) : new Uint16Array(bytes(d.i)), 1)); return g
}
const panelText = (p: Panel) => p.def.op === 'mul' ? (p.def.n < 1 ? '−' + Math.round((1 - p.def.n) * 100) + '%' : p.def.n < 2 ? '+' + Math.round((p.def.n - 1) * 100) + '%' : 'x' + p.def.n) : p.value > 0 ? '+' + p.value : p.value < 0 ? '−' + -p.value : '0'
const panelColor = (p: Panel) => p.def.op === 'add' ? (p.value < 0 ? 0xff3352 : 0x22b8f0) : p.def.op === 'mul' ? p.def.n < 1 ? 0xff3352 : 0x9a5cff : 0xffa41c

export const SPRITE: Record<TroopId, string> = { bow: 'unit', sword: 'sword', knight: 'knight', mage: 'mage' }
const FOE = { brute: 'brute', shield: 'shield', runner: 'runner', shaman: 'shaman', spear: 'spear', bes: 'x' } as Record<string, string>
/** Größe und Farbe der besonderen Gegner */
const BES = .98, BESFARBE: Record<PlaceId, number> = { damm: 0xff9a2a, dorf: 0xffc05a, friedhof: 0x4dff8a, mine: 0xff5a1e, verlies: 0xff4a3a, burg: 0xff3040 }
/** Bild, Höhe, Größe, Farbe */
const BEUTE: Record<string, [string, number, number, number]> = { bier: ['bier', .9, 1.05, 0xffb52e], suppe: ['kessel', 1.1, 1, 0xff8a3a], horn: ['horn', 1.1, 1.05, 0x8fd8ff], balliste: ['balliste', .8, 1.05, 0xffc42e] }
export class View {
  fx = new Effects(); r: T.WebGLRenderer; scene = new T.Scene(); cam = new T.PerspectiveCamera(55, 1, 2, 110); time = 0; unitsPerPixel = .02; scaleCam = 1; quality = 0; fps = 60; low = 0
  private doors: T.Mesh[] = []; place: PlaceId | '' = ''; private want: PlaceId = 'damm'; private sets: { o: T.InstancedMesh; m: T.MeshBasicMaterial }[] = []; private chaseK = 0; private world = 0xffffff
  private himmel!: T.Mesh; private hu = { karte: { value: null as T.Texture | null }, wolken: { value: null as T.Texture | null }, sky: { value: new T.Color() }, oben: { value: new T.Color() }, licht: { value: new T.Color() }, zeit: { value: 0 }, dunst: { value: .4 }, lauf: { value: 0 }, da: { value: 0 } }
  private S!: Sprites; private G!: Sprites; private scrollers: T.Object3D[] = []; private castle!: T.Mesh; private rags: Rag[] = []
  private boss = new T.Group(); private part: Record<string, T.Mesh> = {}; private bossU = { map: { value: null as T.Texture | null }, flash: { value: 0 }, glow: { value: 0 }, rage: { value: 0 }, amb: { value: new T.Color(1, 1, 1) } }
  private hak = 0; private warm = 0; private trauma = 0; private kick = 0; private camX = 0; private px = 2; private good = 0; private tries = 0; private slow = 0; private count = 0; private worst = 0; private maxPx = 2; private bossFall = 0; private slamT = 1; private roll = 0; private v = new T.Vector3(); private mats: T.MeshBasicMaterial[] = []; private lamp = 1; private gd = 0; private rain = 0; private far = 0; private bogen = new T.Group(); private tuchU = { t: { value: 0 }, weg: { value: 0 }, licht: { value: new T.Color() }, fc: { value: new T.Color() }, fr: { value: new T.Vector2() } }; private O!: Sprites; private R!: Sprites; private guss!: T.Mesh; private gu = { zeit: { value: 0 }, vor: { value: 0 }, lauf: { value: 0 }, breit: { value: .01 } }; private lastD = 0; private tropf = Array.from({ length: 34 }, () => ({ x: 0, z: 0, t: rand(0, .3) })); private steck = Array.from({ length: 160 }, () => ({ x: 0, f: 0, t: 9, r: 0 })); private steckN = 0

  constructor(canvas: HTMLCanvasElement) {
    this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); this.r.outputColorSpace = T.LinearSRGBColorSpace; this.maxPx = Math.min(devicePixelRatio || 1, 3)
    for (let i = 0; i < 170; i++) this.rags.push({ on: false, fall: 0, kind: '', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, vr: 0, t: 0 }); let q = 1; try { q = Math.min(QUALITY.length - 1, Math.max(0, +(localStorage.getItem('funkenheer.q') ?? 1) || 0)) } catch { /* egal */ } this.setQuality(q)
  }
  async load() {
    const [castle, boss, door] = await Promise.all([castleUrl, bossUrl, doorUrl].map(u => loadTexture(u))); await loadSprites()
    const sc = this.scene, G = geo as unknown as { boss: Record<string, Packed>; castle: Packed; door: Packed }, basic = (map: T.Texture) => { const m = new T.MeshBasicMaterial({ map }); this.mats.push(m); return m }
    this.castle = new T.Mesh(unpack(G.castle), basic(castle)); sc.add(this.castle)
    const dg = unpack(G.door), dm = basic(door); dm.side = T.DoubleSide; for (const s of [1, -1]) { const d = new T.Mesh(dg, dm); d.scale.x = s; d.position.set(-2.5 * s, 0, 1); this.castle.add(d); this.doors.push(d) }
    this.bossU.map.value = boss; const bm = new T.ShaderMaterial({ uniforms: this.bossU, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform sampler2D map; uniform vec3 amb; uniform float flash, glow, rage; varying vec2 u; void main(){ vec3 c = texture2D(map, u).rgb * amb; float e = smoothstep(.38, .62, c.r - c.b) * smoothstep(.75, .95, c.r); c += e * glow * vec3(.55, .3, .08); c *= mix(vec3(1.), vec3(1.18, .86, .8), rage); gl_FragColor = vec4(mix(c, vec3(1., .95, .85), flash), 1.); }' })
    for (const [k, d] of Object.entries(G.boss)) { const m = this.part[k] = new T.Mesh(unpack(d), bm); m.position.fromArray(d.o!); this.boss.add(m) } sc.add(this.boss)
    this.hu.wolken.value = await loadTexture(HORIZONT['./gfx/horizont-wolken.webp']); this.hu.wolken.value.wrapS = T.RepeatWrapping
    // Himmel mit Verlauf, ziehenden Wolken und der fernen Landschaft des Ortes
    this.himmel = new T.Mesh(new T.PlaneGeometry(150, 100).translate(0, 46, 0), new T.ShaderMaterial({ uniforms: this.hu, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D karte, wolken; uniform vec3 sky, oben, licht; uniform float zeit, dunst, da, lauf; varying vec2 u;
        void main(){ float y = u.y * 100. - 4.; vec3 c = mix(sky, oben, smoothstep(4., 58., y)); vec2 w = vec2(u.x * 1.7 + zeit * .0035, (y - 12.) / 30.); vec4 k = texture2D(wolken, w); if (w.y > 0. && w.y < 1.) c = mix(c, mix(k.rgb * licht, sky, .45), k.a * .8);
          vec2 h = vec2((u.x - .5) * 1.5 + .5, (y + 3.) / 33.); if (h.x > 0. && h.x < 1. && h.y > 0. && h.y < 1.) { vec4 f = texture2D(karte, h, -.5); c = mix(c, mix(f.rgb * licht, sky, mix(dunst + (1. - dunst) * (1. - smoothstep(0., .3, h.y)) * .75, 1. - (1. - max(dunst, .55)) * smoothstep(.03, .62, h.y), lauf)), f.a * da); } gl_FragColor = vec4(c, 1.); }` })); this.himmel.frustumCulled = false; this.himmel.renderOrder = -5; sc.add(this.himmel)
    this.G = new Sprites(sc, 2400, true, 2); this.S = new Sprites(sc, 4600, false, 5); this.bauBogen(); this.bauSchilder(); this.O = new Sprites(sc, 160, true, 6); this.R = new Sprites(sc, 60, false, 7) // O = Schatten und Zielringe, die auf der Armee liegen; R = Brocken im Flug darüber
    // Regen: jeder Tropfen fällt in der Welt; der Strich zeigt dorthin, wohin er aus Sicht der laufenden Kamera wirklich fliegt
    const N = 420, ra = new Float32Array(N * 16), rq = new Float32Array(N * 8), ri: number[] = []; for (let i = 0; i < N; i++) { const p = [Math.random(), Math.random(), Math.random(), Math.random()]; for (let j = 0; j < 4; j++) { ra.set(p, (i * 4 + j) * 4); rq[(i * 4 + j) * 2] = j & 1 ? 1 : -1; rq[(i * 4 + j) * 2 + 1] = j >> 1 } ri.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3) }
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 12), 3)); rg.setAttribute('a', new T.BufferAttribute(ra, 4)); rg.setAttribute('q', new T.BufferAttribute(rq, 2)); rg.setIndex(ri)
    this.guss = new T.Mesh(rg, new T.ShaderMaterial({ uniforms: this.gu, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `attribute vec4 a; attribute vec2 q; uniform float zeit, vor, lauf, breit; varying float al; varying float ende;
      void main(){ float s = 19. + a.w * 7.; vec3 v = vec2(1.9 + a.w * .8, -s).xyx; v.z = 0.; float y0 = a.y * 15.; float y = mod(y0 - s * zeit, 15.), tief = 50.; vec3 p; p.y = y; p.x = mod(a.x * 24. + v.x * zeit, 24.) - 12.; float zc = -vor + 9.; p.z = zc - mod(zc - a.z * tief, tief);
        vec3 rel = v + vec3(0., 0., lauf * .55); vec3 e = p - rel * (.026 + a.w * .014) * q.y; vec4 A = viewMatrix * vec4(p, 1.), B = viewMatrix * vec4(p - rel * .03, 1.), P = viewMatrix * vec4(e, 1.); vec2 d = normalize(A.xy / A.z - B.xy / B.z + vec2(1e-5, 0.)); P.xy += vec2(-d.y, d.x) * q.x * breit * (.8 + a.w * .5) * max(1., -P.z / 16.);
        ende = q.y; al = (.22 + a.w * .2) * smoothstep(3., 7., -P.z) * (1. - smoothstep(30., 46., -P.z)); gl_Position = projectionMatrix * P; }`,
      fragmentShader: 'varying float al, ende; void main(){ gl_FragColor = vec4(.83, .91, 1., al * (1. - ende * .85)); }' })); this.guss.frustumCulled = false; this.guss.renderOrder = 8; this.guss.visible = false; sc.add(this.guss)
    for (const t of [castle, boss, door, ...textures]) this.r.initTexture(t) // alles vorab auf die Grafikkarte, damit später nichts ruckelt
    this.boss.visible = true; this.G.end(); this.S.end(); this.O.end(); this.R.end(); this.guss.visible = this.bogen.visible = true; this.r.compile(sc, this.cam); this.resize(); this.r.render(sc, this.cam); this.guss.visible = this.bogen.visible = false // einmal alles zeichnen, damit im Spiel nichts zum ersten Mal kommt
  }
  /** Ort wechseln: lädt dessen Bilder und gibt die des vorigen Ortes wieder frei */
  async setPlace(id: PlaceId) {
    this.want = id; if (this.place === id) return
    const Q = PLACES[id], G = geo as unknown as Record<string, Packed>, [road, ground, props, fern, leute] = await Promise.all([...[...Q.tex, HORIZONT[`./gfx/horizont-${id}.webp`]].map(u => loadTexture(u)), loadTexture(GEGNER[`./gfx/gegner-${id}.webp`], true)]); if (this.want !== id || this.place === id) return
    this.r.initTexture(leute); setGegner(id, leute); { const w = WEG[id]; wegU.fleck.value.set(w.fleck); wegU.fleckK.value = w.k; wegU.ton.value.setRGB(w.ton[0], w.ton[1], w.ton[2]); this.fx.luft = w.luft; fogUniforms.lampen.value.forEach((v, i) => { const l = Q.lamps[i]; v.set(l ? l[0] : 99, l ? l[1] : 0) }) } this.hu.karte.value?.dispose(); this.hu.karte.value = fern; this.hu.da.value = 1; road.wrapT = ground.wrapT = T.RepeatWrapping; road.anisotropy = 8; ground.anisotropy = 8; props.anisotropy = 4
    for (const q of this.sets) { this.scene.remove(q.o); q.o.geometry.dispose(); q.o.dispose(); q.m.map?.dispose(); q.m.dispose(); this.mats.splice(this.mats.indexOf(q.m), 1) } this.sets = []; this.scrollers = []
    for (const [g, map] of [[unpack(G['props' + Q.geo]), props], [unpack(G['ground' + Q.geo]), ground], [new T.PlaneGeometry(11.4, P).rotateX(-Math.PI / 2), road]] as const) {
      const m = map === road ? weich(new T.MeshBasicMaterial({ map }), .42, 2.2, .021) : map === ground ? weich(new T.MeshBasicMaterial({ map }), .35, 1.8) : weich(new T.MeshBasicMaterial({ map }), .3, 1.2), o = new T.InstancedMesh(g, m, STUECKE), k = new T.Matrix4(); m.color.set(this.world); for (let i = 0; i < STUECKE; i++) o.setMatrixAt(i, k.makeTranslation(0, 0, P - i * P)); o.frustumCulled = false; this.r.initTexture(map); this.scene.add(o); this.scrollers.push(o); this.sets.push({ o, m }); this.mats.push(m)
    }
    this.stein = steine(unpack(G['props' + Q.geo]), props.image as CanvasImageSource); if (!this.steinMat) { this.steinMat = weich(new T.MeshBasicMaterial({ vertexColors: true }), .3, 1.2); this.mats.push(this.steinMat) } this.steinMat.map = props; this.steinMat.color.set(this.world); this.steinMat.needsUpdate = true; this.place = id; if (this.lv) this.strecke(this.lv)
  }
  private castleOn = true; private stein: Stein[] = []; private steinMat!: T.MeshBasicMaterial; private gassen: T.Mesh | null = null; private lv: Level | null = null
  /** Trennmauern der Strecke aus denselben Steinen wie der Straßenrand des Ortes, fest verbaut vom Start an */
  strecke(L: Level) {
    this.lv = L; if (this.gassen) { this.scene.remove(this.gassen); this.gassen.geometry.dispose(); this.gassen = null } if (!this.stein.length) return
    const pos: number[] = [], uv: number[] = [], col: number[] = []
    for (const e of L.events) if (e.type === 'sign') this.tafel(`${e.danger ? 1 : 0}|${e.text ?? ''}|${e.art ?? ''}`)
    for (const e of L.events) if (e.type === 'fork') for (const x of e.ways === 3 ? [-1.75, 1.75] : [0]) for (let k = Math.floor((e.at - P) / P); k <= (e.at + e.len) / P + 1; k++) for (const q of this.stein) {
      const f = k * P - q.z; if (f < e.at || f > e.at + e.len) continue
      for (let i = 0; i < q.p.length; i += 3) pos.push(x + q.p[i] * (e.ways === 3 ? .72 : 1), q.p[i + 1], q.p[i + 2] - k * P); for (const u of q.u) uv.push(u); for (const u of q.c) col.push(u)
    }
    if (!pos.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); this.gassen = new T.Mesh(g, this.steinMat); this.scene.add(this.gassen)
  }
  setMood(id: MoodId, bossAt: number, tor = true) {
    const m = MOODS[id], c = m.sky; this.scene.background = new T.Color(c); fogUniforms.fc.value.set(c); fogUniforms.fr.value.set(m.fog[0], m.fog[1]); fogUniforms.amb.value.set(m.fig); this.scene.fog = new T.Fog(c, m.fog[0], m.fog[1])
    this.hu.sky.value.set(c); this.hu.licht.value.set(m.world);  { const l = this.hu.licht.value; this.fx.licht = { r: l.r, g: l.g, b: l.b } } this.hu.dunst.value = id === 'nebel' ? .68 : id === 'regen' ? .5 : .3; this.hu.oben.value.set(c).lerp(new T.Color(m.oben), .8); this.castleOn = tor
    this.tuchU.licht.value.set(m.world); this.tuchU.fc.value.set(c); this.tuchU.fr.value.set(m.fog[0], m.fog[1]); this.world = m.world; for (const x of this.mats) x.color.set(m.world); this.bossU.amb.value.set(m.fig); this.lamp = m.lamp; this.rain = m.rain; wegU.pf.value = m.rain; wegU.himmelC.value.set(c).multiply(this.hu.licht.value); fogUniforms.lampe.value = Math.max(0, m.lamp - .5) * .62; this.fx.leafy = m.leaves; this.atCastle = -(bossAt + 32)
  }
  setQuality(q: number) { this.quality = q; try { localStorage.setItem('funkenheer.q', String(q)) } catch { /* egal */ } this.px = Math.min(this.maxPx, QUALITY[q].px); this.fx.amount = QUALITY[q].fx; this.resize() }
  resize() {
    const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.px); this.r.setSize(w, h, false); this.r.getDrawingBufferSize(wegU.bild.value); this.cam.aspect = w / h; this.cam.updateProjectionMatrix()
    this.scaleCam = Math.max(.95, Math.min(1.7, 10.9 / (18 * this.cam.aspect))); this.unitsPerPixel = 2 * 17.3 * this.scaleCam * Math.tan(27.5 * Math.PI / 180) / h
  }
  squad: TroopId[] = ['bow']
  punch(n: number) { this.kick = Math.min(1.3, this.kick + n) }
  /** Kleine Treffer summieren sich nur bis zu einem leichten Zittern, große dürfen kurz mehr */
  shake(n: number) { const v = n * CFG.feel.shake, top = v < .45 ? .34 : .8; this.trauma = Math.max(this.trauma, Math.min(top, this.trauma + v * .7)) }
  tilt(n: number) { this.roll = n }
  bossSlam() { this.slamT = 0 }
  private zack: { x: number; f: number; t: number; s: number; n: number; w: number }[] = []
  /** Felszacken brechen auf ganzer Trefferfläche aus dem Boden */
  zacken(x: number, f: number) { // ein, zwei große Brocken, dazwischen mittlere und kleine, zufällig verteilt mit Mindestabstand. Die Welle läuft von der Mitte nach außen
    const R = CFG.boss.slam.radius, L = 3.5, D: { x: number; f: number; s: number }[] = [], F = [0, 1, 2, 3, 4].sort(() => Math.random() - .5); let nr = 0
    for (const [s, zahl] of [[1.18, 2], [.8, 4], [.5, 7]] as const) for (let i = 0, v = 0; i < zahl && v < 40; v++) {
      const w = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (s > 1 ? .5 : s > .6 ? .84 : .98), q = { x: Math.cos(w) * R * .86 * r, f: Math.sin(w) * L * r, s: s * rand(.84, 1.14) }
      if (D.some(d => Math.hypot(d.x - q.x, d.f - q.f) < (d.s + q.s) * .8)) continue; D.push(q); i++
      this.zack.push({ x: x + q.x, f: f + q.f, t: -.045 * Math.hypot(q.x / R, q.f / L) * 2 - rand(0, .05), s: q.s, n: F[nr++ % 5] * 8, w: rand(0, .5) })
    }
  }
  reset() { this.fx.clear(); this.kick = this.trauma = this.bossFall = this.camX = this.roll = this.far = this.chaseK = 0; this.slamT = 1; this.zack.length = 0; for (const r of this.rags) r.on = false }
  project(x: number, y: number, f: number) { this.v.set(x, y, -f).project(this.cam); return { x: (this.v.x + 1) / 2 * innerWidth, y: (1 - this.v.y) / 2 * innerHeight } }
  ragdoll(kind: string, x: number, f: number, power = 1, vx = rand(-3.5, 3.5)) {
    const r = this.rags.find(r => !r.on) ?? this.rags[Math.floor(Math.random() * this.rags.length)], q = power * rand(.45, 1.35), own = kind in SPRITE, v = own ? SPRITE[kind as TroopId] : kind === 'bes0' ? 'o' : kind === 'bes_dorf0' ? 'o_dorf' : kind.startsWith('bes_') ? 'x_' + kind.slice(4) : FOE[kind] ?? (Math.random() < .5 ? 'g1' : Math.random() < .7 ? 'g0' : 'g2')
    const schwer = kind === 'brute' || kind.startsWith('bes'); Object.assign(r, { on: true, fall: 0, kind: v, x, y: .05, z: -f, vx: vx * q, vy: schwer ? rand(2, 3.6) : rand(4, 9.5) * q, vz: (own ? 1 : -1) * rand(3, 9) * q * (schwer ? .5 : 1), rot: 0, vr: schwer ? rand(-1, 1) : rand(-9, 9), t: 0 }) // die Großen kippen schwer um, statt durch die Luft zu segeln
  }

  /** Startbild: tiefe Kamera, leere Straße, Burg im Blick */
  stage = false; private atCastle = 0; private empty = { units: [], things: [], enemies: [], arrows: [], pickups: [], zones: [], count: 0, dist: 0, boss: null }
  render(g: Game, dt: number, realDt: number) {
    if (this.stage) g = Object.assign(Object.create(g), this.empty) as Game; this.castle.position.z = this.stage ? -40 : this.atCastle
    { const b = this.fx.blitz, u = fogUniforms; u.blitz.value.set(b.x, b.z, Math.max(1, b.r), b.k * .9); u.blitzC.value.set(b.c); u.herbert.value.set(g.x + .4, -(g.dist + g.rz * .35), g.count > 0 && !this.stage ? Math.max(0, this.lamp - .7) * .3 : 0) }
    this.time += dt; zeitU.value = this.time; this.gd = g.dist; const t = this.time, S = this.S, G = this.G; S.begin(); G.begin(); this.O.begin(); this.R.begin()
    this.count++; this.slow += realDt; this.worst = Math.max(this.worst, realDt) // Auflösung und Partikelmenge automatisch senken, wenn das Handy nicht hinterherkommt
    if (this.slow >= 1) { this.fps = Math.round(this.count / this.slow); this.low = Math.round(1 / this.worst); this.worst = 0; this.hak = this.low < 50 ? this.hak + 1 : Math.max(0, this.hak - .12); if ((this.fps < 56 && this.warm++ > 1 || this.hak >= 4) && this.quality < QUALITY.length - 1) { this.setQuality(this.quality + 1); this.warm = this.good = this.hak = 0; this.tries++ } else if (this.fps >= 58 && this.quality > 0 && this.px < this.maxPx && ++this.good > 25 && this.stage /* nie mitten im Lauf, das Umstellen kostet selbst ein Bild */ && this.tries < 3) { this.good = 0; this.setQuality(this.quality - 1) } else if (this.fps >= 56) this.warm = Math.min(this.warm, 1); this.count = 0; this.slow = 0 }

    // ── Armee ──
    const gateF = this.stage || this.castleOn ? -this.castle.position.z - 1 : 1e6, win = !this.stage && g.phase === 'win', gt = win ? g.gate : -1, open = gt < 0 ? 0 : Math.min(1, gt / .28), sw = open * (2 - open) * 1.75 + (gt > .28 ? Math.sin((gt - .28) * 16) * .12 * Math.exp(-(gt - .28) * 5) : 0); this.doors.forEach((d, i) => { d.rotation.y = i ? -sw : sw })
    G.hex(frames.soft[0], 0, .012, -gateF + 1.9, 17, 4.5, 0, 0x0c0814, 1, .62); if (open > 0) for (let i = 0; i < 7; i++) S.hex(frames.white[0], 0, 2.8, -gateF - .7 - i * .8, 5.6, 6.4, 0, 0x07040c, 1, .16 + i * .07, 0, 0) // im Durchgang wird es nach hinten dunkel
    const won = g.phase === 'win' && g.speed < 2, bossT = g.phase === 'boss', lean = Math.max(-.22, Math.min(.22, (g.x - g.targetX) * .22)), F = frames, sh = F.soft[0], k0 = .61, fury = g.fury > 0
    const inGate = g.dist + g.rz * .3 > gateF; if (g.count > 0 && !inGate) G.hex(F.soft[0], g.mx, .012, -g.dist + (g.rb - g.rz) / 2, g.rx * 2.9 + 1, (g.rz + g.rb) * 1.35 + 1, 0, 0x0a2430, 1, .42) // dunkler Grund unter der Armee
    for (const u of g.units) {
      if (u.pop <= 0 || g.dist + u.f > gateF + 5) continue; const ins = Math.max(0, Math.min(1, (g.dist + u.f - gateF) / 4.2)); const p = u.pop, n = SPRITE[u.kind], near = TROOPS[u.kind].melee, hu = Math.sin(u.phase * 9.7) * .055, s = k0 * (.95 + (u.phase * 2.07 % 1) * .1) * (p < 1 ? (p * 1.5 - p * p * .5) * (1 + Math.sin(p * 3.14) * .4) : 1), ph = u.phase / 6.283, z = -(g.dist + u.f) + u.recoil * .14, hit = u.swing < .3 && n !== 'unit'
      const a = won ? F[n + '-cheer'] : hit ? F[n + '-hit'] : bossT && !u.out ? F[n + '-stand'] : n === 'unit' && u.since < .16 ? F['unit-runb'] : F[n + '-run'], sp = won ? 1.1 : bossT && !u.out ? .9 : g.phase === 'ready' ? 1.4 : 2.15, fr = hit ? a[Math.min(a.length - 1, Math.floor(u.swing / .3 * a.length))] : a[Math.floor((t * sp + ph) * a.length) % a.length], b = (.9 + (ph * 7 % 1) * .2) * (1 - ins * .95)
      if (u.kind === 'mage' && u.recoil > .45) S.hex(F.star[0], u.x + .1, 1.5, z - .25, 1.15 * u.recoil, 1.15 * u.recoil, u.phase, g.weapon === 1 || fury ? 0xffa040 : 0x6fc4ff, 1, u.recoil * .8, 1, 1.5)
      const hop = won ? Math.max(0, Math.sin(t * 9 + u.phase)) * .35 : 0; G.put(sh, u.x + .13, .02, z - .05, .98, .66, 0, .05, .03, .1, .58)
      S.put(fr, u.x, hop, z, s * (1 + u.recoil * .06), s * (1 - u.recoil * .08), near && u.out ? 0 : lean, (fury ? b * 1.2 : b) * (1 + hu * 1.6), fury ? b * 1.08 : b, (fury ? b * .8 : b) * (1 - hu), ins > .75 ? (1 - ins) * 4 : 1, 0, u.flash * .75)
    }
    if (g.count > 0 && !inGate) {
      const a = won ? F['captain-cheer'] : bossT ? F['captain-stand'] : F['captain-run'], z = -(g.dist + g.rz * .35), fr = a[Math.floor(t * (won ? 1 : bossT ? .8 : 1.7) * a.length) % a.length], fl = 1 + Math.sin(t * 13) * .08 + Math.sin(t * 7.3) * .06
      G.put(sh, g.x + .2, .02, z, 1.3, .9, 0, .08, .03, .12, .45); S.put(fr, g.x, 0, z, .7, .7, lean, 1.06, 1.06, 1.06, 1, 0, 0, 0, 1.35); const lx = g.x + .72, ly = 1.75; S.hex(F.glow[0], lx, ly, z, 2.1 * fl, 2.1 * fl, 0, 0xffb040, 1, .8, 1, 1.7); G.hex(F.glow[0], g.x + .2, .03, z, 8 * fl, 7 * fl, 0, fury ? 0xffb020 : 0xffa040, 1, (fury ? .75 : .3) * Math.min(1.3, this.lamp), 1)
    }
    if (win && g.level.tor && g.gate < .5 && (g.boss?.t ?? 0) > .7) { const f = g.dist + g.rz * .9 + 1.6 + (g.gate >= 0 ? -g.gate * 5 : 0), sh2 = Math.abs(Math.sin(t * 11)) * .1; G.put(F.soft[0], g.x + .3, .02, -f, 3.4, 6.4, 0, .05, .02, .08, .6 * (g.gate > 0 ? 1 - g.gate * 2 : 1)); S.put(F.ramme[0], g.x, .1 + sh2, -f, 1.05, 1.05, 0, 1.08, 1.08, 1.08, g.gate > 0 ? 1 - g.gate * 2 : 1, 0, 0, 0, .3) }
    this.masse += (g.masse - this.masse) * (1 - Math.exp(-1.2 * realDt)); if (g.phase === 'run' && !this.stage && Math.random() < (Math.max(0, g.flow - .5) + g.masse * 1.6) * dt * 34) { const s = Math.random() < .5 ? -1 : 1; this.fx.dust(g.mx + s * g.rx * rand(.7, 1.1), -g.dist + rand(0, g.rb), 1, 2.2, .6 + g.masse * .5) } // Staub an den Füßen, bei einer großen Armee ringsum
    if (g.ally && !this.stage) this.drawAlly(g); if (g.cart && !this.stage) this.drawCart(g); if (!this.stage) this.drawBeute(g, dt)
    if (fury) this.fx.fury(g.mx, -g.dist, dt, g.rx, (g.rz + g.rb) / 2)

    // ── Gegner ──
    const E = gegner, hier = g.level.place ?? 'damm'
    for (const e of g.enemies) {
      const d = e.f - g.dist, wo = e.art, leer = wo === 'dorf' && !e.mal, X = (leer ? 'o' : 'x') + (wo === hier ? '' : '_' + wo); // leer = Stammträger hat seinen Stamm geworfen und läuft mit bloßen Händen weiter
      if (d > 78) continue
      if (e.kind === 'bes') { // auf einen Blick zu erkennen: Kreis am Boden, bei Trommler und Bannerträger so groß wie die Wirkung
        const c = BESFARBE[wo], kreis = wo === 'damm' || wo === 'burg', ph = g.time / CFG.bes.schlag % 1, tr = wo === 'damm', p = tr ? .35 + .65 * (1 - ph) ** 2 : .8 + Math.sin(t * 4) * .2, k = kreis ? CFG.bes.kreis * 2 : 3; if (e.up >= 0) { G.hex(F.glow[0], e.x, .03, -e.f, k * 1.15, k * (kreis ? 1 : .8), 0, c, 1, (kreis ? .3 : .55) * p, 1); if (kreis) G.hex(F.ring[0], e.x, .035, -e.f, k, k * .92, 0, c, 1, .4 * p, 1); if (tr && e.up === 1) { const w = k * (.15 + .95 * (1 - (1 - ph) ** 2)); G.hex(F.ring[0], e.x, .04, -e.f, w, w * .92, 0, 0xffe2a0, 1, .95 * (1 - ph) ** 1.5, 1) } }
        if (e.up < 1 && !e.mal) { const a = e.up < 0 ? E[X + '-die'] : (E[X + '-auf'] ?? E[X + '-run']), b = e.up < 0 ? Math.min(a.length - 1, Math.floor((e.up + CFG.bes.liegt) * 13)) : Math.min(a.length - 1, Math.floor(e.up * a.length)); G.put(sh, e.x + .1, .02, -e.f, 1.8, 1, 0, .05, .03, .1, .5); G.hex(F.glow[0], e.x, .03, -e.f, 3.4, 2.6, 0, c, 1, .25 + .5 * Math.max(0, 1 + e.up / CFG.bes.liegt), 1); S.put(a[b], e.x, 0, -e.f, BES); continue }
      }
      if (e.up <= 0) { if (d < 34) G.hex(F.glow[0], e.x, .03, -e.f, 1.7, 1.3, 0, 0x5dff9a, 1, .2 + Math.sin(t * 5 + e.phase) * .08, 1); continue }
      if (e.kind === 'bes' && wo === 'damm') { // Trommler: Bild und Takt laufen genau zusammen, das Fell federt bei jedem Schlag
        const a = E[X + '-run'], q = g.time / CFG.bes.schlag, st = Math.max(0, 1 - (q % 1) * 5), f = e.flash; G.put(sh, e.x + .14, .02, -e.f, 2.4, 1.5, 0, .05, .03, .1, .58); S.put(a[Math.floor(q / 2 % 1 * a.length)], e.x, 1.05, -e.f + .9 - f * .12, BES * 1.12 * (1 + st * .1 + f * .1), BES * 1.12 * (1 - st * .1 - f * .08), Math.sin(e.phase * 9) * f * .15, 1, 1, 1, 1, 0, f * .28); if (e.hp < e.max) { const w = 1.5; S.hex(F.white[0], e.x, 3.9, -e.f, w + .14, .28, 0, 0x2b1430, 1, 1, 0, 2); S.hex(F.white[0], e.x - w * (1 - e.hp / e.max) / 2, 3.9, -e.f, w * e.hp / e.max, .16, 0, 0xffb02e, 1, 1, 0, 2.01) }
        continue
      }
      const gu = e.kind === 'guard', br = e.kind === 'brute' || gu, h = e.phase * 13.7 % 1, sm = e.kind === 'shaman', n = gu ? 'brute' : e.kind === 'bes' ? X : FOE[e.kind] ? FOE[e.kind] : h < .66 ? 'g1' : h < .86 ? 'g0' : 'g2', nah = e.awake && (d < 6.5 || e.held > 0) && (e.pose = t + .45) > 0, hit = sm ? e.cast < .7 : !!E[n + '-hit'] && (nah || t < e.pose), fern = e.fern = d > (e.fern ? 16 : 18), fl = e.flash > .9 && t - e.blitz > .34 ? (e.blitz = t, 1) : Math.max(0, 1 - (t - e.blitz) * 7), a = E[n + (hit ? leer && d >= 6.5 && E[n + '-wurf'] ? '-wurf' : '-hit' : fern && E[n + '-runfar'] ? '-runfar' : '-run')], s = (gu ? 1.7 : br ? .98 : e.kind === 'bes' ? BES :  e.kind === 'shield' ? .68 : sm ? .74 : .61) * (1 + fl * .16), z = -e.f - fl * .12, b = .94 + (e.phase * 5 % 1) * .14, hp = g.time % CFG.bes.schlag / CFG.bes.sturm, eis = e.held > .15 && g.time < g.starr, hops = e.mut === 'damm' && hp < 1 ? Math.sin(hp * Math.PI) * .45 : 0 // beim Trommelschlag springt der Trupp gemeinsam vor
      const schlag = gu ? g.zones.find(q => q.owner === e.id) : undefined, holt = schlag && E['brute-hit'] // Wächter holt sichtbar aus, während der Boden reißt
      G.put(sh, e.x + .14, .02, z, gu ? 4.4 : br ? 2.5 : 1, gu ? 3 : br ? 1.7 : .68, 0, .05, .03, .1, .58); if (sm) G.hex(F.glow[0], e.x, .03, z, 3.4, 3.4, 0, 0xa030ff, 1, .7, 1); if (gu) G.hex(F.glow[0], e.x, .03, z, 9, 7, 0, 0xff3a14, 1, .6, 1); S.put(holt ? holt[Math.min(holt.length - 1, Math.floor(schlag!.t / schlag!.dur * holt.length))] : a[Math.floor(((eis ? 0 : t) * (sm ? 1 : hit ? 1.7 : e.kind === 'runner' ? 2.6 : e.awake ? 1.7 : .55) + h * 3) * a.length) % a.length], e.x, hops, z, s, s * (1 - fl * .12) * (e.up < 1 ? .15 + e.up * .85 : 1), Math.sin(e.phase * 9) * fl * .2, eis ? b * .62 : b, eis ? b * .95 : b, eis ? b * 1.5 : b, 1, 0, fl * (gu ? .16 : .62))
      if (e.mut && e.kind !== 'bes') G.hex(F.glow[0], e.x, .032, z, 1.5, 1.1, 0, BESFARBE[e.mut], 1, .55, 1)
      if (br && !gu && e.hp < e.max) { const w = 1.7; S.hex(F.white[0], e.x, 3.1, z, w + .14, .3, 0, 0x2b1430, 1, 1, 0, 2); S.hex(F.white[0], e.x - w * (1 - e.hp / e.max) / 2, 3.1, z, w * e.hp / e.max, .17, 0, 0xff3b4e, 1, 1, 0, 2.01) }
    }
    for (const r of this.rags) if (r.on) {
      r.t += dt; if (r.t > 1.7 || r.z > -g.dist + 9) { r.on = false; continue }
      r.vy -= 23 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; r.rot += r.vr * dt; if (r.y < .02 && r.vy <= 0 && (r.fall || g.bodenlos(r.x, -r.z))) { if (!r.fall) { r.fall = r.t; r.vx *= .3; r.vz *= .3; r.y = 0 } } else if (r.y < .02 && r.vy < 0) { r.y = .02; r.vy *= -.28; r.vx *= .45; r.vz *= .45; r.vr = 0; r.rot *= .4 }
      const a = gegner[r.kind + '-die'], br = r.kind === 'brute', s = br ? .98 : r.kind[0] === 'x' || r.kind[0] === 'o' ? BES * (this.place === 'damm' || r.kind === 'x_damm' ? 1.12 : 1) : .61, al = r.t > 1.15 ? 1 - (r.t - 1.15) / .55 : 1, gr = Math.min(.55, r.t * 1.1), b = 1 - gr * .35
      if (r.fall) { const q = (r.t - r.fall) / .45, k = 1 - q; if (q >= 1) { r.on = false; continue } S.put(a[Math.min(a.length - 1, Math.floor(r.t * (br ? 11 : 17)))], r.x, -q * .5, r.z, s * (.35 + .65 * k), s * (.35 + .65 * k), r.rot, b * k, b * k, b * k, Math.min(1, k * 2), 0, 0, gr, .3); continue } // in der Tiefe verschwunden
      G.put(sh, r.x + .1 + r.y * .5, .02, r.z, s * 1.6, s, 0, .08, .03, .12, .34 * al); S.put(a[Math.min(a.length - 1, Math.floor(r.t * (br ? 11 : 17)))], r.x, r.y, r.z, s, s, r.rot, b, b, b, al, 0, Math.max(0, .9 - r.t * 8), gr, .3)
    }

    if (this.gassen) this.gassen.visible = !this.stage; if (g.chase) this.hunters(g.chase.f, g, dt)
    // ── Pfeile ──
    const ar = F.arrow[0], fl = F.flame[0], sp = F.spark[0]
    const thin = Math.max(.3, Math.min(1, 40 / Math.max(1, g.arrows.length))) // viele Kugeln: jede leuchtet schwächer, sonst wird es ein weißer Fleck
    for (const a of g.arrows) {
      const rot = -Math.atan2(a.vx, a.sp), w = fury ? 3 : a.w, z = -a.f, e = Math.max(0, Math.min(1, a.left / 4.5)), al = Math.min(1, e * 3), ay = .06 + .74 * (1 - (1 - e) ** 2), ln = .62 + .38 * e // zum Ende der Reichweite sinkt der Pfeil zu Boden
      if (a.style === 1) { // Feuerball mit züngelndem Schweif
        const gold = w === 1 || w === 3, K = F[gold ? 'kugelg' : 'kugelb'], c = gold ? 0xe8924a : w === 2 ? 0x9a86d8 : 0x4fa6cf, li = this.hu.licht.value, lr = .5 + .5 * li.r, lg = .5 + .5 * li.g, lb = .5 + .5 * li.b, q = 1 + Math.sin(t * 23 + a.x * 9) * .07, v = w === 2 ? .8 : 1, dick = .74 + .3 * thin, h = .95 + Math.sin(t * 9 + a.x * 5) * .06
        S.put(K[Math.floor(t * 26 + a.x * 31 + 999) % K.length], a.x, h, z, .98 * q * dick * (.45 + .55 * al), 1.12 * dick * (.45 + .55 * al), rot, lr, v * lg, lb, (.66 + .28 * thin) * al, .04 + .16 * thin, 0, 0, 1.2); S.hex(F.glow[0], a.x, h, z, 1.9, 1.9, 0, c, 1, .2 * thin * thin * al, 1, 1.18); G.hex(F.glow[0], a.x, .03, z, 3, 2.8, 0, c, 1, .3 * thin * al, 1)
        if (Math.random() < dt * 5 * thin) this.fx.embers(a.x, .8, z + .9, 1, .12, c); continue
      }
      if (a.style === 2) { const c = [0xd8f4ff, 0xff9a3a, 0xa9c0ff, 0xffd24a][w]; S.hex(F.slash[0], a.x, .75, z, 1.15, .62, rot, c, 1.1, .9 * al, .6, 1.2); continue }
      if (!w) { S.put(ar, a.x, ay, z, .25, 1.05 * ln, rot, 1.04, .96, .84, 1, 0, 0, 0, 1.2); S.put(sp, a.x, ay, z + .8, .12, 1.7 * ln, rot, 1, .9, .7, .34 * al, 1, 0, 0, 1.15); continue }
      const c = w === 1 ? 0xff4a08 : w === 2 ? 0x3f6cff : 0xff8a10, q = .85 + ((a.x * 91 + t * 23) % 1 + 1) % 1 * .3; S.put(ar, a.x, ay, z, .24, 1.05 * ln, rot, w === 2 ? .9 : 1.2, 1.05, w === 2 ? 1.3 : .8, 1, 0, w > 1 ? .35 : .1, 0, 1.2)
      S.hex(fl, a.x, ay, z + .5, .4 * q, (w === 2 ? 1.25 : 1.6) * q * ln, rot, c, 1, (w === 2 ? .62 : .72) * al, .8, 1.21); S.hex(F.glow[0], a.x, ay, z - .32, .34, .34, 0, w === 2 ? 0xbfd2ff : 0xffb050, 1, .6 * al, 1, 1.22)
    }
    for (let i = 0; i < g.matt?.length; i += 2) { const q = this.steck[this.steckN++ % this.steck.length]; q.x = g.matt[i]; q.f = g.matt[i + 1]; q.t = 0; q.r = rand(-.3, .3); if (Math.random() < .12) this.fx.dust(q.x, -q.f, 1, 1.2, .35) } if (g.matt) g.matt.length = 0
    for (const q of this.steck) if (q.t < .9) { q.t += dt; S.put(ar, q.x, .05 + Math.sin(q.t * 60) * .02 * Math.max(0, 1 - q.t * 5), -q.f, .23, .6, q.r, .95, .88, .78, Math.min(1, (.9 - q.t) * 2.5), 0, 0, 0, .3) } // steckt kurz im Boden

    // ── Tore, Fässer, Belohnungen ──
    this.schildN[0] = this.schildN[1] = 0; for (const a of this.schilder) for (const q of a) q.g.visible = false; this.eng = g.things.some(h => h.type === 'fork' && h.sp === 3)
    for (const h of g.things) { const d = h.f - g.dist; if (d < 72 && !(h.type === 'sign' && h.sp)) { if (h.type === 'gates') for (const p of h.panels) this.gate(p, -h.f, d); else if (h.type === 'barrel') this.barrel(h); else this.hazard(h, g) } }
    for (const p of g.pickups) this.pickup(p, g)
    this.lanterns(g); this.fx.update(dt, -g.dist + 9, S, G, g.x, -g.dist - .5)

    // Felszacken: Ort und Größe bleiben vom ersten bis zum letzten Bild gleich, nur der Stein schiebt sich aus der Erde und sinkt wieder ein. Fußpunkt = (x, 0, -f)
    for (let i = this.zack.length - 1; i >= 0; i--) { const q = this.zack[i]; q.t += dt; if (q.t > 3) { this.zack.splice(i, 1); continue } if (q.t < 0) continue
      const t = q.t, e0 = .85 + q.w, b = t < .15 ? Math.floor(t / .03) : t < e0 ? 5 : t < e0 + .45 ? [5, 3, 6, 2, 1][Math.floor((t - e0) / .09)] : 7, heiss = Math.max(0, 1 - t / 1.6), al = t > 2.4 ? 1 - (t - 2.4) / .6 : 1, hoch = b === 7 ? .35 : Math.min(1, t / .1)
      G.put(F.soft[0], q.x + .2, .024, -q.f + .05, 3.6 * q.s, 2.6 * q.s, 0, .05, .02, .04, (.5 + .4 * hoch) * al); if (heiss > 0) G.hex(F.glow[0], q.x, .03, -q.f, 3.4 * q.s, 2.6 * q.s, 0, 0xff5208, 1, .85 * heiss, 1); S.put(F.zacke[q.n + b], q.x, .5 * q.s, -q.f - .5 * q.s, q.s, q.s, 0, 1.12, 1.08, 1.06, al) }
    // ── Warnflächen ──
    for (const z of g.zones) {
      const k = Math.min(1, z.t / z.dur), bl = .55 + Math.max(0, Math.sin(z.t * (14 + k * 16))) * .45
      if (g.ausBoden(z)) { this.erde(z, k); continue }
      this.oben(z, k, bl)
      if (z.kind === 'slam' && z.owner) { const e = g.enemies.find(e => e.id === z.owner), p = (k - .3) / .7; if (e && p > 0) this.R.put(F.eisenkugel[0], e.x + (z.x - e.x) * p, 2.2 * (1 - p) + Math.sin(p * Math.PI) * 5 + .4, -(e.f + (z.f - e.f) * p), .95, .95, t * 9, 1, 1, 1, 1, 0, 0, 0, 2.4) }
      if (z.kind === 'slam') { if (g.boss?.kind === 'fort') { const y = 26 * (1 - k); if (k > .45) this.R.put(F.rock[Math.floor(t * 14) % F.rock.length], z.x, y, -z.f + (1 - k) * -9, 1.05, 1.05, 0, 1, 1, 1, 1, 0, 0, 0, 2.4) } }
      else if (z.kind === 'shot') { const y = (1 - k) * 30; if (k > .25) { this.R.put(F.rock[Math.floor(t * 14) % F.rock.length], z.x, y, -z.f - (1 - k) * 22, .8, .8, 0, 1, 1, 1, 1, 0, 0, 0, 2.4); if (Math.random() < .5) this.fx.embers(z.x, y + 1, -z.f - (1 - k) * 22, 1, .4, 0xff8a3a) } }
      else if (z.kind === 'hex') { const R = z.r * 2.25; G.hex(F.hex[0], z.x, .035, -z.f, R, R, t * 2.4, 0xb42cff, 1.2, .55 + .45 * bl); G.hex(F.disc[0], z.x, .03, -z.f, R * k, R * k, 0, 0xc040ff, 1.2, .7); G.hex(F.glow[0], z.x, .04, -z.f, R * 1.8, R * 1.8, 0, 0x9a20ff, 1, .6 * bl, 1); if (Math.random() < .5) this.fx.embers(z.x, .2, -z.f, 1, z.r * .8, 0xc46bff) }
      else { const w = z.x1 - z.x0; G.hex(F.white[0], (z.x0 + z.x1) / 2, .03, -z.f - 3, w, 16, 0, 0xff1838, 1, .3 * bl + .12); G.hex(F.white[0], (z.x0 + z.x1) / 2, .035, -z.f - 3 - 8 * (1 - k), w, 16 * k, 0, 0xff3a1a, 1.1, .42); for (let i = 0; i < 6; i++) G.hex(F.up[0], (z.x0 + z.x1) / 2, .04, -z.f + 3.5 - i * 2.6, 1.5, 1.5, Math.PI, 0xffd0c0, 1, .75 * bl); G.hex(F.glow[0], z.x < 0 ? z.x1 : z.x0, .05, -z.f - 3, 1.4, 18, 0, 0xff4a2a, 1.2, .8 * bl, 1) }
    }
    this.bogen.visible = !this.castleOn && !this.stage && Math.abs(g.zielF - g.dist - 30) < 62; if (this.bogen.visible) { this.bogen.position.z = -g.zielF; this.tuchU.t.value = t; this.tuchU.weg.value = win ? Math.max(0, Math.min(1, (g.dist - g.zielF + 8) / 6)) : 0 }
    if (!this.castleOn && !this.stage) { const f = g.zielF, d = f - g.dist; if (d < 78 && d > -14) { G.hex(F.glow[0], 0, .03, -f, 14, 6, 0, 0xffc85a, 1, .5, 1); for (const s of [-1, 1]) G.put(F.soft[0], s * 5 + .4, .02, -f, 2, 1.3, 0, .05, .02, .08, .6) } }
    this.drawBoss(g, dt); this.guss.visible = !!this.rain; if (this.rain) { const u = this.gu, v = dt > 0 ? (g.dist - this.lastD) / dt : 0; u.zeit.value += dt; u.vor.value = g.dist; u.lauf.value += (Math.max(0, Math.min(14, v)) - u.lauf.value) * Math.min(1, dt * 6)
      for (const d of this.tropf) { d.t += dt; if (d.t > .3) { d.t = 0; d.x = rand(-7, 7); d.z = -g.dist + rand(-30, 6) } const k = d.t / .3; G.hex(F.ring[0], d.x, .02, d.z, .12 + k * .5, .1 + k * .4, 0, 0xcfe4f5, 1, .5 * (1 - k), .6) } } this.lastD = g.dist; G.end(); S.end(); this.O.end(); this.R.end()
    fogUniforms.vorn.value = this.stage ? 1e6 : g.dist; const base = -Math.floor(g.dist / P) * P; for (const s of this.scrollers) s.position.z = base

    this.hu.zeit.value = t; this.hu.lauf.value = this.stage ? 0 : 1 - this.intro /* im Lauf steckt die Ferne tiefer im Dunst als das Ende der Straße */; this.himmel.position.set(this.camX * .7, 0, -g.dist - 88); this.castle.visible = this.stage || this.castleOn
    // ── Kamera ──
    this.camX += (g.x * .28 - this.camX) * (1 - Math.exp(-6 * dt)); this.trauma = Math.max(0, this.trauma - realDt * 1.7); this.kick *= Math.exp(-7 * realDt); this.roll *= Math.exp(-6 * realDt)
    this.far += ((bossT && g.boss!.kind !== 'horde' ? 1 : 0) - this.far) * (1 - Math.exp(-2.2 * realDt)); this.chaseK += ((g.chase && !this.stage ? 1 : 0) - this.chaseK) * (1 - Math.exp(-2 * realDt)); const ch = this.chaseK, far = this.far, ma = this.stage ? 0 : this.masse, k = this.scaleCam * (1 + ch * .12 + ma * .17), q = this.trauma ** 2 * .5, w = t * 38, z = -Math.min(g.dist, g.phase === 'win' ? Math.max(g.level.bossAt + .5, g.level.tor ? gateF - 13 : 0, g.level.tor ? 0 : g.zielF + 7) : 1e9); this.cam.fov = 55 - this.kick * 4 + (this.stage ? 0 : g.flow * 3.5); this.cam.updateProjectionMatrix()
    this.dive += ((win && (g.boss ? g.boss.t > 1.1 : g.speed < 5) ? 1 : 0) - this.dive) * (1 - Math.exp(-1.5 * realDt)); if (!win) this.dive = 0; const dv = this.dive * this.dive * (3 - 2 * this.dive); this.cam.position.set(this.camX + Math.sin(w) * q, (15 + far * 1.2 - dv * 2.6) * k + Math.sin(w * 1.3 + 1) * q, z + (9.5 + far * 1 + ch * 2.4 + ma * 1.6 - g.flow * .8) * k); this.cam.lookAt(this.camX * .9 + Math.sin(w * .9) * q * .5, far * 1.2 + dv * .5, z - (5.5 + far * 3.6 - ch * 2.2 + dv * 5) * k); this.cam.rotateZ(Math.sin(w * .7) * q * .03 + this.roll); if (this.stage) { this.intro = 1; this.cam.position.set(Math.sin(t * .23) * .5, 4.4, 9); this.cam.lookAt(0, 4.6, -20) } else if (this.intro > 0) { this.intro = Math.max(0, this.intro - realDt / 1.1); const i = this.intro, e = i * i * (3 - 2 * i), p = this.cam.position, q0 = this.cam.quaternion.clone(); p.lerp(this.v.set(0, 3.2, z + 7), e); this.look.position.copy(p); this.look.lookAt(0, 3, z - 20); this.cam.quaternion.copy(q0).slerp(this.look.quaternion, e) } this.r.render(this.scene, this.cam)
  }

  /** Zielbogen als echter Körper: zwei Masten, Querbalken und Stoffbahnen, die im Wind wehen und sich heben, wenn die Armee darunter durchläuft */
  private bauBogen() { const k = this.koerper(), rein = k.rein, holz = k.holz, gold = () => 0xffc42e, dunkel = () => 0x6b4024
    for (const s of [-1, 1]) {
      rein(new T.CylinderGeometry(.21, .28, 5.9, 14, 8), s * 5.15, 2.95, 0, holz); rein(new T.CylinderGeometry(.42, .52, .5, 14), s * 5.15, .25, 0, () => 0x8d8a94); rein(new T.SphereGeometry(.34, 18, 12), s * 5.15, 6.1, 0, gold)
      for (const y of [.95, 4.75]) rein(new T.TorusGeometry(.27, .075, 8, 20).rotateX(Math.PI / 2), s * 5.15, y, 0, gold)
      rein(new T.CylinderGeometry(.09, .09, 1.5, 8), s * 4.62, 4.95, 0, dunkel, s * .8)
      rein(new T.PlaneGeometry(1.5, .75, 10, 4), s * 5.15 + .8, 6.55, 0, () => 0x22b8f0, 0, 2) // Wimpel
    }
    rein(new T.CylinderGeometry(.15, .15, 10.6, 12).rotateZ(Math.PI / 2), 0, 5.4, 0, holz)
    for (let i = 0; i < 12; i++) { const x = -4.49 + i * .816, l = 1.05 + .035 * (x * x) * .8, blau = i % 2 === 0, g = new T.PlaneGeometry(.8, l, 4, 10), p = g.getAttribute('position'); for (let k = 0; k < p.count; k++) if (p.getY(k) < -l / 2 + .02) p.setY(k, p.getY(k) - .3 * (1 - Math.abs(p.getX(k)) / .4)) // Zipfel
      rein(g, x, 5.36 - l / 2, .17, (_, y) => 5.36 - y > l - .04 ? (blau ? 0xffc42e : 0x22b8f0) : blau ? 0x38c4ff : 0xffe08a, 0, 1) }
    this.bogen.add(k.fertig()); this.bogen.visible = false; this.scene.add(this.bogen)
  }
  /** Baukasten für echte Körper mit eingebackenem Licht, damit sie zu den gerenderten Figuren passen */
  private koerper() {
    const P: number[] = [], C: number[] = [], W: number[] = [], sonne = new T.Vector3(-.45, .75, .5).normalize(), col = new T.Color(), nv = new T.Vector3()
    const rein = (g: T.BufferGeometry, x: number, y: number, z: number, farbe: (x: number, y: number, z: number) => number, rot = 0, bahn = 0) => {
      const q = g.index ? g.toNonIndexed() : g; if (rot) q.rotateZ(rot); const p = q.getAttribute('position'), n = q.getAttribute('normal')
      for (let i = 0; i < p.count; i++) { nv.set(n.getX(i), n.getY(i), n.getZ(i)); const X = p.getX(i) + x, Y = p.getY(i) + y, Z = p.getZ(i) + z, l = Math.max(0, nv.dot(sonne)), h = .5 + .5 * nv.y; col.set(farbe(X, Y, Z)); const fuss = .62 + .38 * Math.min(1, Y / 1.6)
        P.push(X, Y, Z); C.push(col.r * (.5 + .16 * h + .6 * l) * fuss, col.g * (.47 + .18 * h + .56 * l) * fuss, col.b * (.56 + .2 * h + .46 * l) * fuss); W.push(bahn ? Math.max(0, 5.35 - Y) : 0, bahn) } }
    const holz = (x: number, y: number) => Math.sin(y * 7 + x * 3) > .55 ? 0x8a5630 : 0x9c6638
    const fertig = () => {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('weh', new T.Float32BufferAttribute(W, 2))
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.tuchU, side: T.DoubleSide, vertexShader: `attribute vec3 color; attribute vec2 weh; uniform float t, weg; uniform vec2 fr; varying vec3 c; varying float fg;
      void main(){ vec3 p = position; c = color; if (weh.y > 1.5) { float a = p.x < 0. ? p.x + 5.15 : p.x - 5.15; float w = sin(a * 3.4 - t * 6.) * .16 * a; p.z += w; p.y += w * .5 - a * .12; c *= 1. + .9 * cos(a * 3.4 - t * 6.) * .22 * min(1., a * 2.); }
        else if (weh.y > .5) { float d = weh.x, f = p.x * 1.7 + t * 2.3; float w = (sin(f) * .5 + sin(p.x * 3.9 - t * 3.1) * .28) * .3 * d; p.z += w - weg * d * .75; p.y += weg * d * (.62 + .1 * sin(f)); c *= .92 + .22 * cos(f) * min(1., d) + .08; }
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; fg = clamp((-mv.z - fr.x) / (fr.y - fr.x), 0., 1.); }`,
      fragmentShader: 'uniform vec3 licht, fc; varying vec3 c; varying float fg; void main(){ gl_FragColor = vec4(mix(c * licht, fc, fg), 1.); }' })); m.frustumCulled = false; return m }
    return { rein, holz, fertig }
  }
  private schilder: { g: T.Group; tafel: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial> }[][] = [[], []]; private tafeln = new Map<string, T.CanvasTexture>(); private schildN = [0, 0]; private eng = false
  /** Wegweiser an Gabelungen: Pfosten, dicke Bretter, oben ein Totenkopf oder ein Banner. Die Tafel nennt Gefahr und Lohn */
  private bauSchilder() {
    for (const b of [0, 1]) for (let n = 0; n < 2; n++) {
      const k = this.koerper(), rein = k.rein, rot = () => 0xc92f3c, blau = () => 0x1f9fd6, rand = b ? () => 0x5c1620 : () => 0x0f5f8a, gold = () => 0xffc42e
      for (const x of [-.95, .95]) { rein(new T.CylinderGeometry(.13, .18, 2.5, 10, 4), x, 1.2, -.25, k.holz); rein(new T.CylinderGeometry(.26, .34, .3, 10), x, .15, -.25, () => 0x8d8a94); rein(new T.SphereGeometry(.17, 12, 8), x, 2.5, -.25, gold) }
      const kipp = (g: T.BufferGeometry) => g.rotateX(-.42); rein(kipp(new T.BoxGeometry(2.75, 1.75, .26)), 0, 1.75, 0, rand); rein(kipp(new T.BoxGeometry(2.5, 1.5, .34)), 0, 1.75, 0, b ? rot : blau); for (const x of [-1.27, 1.27]) for (const y of [-.77, .77]) rein(kipp(new T.SphereGeometry(.09, 8, 6).translate(x, y, .14)), 0, 1.75, 0, gold)
      if (b) { const bein = () => 0xf4ead2, loch = () => 0x2a1020; rein(new T.SphereGeometry(.44, 18, 14).scale(1, .92, .95), 0, 3.02, -.2, bein); rein(new T.BoxGeometry(.46, .24, .4), 0, 2.66, -.08, bein); for (const x of [-.17, .17]) rein(new T.SphereGeometry(.125, 10, 8), x, 3.02, .17, loch); rein(new T.SphereGeometry(.05, 8, 6), 0, 2.85, .22, loch); for (const x of [-1, 1]) rein(new T.ConeGeometry(.12, .5, 8).rotateZ(-x * .9), x * .52, 3.3, -.22, () => 0xd9c9a4) }
      else { rein(new T.CylinderGeometry(.05, .05, 1.1, 8), 0, 3, -.25, k.holz); rein(new T.PlaneGeometry(.95, .5, 8, 3), .48, 3.3, -.25, () => 0x38c4ff) }
      const g = new T.Group(), tafel = new T.Mesh(new T.PlaneGeometry(2.4, 1.4), new T.MeshBasicMaterial({ transparent: true, fog: true, depthWrite: false })); tafel.rotation.x = -.42; tafel.position.set(0, 1.75 + .18 * Math.sin(.42), .18 * Math.cos(.42)); g.add(k.fertig(), tafel); g.visible = false; this.scene.add(g); this.schilder[b].push({ g, tafel }) }
  }
  /** Beschriftung vorab malen, damit im Lauf nichts stockt */
  private tafel(key: string) {
    let x = this.tafeln.get(key); if (x) return x; const [, text, art] = key.split('|'), e = document.createElement('canvas'); e.width = 384; e.height = 224; const c = e.getContext('2d')!, mitte = art ? 252 : 192; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'
    c.font = `${text.length > 3 ? 84 : 138}px Logo, sans-serif`; c.strokeStyle = '#2a1020'; c.lineWidth = 14; c.strokeText(text, mitte, 118); c.fillStyle = art && !key.startsWith('0') ? '#ffd84a' : '#fff'; c.fillText(text, mitte, 118)
    if (art) { c.translate(text.length > 3 ? 68 : 84, 112); c.fillStyle = '#fff3d8'; c.strokeStyle = '#2a1020'; c.lineWidth = 9; const W = Math.PI * 2, voll = () => { c.stroke(); c.fill() }; c.beginPath()
      if (art === 'saege') { for (let i = 0; i < 24; i++) { const a = i / 24 * W, q = i % 2 ? 44 : 64; c.lineTo(Math.cos(a) * q, Math.sin(a) * q) } c.closePath(); voll(); c.fillStyle = '#2a1020'; c.beginPath(); c.arc(0, 0, 14, 0, W); c.fill() }
      else if (art === 'feuer') { c.moveTo(0, -70); c.bezierCurveTo(14, -34, 54, -14, 46, 26); c.bezierCurveTo(40, 62, -40, 62, -46, 26); c.bezierCurveTo(-50, -2, -26, -10, -22, -34); c.bezierCurveTo(-8, -26, 2, -44, 0, -70); c.fillStyle = '#ffb02e'; voll(); c.fillStyle = '#fff3d8'; c.beginPath(); c.ellipse(2, 30, 18, 22, 0, 0, W); c.fill() }
      else if (art === 'fels') { for (const [px, py] of [[-52, 22], [-40, -30], [2, -56], [44, -34], [58, 14], [28, 50], [-26, 52]]) c.lineTo(px, py); c.closePath(); c.fillStyle = '#cfc8d8'; voll(); c.beginPath(); c.moveTo(-40, -30); c.lineTo(4, -8); c.lineTo(44, -34); c.moveTo(4, -8); c.lineTo(0, 50); c.lineWidth = 6; c.stroke() }
      else if (art === 'grab') { c.moveTo(-40, 56); c.lineTo(-40, -14); c.arc(0, -14, 40, Math.PI, 0); c.lineTo(40, 56); c.closePath(); c.fillStyle = '#cfd4d8'; voll(); c.fillStyle = '#2a1020'; c.fillRect(-6, -34, 12, 56); c.fillRect(-22, -18, 44, 12) }
      else if (art === 'holz') { c.lineWidth = 8; c.fillStyle = '#d99a55'; for (const y of [-44, -8, 28]) { c.beginPath(); c.rect(-54, y, 108, 26); voll() } }
      else { const n = art === 'horde' ? [[-30, 20, .62], [30, 20, .62], [0, -16, .7]] : [[0, 0, 1.15]]; for (const [px, py, q] of n) { c.save(); c.translate(px, py); c.scale(q, q); c.fillStyle = '#e8404a'; c.beginPath(); c.moveTo(-44, -8); c.lineTo(-58, -54); c.lineTo(-22, -34); c.lineTo(22, -34); c.lineTo(58, -54); c.lineTo(44, -8); c.arc(0, 6, 44, 0, Math.PI); c.closePath(); voll(); c.fillStyle = '#fff'; for (const o of [-17, 17]) { c.beginPath(); c.arc(o, 4, 11, 0, W); c.fill() } c.restore() } } }
    x = new T.CanvasTexture(e); x.colorSpace = this.r.outputColorSpace; x.anisotropy = 4; this.tafeln.set(key, x); this.r.initTexture(x); return x
  }
  /** Was die Armee trifft, liegt auch über ihr: Schatten bei allem, was von oben kommt, sonst eine dünne Kante */
  private oben(z: Zone, k: number, bl: number) {
    const O = this.O, F = frames, y = 1.05, f = -z.f, t0 = z.t
    if (z.kind === 'slam' || z.kind === 'shot') { const R = z.kind === 'slam' ? CFG.boss.slam.radius * 2.06 : z.r * 2.2, L = z.kind === 'slam' ? 7.2 : R, w = .16 + .84 * k ** .75, d = t0 * (z.kind === 'shot' ? .9 : 0)
      const q = this.hu.licht.value, nacht = Math.max(0, Math.min(1, (.75 - (q.r + q.g + q.b) / 3) * 4)); if (nacht > 0) O.put(F.fels[0], z.x, .3, f, R * w + .16, L * w + .16, d, 1, .62, .5, .62 * nacht * (.35 + .65 * k)) // auf dunklem Boden zusätzlich eine hauchdünne helle Kante
      O.put(F.soft[0], z.x, .3, f, R * w * (1.9 - .7 * k), L * w * (1.9 - .7 * k), 0, .035, .02, .06, .75 * (1 - k * .7)); O.put(F.fels[0], z.x, .3, f, R * w, L * w, d, .035, .02, .06, .04 + .64 * k ** .8 + .4 * nacht * (1 - k)) // ein einziger Schatten über Boden und Armee: beginnt klein und weich, wird größer und schärfer und ist beim Aufprall genau so groß wie der Einschlag
    } else if (z.kind === 'hex') O.hex(F.rim[0], z.x, y, f, z.r * 2.3, z.r * 2.3, 0, 0xb85cff, 1.2, .5 + .4 * bl, .5)
    else { const w = z.x1 - z.x0, c = (z.x0 + z.x1) / 2; O.hex(F.white[0], c, y, f - 3, w, 16, 0, 0xff1838, 1, .1 + .12 * bl); for (const x of [z.x0, z.x1]) O.hex(F.white[0], x, y + .01, f - 3, .09, 16, 0, 0xff5a6a, 1.2, .8) }
  }
  /** Ankündigung von unten: Noch ist der Boden ganz. Kleine Ritze blitzen auf, erst eine, dann immer mehr und schneller, bis kurz vor dem Schlag alle zusammen aufleuchten */
  private erde(z: Zone, k: number) {
    const F = frames, O = this.O, S = this.S, R = CFG.boss.slam.radius, n = 15, t = this.time, voll = Math.max(0, (k - .8) / .2)
    // Dunkler Grund, damit die Glut auf hellen Truppen genauso heraussticht wie auf dem Boden. Klare Kante zeigt die Trefferfläche, die Glut füllt sie von innen: voll = Schlag
    const auf = Math.min(1, k / .12), puls = .5 + .5 * Math.sin(t * (9 + k * 20)), fuell = .12 + .88 * k ** .9
    O.put(F.soft[0], z.x, .26, -z.f, R * 2.7, 9.4, 0, .06, .02, .05, auf * (.5 + .3 * k)); O.put(F.schlund[0], z.x, .265, -z.f, R * 2.16, 7.6, 0, .1, .03, .05, auf * (.46 + .2 * k))
    O.hex(F.schlund[0], z.x, .27, -z.f, R * 2.16 * fuell, 7.6 * fuell, 0, 0xff4a08, 1, auf * (.22 + .22 * k + .2 * voll), .35 + .3 * voll)
    O.hex(F.bruch[0], z.x, .28, -z.f, R * 2.16, 7.6, 0, voll > 0 ? 0xffe9a8 : 0xffa030, 1.2, auf * (.65 + .35 * puls), .35)
    for (let i = 0; i < n; i++) {
      const an = i / n * .6, q = (k - an) * z.dur; if (q < 0) continue // jede Ritze hat ihren eigenen Einsatz
      const rand1 = i % 3 !== 2, w = i * 2.39996 + z.x * 7, r = rand1 ? .88 : .4, x = z.x + Math.cos(w) * R * r, f = z.f + Math.sin(w) * 3.5 * r
      const blitz = Math.max(0, 1 - q / .16), zuck = Math.sin(t * (17 + i % 5 * 4) + i * 1.7) > .25 - k * .5 ? 1 : .25, al = Math.min(1, blitz + zuck * (.4 + .3 * k) + voll), g = .9 + blitz * .7 + voll * .35, dreh = Math.sin(i * 5.3) * .9
      O.hex(F.ritze[i % 4], x, .31, -f, 1.5 * g, .86 * g, dreh, blitz > .4 || voll > .4 ? 0xffe08a : 0xff7a1a, 1.2, al, .25 + .4 * Math.max(blitz, voll)); O.hex(F.glow[0], x, .3, -f, 1.8 * g, 1.5 * g, 0, 0xff5a0a, 1.1, al * .6, .5)
      const h = (.7 + 1.5 * blitz + 1.1 * voll) * (.8 + .2 * Math.sin(t * 31 + i)); S.hex(F.beam[0], x, h / 2 + .1, -f, .38 + .25 * blitz, h, 0, 0xff9a2a, 1, al * .75, .7, 1.6)
    }
    if (Math.random() < .12 + k * .35) this.fx.chips(z.x + rand(-R, R), .15, -z.f + rand(-3.2, 3.2), 1, [4], 2 + k * 3, .45)
  }
  private masse = 0; private dive = 0; private intro = 0; private look = new T.PerspectiveCamera()
  /** Trennmauern zwischen drei Bahnen */
  private drawAlly(g: Game) {
    const a = g.ally!, F = frames, t = this.time, z = -a.f, won = g.phase === 'win' && g.speed < 2, auf = Math.min(1, a.t / CFG.ally.rise), hit = a.swing < .5, geht = a.v > .8, f = won || auf < 1 ? F['giant-cheer'] : hit ? F['giant-hit'] : F['giant-run']; if (a.f > g.gateF - 1) return
    const i = auf < 1 ? Math.min(f.length - 1, Math.floor(auf * f.length)) : hit ? Math.min(f.length - 1, Math.floor(a.swing / .5 * f.length)) : won || geht ? Math.floor(t * (won ? .9 : 1.25) * f.length) % f.length : 0, atem = geht ? 0 : Math.sin(t * 2.6) * .012, s = 2.15, h = hit ? Math.sin(Math.min(1, a.swing / .5) * Math.PI) * .25 : 0
    this.G.put(F.soft[0], a.x + .35, .02, z, 4.4, 3, 0, .05, .03, .1, .7); this.G.hex(F.glow[0], a.x, .03, z, 8, 6, 0, 0x5fd0ff, 1, .45 + .4 * (1 - auf), 1); this.S.put(f[i], a.x + (auf < 1 ? Math.sin(t * 60) * .05 * (1 - auf) : 0), h, z, s * (1 - atem), s * (1 + atem) * (.72 + .28 * Math.min(1, auf * 1.6)), 0, 1.04, 1.06, 1.08, 1, 0, Math.max(0, .55 - a.t), 0, .3)
    if (geht && Math.sin(t * 1.25 * 12.56) > .93) this.fx.dust(a.x, z, 2, 3, .7); if (Math.random() < .12) this.fx.embers(a.x + rand(-1, 1), rand(1, 3), z, 1, .3, 0x9fe8ff)
  }
  /** Bier, Horn und Balliste, solange man sie hat. Und fliegende Bolzen */
  bolzen: { x: number; f: number; tx: number; t: number }[] = []
  private drawBeute(g: Game, dt: number) {
    const F = frames, S = this.S, G = this.G, t = this.time
    if (g.bier > 0) { const k = Math.min(1, g.bier / 2), q = .75 + Math.sin(t * 9) * .25; G.hex(F.glow[0], g.mx, .03, -g.dist, (g.rx + 2.6) * 2.4, (g.rz + g.rb + 4) * 1.5, 0, 0xffb52e, 1, .7 * k * q, 1); if (Math.random() < .5) this.fx.embers(g.mx + rand(-g.rx, g.rx), rand(.6, 1.8), -(g.dist + rand(-g.rb, g.rz)), 1, .5, Math.random() < .4 ? 0xfff6e2 : 0xffb52e) }
    if (g.horn > 0) S.put(F.horn[0], g.x + 1.1, 3.4 + Math.sin(t * 4) * .1, -(g.dist + g.rz * .35), .34, undefined, Math.sin(t * 3) * .12, 1.1, 1.1, 1.1, 1, 0, 0, 0, 2.6)
    const b = g.balliste; if (b && g.phase !== 'win') { const x = g.ballisteX, z = -(g.dist + g.rz * .25), zu = b.cd < .7, r = b.schuss < .18 ? (1 - b.schuss / .18) * .35 : 0, h = g.speed > 1 ? Math.abs(Math.sin(t * 11)) * .05 : 0; G.put(F.soft[0], x + .25, .02, z, 3.2, 2.6, 0, .05, .02, .08, .6); S.put(F.balliste[zu ? 0 : 1], x, .75 + h, z + r, .84, undefined, 0, 1.1, 1.08, 1.05, 1, 0, 0, 0, .8) }
    for (const q of this.bolzen) if ((q.t += dt) < .55) { const d = q.t * 62, k = Math.min(1, d / 10), x = q.x + (q.tx - q.x) * k, z = -(q.f + d), rot = d < 10 ? Math.atan2(q.x - q.tx, 10) : 0; S.hex(F.glow[0], x, .9, z + 1.8, .7, 5, rot, 0xbfeaff, 1, .5, 1, 1.4); S.put(F.bolzen[0], x, .9, z, 1.05, undefined, rot, 1.15, 1.12, 1.1, 1, 0, .1, 0, 1.5) }
  }
  private drawCart(g: Game) {
    const c = g.cart!, F = frames, t = this.time, f = g.dist + g.rz + 1.1, z = -f, w = 2.2, k = c.hp / c.max; this.G.put(F.soft[0], g.x + .2, .02, z, 3.4, 2.2, 0, .05, .02, .08, .6)
    for (const [dx, dz] of [[-.55, 0], [.55, 0], [0, .5]]) this.S.put(F.bomb[0], g.x + dx, .1 + Math.abs(Math.sin(t * 9 + dx)) * .07, z + dz, .74, .74, Math.sin(t * 8 + dx) * .03, 1.08, 1.05, 1.05, 1, 0, 0, 0, .2)
    this.S.hex(F.white[0], g.x, 2.5, z, w + .16, .36, 0, 0x231018, 1, 1, 0, 2.2); this.S.hex(F.white[0], g.x - w * (1 - k) / 2, 2.5, z, w * k, .22, 0, k < .35 ? 0xff3b4e : 0xffc23a, 1, 1, 0, 2.21)
  }
  /** Brocken neben den Bahnen: Riese im Eis oder Truhe */
  private prize(h: Thing) {
    const S = this.S, G = this.G, F = frames, t = this.time, z = -h.f, k = Math.max(0, h.hp / h.max), ice = h.look === 'eis', c = ice ? 0x5fd0ff : 0xffb52e, j = Math.sin(t * 60) * h.bump * .05
    G.put(F.soft[0], h.x + .3, .02, z, 4.4, 3, 0, .05, .02, .08, .6); G.hex(F.glow[0], h.x, .03, z, 7, 6, 0, c, 1, .6 + h.bump * .3, 1); S.hex(F.rays[0], h.x, 2, z, 5.5, 5.5, t * .5, c, 1, .4, 1, -.5)
    S.put(ice ? F.eis[0] : F.barrel[0], h.x + j, 0, z, (ice ? .82 : 1.7) * (1 + h.bump * .03), (ice ? .82 : 1.7) * (1 - h.bump * .03), 0, 1.1, 1.1, 1.1, 1, 0, h.bump * .07); if (k < .7 && Math.random() < .08) this.fx.embers(h.x + rand(-1, 1), rand(.5, 2), z, 1, .4, c)
    S.hex(F.white[0], h.x, 4.2, z, 2.9, .5, 0, 0x231018, 1, .95, 0, 2.5); S.hex(F.white[0], h.x - 1.36 * (1 - k), 4.2, z, 2.72 * k, .32, 0, c, 1, 1, 0, 2.51); S.hex(F.white[0], h.x, 4.2, z, .07, .5, 0, 0xffffff, 1, .9, 0, 2.52); S.text(String(Math.ceil(h.hp)), h.x, .55, z, 1.2 * (1 + h.bump * .18), white, 2.6)
  }
  private gate(p: Panel, z: number, d: number) {
    const S = this.S, G = this.G, F = frames, w = p.x1 - p.x0, x = (p.x0 + p.x1) / 2, c = panelColor(p), b = p.bump, t = this.time, near = d < 26 ? 1 : .7, gold = p.def.op === 'add' && !!p.def.hits && p.value >= (p.def.max ?? 1e9) // über dem Soll: jeder weitere Punkt ist Zugabe
    G.hex(F.glow[0], x, .03, z + .6, w * 1.7, 4.6, 0, c, 1, .75, 1); S.hex(F.pane[0], x, 1.18, z, w - .3, 2.05 * (1 + b * .05), 0, c, 1.02 + b * .5, .9, .05, .9); S.hex(F.pane[0], x, 1.18, z, w - .3, 2.05, 0, c, .5, .28 + Math.sin(t * 3 + x) * .1, 1, .91)
    for (const s of [p.x0 + .1, p.x1 - .1]) S.put(F.post[0], s, 0, z, .82, .82, 0, 1.05, 1.05, 1.05, 1, 0, 0, 0, 1.05); S.hex(F.beamwood[0], x, 2.35, z, w - .1, .3, 0, white, 1, 1, 0, 1.04)
    if (p.def.op === 'weapon') { S.put(F.bow[0], x - .35, 1.25, z, .66 * (1 + b * .2), undefined, Math.sin(t * 3) * .12, 1.15, 1.15, 1.15, 1, 0, 0, 0, 1.6); S.hex(F.up[0], x + 1.1, 1.25 + Math.sin(t * 6) * .12, z, .95, .95, 0, 0xfff2a0, 1, 1, 0, 1.6) }
    else S.text(panelText(p), x, 1.22, z, (w < 3 ? 1.15 : 1.75) * (1 + b * .28) * (near === 1 ? 1 : 1.12), p.value < 0 && p.def.op === 'add' ? 0xffe6e6 : gold ? 0xffe27a : white); if (gold) { S.hex(F.rays[0], x, 1.2, z, 5, 5, t * .8, 0xffc040, 1, .5, 1, .8); if (Math.random() < .25) this.fx.embers(x + rand(-w / 2, w / 2), .6, z, 1, .4, 0xffd060) }
  }
  private barrel(h: Thing) {
    if (h.look === 'eis' || h.look === 'truhe') return this.prize(h); if (h.look === 'kaefig') return this.cage(h); if (h.look) return this.beute(h)
    const S = this.S, G = this.G, F = frames, t = this.time, z = -h.f, s = .98 * (1 + h.bump * .1), sq = .98 * (1 - h.bump * .13), rot = Math.sin(t * 60) * h.bump * .06; G.put(F.soft[0], h.x + .35, .02, z - .1, 2.6, 1.9, 0, .08, .03, .12, .55)
    if (h.bomb) {
      const q = .5 + Math.sin(t * 7) * .5, R = CFG.bomb.radius * 2, k = h.fuse >= 0 ? 1.22 : 1; G.hex(F.rim[0], h.x, .03, z, R, R, t * .4, 0xff5a1a, 1.2, .35 + q * .3, .7); G.hex(F.glow[0], h.x, .03, z, 5, 5, 0, 0xff4a1a, 1, .35 + q * .3, 1)
      S.put(F.bomb[0], h.x, 0, z, s * k, sq * k, rot, 1.08, 1.05, 1.05, 1, 0, h.fuse >= 0 ? .55 : h.bump * .25); const fx = h.x + .32, fy = 2.02; S.hex(F.glow[0], fx, fy, z, 1.3 + q * .3, 1.3 + q * .3, 0, 0xffa030, 1.2, .95, 1, 1.5); S.hex(F.star[1], fx, fy, z, .8, .8, t * 21, 0xffe9a0, 1.3, 1, 1, 1.5); if (Math.random() < .3) this.fx.sparks(fx, fy, z, 1, 3, 0xffd070, .6)
    } else {
      const men = !!h.reward && 'troops' in h.reward, c = men ? 0x4adcff : 0xffb52e; G.hex(F.glow[0], h.x, .03, z, 5.4, 5.4, 0, c, 1, .5, 1); S.put(F.barrel[0], h.x, 0, z, s, sq, rot, 1.05, 1.05, 1.05, 1, 0, h.bump * .3)
      S.hex(F.rays[0], h.x, 2.35, z, 3.3, 3.3, t * .7, c, 1, .55, 1, .9); S.hex(F.glow[0], h.x, 2.3, z, 2.6, 2.6, 0, c, 1, .55, 1, .92); const y = 1.55 + Math.sin(t * 4 + h.x) * .07
      if (men) for (const i of [-1, 1]) { const a = F[SPRITE[this.squad[(i + 1) / 2 % this.squad.length | 0]] + '-cheer']; S.put(a[Math.floor((t * .8 + i * .2 + 1) * a.length) % a.length], h.x + i * .34, y, z, .5, .5, 0, 1.1, 1.1, 1.1, 1, 0, 0, 0, 1.3 + i * .01) } else S.put(F.bow[0], h.x, y + .75, z, .78, undefined, Math.sin(t * 2.5) * .2, 1.2, 1.2, 1.2, 1, 0, 0, 0, 1.3)
    }
    S.text(String(Math.max(1, Math.ceil(h.hp))), h.x, .82, z, (h.f - this.gd > 26 ? 1.3 : 1.05) * (1 + h.bump * .24), white, 1.7)
  }
  /** Besondere Beute: Bierfass, Suppenkessel, Kriegshorn, Balliste */
  private beute(h: Thing) {
    const S = this.S, F = frames, t = this.time, z = -h.f, [n, y, s, c] = BEUTE[h.look], j = Math.sin(t * 60) * h.bump * .05, sq = 1 - h.bump * .07; this.G.put(F.soft[0], h.x + .3, .02, z, 3.4, 2.4, 0, .05, .02, .08, .6); this.G.hex(F.glow[0], h.x, .03, z, 6.4, 6.4, 0, c, 1, .75 + Math.sin(t * 4) * .15, 1); S.hex(F.rays[0], h.x, 1.6, z, 5, 5, t * .6, c, 1, .45, 1, -.4)
    S.put(F[n][0], h.x + j, y * s, z, s * (2 - sq), s * sq, 0, 1.08, 1.08, 1.08, 1, 0, h.bump * .22, 0, .4); if (n === 'kessel' && Math.random() < .2) this.fx.smoke(h.x + rand(-.4, .4), 2.4, z, 1, .8, 0xfff0d8, .5, 1.3, .35); if (n === 'horn') S.hex(F.star[1], h.x + .9, 2.3, z, .7 + Math.sin(t * 5) * .2, .7 + Math.sin(t * 5) * .2, t, 0xfff2c0, 1, .8, 1, 1.4)
    S.text(String(Math.max(1, Math.ceil(h.hp))), h.x, 3.1, z, (h.f - this.gd > 26 ? 1.35 : 1.1) * (1 + h.bump * .24), white, 2)
  }
  private cage(h: Thing) {
    const S = this.S, F = frames, t = this.time, z = -h.f, q = 1 + h.bump * .05; this.G.put(F.soft[0], h.x + .3, .02, z, 3.2, 2.2, 0, .05, .02, .08, .6); this.G.hex(F.glow[0], h.x, .03, z, 5.4, 5.4, 0, 0x4adcff, 1, .5, 1)
    for (const i of [-1, 0, 1]) { const a = F[SPRITE[this.squad[(i + 1) % this.squad.length]] + '-cheer']; S.put(a[Math.floor((t * 1.1 + i * .23 + 1) * a.length) % a.length], h.x + i * .5, .12, z - .1, .56, .56, 0, 1, 1, 1, 1, 0, 0, 0, .5) } S.put(F.kaefig[0], h.x + Math.sin(t * 55) * h.bump * .05, 0, z, q, q, 0, 1.05, 1.05, 1.05, 1, 0, h.bump * .25, 0, .1)
    S.text('+' + (h.reward as { troops: number }).troops, h.x, 3.1, z, 1.15, 0x9fefff, 1.7); S.text(String(Math.max(1, Math.ceil(h.hp))), h.x, 1.95, z, .95 * (1 + h.bump * .24), white, 1.7)
  }
  /** Seelensturm: eine Wand aus Geistern, die von hinten aufholt */
  private hunters(f: number, g: Game, dt: number) {
    const S = this.S, G = this.G, F = frames, t = this.time, a = F['sword-run'], z = -f
    G.hex(F.white[0], 0, .03, z + 5, 11, 9, 0, 0x06281f, 1, .7); G.hex(F.glow[0], 0, .035, z, 17, 7, 0, 0x3dffa0, 1, .7, 1)
    for (let i = 0; i < 26; i++) { const r = Math.floor(i / 9), x = (i % 9 - 4) * 1.15 + r * .4 + Math.sin(t * 2 + i) * .2, zz = z + 1 + r * 1.3 + Math.sin(t * 3 + i * 2) * .3; S.put(a[Math.floor((t * 2.4 + i * .31) * a.length) % a.length], x, .15 + Math.abs(Math.sin(t * 4 + i)) * .2, zz, .8, .8, 0, .3, .82, .62, .62, .15) }
    if (Math.random() < dt * 40) this.fx.smoke(rand(-5, 5), rand(.3, 1.5), z + rand(0, 3), 1, 1.6, 0x4fd6a0, .8, 1.4, .4); if (Math.random() < dt * 50) this.fx.embers(rand(-5, 5), rand(.2, 1.5), z + rand(-1, 1), 1, .5, 0x6dffb0); void g
  }
  private hazard(h: Thing, g: Game) {
    const S = this.S, G = this.G, F = frames, t = this.time, z = -h.f, d = h.f - g.dist
    if (h.type === 'log') {
      const f = F.log, k = h.w / 4.4; G.hex(F.white[0], h.x, .02, z + 7.5, h.w, 13, 0, 0xff2038, 1, d < 44 ? .15 + Math.sin(t * 12) * .06 : 0); G.put(F.soft[0], h.x + .3, .025, z - .1, h.w * 1.25, 2.4, 0, .05, .02, .08, .7)
      S.put(f[((Math.floor(-h.f * 2.4) % f.length) + f.length) % f.length], h.x, .75 + Math.abs(Math.sin(h.f * 1.4)) * .1, z + .5, k, 1.1, 0, 1.1, 1.08, 1.05, 1, 0, 0, 0, 1.2); if (h.roll && d < 40 && Math.random() < .5) this.fx.dust(h.x + rand(-h.w / 2, h.w / 2), z - .6, 1, 2, .8)
    } else if (h.type === 'pit' || (h.type === 'platte' && h.bomb)) {
      const l = h.amp, m = z - l / 2, long = l > 8, rim = this.place === 'friedhof' || this.place === 'verlies' ? 0x74788a : 0x5a4030; G.hex(F.white[0], h.x, .016, m, h.w + .36, l + .36, 0, rim, 1, 1); for (let q = 0, n = Math.ceil(l / 4); q < n; q++) G.hex(F.white[0], h.x, .018, z - (q + .5) * l / n, h.w, l / n + (n > 1 ? .7 : 0), 0, 0x050409, 1, 1); G.hex(F.white[0], h.x, .02, z - l + .42, h.w, .84, 0, 0x33313d, 1, 1); G.hex(F.white[0], h.x, .021, z - l + .75, h.w, .2, 0, 0x55566a, 1, 1)
      if (long) { const s = Math.sign(h.x); G.hex(F.white[0], h.x + s * (h.w / 2 - .3), .021, m, .6, l, 0, 0x2b2a36, 1, 1); G.hex(F.white[0], h.x + s * (h.w / 2 - .1), .022, m, .2, l, 0, 0x4d4e5e, 1, 1); for (let q = 1; q < l; q += 1.6) G.hex(F.white[0], h.x + s * (h.w / 2 - .3), .023, z - q, .6, .07, 0, 0x08060c, 1, 1) } else G.hex(F.glow[0], h.x, .03, m, h.w * 1.5, l * 1.5, 0, 0x2fd08a, 1, .3 + Math.sin(t * 2.5 + h.x) * .08, 1); if (Math.random() < .06 && d < 45) this.fx.smoke(h.x + rand(-1, 1), .2, z - rand(0, Math.min(l, 40)), 1, 1.2, 0x7fc9ae, .6, .9, .28)
    } else if (h.type === 'platte') { // hält erst, reißt dann und glüht kurz vor dem Bruch
      const k = h.fuse < 0 ? 0 : 1 - h.fuse / Math.max(.1, h.max), i = k <= 0 ? 0 : k < .5 ? 1 : 2, m = z - h.amp / 2, w = k > .4 ? Math.sin(t * 70) * .05 * k : 0, d2 = .6 - k * .1; G.hex(F.white[0], h.x, .017, m, h.w + .1, h.amp + .1, 0, 0x0d0a12, 1, 1); G.put(F.platte[i], h.x + w, .02, m, h.w / 4.02, h.amp / 4.02, 0, d2, d2 * .94, d2 * .9, 1); if (k > 0) { G.hex(F.glow[0], h.x, .03, m, h.w * 1.5, h.amp * 1.5, 0, 0xff4a1a, 1, .25 + k * .75, 1); if (Math.random() < .4) this.fx.dust(h.x + rand(-h.w / 2, h.w / 2), m + rand(-h.amp / 2, h.amp / 2), 1, 1.4, .5) } else G.hex(F.glow[0], h.x, .025, m, h.w * 1.3, h.amp * 1.3, 0, 0xffa060, 1, .16 + Math.sin(t * 3 + h.f) * .06, 1)
    } else if (h.type === 'gitter') {
      const k = gitterZu(h, g.time), warn = gitterWarn(h, g.time), o = 2.7 * (1 - k * k) + (warn ? Math.sin(t * 60) * .06 : 0), zu = k > .5; G.hex(F.white[0], h.x, .02, z, h.w, 1.3, 0, zu || warn ? 0xff2a10 : 0x1c1016, 1, zu ? .45 : warn ? .3 + Math.sin(t * 40) * .15 : .4); G.put(F.soft[0], h.x + .2, .022, z, h.w * 1.2, 1.8, 0, .05, .02, .08, .35 + .35 * k)
      for (const s of [-1, 1]) S.put(F.post[0], h.x + s * h.w / 2, 0, z, .95, 1.35, 0, .95, .95, 1, 1, 0, 0, 0, .7); S.put(F.gitter[0], h.x, 1.15 + o, z, h.w / 3.15, 1.02, 0, 1.12, 1.1, 1.1, 1, 0, warn ? .18 : 0, 0, .6); S.hex(F.beamwood[0], h.x, 3.75, z, h.w + .5, .42, 0, 0xc8c0d8, 1, 1, 0, .75)
    } else if (h.type === 'axt') { // hängt am Querbalken, der Schatten zeigt genau, wo sie unten ist
      const L = 4.4, dx = h.x - h.cx, a = Math.asin(Math.max(-.92, Math.min(.92, dx / L))), y0 = .9 + .7071 * L, zp = z - .7071 * L, w = h.amp * 2 + 2.2; G.hex(F.white[0], h.cx, .018, z, Math.min(10.2, w), 1.1, 0, 0xff2038, 1, .2 + Math.sin(t * 5) * .05); G.put(F.soft[0], h.x, .024, z, 3.4, 1.8, 0, .05, .02, .08, .85); G.hex(F.glow[0], h.x, .025, z, 4.4, 3, 0, 0xff3a2a, 1, .55, 1)
      for (const s of [-5.3, 5.3]) S.put(F.post[0], s, 0, z, 1.05, 2.1, 0, .9, .9, .95, 1, 0, 0, 0, .3); S.hex(F.beamwood[0], 0, y0, zp, 11, .4, 0, 0xb8a8b8, 1, .95, 0, 3); S.put(F.axt[0], h.cx, y0, zp, L / 3.5, undefined, a, 1.12, 1.1, 1.12, 1, 0, 0, 0, 4.4); if (Math.abs(Math.cos(g.time * h.sp + h.ph)) > .8 && d < 40) S.hex(F.slash[0], h.x - Math.sign(Math.cos(g.time * h.sp + h.ph)) * .5, .9, z, 2.6, 1.1, Math.PI / 2 * Math.sign(Math.cos(g.time * h.sp + h.ph)), 0xdff2ff, 1, .3, .6, 1.4)
    } else if (h.type === 'bruecke' || (h.type === 'wall' && h.look === 'bruecke')) {
      const l = CFG.bruecke.len, z0 = h.type === 'wall' ? z + l : z, m = z0 - l / 2, oben = h.type === 'wall' || (h.bomb && h.max > 0), k = oben ? Math.min(1, (g.time - (h.nah ?? 0)) / .45) : 0, knapp = !h.bomb && h.fuse >= 0 && h.fuse < 1.6, w = knapp ? Math.sin(t * 55) * .06 : 0
      G.hex(F.white[0], 0, .012, m, 13, l + .7, 0, 0x4a4552, 1, 1); G.hex(F.white[0], 0, .014, m, 13, l, 0, 0x0c1c30, 1, 1); for (let i = 0; i < 7; i++) G.hex(F.ring[0], (i * 2.7 + t * .5) % 12 - 6, .016, z0 - 1 - (i * 3.7) % (l - 2), 2.4, .8, 0, 0x4f86b8, 1, .35 + Math.sin(t * 2 + i) * .15, .5)
      if (k < 1) G.put(F.bruecke[0], w, .03, m - (k * l) / 2, 1.92, l / 5 * (1 - k), 0, 1.02, 1, .98, 1); if (knapp) G.hex(F.glow[0], 0, .035, m, 13, l * 1.5, 0, 0xff3a1a, 1, .5 + Math.sin(t * 20) * .3, 1)
      if (k > 0) { const q = h.type === 'wall' ? h.bump : 0; S.put(F.bruecke[1], Math.sin(t * 60) * q * .04, 1.6 * k, z0 - l, 1.94, 1.25 * k, 0, 1.05, 1, .98, 1, 0, q * .16, 0, .5) }
      for (const s of [-5.1, 5.1]) { S.put(F.post[0], s, 0, z0 - l, 1.2, 1.9, 0, .95, .95, 1, 1, 0, 0, 0, .8); if (k < 1 && !(h.bomb && !h.max)) for (let i = 1; i < 6; i++) S.hex(F.beamwood[0], s * .98, 3.4 * (1 - i / 6), z0 - l + i * l / 7 * (1 - k), .16, .6, .5, 0x8d8a9c, 1, 1, 0, .8) }
      if (h.type === 'wall') S.text(String(Math.max(1, Math.ceil(h.hp))), 0, 2, z, 1.8 * (1 + h.bump * .12), white, 1.8); else if (!h.bomb && h.fuse >= 0) S.text(String(Math.ceil(h.fuse)), 0, 3.6, z0 - l, h.fuse < 2 ? 2.3 : 1.7, h.fuse < 2 ? 0xff8a6a : white, 2)
    } else if (h.type === 'reiter') {
      const ziel = h.sp > 0, k = ziel ? 1 - h.sp / CFG.reiter.warn : 1; if (!h.bomb) return; if (d > -6) { G.hex(F.white[0], h.x, .022, -(g.dist + 20), h.w, 56, 0, 0xff1838, 1, ziel ? .12 + .14 * k + Math.sin(t * 16) * .06 : .2); for (const s of [-1, 1]) G.hex(F.white[0], h.x + s * h.w / 2, .024, -(g.dist + 20), .1, 56, 0, 0xff6a5a, 1, .8); for (let i = 0; i < 7; i++) G.hex(F.up[0], h.x, .026, -(g.dist + ((40 - i * 7 - t * 16) % 49 + 49) % 49 - 5), 1.4, 1.4, Math.PI, 0xffd0c0, 1, ziel && h.sp > .45 ? .35 : .8) }
      const f = F.reiter, i = ziel ? 0 : Math.floor(t * 15) % f.length, y = 1.6 * 1.45 + (ziel ? Math.abs(Math.sin(t * 7)) * .2 : 0); G.put(F.soft[0], h.x + .3, .027, z, 4.6, 4, 0, .04, .02, .06, .75); S.put(f[i], h.x, y, z, 1.45, undefined, 0, 1.12, 1.08, 1.1, 1, 0, 0, 0, 1.6); if (!ziel && Math.random() < .9) this.fx.dust(h.x + rand(-.8, .8), z - 1.4, 2, 3, 1)
    } else if (h.type === 'wall') {
      G.put(F.soft[0], .3, .02, z - .3, 32, 3, 0, .05, .02, .08, .7); for (let i = -4; i < 8; i++) S.put(F.fence[0], (i - 1.5) * 2.65, 0, z - Math.max(0, Math.abs((i - 1.5) * 2.65) - 5) * .12, .62, 1.7 * (1 - h.bump * .03), Math.sin(t * 60 + i) * h.bump * .012, 1, .96, .96, 1, 0, h.bump * .16); for (const s of [-1, 1]) { const ff = F.fire, k = (t * 1.6 + s * .3 + 1) % 1; S.put(ff[Math.floor(k * ff.length * .7)], s * 5, 3.6 + k * .4, z, .3, .42, 0, 1.1, 1.1, 1, 1, .15, 0, 0, 1); S.hex(F.glow[0], s * 5, 3.6, z, 3.6, 3.6, 0, 0xff8a2a, 1, .7, 1, .9) } S.text(String(Math.max(1, Math.ceil(h.hp))), 0, 2, z, 1.8 * (1 + h.bump * .12), white, 1.8)
    } else if (h.type === 'fork') {
      for (const x of h.sp === 3 ? [-1.75, 1.75] : [0]) { for (let q = 1; q < h.amp; q += 3) { const dd = d + q; if (dd > -9 && dd < 60) G.put(F.soft[0], x + .25, .02, z - q, 1.4, 4, 0, .05, .02, .08, .5) } S.put(F.post[0], x, 0, z + .3, .8, .8, 0, 1.05, 1.05, 1.05, 1, 0, 0, 0, 1.05); S.hex(F.glow[0], x, 2.1, z + .3, 2, 2, 0, 0xffa63a, 1, .5 * this.lamp, 1, 1.1) }
    } else if (h.type === 'sign') {
      G.hex(F.glow[0], h.x, .03, z + 1, 6, 6, 0, h.bomb ? 0xff3040 : 0x40c0ff, 1, .5, 1); G.put(F.soft[0], h.x + .2, .02, z, 1.6, 1, 0, .05, .02, .08, .6); const b = h.bomb ? 1 : 0, q = this.schilder[b][this.schildN[b]++]; if (q) { const n = h.x === 0 || this.eng ? 1.02 : 1.36, e = Math.min(1, Math.max(0, (62 - d) / 8)); q.g.visible = true; q.g.position.set(h.x, 0, z); q.g.rotation.y = -h.x * .05; q.g.scale.setScalar(n * (.6 + .4 * e)); q.tafel.material.map = this.tafel(h.look) }
    } else if (h.type === 'saw') {
      const w = h.amp * 2 + 1.2, cx = Math.max(-4.3, Math.min(4.3, h.cx)); G.hex(F.white[0], cx, .02, z, Math.min(w, 9.6), .34, 0, 0x120c18, 1, .85); G.hex(F.white[0], cx, .022, z, Math.min(w, 9.6) - .2, .1, 0, 0x55506a, 1, .9)
      G.hex(F.glow[0], h.x, .025, z, 5, 5, 0, 0xff3a1a, 1, .5, 1); G.put(F.soft[0], h.x + .25, .024, z - .1, 3.6, 3, 0, .05, .02, .08, .6); S.put(F.saw[0], h.x, .55, z, .98, .98, -t * 17, 1.1, 1.05, 1.05, 1, 0, 0, 0, .2); if (Math.random() < .5 && d < 40) this.fx.sparks(h.x + rand(-1, 1), .3, z + .6, 1, 6, 0xffc65a, .8)
    } else if (h.type === 'rock') {
      G.hex(F.white[0], h.x, .02, z + 7, 2, 12, 0, 0xff2038, 1, d < 44 ? .16 + Math.sin(t * 12) * .06 : 0); G.put(F.soft[0], h.x + .4, .025, z, 3.6, 2.4, 0, .05, .02, .08, .7); const f = F.rock; S.put(f[((Math.floor(h.f * 1.35) % f.length) + f.length) % f.length], h.x, 1.1 + Math.abs(Math.sin(h.f * 1.7)) * .14, z, .98, .98, 0, 1, 1, 1, 1, 0, 0, 0, 1.2); if (h.roll && d < 40 && Math.random() < .35) this.fx.smoke(h.x + rand(-.6, .6), .3, z - .8, 1, .8, 0xb9a48c, .7, 1, .45)
    } else if (h.type === 'fire') {
      const on = fireOn(h, g.time), q = ((g.time + h.ph) / h.sp % 1 + 1) % 1, soon = !on && q > .82, n = Math.max(2, Math.round(h.w / 1.25)), pre = soon ? .5 + Math.sin(t * 40) * .5 : 0
      for (let i = 0; i < n; i++) { const x = h.x + ((i + .5) / n - .5) * h.w; G.put(F.grate[0], x, .02, z, .62, .72, 0, 1, 1, 1, 1); if (on || soon) G.hex(F.glow[0], x, .03, z, 3.4, 3.4, 0, 0xff6a1a, 1, on ? .8 : .5 * pre, 1); if (on && d < 60) { const ff = F.fire, k = (t * 1.9 + i * .37) % 1; S.put(ff[Math.floor(k * ff.length * .42)], x, 1 + k * .8, z, .56, .86, Math.sin(i * 4 + t) * .2, 1.35, 1.2, 1.05, 1, .4, 0, 0, 1.3); S.put(ff[Math.floor(((k + .5) % 1) * ff.length * .42)], x + .15, .8 + (k + .5) % 1 * .9, z, .48, .72, 1.6, 1.35, 1.2, 1.05, 1, .4, 0, 0, 1.31); if (Math.random() < .08) this.fx.embers(x, .8, z, 1, .4) } }
      G.hex(F.white[0], h.x, .018, z, h.w, 2, 0, on || soon ? 0xff2a10 : 0x1c1016, 1, on || soon ? .35 : .5)
    } else if (h.type === 'fence') {
      const n = Math.max(1, Math.round(h.w / 2.4)), e = h.w / n; G.put(F.soft[0], h.x + .3, .02, z - .2, h.w + 1, 1.6, 0, .05, .02, .08, .6); for (let i = 0; i < n; i++) S.put(F.fence[0], h.x + (i - (n - 1) / 2) * e, 0, z, e / 4.5 * 1.02, .92 * (1 - h.bump * .06), Math.sin(t * 60 + i) * h.bump * .015, 1.05, 1.05, 1.05, 1, 0, h.bump * .22)
      S.text(String(Math.max(1, Math.ceil(h.hp))), h.x, 1.5, z, 1.15 * (1 + h.bump * .2), white, 1.8)
    }
  }
  private pickup(p: Pickup, g: Game) {
    const S = this.S, F = frames, t = this.time, { hover, fly } = CFG.pickup, a = Math.min(1, p.t / .16), k = Math.max(0, (p.t - hover) / fly), e = k * k, men = 'troops' in p.reward, was = Object.keys(p.reward)[0], bild = BEUTE[was], x = p.x + (g.x - p.x) * e, y = 1.2 + 2 * (1 - (1 - a) ** 2) - e * 1.8, z = -(p.f + (g.dist - p.f) * e), s = (.6 + a * .7 + Math.sin(Math.min(1, p.t / .25) * Math.PI) * .5) * (1 - e * .45), c = men ? 0x6fe8ff : bild ? bild[3] : 0xffc040
    S.hex(F.rays[0], x, y, z, 5.4 * s, 5.4 * s, t * 1.1, c, .9, .7, 1, 2); S.hex(F.rays[0], x, y, z, 3.4 * s, 3.4 * s, -t * 1.7, c, 1, .4, 1, 2); S.hex(F.glow[0], x, y, z, 3.4 * s, 3.4 * s, 0, c, .8, .6, 1, 2)
    if (men) for (const i of [-1, 1]) { const f = F[SPRITE[this.squad[(i + 1) / 2 % this.squad.length | 0]] + '-cheer']; S.put(f[Math.floor((t * 1.3 + i * .2 + 1) * f.length) % f.length], x + i * .5 * s, y - .8 * s, z, .72 * s, undefined, 0, 1.15, 1.15, 1.15, 1, 0, Math.max(0, .8 - p.t * 5), 0, 2.2) } else if (bild) S.put(F[bild[0]][0], x, y, z, .62 * s, undefined, Math.sin(t * 6) * .15, 1.15, 1.15, 1.15, 1, 0, Math.max(0, .8 - p.t * 5), 0, 2.2); else S.put(F.bow[0], x, y, z, 1.25 * s, undefined, Math.sin(t * 6) * .3, 1.25, 1.25, 1.25, 1, 0, Math.max(0, .8 - p.t * 5), 0, 2.2)
    if (e > 0) this.fx.embers(x, y - .4, z, 1, .3, c)
  }
  private lanterns(g: Game) { // flackerndes Licht an den Laternen
    const F = frames, base = Math.floor(g.dist / P) * P
    for (let i = -1; i < 4; i++) if (this.place) for (const [lx, y, hy] of PLACES[this.place].lamps) { const f = base + i * P + y, d = f - g.dist; if (d < -8 || d > 70) continue; const q = 1 + Math.sin(this.time * 11 + f) * .07 + Math.sin(this.time * 6.1 + f * 3) * .07; this.S.hex(F.glow[0], lx, hy, -f, 3 * q, 3 * q, 0, 0xffa63a, 1.1, Math.min(1, .8 * this.lamp), 1, .5); this.G.hex(F.glow[0], lx * .9, .03, -f, 6.5 * q, 6.5 * q, 0, 0xff9a3a, 1, .34 * this.lamp, 1) }
  }

  private drawKing(g: Game, dt: number) {
    const b = g.boss!, S = this.S, G = this.G, F = frames, t = this.time, z0 = g.zones.find(z => z.kind !== 'hex' && z.kind !== 'shot'); this.slamT = Math.min(1, this.slamT + dt * 2.2); const bild = g.level.end.bild ?? 'king'; let a = F[bild + '-run'], i = Math.floor(t * (b.mode === 'intro' ? 1.3 : .7) * a.length) % a.length, x = b.x, f = b.f, y = 0
    if (b.lunge > 0) f -= Math.sin(b.lunge * Math.PI) * 13 // Sturmlauf durch die Bahn
    if (b.mode === 'dead') { this.bossFall += dt; if (this.bossFall > 2.6) return; a = F[bild + '-die']; i = Math.min(a.length - 1, Math.floor(this.bossFall * 7)) }
    else if (z0) { const k = Math.min(1, z0.t / z0.dur); a = F[bild + (z0.kind === 'half' ? '-spin' : '-hit')]; i = Math.min(a.length - 1, Math.floor(k * k * a.length * (z0.kind === 'half' ? 1 : .62))); y = Math.max(0, k - .75) * 2.4; x += Math.sin(t * 50) * .04 * k; if (z0.kind === 'lane') x += (z0.x - x) * k }
    else if (this.slamT < 1 && b.lunge <= 0) { a = F[bild + '-hit']; i = a.length - 1 } else if (['adds', 'tote', 'hexer', 'elite', 'staemme'].includes(b.mode)) { a = F[bild + '-cast']; i = Math.min(a.length - 1, Math.floor(b.t * 6)) }
    const s = 2.15, w = b.rage ? 1.12 : 1, z = -f; G.put(F.soft[0], x + .7, .02, z - .2, 6.4, 4, 0, .05, .02, .08, .75); G.hex(F.glow[0], x, .03, z, 11, 8, 0, 0xff3a14, 1, b.rage ? .7 : .35, 1)
    S.put(a[i], x, y, z, s * (1 + b.flash * .02), s, 0, w, b.rage ? .92 : 1, b.rage ? .86 : 1, b.mode === 'dead' ? Math.min(1, 2.6 - this.bossFall) : 1, 0, Math.max(0, b.flash - .5) * .5, 0, 1.4); if (b.rage && Math.random() < dt * 30) this.fx.embers(x + rand(-1.8, 1.8), rand(.5, 4), z, 1, .4, 0xff7a2a)
    if (b.lunge > .1) this.fx.dust(x, z, 2, 5, 1.2)
  }
  private drawFort(g: Game, dt: number) {
    const b = g.boss!, dead = b.mode === 'dead', z = -b.f, F = frames, t = this.time, sh = b.flash * .05; if (dead) this.bossFall += dt
    this.G.put(F.soft[0], .4, .02, z - .4, 14, 3.4, 0, .05, .02, .08, .7); this.S.put(F.fort[dead ? 1 : 0], Math.sin(t * 70) * sh, 0, z, 1.02, 1.02 - b.flash * .012, 0, 1.04, b.rage ? .95 : 1.04, b.rage ? .9 : 1.04, 1, 0, Math.max(0, b.flash - .5) * .35, 0, .6)
    if (!dead) for (const s of [-1, 1]) { const ff = F.fire, k = (t * 1.6 + s * .3 + 1) % 1; this.S.put(ff[Math.floor(k * ff.length * .7)], s * 1.98, 6 + k * .5, z, .3, .42, 0, 1.1, 1.1, 1, 1, .15, 0, 0, 1); this.S.hex(F.glow[0], s * 1.98, 6, z, 4, 4, 0, 0xff8a2a, 1, .7, 1, .9) }
    if (!dead && b.hp < b.max * .6 && Math.random() < dt * 9 * (1.2 - b.hp / b.max)) this.fx.fire(rand(-4.6, 4.6), rand(1, 3), z + .4, .3, .7)
  }
  private drawBoss(g: Game, dt: number) {
    if (g.prey) g = Object.assign(Object.create(g), { boss: g.prey }) as Game; if (g.boss && g.boss.kind !== 'grimm') { this.boss.visible = false; if (g.boss.kind === 'king') this.drawKing(g, dt); else if (g.boss.kind === 'fort') this.drawFort(g, dt); return }
    const b = g.boss, B = this.boss, t = this.time, { head, armL, armR, sh1, sh2 } = this.part; B.visible = !!b && this.bossFall < 1.7; if (!b) return
    sh1.visible = b.armor < 1; sh2.visible = b.armor < 2; this.bossU.flash.value = Math.max(0, b.flash - .55) * .5; this.bossU.rage.value += ((b.rage ? 1 : 0) - this.bossU.rage.value) * Math.min(1, dt * 4); this.bossU.glow.value = (b.rage ? 1 : .4) + Math.sin(t * (b.rage ? 11 : 4)) * (b.rage ? .5 : .3)
    B.position.set(b.x, Math.abs(Math.sin(t * (b.mode === 'intro' ? 7 : 2.4))) * (b.mode === 'intro' ? .35 : .08), -b.f); B.rotation.set(0, Math.atan2(g.x - b.x, 14) * .6, 0); B.scale.setScalar(b.rage ? 1.02 : .95); this.slamT = Math.min(1, this.slamT + dt * 2.2)
    let r = Math.sin(t * 2.4) * .12, l = -r, hx = Math.sin(t * 2.4) * .06; const z = g.prey ? undefined : g.zones.find(z => z.kind !== 'hex' && z.kind !== 'shot')
    if (z) { const k = Math.min(1, z.t / z.dur * 1.4), e = k * k * (3 - 2 * k), end = Math.max(0, (z.t - z.dur + .09) / .09); r = -2.5 * e + end * 1.6; l = z.kind === 'half' ? -2.2 * e + end * 1.4 : .25 * e; B.rotation.x = -.16 * e; hx = -.2 * e; B.position.x += Math.sin(t * 50) * .04 * k }
    else if (this.slamT < 1) { const k = this.slamT; r = -.75 * (1 - k * k); l = r * .6; B.rotation.x = .3 * (1 - k); hx = .25 * (1 - k) } else if (b.mode === 'adds') { r = -.5 + Math.sin(t * 20) * .05; l = -.5; hx = -.45 }
    armR.rotation.set(r, 0, .12); armL.rotation.set(l, 0, -.12); head.rotation.set(hx, Math.sin(t * 1.3) * .14, Math.sin(t * 1.9) * .04)
    const F = frames, fx = b.x + Math.sin(B.rotation.y), core = b.mode === 'dead' ? 0 : 1; this.G.put(F.soft[0], b.x + .7, .02, -b.f - .3, 9, 6, 0, .08, .03, .12, .75); this.G.hex(F.glow[0], fx, .03, -b.f + 2, 13, 9, 0, 0xff4a14, 1, (b.rage ? .7 : .35) * core, 1)
    this.S.hex(F.glow[0], fx * 1.02, 2.95, -b.f + 1.2, 3.6 + Math.sin(t * 5) * .4, 3.6, 0, 0xff5a1a, 1.1, (b.rage ? .85 : .5) * core, 1, 1.2)
    if (b.rage && core && Math.random() < dt * 34) this.fx.embers(b.x + rand(-2, 2), rand(1, 4), -b.f + .8, 1, .4, 0xff7a2a)
    if (b.mode === 'dead') {
      this.bossFall += dt; const k = Math.min(1, this.bossFall / .9); B.rotation.x = -1.45 * k * k; B.position.y = -Math.max(0, this.bossFall - 1) * 4
      if (Math.random() < dt * 11 && this.bossFall < 1.3) { const x = b.x + rand(-2.2, 2.2), y = rand(.5, 4.2); this.fx.explosion(x, y, -b.f + 1.2, rand(.8, 1.3)); this.fx.chips(x, y, -b.f + 1, 5, [4, 4, 5], 9, 1.3); this.shake(.3) }
    }
  }
}
