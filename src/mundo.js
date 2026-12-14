/* Contexto do mundo lá fora (clima, luz do dia, feriados), atualizado a cada
   30 min quando há internet. Fica só neste aparelho; a rede usa como sinal. */
import { update } from './store.js'
const KEY = 'ritmo-mundo'
let atual = null
try { atual = JSON.parse(localStorage.getItem(KEY)) } catch (e) { atual = null }
let buscando = false
export async function atualizarMundo(forcar = false) {
  if (buscando || !navigator.onLine) return atual
  if (!forcar && atual && Date.now() - atual.t < 30 * 60000) return atual
  buscando = true
  try {
    const r = await fetch('/api/contexto')
    if (r.ok) {
      atual = { ...(await r.json()), t: Date.now() }
      try { localStorage.setItem(KEY, JSON.stringify(atual)) } catch (e) {}
      // guarda o clima de cada dia (choveu em algum momento?) para as descobertas
      if (atual.temp != null) update(d => {
        d.climaDias ||= {}
        const old = d.climaDias[d.day]
        if (old && old.chuva === (old.chuva || !!atual.chuva)) return
        d.climaDias[d.day] = { chuva: !!(old?.chuva || atual.chuva), temp: Math.round(atual.temp) }
        const ks = Object.keys(d.climaDias).sort(); while (ks.length > 90) delete d.climaDias[ks.shift()]
      })
    }
  } catch (e) { /* sem internet: usa o último conhecido */ }
  buscando = false
  return atual
}
// só vale se for recente (clima de ontem não serve)
export function mundo() { return atual && Date.now() - atual.t < 3 * 3600e3 ? atual : null }
export function iniciarMundo() { atualizarMundo(); setInterval(() => atualizarMundo(), 30 * 60000) }
