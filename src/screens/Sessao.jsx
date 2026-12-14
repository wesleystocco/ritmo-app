/* "Estudar agora": uma sessão curta num jeito de estudar escolhido para você,
   seguida de "ficou claro?" e de uma checagem rápida. A diferença entre o que
   você sentiu e o que acertou ensina o app a te conhecer. */
import { useEffect, useMemo, useState } from 'react'
import { update, award, toast, dayKey, closeSheet, getState } from '../store.js'
import { vistoHaPouco, METODOS, CONF, escolherMetodo, metodosPossiveis, focoIdeal, registrarResposta, registrarSessao, ordemPerguntas, lembranca, idCartao, proximaRevisao, resumoAprendizagemIA } from '../aprendizagem.js'
import { buscaEstudo, relevante } from '../learn.js'
import { pedirIA } from '../companion.js'
import Icon from '../icons.jsx'

const sem = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/* registra uma resposta e atualiza a matéria. Devolve a previsão da memória. */
export function responder({ item, mid, ok, conf, via, metodo }) {
  let p = null
  const justo = !vistoHaPouco(getState(), item)
  update(d => {
    p = registrarResposta(d, { item, mid, ok, conf, via, metodo })
    const x = d.estudos.materias.find(y => y.id === mid)
    if (x && !String(item).startsWith('c:')) { x.respondidas = (x.respondidas || 0) + 1; if (ok) x.acertos = (x.acertos || 0) + 1 }
    if (ok) award(d, 3, 'Acertou', 'Conhecimento')
    if (!String(item).startsWith('c:')) d.feed.quizFeitos = [item, ...(d.feed.quizFeitos || []).filter(y => y !== item)].slice(0, 120)
  })
  return { p, justo }
}

/* uma pergunta de múltipla escolha; com "comConf", pergunta o quanto você tem certeza antes de mostrar */
export function Pergunta({ p, mid, via, metodo, comConf, onFeito, rotulo }) {
  const [esc, setEsc] = useState(null), [conf, setConf] = useState(null), [ok, setOk] = useState(null)
  const fechar = c => { const certo = esc === p.certa; setConf(c); setOk(certo); const pr = responder({ item: p.id, mid, ok: certo, conf: c, via, metodo }); onFeito?.({ ok: certo ? 1 : 0, ...pr }, false) }
  const escolher = k => { if (esc !== null) return; setEsc(k); if (!comConf) { const certo = k === p.certa; setOk(certo); const pr = responder({ item: p.id, mid, ok: certo, conf: null, via, metodo }); onFeito?.({ ok: certo ? 1 : 0, ...pr }, false) } }
  const revelado = ok !== null
  return (
    <div className="treino">
      {rotulo && <div className="small muted">{rotulo}</div>}
      <h3 style={{ marginTop: 6, lineHeight: 1.35 }}>{p.q}</h3>
      <div className="opts">{p.opcoes.map((o, k) => (
        <button key={k} className={'opt' + (!revelado ? (esc === k ? ' on' : '') : k === p.certa ? ' certo' : k === esc ? ' errado' : '')} onClick={() => escolher(k)}><span>{o}</span></button>
      ))}</div>
      {esc !== null && !revelado && (
        <div className="pop mt-s">
          <div className="small muted">Quanto você tem certeza?</div>
          <div className="confs">{Object.entries(CONF).map(([k, n]) => <button key={k} className="btn soft sm" onClick={() => fechar(k)}>{n}</button>)}</div>
        </div>
      )}
      {revelado && <>
        <p className="small pop" style={{ margin: '10px 0 0' }}><b>{ok ? 'Isso!' : 'Quase.'}</b> {p.exp || ''}{!ok && conf === 'certeza' ? ' Você tinha certeza: vou trazer essa de volta logo.' : ''}</p>
        <button className="btn ink full mt-s" onClick={() => onFeito?.(null, true)}>Continuar</button>
      </>}
    </div>
  )
}

