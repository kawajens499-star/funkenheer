// Prüft jedes Einzelbild aller Figuren-Atlanten: Beim Packen bleiben ringsum genau 3 Pixel Rand. Ist irgendwo mehr leer, fehlt ein Stück der Figur. Gefallene dürfen keine Lücke zwischen Körper und Boden haben.
import { createRequire } from 'module'; import { execSync } from 'child_process'; import { readFileSync } from 'fs'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright'), G = new URL('../src/gfx/', import.meta.url).pathname, json = f => JSON.parse(readFileSync(G + f, 'utf8'))
const A = json('atlas.json'), O = json('gegner.json'), L = [['fig', A.figSize, A.fig], ['fx', A.fxSize, A.fx], ...Object.entries(O).map(([k, o]) => ['gegner-' + k, o.size, o.bilder])]
const b = await chromium.launch(), p = await b.newPage(); let zahl = 0, schlecht = 0
for (const [n, size, T] of L) {
  const url = 'data:image/webp;base64,' + readFileSync(G + n + '.webp').toString('base64')
  const r = await p.evaluate(async ({ url, size, T, fx }) => { const i = new Image(); i.src = url; await i.decode(); const W = i.naturalWidth, H = i.naturalHeight, out = []; let z = 0; if (W !== size[0] || H !== size[1]) out.push(`Größe ${W}×${H} statt ${size}`)
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })
    for (const [k, l] of Object.entries(T)) l.forEach(([X, Y, w, h], nr) => { z++; if (X < 0 || Y < 0 || X + w > W || Y + h > H) return out.push(`${k} ${nr} liegt außerhalb`)
      c.width = w; c.height = h; x.drawImage(i, X, Y, w, h, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; let l0 = w, r0 = -1, o0 = h, u0 = -1; for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) if (d[(y * w + q) * 4 + 3] > 0) { if (q < l0) l0 = q; if (q > r0) r0 = q; if (y < o0) o0 = y; if (y > u0) u0 = y }
      if (/-(die|auf)$/.test(k) && !fx) { let leer = 0, max = 0; for (let y = o0; y < u0; y++) { let v = false; for (let q = 0; q < w && !v; q++) v = d[(y * w + q) * 4 + 3] > 40; leer = v ? 0 : leer + 1; max = Math.max(max, leer) } if (max > h * .06) out.push(`${k} ${nr} schwebt: ${max} von ${h} Zeilen Luft in der Figur`) }
      const m = [l0, o0, w - 1 - r0, h - 1 - u0]; if (Math.max(...m) > (fx ? 18 : 9)) out.push(`${k} ${nr} abgeschnitten, Rand links/oben/rechts/unten ${m}`) })
    return { z, out } }, { url, size, T, fx: n === 'fx' })
  zahl += r.z; schlecht += r.out.length; console.log(n, r.z, 'Bilder,', r.out.length, 'schlecht'); for (const o of r.out.slice(0, 200)) if (!process.argv.includes('--kurz')) console.log('   ', o)
}
await b.close(); console.log(schlecht ? `FEHLER: ${schlecht} von ${zahl} Bildern kaputt` : `alles ok, ${zahl} Bilder`); process.exit(schlecht ? 1 : 0)
