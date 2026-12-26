// Aufträge: immer drei gleichzeitig, zählen über alle Läufe weiter. Fertige zahlen aus und machen Platz für den nächsten
export interface Ziel { id: string; soll: number; ist: number; lohn: number }
export const ZIELE: Record<string, { text: (n: number) => string; soll: number[]; lohn: number }> = {
  kill: { text: n => `Besiege ${n} Gegner`, soll: [400, 1200, 3000], lohn: 60 }, ram: { text: n => `Ramme ${n} Horden mit Schwung`, soll: [4, 10, 25], lohn: 60 },
  barrelBreak: { text: n => `Zerschieße ${n} Fässer`, soll: [6, 15, 40], lohn: 50 }, bomb: { text: n => `Sprenge ${n} Pulverfässer`, soll: [3, 8, 20], lohn: 60 },
  perfect: { text: n => `Weiche ${n > 1 ? n + '-mal' : 'einmal'} perfekt aus`, soll: [1, 3, 8], lohn: 80 }, guardDead: { text: n => `Besiege ${n} Wächter`, soll: [1, 4, 10], lohn: 70 },
  gateRam: { text: n => n > 1 ? `Ramme ${n} Burgtore ein` : 'Ramme ein Burgtor ein', soll: [1, 3, 8], lohn: 70 }, gross: { text: n => `Führe ${n} Leute gleichzeitig`, soll: [120, 250, 400], lohn: 80 },
  ally: { text: n => `Befreie ${n > 1 ? n + '-mal' : 'einmal'} den Riesen`, soll: [1, 2, 5], lohn: 90 }, zugabe: { text: n => `Hol ${n} Leute Zugabe aus Toren`, soll: [10, 40, 120], lohn: 60 },
  rein: { text: n => `Gewinne ${n > 1 ? n + '-mal' : 'einmal'} ohne rotes Tor`, soll: [1, 3, 8], lohn: 60 }, stern: { text: n => `Hol ${n} Sterne`, soll: [2, 5, 12], lohn: 60 },
}
/** auf drei auffüllen; stufe steigt, je öfter ein Auftrag schon geschafft wurde */
export function fuellen(z: Ziel[], fertig: Record<string, number>) {
  const frei = Object.keys(ZIELE).filter(k => !z.some(q => q.id === k)).sort((a, b) => (fertig[a] ?? 0) - (fertig[b] ?? 0) || Math.random() - .5)
  while (z.length < 3) { const id = frei.shift()!, s = fertig[id] ?? 0, i = Math.min(2, s), Z = ZIELE[id]; z.push({ id, soll: Math.round(Z.soll[i] * (1 + Math.max(0, s - 2) * .5)), ist: 0, lohn: Z.lohn * (i + 1) }) }
}
