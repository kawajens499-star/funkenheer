// Liest den Textblock aus "Spieldaten teilen" und zeigt je Lauf, was passiert ist.   node tools/spieldaten.ts DATEI
import { readFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'
const m = readFileSync(process.argv[2], 'utf8').replace(/\s/g, '').match(/RB1:([A-Za-z0-9+/=]+):ENDE/); if (!m) throw Error('Kein vollständiger Block gefunden (RB1: … :ENDE)')
const d = JSON.parse(inflateRawSync(Buffer.from(m[1], 'base64')).toString()), J: Record<string, any> = {}
console.log('Stand', JSON.stringify(d.stand), 'Bild', d.bild.join(' x '))
for (const [i, l] of d.laeufe.entries()) {
  console.log(`\n#${i + 1} Level ${l.n}${l.st ? ' Schädel ' + l.st : ''} v${l.v} | ${['verloren', 'GEWONNEN', 'abgebrochen'][l.w]} nach ${l.t} s, Weg ${l.p} %, Finale übrig ${l.b} %, ${l.c} Leute | ${l.tr} ${l.me} ${l.rs}`)
  console.log(`   ${l.f[0]} Bilder/s (tiefster ${l.f[1]}), lenkt ${l.r} % der Zeit | Verluste ${Object.entries(l.l).map(([a, b]) => a + ' ' + b).join(', ') || 'keine'}`)
  const K = []; for (let k = 0; k < l.k.length; k += 9) K.push(`${l.k[k]}m:${l.k[k + 2]}`); console.log('   Leute ' + K.join(' ')); const E = []; for (let k = 0; k < l.e.length; k += 3) E.push(l.e[k] + l.e[k + 1] + (l.e[k + 2] ? '(' + l.e[k + 2] + ')' : '')); console.log('   Ereignisse ' + E.join(' '))
  const q = J[l.n] ??= { n: 0, w: 0, t: 0, r: 0 }; q.n++; q.w += l.w === 1 ? 1 : 0; q.t += l.t; q.r += l.r
}
console.log('\nJe Level: ' + Object.entries(J).map(([n, q]) => `L${n} ${q.w}/${q.n} gewonnen, Ø ${Math.round(q.t / q.n)} s, lenkt ${Math.round(q.r / q.n)} %`).join(' | '))
