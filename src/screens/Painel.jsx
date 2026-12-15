/* Painel da tela Hoje: grade de até 4x4 cards. Cada card mostra o essencial;
   tocar abre o card por inteiro logo abaixo da linha dele, com os detalhes, o
   que a rede neural percebeu e o que dá para fazer ali mesmo. */
import { useState } from 'react'
import { update, log, toast, setTab, openSheet, closeSheet, ENERGY, level, levelName } from '../store.js'
import { ATALHOS, PAINEL_MAX, moverPainel, tiraPainel } from '../painel.js'
import { fmt, totalDia, direcao, serie, MODELOS, novoContador } from '../contadores.js'
import { cigsDia, focusLeft } from '../engine.js'
import { dayKey } from '../store.js'
import { pendentes } from '../aprendizagem.js'
import { mundo } from '../mundo.js'
import { proximoAgendado, iniciarPomodoro, DIAS } from '../pomodoro.js'
import { playNoise, stopNoise, playing, SONS, somNome, setVolume } from '../sound.js'
import { ContadorDetalhe, somar } from './Contadores.jsx'
import { CigCard } from './Cigarros.jsx'
import { Face } from './Hoje.jsx'
import Icon from '../icons.jsx'

const HUMOR = ['Péssimo', 'Mal', 'Ok', 'Bem', 'Ótimo']
const curto = (c, v) => { const t = fmt(c, v); return t.replace(/ (páginas?|porç(ões|ão)|xícaras?|copos?|doses?|latas?|vezes|vez|passos?|reais)$/, '') }
const mmss = ms => { const t = Math.ceil(ms / 1000); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') }
const vencidas = s => s.estudos.materias.reduce((a, m) => a + pendentes(s, m).length, 0)
const fumouHoje = () => update(d => { d.cig.logs.push(Date.now()); log(d, 'cigarro') })

/* ---------- contadores: cards largos, um embaixo do outro, com 7 dias e a meta ---------- */
const ehMedidor = id => id === 'cig' || id.startsWith('ct:')
const LETRA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
function dadosMedidor(s, id) {
  if (id === 'cig') {
    const dias = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); const k = dayKey(d); return { k, v: cigsDia(s, k), wd: d.getDay() } })
    const un = s.cig.tipo === 'vape' ? 'vape' : 'cig.'
    return { nome: s.cig.tipo === 'vape' ? 'Vape' : 'Cigarros', ic: 'lu:Cigarette', dir: 'menos', meta: s.cig.meta || 0, dias, f: v => v + ' ' + un,
      mais: () => { fumouHoje(); toast(`Anotado. ${cigsDia(s) + 1} hoje.`) },
      menos: () => update(d => { const i = d.cig.logs.findLastIndex(t => dayKey(new Date(t)) === d.day); if (i >= 0) d.cig.logs.splice(i, 1) }) }
  }
  const c = s.contadores.find(x => 'ct:' + x.id === id); if (!c) return null
  const dias = serie(c, 7).map(x => ({ ...x, wd: new Date(x.k + 'T12:00').getDay() }))
  return { nome: c.nome, ic: c.ic, dir: direcao(s, c).dir, meta: c.meta || 0, dias, f: v => fmt(c, v), passo: fmt(c, c.passo),
    mais: () => somar(c.id, c.passo), menos: () => somar(c.id, -1) }
}
function Grafico({ m }) {
  const vals = m.dias.map(d => d.v), top = Math.max(1, m.meta, ...vals) * 1.12, W = 132, H = 46, bw = 12, gap = (W - bw * 7) / 6
  const y = v => H - (v / top) * H
  const cor = (v, hoje) => {
    if (m.meta && m.dir === 'menos' && v > m.meta) return 'var(--bad)'
    if (m.meta && m.dir === 'mais' && v >= m.meta) return 'var(--good, #34d399)'
    return hoje ? 'var(--accent)' : 'rgba(255,255,255,.18)'
  }
  return (
    <svg className="md-graf" viewBox={`0 0 ${W} ${H + 12}`} aria-hidden="true">
      {m.meta > 0 && <line x1="0" x2={W} y1={y(m.meta)} y2={y(m.meta)} stroke="rgba(255,255,255,.45)" strokeDasharray="3 3" strokeWidth="1" />}
      {m.dias.map((d, i) => { const x = i * (bw + gap), h = Math.max(d.v ? 3 : 1.5, H - y(d.v)), hoje = i === 6
        return <g key={d.k}><rect x={x} y={H - h} width={bw} height={h} rx="3" fill={cor(d.v, hoje)} opacity={d.v || hoje ? 1 : .5} />
          <text x={x + bw / 2} y={H + 10} textAnchor="middle" className={'md-dia' + (hoje ? ' hoje' : '')}>{hoje ? 'H' : LETRA[d.wd]}</text></g> })}
    </svg>
  )
}
function Medidor({ s, id, i, aberto, editar, onTap, total }) {
  const m = dadosMedidor(s, id); if (!m) return null
  const hoje = m.dias[6].v, ontem = m.dias[5].v
  let st, tom = ''
  if (m.meta && m.dir === 'menos') { if (hoje > m.meta) { st = `Passou ${m.f(hoje - m.meta)}. Hora de parar.`; tom = 'ruim' } else if (hoje === m.meta) { st = 'No limite. Pare por hoje.'; tom = 'atencao' } else st = `Cabe mais ${m.f(m.meta - hoje)}.` }
  else if (m.meta) { if (hoje >= m.meta) { st = 'Meta batida hoje.'; tom = 'bom' } else st = `Faltam ${m.f(m.meta - hoje)}.` }
  else st = m.dir === 'menos' ? 'Sem limite. Toque para definir.' : 'Sem meta. Toque para definir.'
  const comp = hoje === ontem ? '' : ` (${hoje > ontem ? '+' : '−'}${m.f(Math.abs(hoje - ontem)).replace(/ .*/, '')} hoje)`
  return (
    <div className={'md-card' + (aberto ? ' on' : '') + (tom ? ' ' + tom : '')} onClick={onTap} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onTap()}>
      <div className="md-topo">
        <span className="md-ic"><Icon n={m.ic} s={18} /></span>
        <div className="md-txt">
          <div className="md-nome">{m.nome}</div>
          <div className="md-val"><b>{m.f(hoje)}</b>{m.meta > 0 && <span className="muted"> / {m.f(m.meta)}{m.dir === 'menos' ? ' limite' : ' meta'}</span>}</div>
        </div>
        {editar
          ? <div className="md-bts" onClick={e => e.stopPropagation()}>
              <button className="iconbtn" disabled={i === 0} onClick={() => moverPainel(i, i - 1)} aria-label="Subir"><Icon n="up" s={16} /></button>
              <button className="iconbtn" disabled={i === total - 1} onClick={() => moverPainel(i, i + 1)} aria-label="Descer"><Icon n="down" s={16} /></button>
              <button className="iconbtn" onClick={() => tiraPainel(id)} aria-label={'Tirar ' + m.nome} style={{ color: 'var(--bad)' }}><Icon n="x" s={16} /></button>
            </div>
          : <div className="md-bts" onClick={e => e.stopPropagation()}>
              <button className="iconbtn" disabled={!hoje} onClick={m.menos} aria-label={'Desfazer o último de ' + m.nome}><Icon n="minus" s={16} /></button>
              <button className="iconbtn md-mais" onClick={m.mais} aria-label={'Somar ' + (m.passo || 'um') + ' em ' + m.nome}><Icon n="plus" s={18} w={2.6} /></button>
            </div>}
      </div>
      <div className="md-corpo">
        <div className="md-info">
          <p className={'md-st ' + tom}>{st}</p>
          <p className="md-ontem">Ontem {m.f(ontem)}{comp}</p>
        </div>
        <Grafico m={m} />
      </div>
    </div>
  )
}