/* cartão de memória: tenta lembrar, vira, você mesmo avalia */
function Cartao({ c, id, mid, metodo, via, onFeito }) {
  const [virado, setVirado] = useState(false)
  const avaliar = ok => { const pr = responder({ item: id, mid, ok, conf: null, via, metodo }); onFeito({ ok: ok ? 1 : 0, ...pr }) }
  return (
    <div className="cartao pop">
      <span className="small muted">{virado ? 'Resposta' : 'Tente lembrar o que é'}</span>
      <h2 style={{ margin: '8px 0' }}>{c.termo}</h2>
      {virado ? <>
        <p style={{ lineHeight: 1.5 }}>{c.def || 'Sem definição no material.'}</p>
        <div className="confs">
          <button className="btn soft sm" onClick={() => avaliar(false)}>Não lembrei</button>
          <button className="btn soft sm" onClick={() => avaliar(false)}>Mais ou menos</button>
          <button className="btn acc sm" onClick={() => avaliar(true)}>Lembrei</button>
        </div>
      </> : <button className="btn ink full mt-s" onClick={() => setVirado(true)}>Virar o cartão</button>}
    </div>
  )
}

/* ---------- conteúdo de cada método ---------- */
function Video({ tema, m }) {
  const [lista, setLista] = useState(null), [i, setI] = useState(0)
  useEffect(() => {
    let vivo = true
    const buscar = async q => { const r = await fetch('/api/videos?tipo=curtos&q=' + encodeURIComponent(q)); return r.ok ? (await r.json()).itens || [] : [] }
    ;(async () => {
      try {
        let l = (await buscar(buscaEstudo(tema) + ' explicado')).filter(v => v.lang !== 'en' && relevante(v.titulo, tema))
        if (l.length < 2) l = l.concat((await buscar(buscaEstudo(m.nome) + ' aula')).filter(v => v.lang !== 'en'))
        if (vivo) setLista(l.slice(0, 6))
      } catch (e) { if (vivo) setLista([]) }
    })()
    return () => { vivo = false }
  }, [tema])
  if (!lista) return <div style={{ textAlign: 'center', padding: 20 }}><div className="spin" /><span className="small muted">Procurando um vídeo curto em português…</span></div>
  if (!lista.length) return <p className="small muted">Não achei vídeo agora (sem internet?). Tente outro jeito abaixo.</p>
  const v = lista[i % lista.length]
  return (
    <>
      <div className={'svideo' + (v.vertical ? ' vert' : '')}><iframe src={`https://www.youtube-nocookie.com/embed/${v.id}?playsinline=1&rel=0&modestbranding=1`} title={v.titulo} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
      <div className="row between small mt-s"><span className="muted" style={{ flex: 1 }}>{v.titulo}</span>{lista.length > 1 && <button className="link" onClick={() => setI(i + 1)}>Outro vídeo</button>}</div>
    </>
  )
}
function Leitura({ s, tema, m, top }) {
  const [ia, setIa] = useState(undefined)
  useEffect(() => {
    let vivo = true
    pedirIA({ modo: 'explicar', tema, materia: m.nome, resumo: (top?.resumo || '') + ' ' + (m.resumo || ''), conceitos: (m.conceitos || []).slice(0, 8), area: s.sobre.area, gostos: s.sobre.interesses, aprende: resumoAprendizagemIA(s) }, 25000)
      .then(j => vivo && setIa(j?.texto ? j : null)).catch(() => vivo && setIa(null))
    return () => { vivo = false }
  }, [tema])
  if (ia === undefined) return <div style={{ textAlign: 'center', padding: 20 }}><div className="spin" /><span className="small muted">Preparando a explicação…</span></div>
  return (
    <div className="leitura">
      {ia ? <>
        <h3>{ia.titulo || tema}</h3>
        <p>{ia.texto}</p>
        {ia.exemplo && <p className="exemplo"><b>Exemplo: </b>{ia.exemplo}</p>}
        {ia.pontos?.length > 0 && <ul>{ia.pontos.slice(0, 4).map((x, k) => <li key={k}>{x}</li>)}</ul>}
      </> : <>
        <h3>{tema}</h3>
        {top?.resumo && <p>{top.resumo}</p>}
        {m.resumo && <p>{m.resumo}</p>}
        {m.dica && <p className="exemplo"><b>Dica: </b>{m.dica}</p>}
      </>}
      {m.conceitos?.length > 0 && <div className="conceitos">{m.conceitos.slice(0, 8).map(c => <div key={c.termo}><b>{c.termo}</b><span className="small muted">{c.def}</span></div>)}</div>}
    </div>
  )
}
function Pratica({ s, m, metodo, onUsada, onFim }) {
  const qs = useMemo(() => ordemPerguntas(s, m).slice(0, 3), [])
  const [i, setI] = useState(0)
  if (i >= qs.length) return <p className="small muted pop">Exercícios feitos. Quando quiser, vá para a checagem.</p>
  return <Pergunta key={qs[i].id} p={qs[i]} mid={m.id} via="pratica" metodo={metodo} comConf rotulo={`Exercício ${i + 1} de ${qs.length}`} onFeito={(r, prox) => { if (r) onUsada(qs[i].id); if (prox) { setI(i + 1); if (i + 1 >= qs.length) onFim() } }} />
}
function Cartoes({ s, m, metodo, onFim }) {
  const cs = useMemo(() => (m.conceitos || []).map((c, i) => ({ c, id: idCartao(m.id, i), r: lembranca(s, idCartao(m.id, i)) ?? 0.5 })).sort((a, b) => a.r - b.r).slice(0, 6), [])
  const [i, setI] = useState(0)
  if (i >= cs.length) return <p className="small muted pop">Cartões revisados. Agora vamos ver se fixou.</p>
  return <><div className="small muted">Cartão {i + 1} de {cs.length}</div><Cartao key={cs[i].id} c={cs[i].c} id={cs[i].id} mid={m.id} metodo={metodo} via="cartoes" onFeito={() => { setI(i + 1); if (i + 1 >= cs.length) onFim() }} /></>
}
function Ensinar({ m, tema }) {
  const [txt, setTxt] = useState(''), [res, setRes] = useState(null)
  const conferir = () => {
    const t = sem(txt)
    const usou = [], faltou = []
    ;(m.conceitos || []).slice(0, 8).forEach(c => { const palavras = sem(c.termo).split(/\s+/).filter(w => w.length >= 4).map(w => w.slice(0, Math.max(4, w.length - 2))); (palavras.length && palavras.every(w => t.includes(w)) ? usou : faltou).push(c) })
    setRes({ usou, faltou })
  }
  return (
    <div>
      <p className="small">Explique <b>{tema}</b> com as suas palavras, como se fosse para um amigo que nunca ouviu falar. Não precisa ficar bonito.</p>
      <textarea className="in" rows={6} value={txt} onChange={e => setTxt(e.target.value)} placeholder="Então, isso é basicamente…" />
      <button className="btn soft full mt-s" disabled={txt.trim().length < 30} onClick={conferir}>Conferir minha explicação</button>
      {res && <div className="pop mt-s small">
        {res.usou.length > 0 && <p><b>Você usou:</b> {res.usou.map(c => c.termo).join(', ')}.</p>}
        {res.faltou.length > 0 ? <><p><b>Faltou falar de:</b></p><div className="conceitos">{res.faltou.slice(0, 4).map(c => <div key={c.termo}><b>{c.termo}</b><span className="muted">{c.def}</span></div>)}</div></>
          : <p>Cobriu os conceitos principais. Boa!</p>}
      </div>}
    </div>
  )
}

