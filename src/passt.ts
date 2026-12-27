// Kein Wort ragt aus seinem Kasten: Ist eine Überschrift, ein Name oder eine Zahl zu breit, wird die Schrift kleiner, noch bevor das Bild gezeichnet wird.
// Greift auch bei schmalen Handys und wenn im Gerät eine größere Schrift eingestellt ist
const WAS = 'h1,h2,b,strong,button>span,.kachel span,.los,.rang small,.naechst small,.regel,.chips span,#chips span,.pick,.kauf,.wahl2 button', mass = document.createRange()
const innen = (e: Element) => { const s = getComputedStyle(e); return e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) }
function passe(e: HTMLElement) {
  if (e.style.fontSize) e.style.fontSize = ''
  for (let i = 0; i < 4; i++) {
    mass.selectNodeContents(e); let w = 0; for (const q of mass.getClientRects()) w = Math.max(w, q.width); if (!w) return // unsichtbar
    const z = e.offsetWidth ? e.getBoundingClientRect().width / e.offsetWidth || 1 : 1, inline = getComputedStyle(e).display === 'inline', kasten = inline ? e.parentElement! : e; let platz = innen(kasten); if (e.parentElement && !inline && getComputedStyle(e).position !== 'absolute') platz = Math.min(platz, innen(e.parentElement)); if (e.matches('.rang b')) platz *= .74 // Zahl im runden Schild
    if (platz <= 0 || w / z <= platz + .5) return; e.style.fontSize = Math.max(9, parseFloat(getComputedStyle(e).fontSize) * platz / (w / z) * .985) + 'px'
  }
}
export function wache(orte: Element[]) {
  const alle = (o: Element) => { if (o.matches(WAS)) passe(o as HTMLElement); for (const e of o.querySelectorAll<HTMLElement>(WAS)) passe(e) }
  const m = new MutationObserver(L => { const S = new Set<Element>(); for (const l of L) { const o = orte.find(o => o.contains(l.target)); if (o && (l.type !== 'attributes' || l.target === o)) S.add(o) } S.forEach(alle) })
  for (const o of orte) m.observe(o, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] })
  const neu = () => orte.forEach(alle); addEventListener('resize', neu); void document.fonts.ready.then(neu)
}
