import { useEffect, useRef, useState } from 'react'
import { CATS, DESAFIOS, addDays, update, log, award, toast, openSheet, closeSheet, setTab, uid, prazoLabel, resetAll, periodoAtual, getState } from '../store.js'
import { candidates, missionFromTask, startMission, rotStep, finishFocus, adiar, completeStep } from '../engine.js'
import { THEMES } from '../themes.js'
import { STYLES, STYLE_NOME } from '../brain.js'
import { askPermission, permState } from '../notify.js'
import { chime } from '../sound.js'
import Icon from '../icons.jsx'
import { HumorIA, Memoria, Avatar } from '../screens/Amigo.jsx'
import { CigConfig } from '../screens/Cigarros.jsx'
import { SessaoEstudo } from '../screens/Sessao.jsx'
import { Instalar, Sobre, INTERESSES } from './Extras.jsx'
import { HUMORES_IA } from '../companion.js'
import Conta from './Conta.jsx'
import { MODELOS, novoContador } from '../contadores.js'
import IconePicker from './IconePicker.jsx'
import { PainelAdd } from '../screens/Painel.jsx'
import { iniciarPomodoro } from '../pomodoro.js'

const fmt = sec => Math.floor(sec / 60) + ':' + String(Math.max(0, sec) % 60).padStart(2, '0')
const Seg = ({ value, opts, onChange }) => <div className="seg">{opts.map(([v, n]) => <button key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{n}</button>)}</div>
const Chips = ({ value, opts, onChange, multi }) => (
  <div className="chips">{opts.map(o => { const on = multi ? value.includes(o) : value === o; return <button key={o} className={on ? 'on' : ''} onClick={() => onChange(multi ? (on ? value.filter(x => x !== o) : [...value, o]) : o)}>{o}</button> })}</div>
)
function useCountdown(sec, running = true, onEnd) {
  const [t, setT] = useState(sec)
  const endRef = useRef(onEnd); endRef.current = onEnd
  useEffect(() => {
    if (!running) return
    const i = setInterval(() => setT(x => { if (x <= 1) { clearInterval(i); setTimeout(() => endRef.current && endRef.current(), 0); return 0 } return x - 1 }), 1000)
    return () => clearInterval(i)
  }, [running])
  return t
}
function Breath({ small }) {
  const [inh, setInh] = useState(false)
  useEffect(() => { let ph = 0; setTimeout(() => setInh(true), 50); const i = setInterval(() => { ph++; setInh(ph % 10 < 4) }, 1000); return () => clearInterval(i) }, [])
  return <div className="breath" style={small ? { width: 160, height: 160 } : null}><div className={'c' + (inh ? ' in' : '')} /><div className="lbl">{inh ? 'Inspira' : 'Solta devagar'}</div></div>
}