/* o que vai no card pequeno */
function resumo(s, id) {
  if (id.startsWith('ct:')) {
    const c = s.contadores.find(x => 'ct:' + x.id === id); if (!c) return null
    const d = direcao(s, c), h = totalDia(c, s.day), passou = d.dir === 'menos' && c.meta > 0 && h > c.meta
    return { nome: c.nome, ic: c.ic, cor: d.dir === 'mais' ? 't-blue' : 't-quiz', valor: curto(c, h), prog: c.meta ? Math.min(1, h / c.meta) : null, alerta: passou, mais: () => somar(c.id, c.passo), maisTxt: `Somar ${fmt(c, c.passo)} de ${c.nome}` }
  }
  const a = ATALHOS[id]; if (!a) return null
  const r = { ...a }
  if (id === 'cig') { r.nome = s.cig.tipo === 'vape' ? 'Vape' : 'Cigarros'; r.valor = String(cigsDia(s)); r.prog = s.cig.meta ? Math.min(1, cigsDia(s) / s.cig.meta) : null; r.alerta = s.cig.meta > 0 && cigsDia(s) > s.cig.meta; r.mais = () => { fumouHoje(); toast(`Anotado. ${cigsDia(s) + 1} hoje.`) }; r.maisTxt = 'Anotar um agora' }
  if (id === 'nav:pomodoro') { const f = s.focus, p = proximoAgendado(s); r.valor = f ? mmss(focusLeft(f)) : p && p.quando - Date.now() < 86400e3 ? p.a.hora : `${s.pomo.foco}′`; r.ativo = !!f?.running }
  if (id === 'nav:estudos') { const n = vencidas(s); r.valor = n ? String(n) : s.estudos.materias.length ? '✓' : '+'; r.sub = n ? 'revisões' : null }
  if (id === 'nav:feed') r.valor = Math.round(s.feed.seg / 60) + ' min'
  if (id === 'nav:amigo') r.valor = s.amigo.msgs.length ? 'Falar' : 'Oi!'
  if (id === 'nav:sons') r.valor = playing() ? 'Tocando' : 'Off'
  if (id === 'nav:rotinas') { const n = s.rotinas.filter(x => x.ativa && x.itens.some(i => !i.feita)).length; r.valor = n ? String(n) : '✓' }
  if (id === 'nav:jornada') r.valor = 'Nv ' + level(s.xpTotal)
  if (id === 'nav:lista') r.valor = String((s.desejos || []).filter(x => !x.feito).length)
  if (id === 'nav:contadores') r.valor = String(s.contadores.length)
  if (id === 'info:humor') { r.face = s.humorHoje; r.valor = s.humorHoje ? HUMOR[s.humorHoje - 1] : 'Como tá?' }
  if (id === 'info:dia') { const meta = ENERGY[s.energy || 2].meta; r.valor = s.dayXp + ' XP'; r.prog = Math.min(1, s.dayXp / meta) }
  if (id === 'info:clima') { const m = mundo(); r.valor = m?.temp != null ? Math.round(m.temp) + '°' : '–'; r.ic = m?.chuva ? 'lu:CloudRain' : m && m.dia === false ? 'moon' : 'lu:Sun' }
  return r
}

