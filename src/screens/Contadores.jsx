import { useState } from 'react'
import { update, toast, log, award, setTab, dayKey } from '../store.js'
import { MODELOS, novoContador, fmt, totalDia, serie, direcao, palpiteNome } from '../contadores.js'
import { CigCard } from './Cigarros.jsx'
import Icon from '../icons.jsx'

/* soma (ou desfaz) uma quantidade no contador de hoje */
export function somar(id, q) {
  update(d => {
    const c = d.contadores.find(x => x.id === id); if (!c) return
    if (q < 0) { // desfazer: tira o último registro de hoje
      for (let i = c.logs.length - 1; i >= 0; i--) if (dayKey(new Date(c.logs[i][0])) === d.day) { c.logs.splice(i, 1); break }
      return
    }
    const antes = totalDia(c, d.day)
    c.logs.push([Date.now(), q]); if (c.logs.length > 3000) c.logs.shift()
    log(d, 'contador', { ref: c.id, q })
    const dir = direcao(d, c), hoje = antes + q
    if (dir.dir === 'mais' && c.meta && antes < c.meta && hoje >= c.meta) { award(d, 10, `Meta de ${c.nome.toLowerCase()}`, 'Saúde'); setTimeout(() => toast(`Meta de ${c.nome.toLowerCase()} batida: ${fmt(c, hoje)}!`, 10, true), 0) }
    else setTimeout(() => toast(dir.dir === 'mais' ? `+${fmt(c, q)} · ${fmt(c, hoje)}${c.meta ? ' de ' + fmt(c, c.meta) : ''}` : `Anotado. ${fmt(c, hoje)} hoje.`), 0)
  })
}

function Selo({ d }) {
  const txt = d.dir === 'mais' ? 'Mais é melhor' : 'Menos é melhor'
  return <span className={'chip ' + (d.dir === 'mais' ? 'acc' : 'gold')} title={d.texto}>{txt}{d.fonte === 'voce' ? '' : ` · ${Math.round(d.certeza * 100)}%`}</span>
}

function Contador({ s, c }) {
  const [aberto, setAberto] = useState(false), [outra, setOutra] = useState('')
  const d = direcao(s, c), hoje = totalDia(c, s.day), sem = serie(c, 7)
  const max = Math.max(c.meta || 0, ...sem.map(x => x.v), c.passo)
  const ed = (k, v) => update(x => { const y = x.contadores.find(z => z.id === c.id); if (y) y[k] = v })
  return (
    <div className="card mt-s contador">
      <div className="row" style={{ gap: 12 }}>
        <span className={'tile-ic ' + (d.dir === 'mais' ? 't-blue' : 't-quiz')}><Icon n={c.ic} s={22} /></span>
        <button className="ct-info" onClick={() => setAberto(!aberto)}>
          <b>{c.nome}</b>
          <span className="small muted">{fmt(c, hoje)} hoje{c.meta ? (d.dir === 'mais' ? ` de ${fmt(c, c.meta)}` : ` · limite ${fmt(c, c.meta)}`) : ''}</span>
        </button>
        {hoje > 0 && <button className="iconbtn" onClick={() => somar(c.id, -1)} aria-label="Desfazer o último"><Icon n="minus" s={18} /></button>}
        <button className="ct-plus" onClick={() => somar(c.id, c.passo)} aria-label={`Somar ${fmt(c, c.passo)}`}><Icon n="plus" s={18} w={2.4} /><span>{fmt(c, c.passo)}</span></button>
      </div>
      {c.meta > 0 && <div className="bar" style={{ marginTop: 10 }}><i style={{ width: Math.min(100, hoje / c.meta * 100) + '%', background: d.dir === 'mais' ? 'var(--acc)' : hoje > c.meta ? '#E0475B' : 'var(--gold)' }} /></div>}
      <div className="row between mt-s" style={{ alignItems: 'flex-end' }}>
        <div className="ct-bars" aria-label={'Últimos 7 dias: ' + sem.map(x => fmt(c, x.v)).join(', ')}>{sem.map((x, i) => <i key={x.k} className={i === 6 ? 'hj' : ''} style={{ height: Math.max(3, x.v / max * 30) }} />)}</div>
        <Selo d={d} />
      </div>
      {aberto && <div className="pop mt-s">
        <p className="small" style={{ margin: 0 }}><Icon n="sparkles" s={14} /> {d.texto}</p>
        {d.faixa && <p className="small" style={{ margin: '6px 0 0' }}>Seu ponto ideal parece ser entre {fmt(c, d.faixa.de)} e {fmt(c, d.faixa.ate)} por dia.</p>}
        <label className="f">Quanto mais, melhor?</label>
        <div className="seg">{[['auto', 'A IA decide'], ['mais', 'Mais é melhor'], ['menos', 'Menos é melhor']].map(([k, n]) => <button key={k} className={c.dir === k ? 'on' : ''} onClick={() => ed('dir', k)}>{n}</button>)}</div>
        <div className="row mt-s" style={{ gap: 8 }}>
          <label className="small" style={{ flex: 1 }}>{d.dir === 'mais' ? 'Meta por dia' : 'Limite por dia'} ({c.unidade})<input className="in" type="number" min="0" value={c.meta} onChange={e => ed('meta', Math.max(0, +e.target.value || 0))} /></label>
          <label className="small" style={{ flex: 1 }}>Cada toque soma<input className="in" type="number" min="0.1" step="any" value={c.passo} onChange={e => ed('passo', Math.max(0.1, +e.target.value || 1))} /></label>
        </div>
        <div className="row mt-s" style={{ gap: 8 }}>
          <input className="in" type="number" step="any" value={outra} onChange={e => setOutra(e.target.value)} placeholder={`Outra quantidade (${c.unidade})`} />
          <button className="btn ink sm" disabled={!(+outra > 0)} onClick={() => { somar(c.id, +outra); setOutra('') }}>Somar</button>
        </div>
        <div className="row between mt-s">
          <label className="row small" style={{ gap: 8 }}><input type="checkbox" checked={c.fixo} onChange={e => ed('fixo', e.target.checked)} />Mostrar na tela Hoje</label>
          <button className="link" style={{ color: '#E0475B' }} onClick={() => { if (confirm(`Remover o contador ${c.nome} e seus registros?`)) update(x => { x.contadores = x.contadores.filter(y => y.id !== c.id) }) }}>Remover</button>
        </div>
      </div>}
    </div>
  )
}