/* ---------------- onboarding ---------------- */
function Onboarding({ s, step: st0 = 0 }) {
  const [step, setStep] = useState(st0)
  const [p, setP] = useState({ ...s.perfil })
  const [extra, setExtra] = useState('')
  const [tema, setTema] = useState(s.prefs.tema)
  const [gostos, setGostos] = useState(s.sobre.interesses)
  const [jogo, setJogo] = useState(s.sobre.jogo), [musica, setMusica] = useState(s.sobre.musica), [area, setArea] = useState(s.sobre.area)
  const [humorIA, setHumorIA] = useState(s.amigo.humor)
  const [acompanhar, setAcompanhar] = useState(() => s.contadores.map(c => c.modelo).filter(m => MODELOS[m]))
  const [fuma, setFuma] = useState(s.painel.includes('cig'))
  const set = (k, v) => setP(x => ({ ...x, [k]: v }))
  const nomes = Object.fromEntries(Object.entries(DESAFIOS).map(([k, d]) => [d.nome, k]))
  const finish = async () => {
    update(d => {
      d.perfil = { ...p, onboarded: true }; d.prefs.tema = tema
      Object.assign(d.sobre, { interesses: gostos, jogo: jogo.trim(), musica: musica.trim(), area: area.trim() }); d.amigo.humor = humorIA
      gostos.forEach(i => { d.taste.topicos[i] = Math.max(d.taste.topicos[i] || 0, 1) })
      // o painel começa com o que a pessoa escolheu acompanhar
      acompanhar.forEach(k => { if (!d.contadores.some(c => c.modelo === k)) d.contadores.push(novoContador(k)) })
      const cts = d.contadores.filter(c => acompanhar.includes(c.modelo) || c.modelo === 'custom').map(c => 'ct:' + c.id)
      const fumante = fuma || p.desafios.includes('nicotina')
      d.painel = [...(fumante ? ['cig'] : []), ...cts, 'nav:pomodoro', 'nav:amigo', 'nav:estudos', 'nav:feed', 'info:humor', 'info:dia', 'nav:rotinas', 'nav:sons', 'nav:jornada', 'nav:lista'].slice(0, 16)
    })
    closeSheet()
    if (permState() === 'default') await askPermission()
  }
  const ex = { gentil: 'Sem pressa. Que tal abrir o material da aula? Só isso já conta.', direto: 'Abrir o material. 10 min. Agora.', divertido: 'Missão nova: abrir o material. +5 XP só de começar.', desafio: 'Desafio de 10 min: abrir o material. Topa?' }
  const pages = [
    <>
      <h1 className="pop" style={{ marginTop: 26 }}>Oi. Eu sou o RITMO.</h1>
      <p className="muted" style={{ fontSize: 16 }}>Eu respondo uma pergunta, a qualquer hora: <b>"o que eu faço agora?"</b>. Uma missão por vez. Começar vale mais que terminar, e dia ruim não zera nada.</p>
      <p className="muted" style={{ fontSize: 16 }}>Ninguém é igual. Vou aprender com você: horários, tom de mensagem, tamanho de tarefa. Tudo fica no seu aparelho, e se você quiser, numa conta para usar também no computador.</p>
      <button className="btn soft full mt" onClick={() => openSheet('conta')}><Icon n="user" s={18} />Já tenho conta: entrar</button>
    </>,
    <>
      <h2 style={{ marginTop: 20 }}>Como posso te chamar?</h2>
      <input className="in mt-s" value={p.nome} onChange={e => set('nome', e.target.value)} placeholder="Seu nome ou apelido" />
      <label className="f">Por que você quer mudar a rotina? (aparece nos lembretes, às vezes)</label>
      <input className="in" value={p.porque} onChange={e => set('porque', e.target.value)} placeholder="Ex.: terminar a faculdade com calma" />
    </>,
    <>
      <h2 style={{ marginTop: 20 }}>O que costuma te puxar?</h2>
      <p className="muted small">Marque o que for seu. Cada um ganha um botão de socorro feito para ele. Ninguém vê isso além de você.</p>
      <Chips multi value={p.desafios.map(k => DESAFIOS[k]?.nome).filter(Boolean)} opts={Object.keys(nomes)} onChange={v => set('desafios', v.map(n => nomes[n]))} />
      <label className="f">Outro hábito que você quer acompanhar</label>
      <div className="row"><input className="in" value={extra} onChange={e => setExtra(e.target.value)} placeholder="Ex.: roer unha" />
        <button className="btn ink sm" style={{ minHeight: 46 }} onClick={() => { if (extra.trim()) { set('extras', [...p.extras, extra.trim()]); setExtra('') } }}>+</button></div>
      {p.extras.length > 0 && <div className="chips mt-s">{p.extras.map(x => <button key={x} className="on" onClick={() => set('extras', p.extras.filter(y => y !== x))}>{x} ×</button>)}</div>}
    </>,
    <>
      <h2 style={{ marginTop: 20 }}>O que você quer acompanhar?</h2>
      <p className="muted small">Cada um vira um card no seu painel, com contador, limite e o que a rede neural for percebendo. Dá para mudar quando quiser.</p>
      <div className="pn-opts mt-s">
        {Object.entries(MODELOS).map(([k, m]) => <button key={k} className={'pn-opt' + (acompanhar.includes(k) ? ' on' : '')} onClick={() => setAcompanhar(acompanhar.includes(k) ? acompanhar.filter(x => x !== k) : [...acompanhar, k])}><Icon n={m.ic} s={18} /><span>{m.nome}</span>{acompanhar.includes(k) && <Icon n="check" s={16} w={2.6} />}</button>)}
        <button className={'pn-opt' + (fuma || p.desafios.includes('nicotina') ? ' on' : '')} onClick={() => setFuma(!fuma)}><Icon n="lu:Cigarette" s={18} /><span>Cigarro ou vape</span>{(fuma || p.desafios.includes('nicotina')) && <Icon n="check" s={16} w={2.6} />}</button>
      </div>
    </>,
    <>
      <h2 style={{ marginTop: 20 }}>Do que você curte?</h2>
      <p className="muted small">Vira gancho para os exemplos das explicações e para o Feed, que mistura isso com o que você quer aprender.</p>
      <Chips multi value={gostos} opts={INTERESSES} onChange={setGostos} />
      <div className="grid2 mt-s">
        <div><label className="f">Jogo favorito</label><input className="in" value={jogo} onChange={e => setJogo(e.target.value)} placeholder="Ex.: Valorant" /></div>
        <div><label className="f">Música / artista</label><input className="in" value={musica} onChange={e => setMusica(e.target.value)} placeholder="Ex.: lofi" /></div>
      </div>
      <label className="f">O que você estuda ou trabalha</label><input className="in" value={area} onChange={e => setArea(e.target.value)} placeholder="Ex.: Engenharia de Software" />
    </>,
    <>
      <h2 style={{ marginTop: 20 }}>Seu amigo no app</h2>
      <p className="muted small">Ele tira dúvida de matéria, faz perguntas rápidas para você treinar e te dá um empurrão sem pressão. Com o tempo, aprende o seu jeito de falar. Escolha a personalidade dele.</p>
      <div className="opts">{HUMORES_IA.map(h => (
        <button key={h.id} className={'opt' + (humorIA === h.id ? ' on' : '')} onClick={() => setHumorIA(h.id)}><Avatar humor={h.id} size={40} /><span><b>{h.nome}</b><span className="small muted">{h.desc}</span></span></button>
      ))}</div>
    </>,
    <>
      <h2 style={{ marginTop: 20 }}>Quando você rende mais?</h2>
      <div className="mt-s"><Seg value={p.cronotipo} opts={[['manhã', 'De manhã'], ['neutro', 'Depende'], ['noite', 'À noite']]} onChange={v => set('cronotipo', v)} /></div>
      <h2 className="mt">Que tipo de mensagem te faz levantar?</h2>
      <p className="muted small">É só o ponto de partida. A rede neural testa e ajusta com o tempo.</p>
      <div className="opts">{STYLES.map(st => (
        <button key={st} className={'opt' + (p.estiloInicial === st ? ' on' : '')} onClick={() => set('estiloInicial', st)}><span><b>{STYLE_NOME[st]}</b><span className="small muted">{ex[st]}</span></span></button>
      ))}</div>
    </>,
    <>
      <h2 style={{ marginTop: 20 }}>Escolha a cara do seu app</h2>
      <p className="muted small">Dá para trocar quando quiser na aba Você. Alguns temas se desbloqueiam subindo de nível.</p>
      <div className="theme-grid">{THEMES.filter(t => t.nivel === 1).map(t => (
        <button key={t.id} className={'theme' + (tema === t.id ? ' on' : '')} onClick={() => { setTema(t.id); update(d => { d.prefs.tema = t.id }) }}>
          <div className="sw" style={{ background: t.v.bg }}>{[t.v.acc, t.v.gold, t.v.plum].map((c, i) => <i key={i} style={{ background: c }} />)}</div>
          <div className="tx" style={{ fontFamily: t.font }}><b>{t.nome}</b><span className="muted">{t.desc}</span></div>
        </button>
      ))}</div>
    </>,
    <>
      <h2 style={{ marginTop: 20 }}>Lembretes que não somem</h2>
      <p className="muted" style={{ fontSize: 16 }}>Quando for hora de algo, o lembrete aparece <b>fixo no topo</b> e fica lá até você responder: Começar, Adiar ou Hoje não. Se ignorar, ele não some nem te cobra. Só continua ali.</p>
      <p className="muted" style={{ fontSize: 16 }}>No máximo 8 por dia, nunca no horário de silêncio. Vou pedir permissão para avisar também pelo sistema.</p>
    </>,
  ]
  const last = pages.length - 1
  return (
    <>
      <div className="dots">{pages.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
      {pages[step]}
      <div className="grid2 mt">
        {step > 0 ? <button className="btn soft" onClick={() => setStep(step - 1)}>Voltar</button> : <span />}
        <button className="btn acc" onClick={() => step < last ? setStep(step + 1) : finish()}>{step < last ? 'Continuar' : 'Vamos lá'}</button>
      </div>
    </>
  )
}

/* ---------------- tarefas ---------------- */
function Detalhe({ s, id, quebrar }) {
  const t = s.tasks.find(x => x.id === id)
  const [tx, setTx] = useState(''), [dur, setDur] = useState(5)
  const inp = useRef(null)
  useEffect(() => { if (quebrar) setTimeout(() => inp.current?.focus(), 350) }, [])
  if (!t) return null
  const add = () => { if (!tx.trim()) return; update(d => { const x = d.tasks.find(y => y.id === id); x.etapas.push({ id: uid(), texto: tx.trim(), dur, feita: false }); if (x.status === 'feita') x.status = 'aberta' }); setTx(''); toast('Etapa adicionada. Menor = mais fácil de começar.') }
  const toggle = e => update(d => { const x = d.tasks.find(y => y.id === id), et = x.etapas.find(z => z.id === e.id); if (!et.feita) completeStep(d, id, false, et.id); else { et.feita = false; x.status = 'aberta' } })
  return (
    <>
      <div className="row wrap" style={{ gap: 6 }}>
        <span className="chip"><span className="dot" style={{ background: CATS[t.categoria] }} />{t.categoria}</span>
        <span className="chip">Prioridade {['baixa', 'média', 'alta'][t.prioridade - 1]}</span>
        <span className="chip">{prazoLabel(t.prazo, s)}</span>{t.horario && <span className="chip">{t.horario}</span>}<span className="chip">{t.duracao} min</span>
        {t.vezesAdiada > 0 && <span className="chip gold">adiada {t.vezesAdiada}x</span>}
      </div>
      <h2 style={{ marginTop: 12 }}>{t.titulo}</h2>
      {t.combo && <p className="small" style={{ margin: '6px 0 0' }}>Missão combo: <b>{t.combo}</b></p>}
      <div className="card mt-s" style={{ background: 'var(--bg)' }}>
        <div className="small muted">Primeiro passo físico</div><b>{t.passo || '—'}</b>
        <div className="small muted" style={{ marginTop: 10 }}>Versão mínima (vale XP igual)</div><b>{t.versaoMinima || '—'}</b>
      </div>
      <div className="row between mt"><h3>Etapas</h3><span className="small muted">{t.etapas.filter(e => e.feita).length}/{t.etapas.length}</span></div>
      {t.etapas.length ? t.etapas.map(e => (
        <button key={e.id} className="li" onClick={() => toggle(e)}>
          <span className={'ck' + (e.feita ? ' on' : '')} /><span style={{ flex: 1, textDecoration: e.feita ? 'line-through' : 'none', color: e.feita ? 'var(--muted)' : undefined }}>{e.texto}</span><span className="small muted">{e.dur}m</span>
        </button>
      )) : <p className="small muted">Sem etapas ainda. Quebre em passos que dá para concluir sozinhos.</p>}
      <div className="row mt-s">
        <input ref={inp} className="in" value={tx} onChange={e => setTx(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder="Nova etapa pequena…" />
        <select className="in" style={{ width: 80 }} value={dur} onChange={e => setDur(+e.target.value)}>{[2, 5, 10, 15, 25].map(n => <option key={n} value={n}>{n}</option>)}</select>
        <button className="btn ink sm" style={{ minHeight: 46 }} onClick={add} aria-label="Adicionar etapa">+</button>
      </div>
      <div className="stack mt">
        <button className="btn acc full" onClick={() => startMission(id)}>Iniciar foco</button>
        <div className="grid2">
          <button className="btn soft" onClick={() => startMission(id, { minutes: 5, forceMin: true })}>Fazer a versão mínima</button>
          <button className="btn soft" onClick={() => openSheet('tarefa', { id })}>Editar</button>
        </div>
        <button className="btn ghost full" onClick={() => { update(d => { d.tasks.find(x => x.id === id).status = 'descartada'; log(d, 'descarte', { ref: id }) }); closeSheet(); toast('Descartada. Uma coisa a menos na cabeça.') }}>Descartar tarefa</button>
      </div>
    </>
  )
}

function TarefaForm({ s, id }) {
  const t0 = id ? s.tasks.find(x => x.id === id) : null
  const [f, setF] = useState(t0 ? { ...t0, pz: !t0.prazo ? 'sem' : t0.prazo === s.day ? 'hoje' : t0.prazo === addDays(1) ? 'amanha' : 'semana' }
    : { titulo: '', passo: '', versaoMinima: '', categoria: 'Conhecimento', prioridade: 2, pz: 'sem', horario: '', duracao: 15, combo: '', et: '' })
  const set = (k, v) => setF(x => ({ ...x, [k]: v }))
  const save = () => {
    if (!f.titulo.trim()) return toast('Dê um nome para a tarefa.')
    const prazo = { sem: '', hoje: s.day, amanha: addDays(1), semana: addDays(5) }[f.pz]
    const data = { titulo: f.titulo.trim(), passo: f.passo.trim(), versaoMinima: f.versaoMinima.trim(), categoria: f.categoria, prioridade: +f.prioridade, prazo, horario: f.horario, duracao: +f.duracao, combo: f.combo.trim() }
    if (id) { update(d => Object.assign(d.tasks.find(x => x.id === id), data)); openSheet('detalhe', { id }); return }
    const etapas = (f.et || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [tx, m] = l.split('|'); return { id: uid(), texto: tx.trim(), dur: +(m || '').trim() || 5, feita: false } })
    update(d => d.tasks.push({ id: uid(), status: 'aberta', vezesAdiada: 0, retomou: '', etapas, ...data }))
    closeSheet(); toast('Tarefa salva.')
  }
  return (
    <>
      <h2>{id ? 'Editar tarefa' : 'Nova tarefa'}</h2>
      <label className="f">O que é</label><input className="in" value={f.titulo} onChange={e => set('titulo', e.target.value)} placeholder="Ex.: Trabalho de BD" />
      <label className="f">Primeiro passo físico (o que suas mãos fazem primeiro)</label><input className="in" value={f.passo} onChange={e => set('passo', e.target.value)} placeholder="Ex.: Abrir o PDF do enunciado" />
      <label className="f">Versão mínima (o dia ruim também conta)</label><input className="in" value={f.versaoMinima} onChange={e => set('versaoMinima', e.target.value)} placeholder="Ex.: Ler só o primeiro parágrafo" />
      <div className="grid2">
        <div><label className="f">Categoria</label><select className="in" value={f.categoria} onChange={e => set('categoria', e.target.value)}>{Object.keys(CATS).map(c => <option key={c}>{c}</option>)}</select></div>
        <div><label className="f">Prioridade</label><select className="in" value={f.prioridade} onChange={e => set('prioridade', e.target.value)}><option value="3">Alta</option><option value="2">Média</option><option value="1">Baixa</option></select></div>
        <div><label className="f">Prazo</label><select className="in" value={f.pz} onChange={e => set('pz', e.target.value)}><option value="sem">Sem prazo</option><option value="hoje">Hoje</option><option value="amanha">Amanhã</option><option value="semana">Esta semana</option></select></div>
        <div><label className="f">Horário fixo</label><input className="in" type="time" value={f.horario} onChange={e => set('horario', e.target.value)} /></div>
        <div><label className="f">Duração total</label><select className="in" value={f.duracao} onChange={e => set('duracao', e.target.value)}>{[5, 10, 15, 25, 50, 90].map(n => <option key={n} value={n}>{n} min</option>)}</select></div>
        <div><label className="f">Combo (opcional)</label><input className="in" value={f.combo} onChange={e => set('combo', e.target.value)} placeholder="com um podcast" /></div>
      </div>
      {!id && <><label className="f">Etapas (uma por linha, "texto | minutos")</label><textarea className="in" value={f.et} onChange={e => set('et', e.target.value)} placeholder={'Abrir o enunciado | 5\nListar as tabelas | 10'} /></>}
      <button className="btn ink full mt" onClick={save}>Salvar</button>
    </>
  )
}

function Todas({ s }) {
  return (
    <>
      <h2>Todas as tarefas</h2>
      <p className="muted small">Só aqui. A tela inicial mostra uma de cada vez.</p>
      {s.tasks.filter(t => t.status === 'aberta').map(t => (
        <button key={t.id} className="li" onClick={() => openSheet('detalhe', { id: t.id })}>
          <span className="dot" style={{ background: CATS[t.categoria] }} />
          <span style={{ flex: 1 }}><span className="t">{t.titulo}</span><br /><span className="s">{prazoLabel(t.prazo, s)} · {t.etapas.length ? `${t.etapas.filter(e => e.feita).length}/${t.etapas.length} etapas` : t.duracao + ' min'}</span></span>
          <Icon n="right" s={16} className="muted" />
        </button>
      ))}
      <button className="btn ink full mt" onClick={() => openSheet('tarefa', {})}>+ Nova tarefa</button>
    </>
  )
}

function Pesada({ s, id }) {
  const t = s.tasks.find(x => x.id === id); if (!t) return null
  return (
    <>
      <span className="eyebrow">Adiada {t.vezesAdiada} vezes</span>
      <h2 style={{ marginTop: 6 }}>Essa está pesada. O que ajuda mais?</h2>
      <p className="muted">Adiar não é falhar. Só quer dizer que o tamanho não está certo.</p>
      <div className="stack mt">
        <button className="btn acc full" onClick={() => openSheet('detalhe', { id, quebrar: true })}>Quebrar em algo menor</button>
        <button className="btn soft full" onClick={() => { update(d => { const x = d.tasks.find(y => y.id === id); d.skip[id] = d.day; x.vezesAdiada = 0; if (!x.prazo || x.prazo < addDays(1)) x.prazo = addDays(1) }); closeSheet(); toast('Movida para amanhã, sem dívida.') }}>Mover para outro dia</button>
        <button className="btn ghost full" onClick={() => { update(d => { d.tasks.find(y => y.id === id).status = 'descartada' }); closeSheet(); toast('Descartada. Uma coisa a menos.') }}>Descartar</button>
      </div>
    </>
  )
}

/* ---------------- rotina ---------------- */
function RotinaRun({ s, id }) {
  const r = s.rotinas.find(x => x.id === id)
  if (!r) return null
  const i = r.itens.findIndex(x => !x.feita)
  if (i < 0) return <><h2>Rotina feita hoje.</h2><button className="btn acc full mt" onClick={closeSheet}>Fechar</button></>
  const it = r.itens[i]
  return (
    <>
      <span className="eyebrow">{r.nome} · etapa {i + 1} de {r.itens.length}</span>
      <div className="dots" style={{ marginTop: 10 }}>{r.itens.map(x => <i key={x.id} className={x.feita ? 'on' : ''} />)}</div>
      <h1 className="pop" key={it.id} style={{ margin: '28px 0 6px' }}>{it.texto}</h1>
      <p className="muted">{it.dur} min · âncora: {r.ancora}</p>
      <div className="stack mt">
        <button className="btn acc full" style={{ minHeight: 58 }} onClick={() => rotStep(id, i, true)}>Feito</button>
        <button className="btn soft full" onClick={() => rotStep(id, i, false)}>Pular essa hoje</button>
        <button className="btn ghost full" onClick={() => { closeSheet(); toast('O que você fez já ficou marcado.') }}>Parar por aqui</button>
      </div>
    </>
  )
}
function RotinaForm({ s, id }) {
  const r = id ? s.rotinas.find(x => x.id === id) : null
  const [f, setF] = useState({ nome: r?.nome || '', ancora: r?.ancora || '', periodo: r?.periodo || periodoAtual(), horario: r?.horario || '', itens: r ? r.itens.map(i => i.texto + ' | ' + i.dur).join('\n') : '' })
  const set = (k, v) => setF(x => ({ ...x, [k]: v }))
  const save = () => {
    if (!f.nome.trim()) return toast('Dê um nome para a rotina.')
    const itens = f.itens.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [tx, m] = l.split('|'); return { id: uid(), texto: tx.trim(), dur: +(m || '').trim() || 2, feita: false } })
    if (!itens.length) return toast('Coloque pelo menos uma etapa.')
    const data = { nome: f.nome.trim(), ancora: f.ancora.trim() || 'Sem âncora', periodo: f.periodo, horario: f.horario, itens }
    update(d => { if (id) Object.assign(d.rotinas.find(x => x.id === id), data); else d.rotinas.push({ id: uid(), ativa: true, categoria: 'Saúde', ...data }) })
    closeSheet(); toast('Rotina salva.')
  }
  return (
    <>
      <h2>{id ? 'Editar rotina' : 'Nova rotina'}</h2>
      <label className="f">Nome</label><input className="in" value={f.nome} onChange={e => set('nome', e.target.value)} placeholder="Ex.: Rotina da noite" />
      <label className="f">Âncora: "quando eu…"</label><input className="in" value={f.ancora} onChange={e => set('ancora', e.target.value)} placeholder="Ex.: Depois de escovar os dentes" />
      <div className="grid2">
        <div><label className="f">Período</label><select className="in" value={f.periodo} onChange={e => set('periodo', e.target.value)}>{['manhã', 'tarde', 'noite'].map(p => <option key={p}>{p}</option>)}</select></div>
        <div><label className="f">Horário do lembrete</label><input className="in" type="time" value={f.horario} onChange={e => set('horario', e.target.value)} /></div>
      </div>
      <label className="f">Etapas (uma por linha, "texto | minutos")</label>
      <textarea className="in" style={{ minHeight: 140 }} value={f.itens} onChange={e => set('itens', e.target.value)} placeholder={'Beber água | 1\nEscovar os dentes | 3'} />
      <button className="btn ink full mt" onClick={save}>Salvar</button>
      {id && <button className="btn ghost full mt-s" onClick={() => { update(d => { d.rotinas = d.rotinas.filter(x => x.id !== id) }); closeSheet() }}>Excluir rotina</button>}
    </>
  )
}

