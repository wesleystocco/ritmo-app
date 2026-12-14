/* Motor da "Missão agora": regras do escopo + rede neural para desempatar,
   escolher o tom e decidir quando oferecer a versão mínima. */
import { ENERGY, PER_ORD, addDays, nowMin, toMin, periodoAtual, update, getState, award, log, toast, openSheet, closeSheet, setTab, uid } from './store.js'
import { predict, chooseStyle, learn } from './brain.js'
import { mundo } from './mundo.js'
import { sinaisContadores } from './contadores.js'

export const cigsDia = (s, key = s.day) => (s.cig?.logs || []).filter(t => dayKeyOf(t) === key).length
const dayKeyOf = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
export function baseCtx(s) {
  const d = new Date()
  const wk = Date.now() - 7 * 864e5
  let sent = 0, ign = 0, lastStart = 0, feitas24 = 0, focoHoje = 0
  const h24 = Date.now() - 864e5
  for (const e of s.eventos) {
    if (e.t >= wk && e.tipo === 'notif') sent++
    if (e.t >= wk && e.tipo === 'notif_ignorada') ign++
    if (e.tipo === 'inicio' && e.t > lastStart) lastStart = e.t
    if (e.tipo === 'conclusao' && e.t >= h24) feitas24++
    if (e.tipo === 'foco' && dayKeyOf(e.t) === s.day) focoHoje += e.min || 0
  }
  const mu = mundo(), ultCig = s.cig?.logs?.[s.cig.logs.length - 1]
  return {
    hora: d.getHours() * 60 + d.getMinutes(), weekend: [0, 6].includes(d.getDay()), energy: s.energy || 2,
    ignoreRate: sent ? ign / sent : 0, sinceStart: lastStart ? (Date.now() - lastStart) / 60000 : 240,
    canal: 'app', kind: 'task', cat: 'Disciplina', dur: 15,
    humor: s.humorHoje || 0, cigs: cigsDia(s), feedMin: (s.feed?.seg || 0) / 60,
    dow: d.getDay(), feriado: !!mu?.feriado, chuva: !!mu?.chuva, temp: mu?.temp ?? null, diaClaro: mu ? mu.dia : null,
    desdeCig: ultCig ? (Date.now() - ultCig) / 60000 : null, feitas24, focoHoje, progresso: s.dayXp / (ENERGY[s.energy || 2].meta || 80),
    ...sinaisContadores(s),
  }
}
const diasAte = k => k ? Math.max(0, Math.round((new Date(k + 'T12:00') - new Date(new Date().toDateString() + ' 12:00')) / 864e5)) : null
export const ctxFor = (s, m, extra = {}) => ({ ...baseCtx(s), cat: m.cat, kind: m.kind, dur: m.dur, isMin: m.isMin, adiada: m.adiada || 0, style: m.style, prio: m.prio, prazoDias: diasAte(m.prazo), revisao: !!m.revisao, ...extra })

export function missionFromTask(s, t, opts = {}) {
  const e = s.energy || 2, maxDur = ENERGY[e].max
  const et = t.etapas.find(x => !x.feita)
  let isMin = !!opts.forceMin || e === 1 || t.vezesAdiada >= 2, adaptivo = false
  let passo, dur
  const full = () => { if (et) { passo = et.texto; dur = et.dur } else { passo = t.passo || t.titulo; dur = t.duracao } dur = Math.min(dur, maxDur) }
  if (!isMin) {
    full()
    // A rede acha que você vai travar nisso agora? Oferece o tamanho que cabe.
    if (s.brain.n >= 12 && t.versaoMinima) {
      const p = predict(s.brain, { ...baseCtx(s), cat: t.categoria, kind: 'task', dur, adiada: t.vezesAdiada }, s.perfil)
      if (p < 0.3) { isMin = true; adaptivo = true }
    }
  }
  if (isMin) { passo = t.versaoMinima || t.passo || t.titulo; dur = Math.min(5, t.duracao) }
  return { kind: 'task', id: t.id, titulo: t.titulo, passo, dur, cat: t.categoria, isMin, adaptivo, combo: t.combo, horario: t.horario,
           prio: t.prioridade, prazo: t.prazo, revisao: !!t.revisao, adiada: t.vezesAdiada, etapaId: (!isMin && et) ? et.id : null }
}
export function missionFromRotina(r) {
  const rest = r.itens.filter(i => !i.feita)
  return { kind: 'rotina', id: r.id, titulo: r.nome, passo: rest[0].texto, dur: rest.reduce((a, i) => a + i.dur, 0), cat: r.categoria || 'Saúde',
           isMin: false, horario: r.horario, prio: 2, restantes: rest.length, total: r.itens.length, adiada: 0 }
}
export function missionFor(s, id) {
  const t = s.tasks.find(x => x.id === id); if (t) return missionFromTask(s, t)
  const r = s.rotinas.find(x => x.id === id); return r && r.itens.some(i => !i.feita) ? missionFromRotina(r) : null
}

