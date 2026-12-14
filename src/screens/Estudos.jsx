import { useRef, useState } from 'react'
import { update, toast, uid, addDays, openSheet, award, log } from '../store.js'
import { pedirIA } from '../companion.js'
import { lerArquivo, interpretarLocal, ACEITA } from '../leitor.js'
import { Moodle } from './Moodle.jsx'
import Icon from '../icons.jsx'

const REVISOES = [1, 3, 7] // repetição espaçada: revisar 1, 3 e 7 dias depois
const TIPOS_TXT = 'PDF, Word, Excel, TXT ou foto (PNG/JPG)'

export function salvarPlano(plano, dias, arquivo, extra = {}) {
  const mid = uid()
  const nomeM = String(plano.materia || arquivo).slice(0, 60)
  update(d => {
    const topicos = (plano.topicos || []).slice(0, 8).map(t => ({ id: uid(), nome: String(t.nome).slice(0, 80), resumo: String(t.resumo || '').slice(0, 200), feito: false }))
    const perguntas = (plano.perguntas || []).filter(p => p?.q && p.opcoes?.length >= 2).slice(0, 12).map(p => ({ id: uid(), q: String(p.q).slice(0, 300), opcoes: p.opcoes.slice(0, 4).map(o => String(o).slice(0, 120)), certa: Math.max(0, Math.min(p.opcoes.length - 1, +p.certa || 0)), exp: String(p.exp || '').slice(0, 260) }))
    const conceitos = (plano.conceitos || []).filter(c => c?.termo).slice(0, 10).map(c => ({ termo: String(c.termo).slice(0, 60), def: String(c.def || '').slice(0, 260) }))
    d.estudos.materias.unshift({ id: mid, nome: nomeM, resumo: String(plano.resumo || '').slice(0, 900), dica: String(plano.dica || '').slice(0, 200), arquivo, tipo: extra.tipo || '', ia: !plano.local, prova: dias ? addDays(+dias) : '', criado: Date.now(), topicos, conceitos, perguntas, acertos: 0, respondidas: 0, origem: extra.origem || 'arquivo' })
    // cada tópico vira uma tarefa com etapas pequenas, espalhadas até a prova
    const n = topicos.length
    topicos.forEach((t, i) => {
      const src = plano.topicos[i], etapas = (src.etapas || []).slice(0, 5).map(e => ({ id: uid(), texto: String(e.texto).slice(0, 120), dur: Math.max(2, Math.min(30, +e.min || 10)), feita: false }))
      const prazo = dias ? addDays(Math.max(0, Math.round((i + 1) * (+dias - 1) / n))) : ''
      d.tasks.push({ id: uid(), status: 'aberta', vezesAdiada: 0, retomou: '', titulo: `${nomeM}: ${t.nome}`.slice(0, 90), passo: etapas[0]?.texto || 'Abrir o material', versaoMinima: 'Ler só o primeiro parágrafo', categoria: 'Conhecimento', prioridade: 2, prazo, horario: '', duracao: etapas.reduce((a, e) => a + e.dur, 0) || 15, combo: '', etapas, materia: mid, topico: t.id })
    })
    // revisões curtas espaçadas: viram missões e lembretes personalizados
    if (perguntas.length) REVISOES.forEach(k => {
      if (dias && k >= +dias) return
      d.tasks.push({ id: uid(), status: 'aberta', vezesAdiada: 0, retomou: '', titulo: `Revisão: ${nomeM}`, passo: `Responder ${Math.min(5, perguntas.length)} perguntas do seu material`, versaoMinima: 'Responder só 1 pergunta', categoria: 'Conhecimento', prioridade: 2, prazo: addDays(k), horario: '', duracao: 5, combo: '', etapas: [], materia: mid, revisao: true })
    })
    if (dias && +dias > 1) d.tasks.push({ id: uid(), status: 'aberta', vezesAdiada: 0, retomou: '', titulo: `Revisão: ${nomeM}`, passo: 'Véspera: responder todas as perguntas e reler o resumo', versaoMinima: 'Reler só o resumo', categoria: 'Conhecimento', prioridade: 3, prazo: addDays(+dias - 1), horario: '', duracao: 15, combo: '', etapas: [], materia: mid, revisao: true })
    log(d, 'estudo_plano', { topicos: n, perguntas: perguntas.length })
    award(d, 10, 'Organizou os estudos', 'Conhecimento')
  })
  return mid
}

