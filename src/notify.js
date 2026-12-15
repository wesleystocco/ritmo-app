import { checarAgenda } from './pomodoro.js'
/* Lembretes: aparecem e FICAM. O lembrete pendente fica fixo no topo de todas
   as telas, no título da aba e no ícone do app até você responder. Nada some
   sozinho, mas também não se acumula: um por vez, no máximo N por dia. */
import { getState, update, log, nowMin, toMin, DESAFIOS } from './store.js'
import { candidates, baseCtx, ctxFor, missionFor } from './engine.js'
import { learn, chooseStyle } from './brain.js'
import { notifText, riskText, estudoText } from './copy.js'
import { vontadeChegando } from './descobertas.js'

const diasAte = k => Math.round((new Date(k + 'T12:00') - new Date(new Date().toDateString() + ' 12:00')) / 86400e3)
const quandoTxt = n => n <= 0 ? 'hoje' : n === 1 ? 'amanhã' : `em ${n} dias`
// lembrete de estudo mais importante agora: entrega do Moodle, prova chegando ou revisão do dia
export function estudoAgora(s) {
  const h = new Date().getHours()
  if (h < 9 || h > 22) return null
  const abertas = s.tasks.filter(t => t.status === 'aberta' && t.prazo)
  const ent = abertas.filter(t => t.moodleEv && diasAte(t.prazo) <= 1).sort((a, b) => a.prazo.localeCompare(b.prazo))[0]
  if (ent) return { key: 'est-ent-' + ent.id + '-' + s.day, id: ent.id, ev: { tipo: 'entrega', materia: ent.titulo.replace(/ \(.*\)$/, ''), quando: quandoTxt(diasAte(ent.prazo)) } }
  const prova = s.estudos.materias.filter(m => m.prova && diasAte(m.prova) >= 0 && diasAte(m.prova) <= 3).sort((a, b) => a.prova.localeCompare(b.prova))[0]
  if (prova && h >= 11) return { key: 'est-prova-' + prova.id + '-' + s.day, id: abertas.find(t => t.materia === prova.id)?.id || null, ev: { tipo: 'prova', materia: prova.nome, quando: quandoTxt(diasAte(prova.prova)), faltam: prova.topicos.filter(t => !t.feito).length } }
  const rev = abertas.find(t => t.revisao && t.prazo <= s.day)
  if (rev && h >= 14) { const m = s.estudos.materias.find(x => x.id === rev.materia); if (m) return { key: 'est-rev-' + rev.id, id: rev.id, ev: { tipo: 'revisao', materia: m.nome, qtd: Math.min(5, m.perguntas.length || 5) } } }
  return null
}

export function permState() {
  try { return 'Notification' in window ? Notification.permission : 'unsupported' } catch (e) { return 'unsupported' }
}
export async function askPermission() {
  try { if (!('Notification' in window)) return 'unsupported'; return await Notification.requestPermission() } catch (e) { return 'unsupported' }
}
/* App instalado (Android): o service worker mostra a notificação com botões. */
let swReg = null
export async function registerSW() {
  try {
    if (!('serviceWorker' in navigator) || location.protocol !== 'https:' && location.hostname !== 'localhost') return
    swReg = await navigator.serviceWorker.register('./sw.js')
  } catch (e) { swReg = null /* ambiente sem service worker: segue com o lembrete fixo */ }
}
/* aviso simples do sistema (pomodoro, horário de estudo) */
export async function avisoSistema(title, body, tag = 'ritmo-pomodoro') {
  if (permState() !== 'granted') return
  const opts = { body, tag, renotify: true, icon: './icon-192.png', badge: './icon-192.png', vibrate: [200, 80, 200] }
  try { const reg = swReg || (navigator.serviceWorker && await navigator.serviceWorker.getRegistration()); if (reg) { await reg.showNotification(title, opts); return } } catch (e) {}
  try { new Notification(title, opts) } catch (e) { /* sem suporte */ }
}
async function sysNotify(title, body, pend = {}) {
  if (permState() !== 'granted') return
  const opts = { body, tag: 'ritmo-lembrete', renotify: true, requireInteraction: true, icon: './icon-192.png', badge: './icon-192.png',
                 vibrate: [120, 60, 120], data: { id: pend.id || null } }
  try {
    const reg = swReg || (navigator.serviceWorker && await navigator.serviceWorker.getRegistration())
    if (reg) {
      opts.actions = pend.kind === 'risco' ? [{ action: 'ok', title: 'Ok, preparado' }]
        : [{ action: 'comecar', title: 'Começar' }, { action: 'adiar', title: 'Adiar 15 min' }]
      await reg.showNotification(title, opts); return
    }
  } catch (e) {}
  try { const n = new Notification(title, opts); n.onclick = () => { try { window.focus() } catch (e) {} n.close() } } catch (e) { /* sem suporte: o lembrete fixo no app continua */ }
}
export function inQuiet(prefs) {
  const m = nowMin(), a = toMin(prefs.quietIni), b = toMin(prefs.quietFim)
  if (a == null || b == null) return false
  return a > b ? (m >= a || m < b) : (m >= a && m < b)
}

