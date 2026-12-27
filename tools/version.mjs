// Neue Spielversion für die App: zählt hoch, baut, legt app/spiel-N.gz und app/version.json an.
// Danach committen und pushen, die Handys laden sie beim nächsten Öffnen.   node tools/version.mjs [--gleich]
import { execSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import { gzipSync } from 'node:zlib'; import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs'
process.chdir(new URL('..', import.meta.url).pathname); const f = 'app/version.json', old = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : { v: 0 }, v = process.argv.includes('--gleich') ? Math.max(1, old.v) : old.v + 1
writeFileSync(f, JSON.stringify({ ...old, v }))
try { execSync('node tests/bilder.mjs --kurz', { stdio: 'inherit' }); execSync('npm run build', { stdio: 'inherit' }) } catch (e) { writeFileSync(f, JSON.stringify(old)); throw e }
const d = gzipSync(readFileSync('dist/index.html'), { level: 9 }); for (const n of readdirSync('app')) if (/^spiel-\d+\.gz$/.test(n)) unlinkSync('app/' + n)
writeFileSync(`app/spiel-${v}.gz`, d); writeFileSync(f, JSON.stringify({ v, sha256: createHash('sha256').update(d).digest('hex') }) + '\n'); console.log(`Version ${v}: ${(d.length / 1e6).toFixed(1)} MB`)
