// Liest den Textblock aus "Spieldaten teilen" und zeigt je Lauf, was passiert ist.   node tools/spieldaten.ts DATEI
import { readFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'
const m = readFileSync(process.argv[2], 'utf8').replace(/\s/g, '').match(/RB1:([A-Za-z0-9+/=]+):ENDE/); if (!m) throw Error('Kein vollständiger Block gefunden (RB1: … :ENDE)')
const d = JSON.parse(inflateRawSync(Buffer.from(m[1], 'base64')).toString()), J: Record<string, any> = {}
console.log('Stand', JSON.stringify(d.stand), 'Bild', d.bild.join(' x '), 'Grafikstufe', d.q ?? '?')
for (const [i, l] of d.laeufe.entries()) {
  console.log(`\n#${i + 1} Level ${l.n}${l.st ? ' Schädel ' + l.st : ''} v${l.v} | ${['verloren', 'GEWONNEN', 'abgebrochen'][l.w]} nach ${l.t} s, Weg ${l.p} %, Finale übrig ${l.b} %, ${l.c} Leute | ${l.tr} ${l.me} ${l.rs}`)
  console.log(`   ${l.f[0]} Bilder/s (tiefster ${l.f[1]}), lenkt ${l.r} % der Zeit | Verluste ${Object.entries(l.l).map(([a, b]) => a + ' ' + b).join(', ') || 'keine'}`)
  const K = []; for (let k = 0; k < l.k.length; k += 9) K.push(`${l.k[k]}m:${l.k[k + 2]}`); console.log('   Leute ' + K.join(' ')); const E = []; for (let k = 0; k < l.e.length; k += 3) E.push(l.e[k] + l.e[k + 1] + (l.e[k + 2] ? '(' + l.e[k + 2] + ')' : '')); console.log('   Ereignisse ' + E.join(' '))
  if (l.w3) console.log(`   Start mit ${l.sd}, ${l.w3[0]} Wischer, zusammen ${l.w3[1]} m, schnellster ${l.w3[2]} m/s${l.u !== undefined ? ', Urteil: ' + ['zu leicht', 'gut', 'zu schwer'][l.u + 1] : ''}`)
  if (l.z?.length) console.log('   Tore (Weg: gewählt aus Angebot, zuletzt gelenkt vor … m) ' + l.z.map((z: any[]) => `${z[0]}m: ${z[1] < 0 ? 'keins' : z[4 + z[1]]} aus ${z.slice(4).join('/')} (${z[2]} m)`).join(' | '))
  if (l.o?.length) console.log('   Fässer/Käfige ' + l.o.map((o: number[]) => `${o[0]}m ${['Fass', 'Käfig', 'Eis', 'Truhe'][o[2]]} ${o[3] ? 'liegen gelassen (' + o[3] + ' % heil)' : 'geholt'}`).join(', '))
  if (l.v5?.length) { const V = []; for (let k = 0; k < l.v5.length; k += 3) V.push(`${l.v5[k]}m ${l.v5[k + 1]} -${l.v5[k + 2]}`); console.log('   Verloren bei ' + V.join(', ')) } if (l.pf) console.log('   Perfekt ausgewichen: ' + l.pf)
  if (l.x) { let x = 0; const P = [...l.x].map((ch: string) => x += (ch.charCodeAt(0) - 79) / 10); console.log(`   Spur: links ${Math.round(P.filter(v => v < -1.7).length / P.length * 100)} %, Mitte ${Math.round(P.filter(v => Math.abs(v) <= 1.7).length / P.length * 100)} %, rechts ${Math.round(P.filter(v => v > 1.7).length / P.length * 100)} % | je Sekunde ${P.filter((_, i) => i % 5 === 0).map(v => v.toFixed(0)).join(' ')}`) }
  const q = J[l.n] ??= { n: 0, w: 0, t: 0, r: 0 }; q.n++; q.w += l.w === 1 ? 1 : 0; q.t += l.t; q.r += l.r
}
console.log('\nJe Level: ' + Object.entries(J).map(([n, q]) => `L${n} ${q.w}/${q.n} gewonnen, Ø ${Math.round(q.t / q.n)} s, lenkt ${Math.round(q.r / q.n)} %`).join(' | '))
if (d.taten?.length) console.log('\nZwischendurch: ' + d.taten.map((a: any[]) => `${new Date(a[0] * 6e4).toISOString().slice(5, 16)}+${a[1]}s ${a[2]} ${a[3]}`).join(' | '))