function Tile({ s, id, i, aberto, editar, onTap, arrastar }) {
  const r = resumo(s, id); if (!r) return null
  return (
    <div className={'pn-tile ' + r.cor + (aberto ? ' on' : '') + (r.alerta ? ' alerta' : '') + (editar ? ' edit' : '')}
      draggable={editar} onDragStart={e => { e.dataTransfer.setData('text/plain', String(i)); arrastar.de(i) }} onDragOver={e => editar && e.preventDefault()} onDrop={e => { e.preventDefault(); arrastar.para(i) }}>
      <button className="pn-main" onClick={onTap} aria-expanded={aberto} aria-label={r.nome}>
        <span className={'pn-ic' + (r.face ? ' sem' : '')}>{r.face ? <Face n={r.face} s={22} /> : <Icon n={r.ic} s={20} />}</span>
        {r.valor != null && <b className="pn-val">{r.valor}</b>}
        <span className="pn-nome">{r.sub || r.nome}</span>
        {r.prog != null && <i className="pn-prog" style={{ width: r.prog * 100 + '%' }} />}
        {r.ativo && <span className="pn-dot" />}
      </button>
      {editar
        ? <button className="pn-x" onClick={() => tiraPainel(id)} aria-label={`Tirar ${r.nome} do painel`}><Icon n="x" s={13} w={2.6} /></button>
        : r.mais && <button className="pn-plus" onClick={r.mais} aria-label={r.maisTxt}><Icon n="plus" s={14} w={2.8} /></button>}
    </div>
  )
}