function Novo({ s }) {
  const [nome, setNome] = useState(''), [un, setUn] = useState(''), [passo, setPasso] = useState('1')
  const usados = new Set(s.contadores.map(c => c.modelo))
  const p = nome.trim() ? palpiteNome(nome) : null
  const add = (modelo, extra) => { update(d => { d.contadores.push(novoContador(modelo, extra)) }); toast('Contador criado.') }
  return (
    <div className="card mt-s">
      <h3>Adicionar contador</h3>
      <div className="modelos mt-s">{Object.entries(MODELOS).filter(([k]) => !usados.has(k)).map(([k, m]) => <button key={k} onClick={() => add(k)}><Icon n={m.ic} s={18} /><span>{m.nome}</span></button>)}</div>
      <label className="f">Ou crie o seu</label>
      <input className="in" value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex.: Frutas, Passos, Energético" maxLength={30} />
      <div className="row mt-s" style={{ gap: 8 }}>
        <input className="in" value={un} onChange={e => setUn(e.target.value)} placeholder="Unidade (ex.: copos)" maxLength={14} />
        <input className="in" type="number" min="0.1" step="any" value={passo} onChange={e => setPasso(e.target.value)} aria-label="Cada toque soma" style={{ maxWidth: 110 }} />
      </div>
      {p !== null && <p className="small muted" style={{ margin: '8px 0 0' }}>{p > 0 ? 'Pelo nome, acho que mais é melhor.' : p < 0 ? 'Pelo nome, acho que menos é melhor.' : 'Pelo nome não sei dizer.'} Depois de uns dias, confiro nos seus dados.</p>}
      <button className="btn acc full mt-s" disabled={!nome.trim()} onClick={() => { add('custom', { nome: nome.trim(), unidade: un.trim() || 'vezes', passo: Math.max(0.1, +passo || 1), ic: p > 0 ? 'heart' : p < 0 ? 'shield' : 'plus' }); setNome(''); setUn(''); setPasso('1') }}>Criar contador</button>
    </div>
  )
}

export default function Contadores({ s }) {
  const temCig = s.perfil.desafios.includes('nicotina') || s.cig.logs.length > 0
  return (
    <>
      <div className="hero hero-ct">
        <span className="eyebrow">Contadores</span>
        <h1 style={{ marginTop: 6 }}>Conte o que importa pra você.</h1>
        <p className="small" style={{ opacity: .9, margin: '8px 0 0' }}>Água, sono, café, exercício ou o que quiser. Mais nem sempre é melhor: eu descubro, pelos seus dias, o que te faz bem e o que te faz mal.</p>
      </div>
      {temCig && <CigCard s={s} />}
      {s.contadores.map(c => <Contador key={c.id} s={s} c={c} />)}
      {!temCig && <button className="btn soft full mt-s" onClick={() => setTab('cigarros', 'contadores')}><Icon n="cig" s={18} />Contador de cigarros</button>}
      <Novo s={s} />
    </>
  )
}

/* faixa compacta na tela Hoje */
export function ContadoresHoje({ s }) {
  const l = s.contadores.filter(c => c.fixo)
  if (!l.length) return <button className="ct-add mt-s" onClick={() => setTab('contadores', 'hoje')}><Icon n="drop" s={16} />Contar água, sono, café…</button>
  return (
    <div className="ct-hoje mt-s">
      {l.map(c => { const d = direcao(s, c), h = totalDia(c, s.day); return (
        <div key={c.id} className="ct-mini">
          <button className="ct-mini-info" onClick={() => setTab('contadores', 'hoje')}><Icon n={c.ic} s={16} /><span><b>{fmt(c, h)}</b>{c.meta && d.dir === 'mais' ? <i style={{ width: Math.min(100, h / c.meta * 100) + '%' }} /> : null}</span></button>
          <button className="ct-mini-plus" onClick={() => somar(c.id, c.passo)} aria-label={`Somar ${fmt(c, c.passo)} de ${c.nome}`}><Icon n="plus" s={16} w={2.4} /></button>
        </div>) })}
      <button className="ct-mini more" onClick={() => setTab('contadores', 'hoje')} aria-label="Todos os contadores"><Icon n="right" s={16} /></button>
    </div>
  )
}