/* ---------------- foco ---------------- */
function FimFoco({ s }) {
  const f = s.focus; if (!f) return null
  return (
    <>
      <span className="eyebrow">{f.planned} min feitos</span>
      <h2 style={{ marginTop: 6 }}>Levanta, bebe uma água.</h2>
      <p className="muted">{f.id ? 'Terminou essa etapa?' : 'Bloco concluído.'}</p>
      <div className="stack mt">
        <button className="btn acc full" onClick={() => finishFocus(f.id ? 'completo' : 'avancei')}>{f.id ? 'Sim, terminei' : 'Fechar o bloco'}</button>
        {f.id && <button className="btn soft full" onClick={() => finishFocus('avancei')}>Ainda não, mas avancei</button>}
      </div>
    </>
  )
}
function PomoFim({ n }) {
  return (
    <>
      <span className="eyebrow">Pomodoro completo</span>
      <h2 style={{ marginTop: 6 }}>{n} bloco{n > 1 ? 's' : ''} de foco. Isso é muito.</h2>
      <p className="muted">Agora descansa de verdade: água, alongar, olhar longe. O XP já está na conta.</p>
      <div className="stack mt">
        <button className="btn acc full" onClick={closeSheet}>Fechar</button>
        <button className="btn soft full" onClick={() => { closeSheet(); iniciarPomodoro({ titulo: 'Mais um bloco', ciclos: 1 }) }}>Mais um bloco</button>
      </div>
    </>
  )
}
function PomoAgenda({ s, id }) {
  const a = s.pomo.agenda.find(x => x.id === id); if (!a) return null
  const m = a.mid && s.estudos.materias.find(x => x.id === a.mid)
  return (
    <>
      <span className="eyebrow">Horário programado · {a.hora}</span>
      <h2 style={{ marginTop: 6 }}>Hora de: {a.titulo}{m ? ' · ' + m.nome : ''}</h2>
      <p className="muted">{a.ciclos} pomodoro{a.ciclos > 1 ? 's' : ''} de {s.pomo.foco} min. Começar já vale XP; parar no meio não tira nada.</p>
      <div className="stack mt">
        <button className="btn acc full" onClick={() => { closeSheet(); iniciarPomodoro({ titulo: a.titulo + (m ? ' · ' + m.nome : ''), ciclos: a.ciclos, mid: a.mid, agendaId: a.id }) }}><Icon n="play" s={18} />Começar agora</button>
        <button className="btn soft full" onClick={() => { closeSheet(); iniciarPomodoro({ titulo: a.titulo, ciclos: 1, mid: a.mid }) }}>Só 1 bloco hoje</button>
        <button className="btn ghost full" onClick={closeSheet}>Hoje não</button>
      </div>
    </>
  )
}
function Parei({ id, min }) {
  return (
    <>
      <h2>Você começou. Isso já conta.</h2>
      <p className="muted">{min} min registrados. O +5 XP do começo já está na conta. Nada some.</p>
      <div className="stack mt">
        {id && <button className="btn acc full" onClick={() => adiar(id)}>Voltar a isso em 15 min</button>}
        <button className="btn soft full" onClick={() => { closeSheet(); setTab('hoje') }}>Ver a próxima missão</button>
      </div>
    </>
  )
}

