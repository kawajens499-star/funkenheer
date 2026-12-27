// Spielstand aus dem Text von „Spieldaten teilen“ lesen. Der Text kommt von außen: es wird nur übernommen, was ein gültiger Wert ist
import { META, RUNES, TROOPS, type RuneId, type TroopId } from './config.ts'
import { ZIELE } from './ziele.ts'
type O = Record<string, unknown>
const zahl = (v: unknown, von: number, bis: number, sonst = von) => typeof v === 'number' && Number.isFinite(v) ? Math.min(bis, Math.max(von, Math.round(v))) : sonst
const ob = (v: unknown): O => v && typeof v === 'object' && !Array.isArray(v) ? v as O : {}, liste = (v: unknown, n = 400): unknown[] => Array.isArray(v) ? v.slice(0, n) : []
const nur = <T extends string>(v: unknown, erlaubt: object) => [...new Set(liste(v))].filter((x): x is T => typeof x === 'string' && Object.hasOwn(erlaubt, x))
export async function lesen(text: string): Promise<O> {
  const m = text.slice(0, 2e6).replace(/\s/g, '').match(/RB1:([A-Za-z0-9+/=]+):ENDE/); if (!m) throw Error(text.includes('RB1:') ? 'Der Text ist nicht vollständig. Kopiere ihn bitte noch einmal ganz.' : 'Das ist kein Spielstand. Der Text beginnt mit „Heerbert Spieldaten“.')
  let roh: O; try { const b = Uint8Array.from(atob(m[1]), c => c.charCodeAt(0)); roh = ob(ob(JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text())).stand) } catch { throw Error('Der Text ist beschädigt. Kopiere ihn bitte noch einmal ganz.') }
  if (roh.fz !== 3 || roh.sr !== 6 || roh.rv !== 2) throw Error('Dieser Spielstand ist zu alt. Teile ihn bitte noch einmal aus der neuen Version.')
  return roh
}
export function sauber(r: O) {
  const lv = ob(r.lv), mit = ob(r.mit), tag = ob(r.tag), fertig = ob(r.fertig), stars = liste(r.stars).map(x => zahl(x, 0, 3)); let d = 0; while (stars[d]) d++
  const squad = nur<TroopId>(r.squad, TROOPS).slice(0, 2)
  return {
    squad: squad.length ? squad : ['bow'] as TroopId[], lv: Object.fromEntries(Object.keys(TROOPS).map(k => [k, zahl(lv[k], 1, META.maxLevel)])) as Record<TroopId, number>, camp: zahl(r.camp, 1, META.maxLevel), runes: {},
    stars, sk: liste(r.sk).map(x => zahl(x, 0, 3)), coins: zahl(r.coins, 0, 1e7), fz: 3, sr: 6, rv: 2, tv: 1, zw: zahl(r.zw, 0, 1), frei: nur<TroopId>(r.frei, TROOPS), mit: { n: zahl(mit.n, 0, 999), k: zahl(mit.k, 0, 60) },
    neu: liste(r.neu, 40).filter((x): x is string => typeof x === 'string' && (/^(platz|sterne|feldzug|ort\d{1,3}|bes(damm|dorf|friedhof|mine|verlies|burg))$/.test(x) || Object.hasOwn(RUNES, x) || Object.hasOwn(TROOPS, x))), cur: zahl(r.cur, 1, d + 1), stufe: zahl(r.stufe, 0, 3), aktiv: nur<RuneId>(r.aktiv, RUNES).slice(0, 3), alt: nur<RuneId>(r.alt, RUNES),
    ruh: zahl(r.ruh, 0, 9), serie: zahl(r.serie, 0, 7), pech: zahl(r.pech, 0, 99), fertig: Object.fromEntries(Object.keys(ZIELE).filter(k => Object.hasOwn(fertig, k)).map(k => [k, zahl(fertig[k], 0, 999)])), tag: { d: zahl(tag.d, 0, 1e8), best: zahl(tag.best, 0, 1e5), sieg: zahl(tag.sieg, 0, 1e8) },
  }
}