function riskNow(s) {
  // nicotina: previsão feita com os próprios registros de cigarro
  if (s.perfil.desafios.includes('nicotina')) { const v = vontadeChegando(s); if (v) return { key: 'nicotina', d: DESAFIOS.nicotina, h: v.h } }
  const since = Date.now() - 21 * 864e5, m = nowMin()
  for (const key of s.perfil.desafios) {
    const d = DESAFIOS[key]; if (!d || d.tipo === 'travado') continue
    const hours = {}
    s.eventos.forEach(e => { if (e.tipo === 'urge' && e.d === key && e.t >= since) hours[e.h] = (hours[e.h] || 0) + 1 })
    for (const [h, c] of Object.entries(hours)) {
      const start = (+h) * 60
      if (c >= 2 && start - m <= 15 && start - m >= 0) return { key, d, h: +h }
    }
  }
  return null
}

function send(pend) {
  update(s => {
    s.notif.pending = { ...pend, at: Date.now() }
    s.notif.enviadas++; s.notif.last = Date.now()
    s.notif.avisados[pend.avisoKey] = true
    log(s, 'notif', { ref: pend.id, motivo: pend.motivo, style: pend.style })
  })
  sysNotify('RITMO', pend.text, pend)
}

export function tick(force = false) {
  const s = getState()
  if (!s.perfil.onboarded) return
  checarAgenda()
  const p = s.notif.pending
  if (p) {
    // ignorado por 30 min: a rede aprende, manda UM lembrete extra e o cartão continua fixo
    if (!p.ignorada && Date.now() - p.at > 30 * 60000) {
      update(d => {
        d.notif.pending.ignorada = true
        log(d, 'notif_ignorada', { ref: p.id })
        const m = p.id && missionFor(d, p.id)
        if (m) learn(d.brain, ctxFor(d, m, { style: p.style, canal: 'notif' }), 0, d.perfil)
      })
      if (!inQuiet(s.prefs)) sysNotify('Ainda está aqui', p.text, p)
    }
    return
  }
  if (!force && (inQuiet(s.prefs) || s.notif.enviadas >= s.prefs.maxNotif)) return
  const seed = (Date.now() / 60000) | 0
  const cands = candidates(s)
  const fixed = cands.find(c => c.rank === 1 && !s.notif.avisados[c.id])
  if (fixed) return send({ id: fixed.id, kind: fixed.kind, style: fixed.style, motivo: 'horario', avisoKey: fixed.id, text: notifText(fixed, fixed.style, s.perfil, seed) })
  const est = estudoAgora(s)
  if (est && !s.notif.avisados[est.key]) {
    const style = chooseStyle(s.brain, { ...baseCtx(s), kind: 'task', cat: 'Conhecimento', dur: 5 }, s.perfil, 'est' + seed)
    return send({ id: est.id, kind: 'task', style, motivo: 'estudo', avisoKey: est.key, text: estudoText(est.ev, style, s.perfil, seed) })
  }
  const r = riskNow(s)
  if (r && !s.notif.avisados['risco-' + r.key + '-' + r.h]) {
    const style = chooseStyle(s.brain, { ...baseCtx(s), kind: 'petisco', cat: 'Saúde', dur: 5 }, s.perfil, 'risk' + seed)
    const dica = (r.d.dicas || ['largar o celular por 2 minutos'])[seed % (r.d.dicas?.length || 1)]
    return send({ id: null, risco: r.key, kind: 'risco', style, motivo: 'risco', avisoKey: 'risco-' + r.key + '-' + r.h, text: riskText(r.d, dica, style, s.perfil) })
  }
  const base = baseCtx(s), top = cands.filter(c => c.rank < 5)[0]
  const quiet = Date.now() - s.notif.last > 75 * 60000 && base.sinceStart > 90
  if (top && (force || (s.prefs.nudges && quiet && top.p >= 0.45))) {
    send({ id: top.id, kind: top.kind, style: top.style, motivo: force ? 'teste' : 'empurrao', avisoKey: 'n-' + top.id + '-' + new Date().getHours(), text: notifText(top, top.style, s.perfil, seed) })
  }
}

export function dismissRisk() { update(s => { log(s, 'risco_ok', { d: s.notif.pending?.risco }); s.notif.pending = null }) }