/* ---------------- socorro ---------------- */
function NaoSei({ s }) {
  const [i, setI] = useState(0)
  const c = candidates(s).filter(x => x.rank < 5)
  const opts = c.map(x => x.kind === 'task' && x.dur > 5 ? { ...missionFromTask(s, s.tasks.find(t => t.id === x.id), { forceMin: true }), style: x.style } : x)
    .concat(s.menu.petiscos.map(p => ({ kind: 'petisco', passo: p, titulo: 'Menu de dopamina', dur: 5 })))
  const o = opts[i % opts.length]
  return (
    <>
      <span className="eyebrow">Só uma coisa. Até 5 minutos.</span>
      <h1 className="pop" key={i} style={{ margin: '22px 0 8px' }}>{o.passo}</h1>
      <p className="muted">{o.titulo}{o.isMin ? ' · versão mínima' : ''}</p>
      <div className="stack mt">
        {o.kind === 'petisco'
          ? <button className="btn acc full" onClick={() => { update(d => { log(d, 'inicio', { ref: 'petisco', h: new Date().getHours() }); award(d, 5, 'Começou: ' + o.passo, 'Descanso') }); closeSheet() }}>Fazer isso agora</button>
          : <button className="btn acc full" onClick={() => startMission(o.id, { minutes: 2, forceMin: o.isMin, style: o.style })}>Começar só 2 minutos</button>}
        <button className="btn soft full" onClick={() => setI(i + 1)}>Outra opção</button>
      </div>
    </>
  )
}
function Travei({ s }) {
  const items = [['travado', 'Travado', 'Sei o que fazer, mas não consigo começar.'], ['ansioso', 'Ansioso', 'Coração acelerado, mente cheia.']]
  s.perfil.desafios.forEach(k => { const d = DESAFIOS[k]; if (d && d.tipo !== 'travado') items.push([k, d.sos, d.nome]) })
  s.perfil.extras.forEach(x => items.push(['x:' + x, 'Vontade: ' + x.toLowerCase(), 'Seu hábito personalizado']))
  const go = k => k === 'travado' ? openSheet('naoSei') : k === 'ansioso' ? openSheet('respirar') : k === 'feed' ? openSheet('feed') : openSheet('urge', { key: k })
  return (
    <>
      <h2>O que está acontecendo?</h2>
      <p className="muted">Sem julgamento. Escolha o mais perto.</p>
      <div className="opts">{items.map(([k, t, d]) => <button key={k} className="opt" onClick={() => go(k)}><span><b>{t}</b><span className="small muted">{d}</span></span></button>)}</div>
    </>
  )
}
function Respirar() {
  const t = useCountdown(60, true, () => openSheet('naoSei'))
  return (
    <>
      <span className="eyebrow">1 minuto de respiração</span>
      <h2 style={{ marginTop: 6 }}>Acompanhe o círculo.</h2>
      <Breath />
      <div className="big-time">{fmt(t)}</div>
      <button className="btn soft full mt" onClick={() => openSheet('naoSei')}>Pular para uma coisa pequena</button>
    </>
  )
}
const FEED_PASSOS = ['Coloque o celular com a tela para baixo.', 'Levante e estique os braços para cima.', 'Beba um gole de água.', 'Respire fundo três vezes.']
function Feed() {
  useEffect(() => { update(d => log(d, 'urge', { d: 'feed', h: new Date().getHours() })) }, [])
  const t = useCountdown(120, true, () => openSheet('feedDone'))
  const i = Math.min(3, Math.floor((120 - t) / 30))
  return (
    <>
      <span className="eyebrow">Intervenção de 2 minutos</span>
      <h2 style={{ marginTop: 6 }}>Tudo bem. Você percebeu, e isso já é o primeiro passo.</h2>
      <div className="card mt" style={{ background: 'var(--bg)' }}><div className="small muted">Agora:</div><h2 className="pop" key={i} style={{ marginTop: 4 }}>{FEED_PASSOS[i]}</h2></div>
      <div className="big-time mt">{fmt(t)}</div>
      <button className="btn acc full mt" onClick={() => openSheet('feedDone')}>Já larguei o celular</button>
    </>
  )
}
function FeedDone({ s }) {
  const m = candidates(s).filter(x => x.rank < 5)[0]
  const small = m ? (m.kind === 'task' ? missionFromTask(s, s.tasks.find(t => t.id === m.id), { forceMin: true }) : m) : null
  const retomar = () => { update(d => { log(d, 'retomada'); award(d, 15, 'Retomou', 'Disciplina') }) }
  return (
    <>
      <h2>Tudo bem. Qual é uma coisa pequena para agora?</h2>
      <div className="stack mt">
        {small && <button className="btn acc full" style={{ minHeight: 56, padding: '12px 16px' }} onClick={() => { retomar(); startMission(small.id, { minutes: 2, forceMin: small.kind === 'task' }) }}>{small.passo}</button>}
        {s.menu.petiscos.slice(0, 3).map(p => <button key={p} className="btn soft full" onClick={() => { retomar(); closeSheet() }}>{p}</button>)}
      </div>
      <p className="small muted mt">Voltar para algo real vale +15 XP de retomada.</p>
    </>
  )
}
function Urge({ s, k }) {
  const d = k.startsWith('x:') ? { nome: k.slice(2), coisa: k.slice(2).toLowerCase(), dicas: ['Sair do lugar onde você está', 'Beber um copo de água', 'Respirar fundo 5 vezes'] } : DESAFIOS[k]
  const [fase, setFase] = useState('ini'), [min, setMin] = useState(3), [ok, setOk] = useState(true)
  const [form, setForm] = useState({ intensidade: 3, gatilho: '', ajudou: '' })
  const start = m => { setMin(m); setFase('surf'); update(x => log(x, 'urge', { d: k, h: new Date().getHours() })) }
  const end = good => { setOk(good); setFase('fim') }
  if (fase === 'ini') return (
    <>
      <span className="eyebrow">Surfar a vontade</span>
      <h2 style={{ marginTop: 6 }}>A vontade de {d.coisa || 'fazer isso'} sobe, faz um pico e passa em poucos minutos.</h2>
      <p className="muted">Você não precisa vencer ela. Só atravessar.{s.perfil.porque ? ` Lembra do seu porquê: ${s.perfil.porque}.` : ''}</p>
      <div className="grid2 mt"><button className="btn plum" onClick={() => start(3)}>3 minutos</button><button className="btn plum" onClick={() => start(5)}>5 minutos</button></div>
      {k === 'nicotina' && <button className="btn ghost full mt-s" onClick={() => end(false)}>Já fumei, só quero anotar</button>}
      {d.ajuda && <p className="small muted mt">{d.ajuda}</p>}
    </>
  )
  if (fase === 'surf') return <Surf d={d} min={min} onEnd={end} />
  const C = (key, arr) => <Chips value={form[key]} opts={arr} onChange={v => setForm(f => ({ ...f, [key]: v }))} />
  return (
    <>
      <h2>{ok ? 'Você atravessou. Isso é força de verdade.' : 'Tudo bem. Registrar já ajuda a entender o padrão.'}</h2>
      <label className="f">Quão forte está agora? (1 a 5)</label>
      <Seg value={form.intensidade} opts={[1, 2, 3, 4, 5].map(n => [n, String(n)])} onChange={v => setForm(f => ({ ...f, intensidade: v }))} />
      <label className="f">O que puxou a vontade?</label>{C('gatilho', ['Estresse', 'Tédio', 'Depois de comer', 'Com amigos', 'Ao acordar', 'Sozinho à noite', 'Outro'])}
      <label className="f">O que ajudou?</label>{C('ajudou', [...(d.dicas || []).slice(0, 3), 'Respirar', 'Nada desta vez'])}
      <button className="btn plum full mt" onClick={() => {
        update(x => { log(x, 'urge_reg', { d: k, ...form }); if (ok) { log(x, 'urge_ok', { d: k }); award(x, 15, 'Atravessou a vontade', 'Saúde') } else if (k === 'nicotina') x.cig.logs.push(Date.now()) })
        closeSheet()
      }}>Salvar</button>
    </>
  )
}
function Surf({ d, min, onEnd }) {
  const total = min * 60
  const t = useCountdown(total, true, () => { chime(); onEnd(true) })
  const p = 1 - t / total
  const msgs = ['Repare onde a vontade aparece no corpo.', 'Ela está subindo. Isso é normal.', 'Respira com o círculo. Sem pressa.', 'Ela está no pico. Daqui só desce.', 'Está passando. Você está surfando.']
  const x = p * 300, y = 62 - 54 * Math.exp(-(((p - 0.5) / 0.2) ** 2))
  const dica = (d.dicas || [])[Math.floor(p * (d.dicas?.length || 1))] || ''
  return (
    <>
      <span className="eyebrow">Surfando · {min} min</span>
      <Breath small />
      <svg viewBox="0 0 300 70" preserveAspectRatio="none" style={{ width: '100%', height: 60 }}><path d="M0 62 C 60 62, 100 8, 150 8 S 240 62, 300 62" fill="none" stroke="var(--line)" strokeWidth="4" /><circle r="7" fill="var(--plum)" cx={x} cy={y} /></svg>
      <h3 style={{ textAlign: 'center', minHeight: 44 }}>{msgs[Math.min(4, Math.floor(p * 5))]}</h3>
      {dica && <p className="small muted" style={{ textAlign: 'center' }}>Ideia: {dica.toLowerCase()}</p>}
      <div className="big-time">{fmt(t)}</div>
      <div className="grid2 mt"><button className="btn soft" onClick={() => onEnd(false)}>Ainda está forte</button><button className="btn plum" onClick={() => onEnd(true)}>Passou</button></div>
    </>
  )
}