/* treino com as perguntas do próprio material */
export function Treino({ m, onFim }) {
  const [i, setI] = useState(0), [esc, setEsc] = useState(null), [ok, setOk] = useState(0)
  const qs = m.perguntas
  if (!qs.length) return null
  if (i >= qs.length) return (
    <div className="treino pop" style={{ textAlign: 'center' }}>
      <span className="bigic" style={{ background: 'var(--acc-2)', color: 'var(--acc)' }}><Icon n="trophy" s={40} /></span>
      <h2 style={{ marginTop: 10 }}>{ok} de {qs.length} certas</h2>
      <p className="muted small">{ok / qs.length >= 0.7 ? 'Mandou bem. A próxima revisão já está marcada.' : 'Normal errar na primeira. A revisão espaçada é justamente para fixar.'}</p>
      <button className="btn acc full mt-s" onClick={onFim}>Fechar</button>
    </div>
  )
  const p = qs[i]
  const responder = k => {
    if (esc !== null) return; setEsc(k); const certo = k === p.certa; if (certo) setOk(x => x + 1)
    update(d => { const x = d.estudos.materias.find(y => y.id === m.id); if (x) { x.respondidas = (x.respondidas || 0) + 1; if (certo) x.acertos = (x.acertos || 0) + 1 } if (certo) award(d, 3, 'Acertou', 'Conhecimento'); d.feed.quizFeitos = [p.id, ...(d.feed.quizFeitos || []).filter(x => x !== p.id)].slice(0, 120) })
  }
  return (
    <div className="treino">
      <div className="row between small"><span className="muted">Pergunta {i + 1} de {qs.length}</span><span className="chip acc">{ok} certas</span></div>
      <h3 style={{ marginTop: 8, lineHeight: 1.35 }}>{p.q}</h3>
      <div className="opts">{p.opcoes.map((o, k) => (
        <button key={k} className={'opt' + (esc === null ? '' : k === p.certa ? ' certo' : k === esc ? ' errado' : '')} onClick={() => responder(k)}><span>{o}</span></button>
      ))}</div>
      {esc !== null && <>
        {p.exp && <p className="small pop" style={{ margin: '10px 0 0' }}><b>{esc === p.certa ? 'Isso!' : 'Quase.'}</b> {p.exp}</p>}
        <button className="btn ink full mt-s" onClick={() => { setI(i + 1); setEsc(null) }}>{i + 1 < qs.length ? 'Próxima' : 'Ver resultado'}</button>
      </>}
    </div>
  )
}

