// Kleine Hilfe für die Cloudflare-Schnittstelle
export const NAME = 'heerbert'
export async function cf(weg, { method = 'GET', json, body, darf = false } = {}) {
  const r = await fetch('https://api.cloudflare.com/client/v4' + weg, { method, body: json ? JSON.stringify(json) : body, headers: { ...(json ? { 'content-type': 'application/json' } : {}), ...(process.env.CF_TOKEN ? { authorization: 'Bearer ' + process.env.CF_TOKEN } : {}) } })
  const j = await r.json().catch(() => ({})); if (!r.ok || !j.success) { if (darf) return null; throw Error(`${method} ${weg.replace(/[0-9a-f]{32}/g, '…')}: ${r.status} ${JSON.stringify(j.errors ?? '')}`) } return j.result
}
export async function konto() { const a = await cf('/accounts'); if (a.length !== 1) throw Error(`${a.length} Konten sichtbar, erwartet genau eins`); return a[0].id }
export const datenbank = async acc => (await cf(`/accounts/${acc}/d1/database?name=${NAME}`)).find(d => d.name === NAME)?.uuid
export const frage = async (acc, db, sql, params = []) => (await cf(`/accounts/${acc}/d1/database/${db}/query`, { method: 'POST', json: { sql, params } }))[0].results