/* ---------------- revisão, recompensa, apagar ---------------- */
function Revisao({ s }) {
  const [sel, setSel] = useState({}), [humor, setHumor] = useState(null), [ans, setAns] = useState(null)
  const abertas = s.tasks.filter(t => t.status === 'aberta')
  const ini = s.eventos.filter(e => e.tipo === 'inicio' && new Date(e.t).toDateString() === new Date().toDateString()).length
  return (
    <>
      <span className="eyebrow">Revisão · 1 minuto</span>
      <h2 style={{ marginTop: 6 }}>Fechando o dia.</h2>
      <div className="grid2 mt-s"><div className="stat"><b>{s.dayXp}</b><span className="small muted">XP hoje</span></div><div className="stat"><b>{ini}</b><span className="small muted">começos hoje</span></div></div>
      <p className="muted mt-s">Nada passa para amanhã sem você decidir.</p>
      {abertas.length ? abertas.map(t => (
        <div key={t.id} className="li">
          <span style={{ flex: 1 }}><span className="t">{t.titulo}</span><br /><span className="s">{prazoLabel(t.prazo, s)}</span></span>
          <div style={{ width: 170 }}><Seg value={sel[t.id] || 'keep'} opts={[['keep', 'Amanhã'], ['drop', 'Descartar']]} onChange={v => setSel(x => ({ ...x, [t.id]: v }))} /></div>
        </div>
      )) : <p className="muted">Nada pendente.</p>}
      <label className="f">Humor agora (1 = mal, 5 = ótimo)</label><Seg value={humor} opts={[1, 2, 3, 4, 5].map(n => [n, String(n)])} onChange={setHumor} />
      <label className="f">Ansiedade agora</label><Seg value={ans} opts={[1, 2, 3, 4, 5].map(n => [n, String(n)])} onChange={setAns} />
      <button className="btn ink full mt" onClick={() => {
        update(d => { Object.entries(sel).forEach(([id, v]) => { if (v === 'drop') { const t = d.tasks.find(x => x.id === id); if (t) t.status = 'descartada' } }); log(d, 'checkin', { humor, ansiedade: ans, momento: 'noite' }) })
        closeSheet(); toast('Dia fechado. Amanhã começa limpo.', null, true)
      }}>Fechar o dia</button>
    </>
  )
}
function Recompensa() {
  const [n, setN] = useState(''), [c, setC] = useState(50)
  return (
    <>
      <h2>Nova recompensa</h2>
      <label className="f">O que é</label><input className="in" value={n} onChange={e => setN(e.target.value)} placeholder="Ex.: Pedir uma pizza" />
      <label className="f">Tamanho</label><Seg value={c} opts={[[50, 'Pequena · 50'], [150, 'Média · 150'], [500, 'Grande · 500']]} onChange={setC} />
      <button className="btn ink full mt" onClick={() => { if (!n.trim()) return; update(d => d.recompensas.push({ id: uid(), nome: n.trim(), custo: c })); closeSheet() }}>Salvar</button>
    </>
  )
}
function Apagar() {
  return (
    <>
      <h2>Apagar todos os dados?</h2>
      <p className="muted">Tarefas, rotinas, XP, registros e o que a rede neural aprendeu voltam ao início. Não dá para desfazer.</p>
      <div className="stack mt">
        <button className="btn ink full" onClick={() => { resetAll(); setTab('hoje'); openSheet('onboarding') }}>Apagar e recomeçar</button>
        <button className="btn soft full" onClick={closeSheet}>Cancelar</button>
      </div>
    </>
  )
}