function Materia({ s, m }) {
  const [aberto, setAberto] = useState(false), [treino, setTreino] = useState(false)
  const feitos = m.topicos.filter(t => t.feito).length
  const prox = s.tasks.filter(t => t.materia === m.id && t.revisao && t.status === 'aberta').map(t => t.prazo).sort()[0]
  return (
    <div className="card mt-s">
      <div className="row between"><div className="row" style={{ gap: 8 }}><span className="tile-ic sm t-blue"><Icon n={m.origem === 'moodle' ? 'link' : 'book'} s={18} /></span><h3>{m.nome}</h3></div>
        <button className="iconbtn" onClick={() => update(d => { d.estudos.materias = d.estudos.materias.filter(x => x.id !== m.id); d.tasks.forEach(t => { if (t.materia === m.id && t.status === 'aberta') t.status = 'descartada' }) })} aria-label="Remover matéria"><Icon n="trash" s={18} /></button></div>
      <div className="row wrap small mt-s" style={{ gap: 6 }}>
        {m.tipo && <span className="chip">{m.tipo}</span>}
        <span className={'chip' + (m.ia ? ' acc' : '')}>{m.ia ? 'interpretado pela IA' : 'leitura automática'}</span>
        <span className="chip">{m.prova ? `prova ${m.prova.slice(8, 10)}/${m.prova.slice(5, 7)}` : 'sem data'}</span>
        {prox && <span className="chip gold">revisão {prox === s.day ? 'hoje' : prox.slice(8, 10) + '/' + prox.slice(5, 7)}</span>}
      </div>
      {m.resumo && <p className="small" style={{ margin: '10px 0 0', lineHeight: 1.5 }}>{aberto || m.resumo.length < 260 ? m.resumo : m.resumo.slice(0, 260) + '…'}</p>}
      {(m.conceitos?.length > 0 || m.resumo?.length >= 260) && <button className="link" onClick={() => setAberto(!aberto)}>{aberto ? 'Mostrar menos' : 'Ver resumo e conceitos'}</button>}
      {aberto && m.conceitos?.length > 0 && <div className="conceitos">{m.conceitos.map(c => <div key={c.termo}><b>{c.termo}</b><span className="small muted">{c.def}</span></div>)}</div>}
      {aberto && m.dica && <p className="small muted"><Icon n="bulb" s={14} /> {m.dica}</p>}
      {m.perguntas?.length > 0 && !treino && <button className="btn acc full mt-s" onClick={() => setTreino(true)}><Icon n="question" s={18} />Treinar com {m.perguntas.length} perguntas do material{m.respondidas ? ` · ${Math.round((m.acertos || 0) / m.respondidas * 100)}% de acerto` : ''}</button>}
      {treino && <Treino m={m} onFim={() => { setTreino(false); update(d => { const t = d.tasks.find(x => x.materia === m.id && x.revisao && x.status === 'aberta' && x.prazo <= d.day); if (t) { t.status = 'feita'; log(d, 'revisao', { ref: m.id }) } }) }} />}
      <div className="row between small mt-s"><span className="muted">Tópicos</span><b>{feitos}/{m.topicos.length}</b></div>
      <div className="bar" style={{ marginTop: 6 }}><i style={{ width: (feitos / Math.max(1, m.topicos.length) * 100) + '%' }} /></div>
      {m.topicos.map(t => {
        const task = s.tasks.find(x => x.topico === t.id)
        return (
          <button key={t.id} className="li" onClick={() => task ? openSheet('detalhe', { id: task.id }) : null}>
            <span className={'ck' + (t.feito ? ' on' : '')} onClick={e => { e.stopPropagation(); update(d => { const x = d.estudos.materias.find(y => y.id === m.id).topicos.find(y => y.id === t.id); x.feito = !x.feito; if (x.feito) award(d, 5, 'Tópico estudado', 'Conhecimento') }) }} />
            <span style={{ flex: 1 }}><span className="t">{t.nome}</span>{t.resumo && <><br /><span className="s">{t.resumo}</span></>}</span>
            <Icon n="right" s={16} className="muted" />
          </button>
        )
      })}
    </div>
  )
}

