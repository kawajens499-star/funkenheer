// Wie schwer ist das Spiel für einen bestimmten Spielstand? Gleiche Truppen, Runen und Zähigkeit wie beim Spieler.   node tests/stand.ts LEVEL SCHÄDEL [bow7+mage4] [kette+zugabe] [camp]
import { levelFor, zaeher } from '../src/hand.ts'
import { newMeta, type Meta } from '../src/config.ts'
import { play, type Bot } from './bots.ts'
const [, , n, st, tr = 'bow7+mage4', ru = 'kette+zugabe', camp = '3', serie = '0'] = process.argv
const m = newMeta(); m.squad = []; for (const x of tr.split('+')) { const k = x.replace(/\d+/, '') as Meta['squad'][0]; m.squad.push(k); m.lv[k] = +x.replace(/\D+/, '') } m.camp = +camp; m.runes = Object.fromEntries(ru.split('+').filter(x => x !== '-').map(k => [k, 1]))
const L = zaeher(levelFor(+n, +st), m, +n, +serie), out: string[] = []
for (const b of ['smart', 'human', 'casual'] as Bot[]) { const R = Array.from({ length: 16 }, (_, i) => play(L, m, b, i + 700)), w = R.filter(r => r.win), foe = R.reduce((s, r) => s + (r.lost.foe ?? 0) + (r.lost.boss ?? 0), 0) / 16; out.push(`${b} ${w.length}/16, übrig ${w.length ? Math.round(w.reduce((s, r) => s + r.count, 0) / w.length) : '-'}, an Gegner ${foe.toFixed(0)}`) }
console.log(`L${n} S${st} Zähigkeit ${L.power.toFixed(2)}: ${out.join(' | ')}`)