/* ---------- o card aberto ---------- */
function Abrir({ tab, back, txt }) { return <button className="btn acc full mt-s" onClick={() => setTab(tab, back || null)}>{txt}<Icon n="right" s={18} /></button> }
function Detalhe({ s, id }) {
  if (id.startsWith('ct:')) { const c = s.contadores.find(x => 'ct:' + x.id === id); return c ? <ContadorDetalhe s={s} c={c} /> : null }
  const a = ATALHOS[id]
  switch (id) {
    case 'cig': return <>
      <h3>{s.cig.tipo === 'vape' ? 'Vape' : 'Cigarros'}</h3>
      <CigCard s={s} />
      <p className="small muted" style={{ margin: '10px 0 0' }}><Icon n="brain" s={13} /> Quando a rede neural aprende o horário da sua vontade, ela avisa um pouco antes, com uma troca rápida.</p>
      <Abrir tab="cigarros" back="hoje" txt="Ver tudo de cigarros" />
    </>
    case 'nav:pomodoro': { const f = s.focus, p = proximoAgendado(s); return <>
      <h3>Pomodoro</h3>
      {f ? <p className="small muted">{f.pomo ? `${f.pomo.fase === 'foco' ? 'Foco' : 'Pausa'} ${f.pomo.ciclo} de ${f.pomo.ciclos}` : f.titulo} · faltam {mmss(focusLeft(f))}</p>
        : <p className="small muted">{s.pomo.foco} min de foco, {s.pomo.pausa} de pausa, {s.pomo.ciclos} ciclos.{p ? ` Próximo horário: ${DIAS[p.quando.getDay()]} às ${p.a.hora} (${p.a.titulo}).` : ' Nenhum horário programado.'}</p>}
      {!f && <div className="grid2 mt-s">
        <button className="btn acc" onClick={() => iniciarPomodoro({ titulo: 'Foco' })}><Icon n="play" s={16} />Começar</button>
        <button className="btn soft" onClick={() => iniciarPomodoro({ titulo: 'Foco rápido', ciclos: 1 })}>Só 1 bloco</button>
      </div>}
      <Abrir tab="foco" txt={f ? 'Ver o timer' : 'Ajustar e programar horários'} />
    </> }
    case 'nav:estudos': { const l = s.estudos.materias.map(m => ({ m, n: pendentes(s, m).length })); return <>
      <h3>Estudos</h3>
      {!l.length && <p className="small muted">Envie um PDF, foto ou texto da aula e eu monto resumo, perguntas e revisões no tempo certo.</p>}
      {l.slice(0, 4).map(({ m, n }) => <button key={m.id} className="li" onClick={() => openSheet('estudar', { mid: m.id })}><span style={{ flex: 1 }}><span className="t">{m.nome}</span><br /><span className="s">{n ? `${n} ${n === 1 ? 'item esfriando' : 'itens esfriando'} na memória` : 'em dia'}</span></span><span className="chip acc">Estudar</span></button>)}
      <Abrir tab="estudos" back="hoje" txt={l.length ? 'Abrir Estudos' : 'Enviar material'} />
    </> }
    case 'nav:amigo': { const ult = [...s.amigo.msgs].reverse().find(m => m.r === 'ai'); return <>
      <h3>{s.amigo.nome}</h3>
      <p className="small muted">{ult ? '“' + ult.t.slice(0, 160) + (ult.t.length > 160 ? '…' : '') + '”' : 'Seu amigo no app. Pergunta, explica matéria, puxa uma curiosidade e te ajuda a começar.'}</p>
      <Abrir tab="amigo" txt="Conversar" />
    </> }
    case 'nav:sons': return <>
      <h3>Sons</h3>
      <div className="chips mt-s">{['marrom', 'chuva', 'lofi', 'r-fluid', 'beta'].map(k => { const x = SONS.find(y => y.id === k); return x && <button key={k} className={playing() === k ? 'on' : ''} onClick={() => { if (playing() === k) stopNoise(); else { setVolume(s.prefs.volume ?? 0.7); playNoise(k) } update(() => {}) }}><Icon n={x.ic} s={14} /> {x.nome}</button> })}</div>
      {playing() && <p className="small muted mt-s">Tocando: {somNome(playing())}</p>}
      <Abrir tab="sons" back="hoje" txt="Todos os sons" />
    </>
    case 'nav:rotinas': return <>
      <h3>Rotinas</h3>
      {s.rotinas.filter(r => r.ativa).map(r => { const f = r.itens.filter(i => i.feita).length; return <button key={r.id} className="li" onClick={() => openSheet('rotina', { id: r.id })}><span className="when">{r.horario}</span><span style={{ flex: 1 }}><span className="t">{r.nome}</span><br /><span className="s">{f} de {r.itens.length} etapas</span></span><Icon n="right" s={16} className="muted" /></button> })}
      <Abrir tab="rotinas" back="hoje" txt="Editar rotinas" />
    </>
    case 'nav:jornada': return <><h3>Jornada</h3><p className="small muted">Nível {level(s.xpTotal)}: {levelName(level(s.xpTotal))}. {s.xpTotal} XP no total, {s.saldo} para trocar por recompensas.</p><Abrir tab="jornada" back="hoje" txt="Ver jornada e recompensas" /></>
    case 'nav:lista': { const l = (s.desejos || []).filter(x => !x.feito); return <><h3>Lista</h3>{l.slice(0, 4).map(x => <p key={x.id} className="small" style={{ margin: '4px 0' }}>· {x.texto}</p>)}{!l.length && <p className="small muted">Ideias, filmes, lugares e coisas para fazer depois.</p>}<Abrir tab="lista" txt="Abrir lista" /></> }
    case 'nav:feed': return <><h3>Feed</h3><p className="small muted">{Math.round(s.feed.seg / 60)} min hoje · {Math.round(s.feed.dose * 100)}% de conteúdo de estudo · {s.feed.acertos || 0} acertos. Vídeos curtos do que você curte, com o que você quer aprender no meio.</p><Abrir tab="feed" txt="Abrir feed" /></>
    case 'nav:contadores': return <><h3>Contadores</h3>{s.contadores.map(c => <p key={c.id} className="small" style={{ margin: '4px 0' }}>{c.nome}: {fmt(c, totalDia(c, s.day))}</p>)}<Abrir tab="contadores" back="hoje" txt="Gerenciar contadores" /></>
    case 'info:humor': return <>
      <h3>Como você tá?</h3>
      <div className="faces">{[1, 2, 3, 4, 5].map(n => <button key={n} className={s.humorHoje === n ? 'on' : ''} onClick={() => { update(d => { d.humorHoje = n; log(d, 'humor', { n }) }); toast('Anotado.') }} aria-label={HUMOR[n - 1]}><Face n={n} /><span>{HUMOR[n - 1]}</span></button>)}</div>
      <p className="small muted mt-s">A rede neural cruza seu humor com sono, água, estudo e o resto para descobrir o que te faz bem.</p>
    </>
    case 'info:dia': { const meta = ENERGY[s.energy || 2].meta, hoje = s.eventos.filter(e => e.t > new Date().setHours(0, 0, 0, 0)), foco = Math.round(hoje.filter(e => e.tipo === 'foco').reduce((x, e) => x + (e.min || 0), 0)); return <>
      <h3>Meu dia</h3>
      <div className="bar mt-s"><i style={{ width: Math.min(100, s.dayXp / meta * 100) + '%' }} /></div>
      <p className="small muted mt-s">{s.dayXp} de {meta} XP · {foco} min de foco · {hoje.filter(e => e.tipo === 'conclusao').length} tarefas concluídas</p>
      <button className="btn soft full mt-s" onClick={() => openSheet('revisao')}><Icon n="moon" s={16} />Fechar o dia</button>
    </> }
    case 'info:clima': { const m = mundo(); return <><h3>Clima {m?.cidade ? 'em ' + m.cidade : ''}</h3><p className="small muted">{m ? `${Math.round(m.temp)}°C, ${m.desc || ''}${m.chuva ? ' · chovendo' : m.probChuva ? ` · ${m.probChuva}% de chance de chuva` : ''}${m.feriado ? ` · feriado: ${m.feriado}` : ''}` : 'Sem dados do clima agora.'}</p><p className="small muted">Dias de chuva e calor entram na previsão da rede neural.</p></> }
    default: return a ? <Abrir tab={a.tab} back={a.back} txt={'Abrir ' + a.nome} /> : null
  }
}