export default function Estudos({ s }) {
  const inp = useRef(null), cam = useRef(null)
  const [st, setSt] = useState(null) // { fase, prog, nome }
  const [dias, setDias] = useState('7')
  const [obj, setObj] = useState('')
  const enviar = async files => {
    files = [...(files || [])].slice(0, 5); if (!files.length) return
    const nome = files[0].name.replace(/\.[^.]+$/, '')
    try {
      const partes = []
      for (let k = 0; k < files.length; k++) {
        const f = files[k]
        setSt({ fase: `Lendo ${f.name}…`, prog: 0, nome })
        const r = await lerArquivo(f, (p, fase) => setSt(x => ({ ...x, prog: (k + p) / files.length, fase: fase || x.fase })))
        if (r.aviso) toast(r.aviso)
        partes.push(r)
      }
      const texto = partes.map(p => p.texto).join('\n\n'), imagens = partes.flatMap(p => p.imagens || []).slice(0, 3)
      const tipo = [...new Set(partes.map(p => p.tipo))].join(' + ')
      if (texto.replace(/\s/g, '').length < 40 && !imagens.length) { setSt(null); return toast('Não achei texto nesse arquivo.') }
      setSt({ fase: 'Interpretando o conteúdo…', prog: 1, nome })
      let plano = null
      try { plano = await pedirIA({ modo: 'estudo', nome, tipo, area: s.sobre.area, dias: +dias || null, texto: texto.slice(0, 16000), imagens }, 90000) } catch (e) { plano = null }
      if (!plano?.topicos?.length) { plano = interpretarLocal(nome, partes.flatMap(p => p.paginas)); toast('Li o material no modo automático (a IA completa está desligada).') }
      salvarPlano(plano, dias, nome, { tipo })
      setSt(null); toast('Pronto! Resumo, perguntas e revisões criados.', 10, true)
    } catch (e) { setSt(null); toast(String(e.message || '').includes('suportado') ? 'Esse tipo de arquivo ainda não dá. Use ' + TIPOS_TXT + '.' : 'Não consegui ler esse arquivo.') }
  }
  const objetivos = s.sobre.objetivos
  return (
    <>
      <div className="hero hero-est">
        <span className="eyebrow">Estudos</span>
        <h1 style={{ marginTop: 6 }}>Manda o material da aula. Eu organizo.</h1>
        <p className="small" style={{ opacity: .9, margin: '8px 0 0' }}>{TIPOS_TXT}, até foto do quadro. Eu leio, explico, separo em tópicos, crio perguntas e marco revisões curtas até a prova. As perguntas também aparecem no seu Feed.</p>
      </div>

      <div className="card mt-s">
        {st ? (
          <div style={{ textAlign: 'center', padding: '10px 0' }}>
            <div className="spin" />
            <b>{st.fase}</b><div className="small muted">{st.nome}</div>
            <div className="bar mt-s"><i style={{ width: Math.round(st.prog * 100) + '%' }} /></div>
          </div>
        ) : (
          <>
            <label className="f" style={{ marginTop: 0 }}>Daqui a quantos dias é a prova / entrega?</label>
            <div className="seg">{[['3', '3 dias'], ['7', '1 semana'], ['14', '2 semanas'], ['', 'Sem data']].map(([k, n]) => <button key={n} className={dias === k ? 'on' : ''} onClick={() => setDias(k)}>{n}</button>)}</div>
            <input ref={inp} type="file" accept={ACEITA} multiple hidden onChange={e => { enviar(e.target.files); e.target.value = '' }} />
            <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={e => { enviar(e.target.files); e.target.value = '' }} />
            <button className="drop mt-s" onClick={() => inp.current?.click()}>
              <Icon n="upload" s={34} w={1.8} /><b>Escolher arquivo(s)</b><span className="small muted">{TIPOS_TXT} · até 5 de uma vez · fica no seu celular</span>
            </button>
            <button className="btn soft full mt-s" onClick={() => cam.current?.click()}><Icon n="file" s={18} />Tirar foto do quadro ou do caderno</button>
          </>
        )}
      </div>

      <Moodle s={s} />

      <div className="card mt-s">
        <h3>Quero aprender algo por dia</h3>
        <p className="small muted" style={{ margin: '4px 0 10px' }}>Coloque um assunto. Vira vídeos curtos e perguntas no Feed.</p>
        <div className="row">
          <input className="in" value={obj} onChange={e => setObj(e.target.value)} placeholder="Ex.: SQL, Excel, Python" onKeyDown={e => e.key === 'Enter' && add()} />
          <button className="btn ink sm" style={{ minHeight: 46 }} onClick={add} aria-label="Adicionar"><Icon n="plus" s={20} /></button>
        </div>
        {objetivos.length > 0 && <div className="chips mt-s">{objetivos.map(o => <button key={o} className="on" onClick={() => update(d => { d.sobre.objetivos = d.sobre.objetivos.filter(x => x !== o) })}>{o} ×</button>)}</div>}
      </div>

      {s.estudos.materias.map(m => <Materia key={m.id} s={s} m={m} />)}
    </>
  )
  function add() { const v = obj.trim(); if (!v) return; update(d => { if (!d.sobre.objetivos.includes(v)) d.sobre.objetivos.push(v) }); setObj(''); toast('Anotado. Vai aparecer no seu Feed.') }
}