const MAP = {
  onboarding: [Onboarding, true], detalhe: [Detalhe, true], tarefa: [TarefaForm, true], todas: [Todas, true], pesada: [Pesada],
  rotina: [RotinaRun, true], rotinaForm: [RotinaForm, true], fimFoco: [FimFoco], parei: [Parei], icone: [IconePicker, true], painelAdd: [PainelAdd, true], pomoFim: [PomoFim], pomoAgenda: [PomoAgenda],
  naoSei: [NaoSei], travei: [Travei], respirar: [Respirar, true], feed: [Feed, true], feedDone: [FeedDone], urge: [Urge, true],
  revisao: [Revisao, true], recompensa: [Recompensa], apagar: [Apagar],
  humorIA: [HumorIA, true], memoria: [Memoria], cigConfig: [CigConfig, true], instalar: [Instalar], sobre: [Sobre, true], conta: [Conta, true], estudar: [SessaoEstudo, true],
}
export default function SheetHost({ s, sheet }) {
  if (!sheet) return null
  const [C, tall] = MAP[sheet.type] || []
  if (!C) return null
  const locked = sheet.type === 'onboarding' && !s.perfil.onboarded
  const { key, ...rest } = sheet.props
  const props = { ...rest, k: key }
  return (
    <>
      <div className="backdrop" onClick={() => !locked && closeSheet()} />
      <div className={'sheet' + (tall ? ' tall' : '')} key={sheet.k} role="dialog">
        <div className="grab" />
        {!locked && <button className="x" onClick={closeSheet} aria-label="Fechar"><Icon n="x" s={18} w={2.2} /></button>}
        <C s={s} close={closeSheet} {...props} />
      </div>
    </>
  )
}
