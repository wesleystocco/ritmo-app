/* Pomodoro: blocos de foco com pausas, e horários de estudo programados.
   O ciclo clássico é 25 min de foco + 5 de pausa, com uma pausa longa a cada 4,
   mas cada pessoa ajusta. Cada bloco de foco vale XP e, se existir um contador
   de estudo, soma os minutos nele sozinho. */
import { getState, update, log, award, toast, setTab, openSheet, uid } from './store.js'
import { chime } from './sound.js'
import { avisoSistema } from './notify.js'


export const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const min = m => m * 60000

export function iniciarPomodoro({ titulo = 'Pomodoro', ciclos, mid = null, agendaId = null } = {}) {
  update(s => {
    const p = s.pomo
    log(s, 'inicio', { ref: 'pomodoro', h: new Date().getHours() })
    award(s, 5, 'Começou um pomodoro', 'Disciplina')
    s.focus = { id: null, titulo, passo: titulo, planned: p.foco, running: true, endAt: Date.now() + min(p.foco), pausedLeft: 0,
                pomo: { fase: 'foco', ciclo: 1, ciclos: ciclos || p.ciclos, mid, agendaId, feitos: 0 } }
  })
  setTab('foco')
}
/* fim de uma fase: foco vira pausa, pausa vira foco, último foco encerra */
export function faseAcabou() {
  const f = getState().focus; if (!f?.pomo) return
  chime()
  let fim = false, txt = ''
  update(s => {
    const p = s.pomo, q = s.focus.pomo
    if (q.fase === 'foco') {
      q.feitos++
      log(s, 'foco', { min: s.focus.planned, ref: 'pomodoro', resultado: 'completo', mid: q.mid })
      award(s, s.focus.planned >= 25 ? 20 : s.focus.planned >= 15 ? 12 : 8, `Pomodoro ${q.ciclo} de ${q.ciclos}`, q.mid ? 'Conhecimento' : 'Disciplina')
      const ct = s.contadores.find(c => c.modelo === 'estudo')
      if (ct) ct.logs.push([Date.now(), s.focus.planned])
      if (q.mid) { const m = s.estudos.materias.find(x => x.id === q.mid); if (m) m.minutos = (m.minutos || 0) + s.focus.planned }
      if (q.ciclo >= q.ciclos) {
        fim = true; award(s, 15, 'Pomodoro completo', 'Disciplina'); s.focus = null; return
      }
      const longa = q.ciclo % 4 === 0
      q.fase = 'pausa'; s.focus.planned = longa ? p.longa : p.pausa
      txt = longa ? `Pausa longa de ${p.longa} min. Levanta, bebe água, olha longe.` : `Pausa de ${p.pausa} min. Sai da tela um pouco.`
    } else {
      q.ciclo++; q.fase = 'foco'; s.focus.planned = p.foco
      txt = `Foco ${q.ciclo} de ${q.ciclos}: ${p.foco} min. Uma coisa só.`
    }
    s.focus.running = true; s.focus.endAt = Date.now() + min(s.focus.planned); s.focus.pausedLeft = 0
  })
  if (fim) { avisoSistema('Pomodoro completo', 'Mandou bem. Descansa um pouco.'); openSheet('pomoFim', { n: f.pomo.ciclos }) }
  else { toast(txt); avisoSistema(getState().focus?.pomo?.fase === 'pausa' ? 'Hora da pausa' : 'Volta ao foco', txt) }
}
export function pularFase() {
  update(s => { if (s.focus?.pomo) { s.focus.endAt = Date.now(); s.focus.running = true; s.focus.pausedLeft = 0 } })
  faseAcabou()
}
export function pararPomodoro() {
  const f = getState().focus; if (!f?.pomo) return
  update(s => {
    const q = s.focus.pomo
    if (q.fase === 'foco') { const feito = (s.focus.planned * 60000 - Math.max(0, s.focus.running ? s.focus.endAt - Date.now() : s.focus.pausedLeft)) / 60000; if (feito >= 1) log(s, 'foco', { min: feito, ref: 'pomodoro', resultado: 'parar', mid: q.mid }) }
    s.focus = null
  })
  toast('Pomodoro encerrado. O que você fez já conta.')
}

/* ---------- horários programados ---------- */
export function proximoAgendado(s, agora = new Date()) {
  let melhor = null
  ;(s.pomo?.agenda || []).filter(a => a.ativo !== false && a.dias.length).forEach(a => {
    const [h, m] = a.hora.split(':').map(Number)
    for (let k = 0; k < 8; k++) {
      const d = new Date(agora); d.setDate(d.getDate() + k); d.setHours(h, m, 0, 0)
      if (a.dias.includes(d.getDay()) && d > agora - min(10)) { if (!melhor || d < melhor.quando) melhor = { a, quando: d }; break }
    }
  })
  return melhor
}
export function checarAgenda() {
  const s = getState(); if (!s.pomo?.agenda?.length) return
  const agora = Date.now()
  s.pomo.agenda.forEach(a => {
    if (a.ativo === false) return
    const [h, m] = a.hora.split(':').map(Number), d = new Date(); d.setHours(h, m, 0, 0)
    const chave = a.id + ':' + s.day
    if (!a.dias.includes(d.getDay()) || agora < d.getTime() || agora > d.getTime() + min(15) || s.pomo.avisados[chave]) return
    update(x => { x.pomo.avisados[chave] = 1; const ks = Object.keys(x.pomo.avisados); if (ks.length > 60) delete x.pomo.avisados[ks[0]] })
    if (s.focus) return
    chime()
    avisoSistema(`Hora de: ${a.titulo}`, `${a.ciclos} pomodoro${a.ciclos > 1 ? 's' : ''} de ${s.pomo.foco} min. Abre o app e começa.`, 'ritmo-agenda')
    openSheet('pomoAgenda', { id: a.id })
  })
}
export function novoHorario(o = {}) { return { id: uid(), titulo: 'Estudar', dias: [1, 2, 3, 4, 5], hora: '19:00', ciclos: 4, mid: null, ativo: true, ...o } }

/* arquivo de calendário: o celular avisa no horário mesmo com o app fechado */
export function baixarCalendario(s) {
  const p = s.pomo, by = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
  const pad = n => String(n).padStart(2, '0')
  const dt = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`
  const dur = a => a.ciclos * p.foco + (a.ciclos - 1) * p.pausa + Math.floor((a.ciclos - 1) / 4) * (p.longa - p.pausa)
  const ev = p.agenda.filter(a => a.ativo !== false && a.dias.length).map(a => {
    const [h, m] = a.hora.split(':').map(Number)
    const ini = new Date(); ini.setHours(h, m, 0, 0)
    while (!a.dias.includes(ini.getDay())) ini.setDate(ini.getDate() + 1)
    const fim = new Date(ini.getTime() + min(dur(a)))
    return ['BEGIN:VEVENT', `UID:${a.id}@ritmo`, `DTSTAMP:${dt(new Date())}`, `DTSTART:${dt(ini)}`, `DTEND:${dt(fim)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${a.dias.map(d => by[d]).join(',')}`, `SUMMARY:${a.titulo} (RITMO · ${a.ciclos} pomodoros)`,
      'DESCRIPTION:Abra o RITMO e toque em Começar.', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${a.titulo}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'].join('\r\n')
  })
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RITMO//Pomodoro//PT', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  const el = document.createElement('a'); el.href = url; el.download = 'ritmo-estudos.ics'; el.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
