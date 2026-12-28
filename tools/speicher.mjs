// Richtet den Speicher für Spieldaten bei Cloudflare ein oder bringt ihn auf den neuesten Stand (Wiederholen schadet nicht).   node tools/speicher.mjs
// Den Zugangsschlüssel setzt der Netzproxy der Umgebung ein, sonst steht er in CF_TOKEN. Er gehört nie ins Repo.
import { readFileSync, writeFileSync } from 'node:fs'; import { cf, konto, datenbank, NAME } from './cf.mjs'
const lies = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), acc = await konto()
let db = await datenbank(acc); if (!db) { db = (await cf(`/accounts/${acc}/d1/database`, { method: 'POST', json: { name: NAME, primary_location_hint: 'weur' } })).uuid; console.log('Datenbank angelegt') }
await cf(`/accounts/${acc}/d1/database/${db}/query`, { method: 'POST', json: { sql: lies('speicher/tabelle.sql') } })
const f = new FormData(); f.set('metadata', new Blob([JSON.stringify({ main_module: 'worker.js', compatibility_date: '2026-06-01', bindings: [{ type: 'd1', name: 'DB', id: db }], observability: { enabled: false } })], { type: 'application/json' })); f.set('worker.js', new Blob([lies('speicher/worker.js')], { type: 'application/javascript+module' }), 'worker.js')
await cf(`/accounts/${acc}/workers/scripts/${NAME}`, { method: 'PUT', body: f })
let sub = (await cf(`/accounts/${acc}/workers/subdomain`, { darf: true }))?.subdomain; if (!sub) { sub = 'heerbert-' + Math.random().toString(36).slice(2, 7); await cf(`/accounts/${acc}/workers/subdomain`, { method: 'PUT', json: { subdomain: sub } }) }
await cf(`/accounts/${acc}/workers/scripts/${NAME}/subdomain`, { method: 'POST', json: { enabled: true, previews_enabled: false } })
const url = `https://${NAME}.${sub}.workers.dev`; writeFileSync(new URL('../src/fern.json', import.meta.url), JSON.stringify({ url }) + '\n'); console.log('Speicher bereit:', url)