export default function Painel({ s }) {
  const [aberto, setAberto] = useState(null), [editar, setEditar] = useState(false), [de, setDe] = useState(null)
  const meds = s.painel.filter(ehMedidor), l = s.painel.filter(x => !ehMedidor(x)), cols = 4
  const idxReal = id => s.painel.indexOf(id)
  const idx = l.indexOf(aberto)
  const comAdd = editar || l.length < 4
  const total = l.length + (comAdd && l.length < PAINEL_MAX ? 1 : 0)
  const fimLinha = idx < 0 ? -1 : Math.min(total - 1, Math.floor(idx / cols) * cols + cols - 1)
  const arrastar = { de: i => setDe(idxReal(l[i])), para: i => { const p = idxReal(l[i]); if (de != null && de !== p) moverPainel(de, p); setDe(null) } }
  const det = idx >= 0 && (
    <div className="pn-det pop" key={'det' + aberto}>
      <button className="iconbtn pn-fechar" onClick={() => setAberto(null)} aria-label="Fechar"><Icon n="x" s={16} /></button>
      {editar
        ? <><h3>{resumo(s, aberto)?.nome}</h3>
            <div className="grid3 mt-s">
              <button className="btn soft sm" disabled={idx === 0} onClick={() => moverPainel(idxReal(aberto), idxReal(l[idx - 1]))}><Icon n="left" s={16} />Antes</button>
              <button className="btn soft sm" disabled={idx === l.length - 1} onClick={() => moverPainel(idxReal(aberto), idxReal(l[idx + 1]))}>Depois<Icon n="right" s={16} /></button>
              <button className="btn soft sm" style={{ color: 'var(--bad)' }} onClick={() => { tiraPainel(aberto); setAberto(null) }}>Tirar</button>
            </div></>
        : <Detalhe s={s} id={aberto} />}
    </div>
  )
  const filhos = []
  l.forEach((id, i) => {
    filhos.push(<Tile key={id} s={s} id={id} i={i} aberto={aberto === id} editar={editar} onTap={() => setAberto(aberto === id ? null : id)} arrastar={arrastar} />)
    if (i === fimLinha) filhos.push(det)
  })
  if (comAdd && l.length < PAINEL_MAX) filhos.push(<button key="add" className="pn-tile pn-add" onClick={() => openSheet('painelAdd')} aria-label="Adicionar ao painel"><Icon n="plus" s={22} /><span className="pn-nome">Adicionar</span></button>)
  if (fimLinha >= l.length) filhos.push(det)
  return (
    <section className="mt">
      <div className="row between"><h3>Seu painel</h3><button className="link" onClick={() => { setEditar(!editar); setAberto(null) }}>{editar ? 'Pronto' : 'Editar'}</button></div>
      {editar && <p className="small muted" style={{ margin: '4px 0 0' }}>Toque num card para mudar de lugar, ou arraste no computador. Até {PAINEL_MAX} cards ({l.length} agora).</p>}
      {meds.length > 0 && <div className="md-lista mt-s">{meds.map(id => <div key={id}>
        <Medidor s={s} id={id} i={idxReal(id)} total={s.painel.length} aberto={aberto === id} editar={editar} onTap={() => setAberto(aberto === id ? null : id)} />
        {aberto === id && !editar && <div className="pn-det pop md-det"><button className="iconbtn pn-fechar" onClick={() => setAberto(null)} aria-label="Fechar"><Icon n="x" s={16} /></button><Detalhe s={s} id={id} /></div>}
      </div>)}</div>}
      <div className="pn-grade mt-s">{filhos}</div>
      {!s.painel.length && !editar && <p className="small muted">Painel vazio. Toque em Adicionar e escolha o que quer ver aqui.</p>}
    </section>
  )
}