/* ---------- a sessão ---------- */
export function SessaoEstudo({ s, mid }) {
  const m = s.estudos.materias.find(x => x.id === mid)
  const sug = useMemo(() => m && escolherMetodo(s, m), [])
  const foco = useMemo(() => focoIdeal(s), [])
  const [metodo, setMetodo] = useState(sug?.k)
  const [fase, setFase] = useState('inicio')
  const [t0, setT0] = useState(0), [, tick] = useState(0)
  const [claro, setClaro] = useState(null)
  const [usadas, setUsadas] = useState([])
  const [check, setCheck] = useState(null), [ci, setCi] = useState(0), [resps, setResps] = useState([])
  const [res, setRes] = useState(null), [pronto, setPronto] = useState(false)
  useEffect(() => { if (fase !== 'estudo') return; const iv = setInterval(() => tick(x => x + 1), 15000); return () => clearInterval(iv) }, [fase])
  if (!m) return <p>Matéria não encontrada.</p>
  const top = m.topicos.find(t => !t.feito) || m.topicos[0]
  const tema = top?.nome || m.nome
  const min = t0 ? (Date.now() - t0) / 60000 : 0
  const outros = metodosPossiveis(m).filter(k => k !== metodo)

  const montarChecagem = () => {
    const qs = ordemPerguntas(getState(), m).filter(p => !usadas.includes(p.id)).slice(0, 3).map(p => ({ tipo: 'p', p }))
    const cs = qs.length ? [] : (m.conceitos || []).map((c, i) => ({ tipo: 'c', c, id: idCartao(m.id, i) })).sort(() => Math.random() - 0.5).slice(0, 2)
    const l = qs.length ? qs : cs
    if (!l.length) return finalizar([])
    setCheck(l); setFase('checagem')
  }
  const finalizar = (rs, completa = true) => {
    let r = null
    update(d => {
      r = registrarSessao(d, { mid, metodo, min, claro, respostas: rs, completa })
      if (completa) award(d, 10, 'Sessão de estudo', 'Conhecimento')
      // próxima revisão no momento em que a SUA memória começa a falhar
      const x = d.estudos.materias.find(y => y.id === mid), prox = x && proximaRevisao(d, x)
      if (prox) {
        const k = dayKey(prox), t = d.tasks.filter(y => y.materia === mid && y.revisao && y.status === 'aberta').sort((a, b) => (a.prazo || '').localeCompare(b.prazo || ''))[0]
        if (t && (!x.prova || k < x.prova)) t.prazo = k
      }
    })
    if (!completa) { toast('Tudo bem parar. O que você viu já conta.'); return closeSheet() }
    setRes(r); setFase('fim')
  }
  const proxCheck = (r, prox) => {
    const nr = r ? [...resps, r] : resps
    if (r) setResps(nr)
    if (prox !== false) { if (ci + 1 >= check.length) finalizar(nr); else setCi(ci + 1) }
  }

  if (fase === 'inicio') return (
    <div>
      <span className="eyebrow">Estudar agora</span>
      <h2 style={{ marginTop: 6 }}>{m.nome}</h2>
      <p className="small muted" style={{ margin: '4px 0 0' }}>Hoje: {tema}</p>
      <button className="metodo on mt">
        <span className="tile-ic t-blue"><Icon n={METODOS[metodo].ic} s={22} /></span>
        <span style={{ flex: 1 }}><b>{METODOS[metodo].nome}</b><span className="small muted">{metodo === sug.k ? sug.motivo : METODOS[metodo].desc}</span></span>
      </button>
      {outros.length > 0 && <><div className="small muted mt-s">Prefere outro jeito hoje?</div>
        <div className="chips mt-s">{outros.map(k => <button key={k} onClick={() => setMetodo(k)}><Icon n={METODOS[k].ic} s={14} /> {METODOS[k].curto}</button>)}</div></>}
      <p className="small muted mt-s">Sessão de uns <b>{foco.min} min</b>{foco.n >= 3 ? ', o seu foco ideal' : ''}. No fim, 2 ou 3 perguntas rápidas para ver se fixou.</p>
      <button className="btn acc full mt-s" onClick={() => { setT0(Date.now()); setFase('estudo') }}><Icon n="play" s={18} />Começar</button>
    </div>
  )
  if (fase === 'estudo') return (
    <div>
      <div className="row between" style={{ paddingRight: 44, gap: 8 }}><span className="eyebrow">{METODOS[metodo].curto} · {tema}</span><span className="small muted">{Math.floor(min)} de ~{foco.min} min</span></div>
      <div className="bar" style={{ marginTop: 6, height: 5 }}><i style={{ width: Math.min(100, min / foco.min * 100) + '%' }} /></div>
      <div className="mt-s">
        {metodo === 'visual' && <Video tema={tema} m={m} />}
        {metodo === 'leitura' && <Leitura s={s} tema={tema} m={m} top={top} />}
        {metodo === 'pratica' && <Pratica s={s} m={m} metodo={metodo} onUsada={id => setUsadas(u => [...u, id])} onFim={() => setPronto(true)} />}
        {metodo === 'cartoes' && <Cartoes s={s} m={m} metodo={metodo} onFim={() => setPronto(true)} />}
        {metodo === 'ensinar' && <Ensinar m={m} tema={tema} />}
      </div>
      {min >= foco.min && <p className="small pop mt-s" style={{ color: 'var(--acc)' }}>Já deu o seu tempo ideal de foco. Bora conferir o que ficou?</p>}
      <button className={'btn full mt-s ' + (pronto || min >= 2 || metodo === 'ensinar' ? 'acc' : 'soft')} onClick={() => setFase('claro')}>Terminei, quero conferir</button>
      <button className="btn ghost full mt-s" onClick={() => finalizar([], false)}>Parar por aqui</button>
    </div>
  )
  if (fase === 'claro') return (
    <div>
      <span className="eyebrow">Antes de conferir</span>
      <h2 style={{ marginTop: 6 }}>Ficou claro?</h2>
      <p className="small muted">Responda com sinceridade. Comparar o que você sente com o que você acerta é o que me ensina a te ajudar.</p>
      <div className="opts">{[[1, 'Ainda está confuso'], [2, 'Mais ou menos'], [3, 'Entendi bem']].map(([k, n]) => <button key={k} className="opt" onClick={() => { setClaro(k); montarChecagem() }}><b>{n}</b></button>)}</div>
    </div>
  )
  if (fase === 'checagem') {
    const x = check[ci]
    return (
      <div>
        <span className="eyebrow">Conferindo · {ci + 1} de {check.length}</span>
        {x.tipo === 'p'
          ? <Pergunta key={x.p.id} p={x.p} mid={mid} via="checagem" metodo={metodo} onFeito={proxCheck} />
          : <Cartao key={x.id} c={x.c} id={x.id} mid={mid} metodo={metodo} via="checagem" onFeito={r => proxCheck(r, true)} />}
      </div>
    )
  }
  // fim
  const acertos = resps.filter(r => r.ok).length, ilusao = claro === 3 && resps.length && acertos / resps.length < 0.6
  return (
    <div style={{ textAlign: 'center' }}>
      <span className="bigic" style={{ background: 'var(--acc-2)', color: 'var(--acc)' }}><Icon n={ilusao ? 'shield' : 'trophy'} s={40} /></span>
      <h2 style={{ marginTop: 10 }}>{resps.length ? `${acertos} de ${resps.length} na checagem` : 'Sessão feita'}</h2>
      <p className="small" style={{ lineHeight: 1.5 }}>
        {ilusao ? 'Você sentiu que entendeu, mas a checagem mostrou que ainda não está firme. Isso é muito comum: ler dá a sensação de saber. Essas perguntas voltam amanhã para fixar.'
          : claro === 1 && resps.length && acertos === resps.length ? 'Você achou que estava confuso, mas acertou tudo. Você sabe mais do que pensa.'
          : res?.ganho != null && res.ganho > 0.1 ? `${METODOS[metodo].curto} funcionou bem hoje: acertou acima do que eu esperava. Vou lembrar disso.`
          : res?.ganho != null && res.ganho < -0.15 ? `Esse jeito não rendeu tanto hoje. Da próxima vez posso sugerir outro.`
          : res?.ganho == null && resps.length ? 'Você viu essas perguntas há pouco, então ainda não dá para saber se fixou. Amanhã eu confiro: o que fica no dia seguinte é o que conta.'
          : 'Anotei como foi. A cada sessão eu entendo melhor como você aprende.'}
      </p>
      <p className="small muted">{Math.max(1, Math.round(min))} min de estudo · +10 XP</p>
      {top && !top.feito && <button className="btn soft full mt-s" onClick={() => { update(d => { const t = d.estudos.materias.find(y => y.id === mid)?.topicos.find(y => y.id === top.id); if (t) { t.feito = true; award(d, 5, 'Tópico estudado', 'Conhecimento') } }); closeSheet() }}>Marcar "{top.nome}" como estudado</button>}
      <button className="btn acc full mt-s" onClick={closeSheet}>Fechar</button>
    </div>
  )
}