export const RAZAO = { 1: 'Tem horário agora', 2: 'Prazo chegando', 3: 'Rotina deste período', 3.5: 'Hoje dá para retomar', 4: 'Cabe em você agora', 5: 'Mais tarde', 6: 'Mais tarde' }

export function candidates(s) {
  const e = s.energy || 2, m = nowMin(), per = periodoAtual(), today = s.day, tomorrow = addDays(1), now = Date.now()
  const near = h => { const hm = toMin(h); return hm != null && hm - m <= 15 && m - hm <= 60 }
  const later = h => { const hm = toMin(h); return hm != null && hm - m > 15 }
  const out = []
  s.rotinas.forEach(r => {
    if (!r.ativa || s.skip[r.id] === today || (s.snooze[r.id] || 0) > now || !r.itens.some(i => !i.feita)) return
    const c = missionFromRotina(r)
    if (near(r.horario)) c.rank = 1
    else if (r.periodo === per) c.rank = 3
    else if (PER_ORD[r.periodo] > PER_ORD[per]) c.rank = 6
    else return // período já passou: sem culpa, some da fila
    out.push(c)
  })
  let lowOne = false
  s.tasks.filter(t => t.status === 'aberta' && s.skip[t.id] !== today && (s.snooze[t.id] || 0) <= now)
    .sort((a, b) => b.prioridade - a.prioridade)
    .forEach(t => {
      const c = missionFromTask(s, t)
      if (near(t.horario)) c.rank = 1
      else if (t.prazo && t.prazo <= tomorrow) c.rank = 2
      else if (later(t.horario)) c.rank = 5
      else c.rank = 4
      if (e === 1 && !['Saúde', 'Descanso'].includes(t.categoria)) { if (lowOne) return; lowOne = true }
      if (e === 3 && t.vezesAdiada > 0 && c.rank === 4) c.rank = 3.5
      out.push(c)
    })
  const base = baseCtx(s), hk = new Date().getHours()
  out.forEach(c => {
    c.style = chooseStyle(s.brain, { ...base, cat: c.cat, kind: c.kind, dur: c.dur, isMin: c.isMin, adiada: c.adiada }, s.perfil, c.id + s.day + hk)
    c.p = predict(s.brain, { ...base, cat: c.cat, kind: c.kind, dur: c.dur, isMin: c.isMin, adiada: c.adiada, style: c.style }, s.perfil)
  })
  // Regras do escopo mandam nos níveis 1–3. Do 4 em diante, a rede ordena pelo que você tende a começar.
  out.sort((a, b) => a.rank - b.rank || (a.rank >= 4 ? (b.p + b.prio * 0.12) - (a.p + a.prio * 0.12) : b.prio - a.prio) || (toMin(a.horario) ?? 9999) - (toMin(b.horario) ?? 9999))
  return out
}
export const bucket = d => d <= 5 ? 5 : d <= 15 ? 15 : 25

/* ---------- ações ---------- */
function clearPending(s, id) { if (s.notif.pending && (!id || s.notif.pending.id === id)) s.notif.pending = null }

export function startMission(id, o = {}) {
  let rotina = false
  update(s => {
    const t = s.tasks.find(x => x.id === id), r = s.rotinas.find(x => x.id === id)
    const m = t ? missionFromTask(s, t, { forceMin: o.forceMin }) : r ? missionFromRotina(r) : null
    if (!m) return
    const style = o.style || (s.notif.pending?.id === id ? s.notif.pending.style : null) || (candidates(s).find(c => c.id === id)?.style) || s.perfil.estiloInicial
    learn(s.brain, ctxFor(s, m, { style, canal: o.canal || 'app' }), 1, s.perfil)
    clearPending(s, id)
    log(s, 'inicio', { ref: id, cat: m.cat, h: new Date().getHours() })
    award(s, 5, 'Começou', m.cat)
    if (t && t.vezesAdiada > 0 && t.retomou !== s.day) { t.retomou = s.day; log(s, 'retomada'); award(s, 15, 'Retomou', 'Disciplina') }
    if (r) { rotina = true; return }
    s.focus = { id, titulo: m.titulo, passo: m.passo, planned: o.minutes || bucket(m.dur), isMin: m.isMin, etapaId: m.etapaId,
                running: true, endAt: Date.now() + (o.minutes || bucket(m.dur)) * 60000, pausedLeft: 0 }
  })
  if (rotina) openSheet('rotina', { id })
  else { closeSheet(); setTab('foco') }
}

export function completeStep(s, id, isMin, etapaId) {
  const t = s.tasks.find(x => x.id === id); if (!t) return
  if (isMin) {
    t.vezesAdiada = 0; s.skip[id] = s.day; log(s, 'conclusao', { ref: id, min: true })
    award(s, 10, 'Versão mínima feita', t.categoria)
    setTimeout(() => toast('Contou. O resto fica para outro momento.'), 300)
    return
  }
  const et = etapaId ? t.etapas.find(e => e.id === etapaId) : t.etapas.find(e => !e.feita)
  if (et && !et.feita) { et.feita = true; et.em = Date.now() }
  if (!t.etapas.length || t.etapas.every(e => e.feita)) { t.status = 'feita'; t.feitaEm = Date.now() }
  t.vezesAdiada = 0
  log(s, 'conclusao', { ref: id })
  award(s, 10, t.status === 'feita' ? 'Tarefa concluída' : 'Etapa concluída', t.categoria)
}

