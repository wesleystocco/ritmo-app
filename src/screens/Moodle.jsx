import { useState } from 'react'
import { update, toast, uid, dayKey } from '../store.js'
import Icon from '../icons.jsx'

async function chamar(body) {
  const r = await fetch('/api/moodle', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({ erro: 'Sem resposta do servidor.' }))
  if (!r.ok) { const e = new Error(j.erro || 'Erro'); e.status = r.status; throw e }
  return j
}

/* traz cursos (viram matérias) e prazos (viram tarefas com data) */
export async function sincronizarMoodle(m) {
  const j = await chamar({ acao: 'sync', site: m.site, token: m.token })
  let novasM = 0, novasT = 0
  update(d => {
    d.moodle = { ...d.moodle, nome: j.site.nome, usuario: j.site.usuario, ultimaSync: Date.now(), erro: '' }
    j.cursos.forEach(c => {
      const chave = 'moodle-' + c.id
      const existe = d.estudos.materias.find(x => x.moodleId === chave)
      const topicos = c.topicos.map(t => ({ id: uid(), nome: t.nome.slice(0, 80), resumo: t.itens.join(' · ').slice(0, 200), feito: false }))
      if (existe) { // só acrescenta seções novas
        topicos.forEach(t => { if (!existe.topicos.some(o => o.nome === t.nome)) existe.topicos.push(t) })
        return
      }
      d.estudos.materias.push({ id: uid(), moodleId: chave, nome: c.nome.slice(0, 60), resumo: '', arquivo: '', tipo: 'Moodle', ia: false, prova: '', criado: Date.now(), topicos, conceitos: [], perguntas: [], acertos: 0, respondidas: 0, origem: 'moodle' })
      novasM++
    })
    j.eventos.forEach(e => {
      const chave = 'moodle-ev-' + e.id
      if (d.tasks.some(t => t.moodleEv === chave)) return
      const quando = new Date(e.quando), prazo = dayKey(quando)
      const hh = String(quando.getHours()).padStart(2, '0') + ':' + String(quando.getMinutes()).padStart(2, '0')
      d.tasks.push({ id: uid(), moodleEv: chave, status: 'aberta', vezesAdiada: 0, retomou: '', titulo: `${e.nome}${e.curso ? ' (' + e.curso + ')' : ''}`.slice(0, 90), passo: e.tipo === 'quiz' ? 'Abrir o questionário e ler a primeira questão' : 'Abrir a atividade no Moodle e ler o enunciado', versaoMinima: 'Só abrir a atividade', categoria: 'Conhecimento', prioridade: 3, prazo, horario: '', duracao: 25, combo: '', etapas: [], link: e.url, nota: `Entrega até ${prazo.slice(8, 10)}/${prazo.slice(5, 7)} às ${hh}` })
      novasT++
    })
  })
  return { novasM, novasT, total: j.eventos.length }
}

export function Moodle({ s }) {
  const m = s.moodle
  const [aberto, setAberto] = useState(false), [modo, setModo] = useState('senha')
  const [f, setF] = useState({ site: '', usuario: '', senha: '', token: '' })
  const [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const sync = async (mm = m) => {
    setBusy(true)
    try { const r = await sincronizarMoodle(mm); toast(`Moodle atualizado: ${r.novasM} matéria(s) e ${r.novasT} prazo(s) novos.`, 10, true) }
    catch (e) { update(d => { if (d.moodle) d.moodle.erro = e.message }); toast(e.message) }
    setBusy(false)
  }
  const conectar = async () => {
    if (!f.site.trim()) return toast('Coloque o endereço do Moodle.')
    setBusy(true)
    try {
      let token = f.token.trim(), site = f.site.trim()
      if (modo === 'senha') { const j = await chamar({ acao: 'login', site, usuario: f.usuario.trim(), senha: f.senha }); token = j.token; site = j.site }
      const mm = { site: /^https?:/.test(site) ? site : 'https://' + site, token }
      update(d => { d.moodle = mm })
      setF({ site: '', usuario: '', senha: '', token: '' }); setAberto(false)
      setBusy(false); await sync(mm)
    } catch (e) { toast(e.message); setBusy(false) }
  }
  if (m) return (
    <div className="card mt-s">
      <div className="row between"><div className="row" style={{ gap: 8 }}><span className="tile-ic sm t-blue"><Icon n="link" s={18} /></span><div><h3>Moodle conectado</h3><span className="small muted">{m.nome || m.site.replace(/^https?:\/\//, '')}{m.usuario ? ' · ' + m.usuario : ''}</span></div></div>
        <button className="iconbtn" aria-label="Desconectar" onClick={() => { update(d => { d.moodle = null }); toast('Moodle desconectado. As matérias ficaram.') }}><Icon n="x" s={18} /></button></div>
      {m.erro && <p className="small" style={{ color: 'var(--red, #E0475B)', margin: '8px 0 0' }}>{m.erro}</p>}
      <p className="small muted" style={{ margin: '8px 0 0' }}>Cursos viram matérias e prazos de atividades viram tarefas com lembrete. {m.ultimaSync ? `Última atualização: ${new Date(m.ultimaSync).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}.` : ''}</p>
      <button className="btn soft full mt-s" disabled={busy} onClick={() => sync()}><Icon n="refresh" s={18} />{busy ? 'Atualizando…' : 'Atualizar agora'}</button>
    </div>
  )
  return (
    <div className="card mt-s">
      <button className="row between" style={{ width: '100%', background: 'none', border: 0, padding: 0, color: 'inherit', textAlign: 'left' }} onClick={() => setAberto(!aberto)}>
        <div className="row" style={{ gap: 8 }}><span className="tile-ic sm t-blue"><Icon n="link" s={18} /></span><div><h3>Conectar o Moodle <span className="chip" style={{ marginLeft: 4 }}>beta</span></h3><span className="small muted">Traz suas matérias e prazos da faculdade</span></div></div>
        <Icon n={aberto ? 'up' : 'down'} s={18} />
      </button>
      {aberto && <div className="pop">
        <label className="f">Endereço do Moodle</label>
        <input className="in" value={f.site} onChange={set('site')} placeholder="ava.suafaculdade.edu.br" inputMode="url" autoCapitalize="off" />
        <div className="seg mt-s">{[['senha', 'Usuário e senha'], ['token', 'Chave (token)']].map(([k, n]) => <button key={k} className={modo === k ? 'on' : ''} onClick={() => setModo(k)}>{n}</button>)}</div>
        {modo === 'senha' ? <>
          <input className="in mt-s" value={f.usuario} onChange={set('usuario')} placeholder="Usuário (geralmente a matrícula ou CPF)" autoCapitalize="off" autoComplete="username" />
          <input className="in mt-s" type="password" value={f.senha} onChange={set('senha')} placeholder="Senha" autoComplete="current-password" />
        </> : <>
          <input className="in mt-s" value={f.token} onChange={set('token')} placeholder="Cole a chave do Moodle" autoCapitalize="off" />
          <p className="small muted" style={{ margin: '6px 0 0' }}>No Moodle: seu perfil → Preferências → Chaves de segurança → "Moodle mobile web service".</p>
        </>}
        <p className="small muted" style={{ margin: '8px 0 0' }}>A senha é usada uma vez para pegar a chave de acesso e não fica salva. Só a chave fica guardada, no seu celular. Funciona se a sua instituição liberou o app oficial do Moodle.</p>
        <button className="btn acc full mt-s" disabled={busy} onClick={conectar}>{busy ? 'Conectando…' : 'Conectar'}</button>
      </div>}
    </div>
  )
}
