// Sterne messen Können statt Heeresgröße: gezählt werden vermeidbare Treffer (Fallen, rote Tore, Warnflächen), nicht die Verluste im Kampf
import type { Level } from './config.ts'
const GEFAHR = ['bomb', 'rock', 'saw', 'log', 'pit', 'fire', 'fence', 'siege', 'hold', 'guard']
/** Höchstens so viele Treffer für zwei und für drei Sterne. Längere, gefährlichere Level erlauben etwas mehr */
export function grenzen(L: Level): [number, number] {
  const g = L.events.reduce((n, e) => n + (GEFAHR.includes(e.type) ? 1 : 0), 0), drei = 1 + Math.floor(g / 25); return [drei + 2 + Math.floor(g / 8), drei]
}
export const sterne = (L: Level, treffer: number) => { const [zwei, drei] = grenzen(L); return treffer <= drei ? 3 : treffer <= zwei ? 2 : 1 }