/* folha para escolher o que entra no painel */
export function PainelAdd({ s }) {
  const tem = id => s.painel.includes(id), cheio = s.painel.length >= PAINEL_MAX
  const alternar = id => update(d => { if (d.painel.includes(id)) d.painel = d.painel.filter(x => x !== id); else if (d.painel.length < PAINEL_MAX) d.painel.push(id) })
  const Item = ({ id, nome, ic }) => (
    <button className={'pn-opt' + (tem(id) ? ' on' : '')} disabled={!tem(id) && cheio} onClick={() => alternar(id)}>
      <Icon n={ic} s={18} /><span>{nome}</span>{tem(id) && <Icon n="check" s={16} w={2.6} />}
    </button>
  )
  const grupo = (t, ids) => <><label className="f">{t}</label><div className="pn-opts">{ids.map(id => <Item key={id} id={id} nome={ATALHOS[id].nome} ic={ATALHOS[id].ic} />)}</div></>
  return (
    <>
      <h2>Seu painel</h2>
      <p className="muted small">{s.painel.length} de {PAINEL_MAX} cards. Toque para pôr ou tirar.</p>
      <label className="f">Seus contadores</label>
      <div className="pn-opts">
        {s.contadores.map(c => <Item key={c.id} id={'ct:' + c.id} nome={c.nome} ic={c.ic} />)}
        <Item id="cig" nome="Cigarros" ic="lu:Cigarette" />
      </div>
      <label className="f">Novos contadores</label>
      <div className="pn-opts">
        {Object.entries(MODELOS).filter(([k]) => !s.contadores.some(c => c.modelo === k)).map(([k, m]) => <button key={k} className="pn-opt" disabled={cheio} onClick={() => { const c = novoContador(k); update(d => { d.contadores.push(c); d.painel.push('ct:' + c.id) }); toast(`${m.nome} no painel.`) }}><Icon n={m.ic} s={18} /><span>{m.nome}</span><Icon n="plus" s={16} /></button>)}
        <button className="pn-opt" onClick={() => { closeSheet(); setTab('contadores', 'hoje') }}><Icon n="edit" s={18} /><span>Criar o meu</span></button>
      </div>
      {grupo('Atalhos', Object.keys(ATALHOS).filter(k => k.startsWith('nav:')))}
      {grupo('Informações', Object.keys(ATALHOS).filter(k => k.startsWith('info:')))}
    </>
  )
}