export function doneMission(id) {
  update(s => {
    const t = s.tasks.find(x => x.id === id)
    if (t) {
      const m = missionFromTask(s, t)
      learn(s.brain, ctxFor(s, m, { style: m.style || s.perfil.estiloInicial }), 1, s.perfil)
      completeStep(s, id, m.isMin, m.etapaId)
    } else {
      const r = s.rotinas.find(x => x.id === id); if (!r) return
      r.itens.forEach(i => { i.feita = true }); log(s, 'rotina', { ref: r.id, completa: true }); award(s, 25, 'Rotina completa', r.categoria)
    }
    clearPending(s, id)
  })
}

export function adiar(id, canal = 'app') {
  let heavy = false
  update(s => {
    const m = missionFor(s, id)
    if (m) learn(s.brain, ctxFor(s, m, { style: s.notif.pending?.id === id ? s.notif.pending.style : m.style, canal }), 0, s.perfil)
    s.snooze[id] = Date.now() + 15 * 60000
    log(s, 'adiar', { ref: id })
    clearPending(s, id)
    const t = s.tasks.find(x => x.id === id)
    if (t) { t.vezesAdiada++; if (t.vezesAdiada >= 3) heavy = true }
  })
  if (heavy) openSheet('pesada', { id })
  else { closeSheet(); toast('Volta em 15 min. Sem dívida.') }
}

export function hojeNao(id, canal = 'app') {
  update(s => {
    const m = missionFor(s, id)
    if (m) learn(s.brain, ctxFor(s, m, { style: s.notif.pending?.id === id ? s.notif.pending.style : m.style, canal }), 0, s.perfil)
    s.skip[id] = s.day; log(s, 'hojenao', { ref: id }); clearPending(s, id)
  })
  closeSheet(); toast('"Hoje não" é uma resposta válida.')
}

/* ---------- foco ---------- */
export const focusLeft = f => !f ? 0 : f.running ? Math.max(0, f.endAt - Date.now()) : f.pausedLeft
export function freeFocus(min) {
  update(s => {
    log(s, 'inicio', { ref: 'livre', h: new Date().getHours() }); award(s, 5, 'Começou', 'Disciplina')
    s.focus = { id: null, titulo: 'Foco livre', passo: 'Uma coisa de cada vez', planned: min, running: true, endAt: Date.now() + min * 60000, pausedLeft: 0 }
  })
  setTab('foco')
}
export function togglePause() {
  update(s => { const f = s.focus; if (!f) return; if (f.running) { f.pausedLeft = focusLeft(f); f.running = false } else { f.endAt = Date.now() + f.pausedLeft; f.running = true } })
}
export function finishFocus(result) {
  const f = getState().focus; if (!f) return
  const elapsed = (f.planned * 60000 - focusLeft(f)) / 60000
  update(s => {
    s.focus = null
    log(s, 'foco', { min: result === 'avancei' ? f.planned : elapsed, ref: f.id, resultado: result })
    if (result === 'parar') return
    const mins = result === 'avancei' ? f.planned : elapsed
    const bonus = mins >= 25 ? 30 : mins >= 15 ? 20 : 0
    const cat = s.tasks.find(t => t.id === f.id)?.categoria || 'Disciplina'
    if (result === 'completo' && f.id) completeStep(s, f.id, f.isMin, f.etapaId)
    if (bonus) award(s, bonus, `Foco de ${Math.round(mins)} min`, cat)
    else if (!f.id || result === 'avancei') award(s, 10, 'Bloco de foco feito', cat)
  })
  if (result === 'parar') openSheet('parei', { id: f.id, min: Math.max(1, Math.round(elapsed)) })
  else { closeSheet(); setTab('hoje') }
}

/* ---------- rotina encadeada ---------- */
export function rotStep(id, i, did) {
  let fim = false
  update(s => {
    const r = s.rotinas.find(x => x.id === id); const it = r.itens[i]
    it.feita = true; it.pulou = !did
    if (r.itens.every(x => x.feita)) {
      fim = true
      const todas = r.itens.every(x => !x.pulou)
      log(s, 'rotina', { ref: id, completa: todas })
      award(s, todas ? 25 : 10, todas ? 'Rotina completa' : 'Rotina feita do seu jeito', r.categoria || 'Saúde')
      r.itens.forEach(x => { delete x.pulou })
    }
  })
  if (fim) closeSheet()
}

/* ---------- registros de vontade / feed ---------- */
export function logUrge(key, extra) { update(s => log(s, 'urge', { d: key, h: new Date().getHours(), ...extra })) }
export const newId = uid
