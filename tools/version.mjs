// Neue Spielversion für die App: zählt hoch, baut, legt app/spiel-N.gz und app/version.json an.
// Danach committen und pushen, die Handys laden sie beim nächsten Öffnen.   node tools/version.mjs gross|klein|fix [--gleich]
// v = fortlaufende Nummer für App, Cache und Dateiname. name = was Spieler sehen: groß.klein.fix, z. B. 24.1.2
import { execSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import { gzipSync } from 'node:zlib'; import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs'
process.chdir(new URL('..', import.meta.url).pathname); const f = 'app/version.json', old = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : { v: 0 }, v = process.argv.includes('--gleich') ? Math.max(1, old.v) : old.v + 1
const art = ['gross', 'klein', 'fix'].findIndex(a => process.argv.includes(a)), teile = (old.name ?? old.v + '.0.0').split('.').map(Number); if (art < 0 && !process.argv.includes('--gleich')) throw Error('Bitte gross, klein oder fix angeben')
const name = (art < 0 || process.argv.includes('--gleich') ? teile : teile.map((t, i) => i < art ? t : i === art ? t + 1 : 0)).join('.')
writeFileSync(f, JSON.stringify({ ...old, v, name }))
try { execSync('node tests/bilder.mjs --kurz', { stdio: 'inherit' }); execSync('npm run build', { stdio: 'inherit' }) } catch (e) { writeFileSync(f, JSON.stringify(old)); throw e }
const d = gzipSync(readFileSync('dist/index.html'), { level: 9 }); for (const n of readdirSync('app')) if (/^spiel-\d+\.gz$/.test(n)) unlinkSync('app/' + n)
writeFileSync(`app/spiel-${v}.gz`, d); writeFileSync(f, JSON.stringify({ v, name, sha256: createHash('sha256').update(d).digest('hex') }) + '\n'); console.log(`Version ${name} (Nummer ${v}): ${(d.length / 1e6).toFixed(1)} MB`)
