import { useState } from 'react'
import { update, toast, log, award, openSheet, dayKey } from '../store.js'
import { MODELOS, novoContador, fmt, totalDia, serie, direcao, palpiteNome } from '../contadores.js'
import { referencia, sugestao } from '../referencias.js'
import { iconePorNome } from '../icones.js'
import { pedirIA } from '../companion.js'
import { addPainel, tiraPainel, PAINEL_MAX } from '../painel.js'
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
    else if (dir.dir === 'menos' && c.meta > 0 && antes <= c.meta && hoje > c.meta) setTimeout(() => toast(`Passou do seu limite de ${fmt(c, c.meta)}. Sem culpa: amanhã é outro dia.`), 0)
    else setTimeout(() => toast(dir.dir === 'mais' ? `+${fmt(c, q)} · ${fmt(c, hoje)}${c.meta ? ' de ' + fmt(c, c.meta) : ''}` : `Anotado. ${fmt(c, hoje)} hoje.`), 0)
  })
}

export function Selo({ d }) {
  const txt = d.dir === 'mais' ? 'Mais é melhor' : 'Menos é melhor'
  return <span className={'chip ' + (d.dir === 'mais' ? 'acc' : 'gold')} title={d.texto}>{txt}{d.fonte === 'voce' ? '' : ` · ${Math.round(d.certeza * 100)}%`}</span>
}

/* a IA olha os seus últimos 14 dias e dá uma leitura curta (guardada por dia) */
function IAContador({ s, c, d }) {
  const [carr, setCarr] = useState(false), [erro, setErro] = useState('')
  const ia = c.ia && c.ia.dia === s.day ? c.ia : null
  const pedir = async () => {
    setCarr(true); setErro('')
    try {
      const humor = {}, xp = {}
      s.eventos.forEach(e => { const k = dayKey(new Date(e.t)); if (e.tipo === 'humor') humor[k] = e.n; if (e.tipo === 'xp') xp[k] = (xp[k] || 0) + (e.xp || 0) })
      const ref = referencia(c)
      const j = await pedirIA({ modo: 'contador', nome: c.nome, unidade: c.unidade, direcao: d.dir, certeza: Math.round(d.certeza * 100), meta: c.meta, referencia: ref ? ref.texto + ' Fonte: ' + ref.fonte : '',
        dias: serie(c, 14).map(x => ({ dia: x.k.slice(5), valor: x.v, humor: humor[x.k] ?? null, xp: xp[x.k] || 0 })), efeito: d.efeito, faixa: d.faixa }, 30000)
      update(x => { const y = x.contadores.find(z => z.id === c.id); if (y) y.ia = { dia: x.day, analise: String(j.analise || '').slice(0, 500), dica: String(j.dica || '').slice(0, 200), meta: j.meta_sugerida == null ? null : +j.meta_sugerida } })
    } catch (e) { setErro('A IA não respondeu agora. Tente de novo em um minuto.') }
    setCarr(false)
  }
  if (!ia) return <><button className="btn soft full mt-s" disabled={carr} onClick={pedir}><Icon n="sparkles" s={17} />{carr ? 'Analisando seus dias…' : 'Pedir uma análise da IA'}</button>{erro && <p className="small muted" style={{ margin: '6px 0 0' }}>{erro}</p>}</>
  return (
    <div className="ct-ia mt-s pop">
      <span className="small muted"><Icon n="sparkles" s={13} /> Análise da IA de hoje</span>
      <p style={{ margin: '6px 0 0' }}>{ia.analise}</p>
      {ia.dica && <p className="small" style={{ margin: '6px 0 0' }}><b>Dica:</b> {ia.dica}</p>}
      {ia.meta != null && !Number.isNaN(ia.meta) && ia.meta !== c.meta && <button className="link mt-s" onClick={() => update(x => { const y = x.contadores.find(z => z.id === c.id); if (y) y.meta = ia.meta })}>Usar {d.dir === 'mais' ? 'meta' : 'limite'} de {fmt(c, ia.meta)}</button>}
    </div>
  )
}

/* tudo de um contador: registrar, ver a semana, o que a rede neural percebeu,
   a referência oficial, a sugestão pessoal, a análise da IA e os ajustes */
export function ContadorDetalhe({ s, c }) {
  const [outra, setOutra] = useState(''), [ajustes, setAjustes] = useState(false)
  const d = direcao(s, c), hoje = totalDia(c, s.day), sem = serie(c, 7)
  const ref = referencia(c), sug = sugestao(s, c)
  const max = Math.max(c.meta || 0, ...sem.map(x => x.v), c.passo)
  const ed = (k, v) => update(x => { const y = x.contadores.find(z => z.id === c.id); if (y) y[k] = v })
  const passou = d.dir === 'menos' && c.meta > 0 && hoje > c.meta
  return (
    <div className="ct-det">
      <div className="row" style={{ gap: 12 }}>
        <span className={'tile-ic ' + (d.dir === 'mais' ? 't-blue' : 't-quiz')}><Icon n={c.ic} s={22} /></span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <b>{c.nome}</b>
          <div className="small muted">{fmt(c, hoje)} hoje{c.meta ? (d.dir === 'mais' ? ` de ${fmt(c, c.meta)}` : ` · limite ${fmt(c, c.meta)}`) : ''}</div>
        </div>
        {hoje > 0 && <button className="iconbtn" onClick={() => somar(c.id, -1)} aria-label="Desfazer o último"><Icon n="minus" s={18} /></button>}
        <button className="ct-plus" onClick={() => somar(c.id, c.passo)} aria-label={`Somar ${fmt(c, c.passo)}`}><Icon n="plus" s={18} w={2.4} /><span>{fmt(c, c.passo)}</span></button>
      </div>
      {c.meta > 0 && <div className="bar" style={{ marginTop: 10 }}><i style={{ width: Math.min(100, hoje / c.meta * 100) + '%', background: d.dir === 'mais' ? 'var(--acc)' : passou ? 'var(--bad)' : 'var(--gold)' }} /></div>}
      <div className="row between mt-s" style={{ alignItems: 'flex-end' }}>
        <div className="ct-bars" aria-label={'Últimos 7 dias: ' + sem.map(x => fmt(c, x.v)).join(', ')}>{sem.map((x, i) => <i key={x.k} className={i === 6 ? 'hj' : ''} style={{ height: Math.max(3, x.v / max * 30) }} />)}</div>
        <Selo d={d} />
      </div>

      <div className="ct-sec mt">
        <span className="small muted"><Icon n="brain" s={13} /> O que a rede neural percebeu</span>
        <p className="small" style={{ margin: '4px 0 0' }}>{d.texto}</p>
        {d.faixa && <p className="small" style={{ margin: '4px 0 0' }}>Seu ponto ideal parece ser entre {fmt(c, d.faixa.de)} e {fmt(c, d.faixa.ate)} por dia.</p>}
      </div>
      {ref && <div className="ct-sec mt-s">
        <span className="small muted"><Icon n="shield" s={13} /> Referência</span>
        <p className="small" style={{ margin: '4px 0 0' }}>{ref.texto}</p>
        <p className="small muted" style={{ margin: '2px 0 0' }}>Fonte: {ref.fonte}</p>
      </div>}
      {sug && sug.valor !== c.meta && <div className="ct-sec mt-s">
        <span className="small muted"><Icon n="target" s={13} /> Sugestão para você</span>
        <p className="small" style={{ margin: '4px 0 0' }}>{sug.texto}</p>
        <button className="link" onClick={() => ed('meta', sug.valor)}>Usar {d.dir === 'mais' ? 'meta' : 'limite'} de {fmt(c, sug.valor)}</button>
      </div>}
      <IAContador s={s} c={c} d={d} />

      <button className="link mt" onClick={() => setAjustes(!ajustes)}>{ajustes ? 'Fechar ajustes' : 'Ajustar limite, ícone e mais'}</button>
      {ajustes && <div className="pop">
        <div className="row mt-s" style={{ gap: 8 }}>
          <input className="in" value={c.nome} onChange={e => ed('nome', e.target.value.slice(0, 30))} aria-label="Nome" />
          <button className="btn soft sm" onClick={() => openSheet('icone', { onPick: id => ed('ic', id) })}><Icon n={c.ic} s={18} />Ícone</button>
        </div>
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
        <div className="row between mt-s" style={{ gap: 10, flexWrap: 'wrap' }}>
          <label className="row small" style={{ gap: 8 }}><input type="checkbox" checked={s.painel.includes('ct:' + c.id)} onChange={e => e.target.checked ? addPainel('ct:' + c.id) : tiraPainel('ct:' + c.id)} />Mostrar no painel da tela Hoje</label>
          <button className="link" style={{ color: 'var(--bad)' }} onClick={() => { if (confirm(`Remover o contador ${c.nome} e todos os registros dele?`)) update(x => { x.contadores = x.contadores.filter(y => y.id !== c.id); x.painel = x.painel.filter(p => p !== 'ct:' + c.id) }) }}>Remover</button>
        </div>
      </div>}
    </div>
  )
}

export function Novo({ s, aoCriar }) {
  const [nome, setNome] = useState(''), [un, setUn] = useState(''), [passo, setPasso] = useState('1')
  const usados = new Set(s.contadores.map(c => c.modelo))
  const p = nome.trim() ? palpiteNome(nome) : null
  const add = (modelo, extra) => {
    const c = novoContador(modelo, extra)
    update(d => { d.contadores.push(c); if (d.painel.length < PAINEL_MAX) d.painel.push('ct:' + c.id) })
    toast(`Contador de ${c.nome.toLowerCase()} criado.`); aoCriar?.(c)
  }
  return (
    <div className="card mt-s">
      <h3>Adicionar contador</h3>
      <div className="modelos mt-s">{Object.entries(MODELOS).filter(([k]) => !usados.has(k)).map(([k, m]) => <button key={k} onClick={() => add(k)}><Icon n={m.ic} s={18} /><span>{m.nome}</span></button>)}</div>
      <label className="f">Ou crie o seu</label>
      <input className="in" value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex.: Copos de suco, Vape, Páginas de inglês" maxLength={30} />
      <div className="row mt-s" style={{ gap: 8 }}>
        <input className="in" value={un} onChange={e => setUn(e.target.value)} placeholder="Unidade (ex.: copos)" maxLength={14} />
        <input className="in" type="number" min="0.1" step="any" value={passo} onChange={e => setPasso(e.target.value)} aria-label="Cada toque soma" style={{ maxWidth: 110 }} />
      </div>
      {p !== null && <p className="small muted" style={{ margin: '8px 0 0' }}>{p > 0 ? 'Pelo nome, acho que mais é melhor.' : p < 0 ? 'Pelo nome, acho que menos é melhor.' : 'Pelo nome não sei dizer.'} Depois de uns dias, confiro nos seus dados.</p>}
      <button className="btn acc full mt-s" disabled={!nome.trim()} onClick={() => { add('custom', { nome: nome.trim(), unidade: un.trim() || 'vezes', passo: Math.max(0.1, +passo || 1), ic: iconePorNome(nome) }); setNome(''); setUn(''); setPasso('1') }}>Criar contador</button>
    </div>
  )
}

export default function Contadores({ s }) {
  const [aberto, setAberto] = useState(null)
  return (
    <>
      <div className="hero hero-ct">
        <span className="eyebrow">Contadores</span>
        <h1 style={{ marginTop: 6 }}>Conte o que importa pra você.</h1>
        <p className="small" style={{ opacity: .9, margin: '8px 0 0' }}>Água, sono, café, cigarro, exercício ou o que quiser. Mais nem sempre é melhor: pelos seus dias, eu descubro o que te faz bem e o que te faz mal.</p>
      </div>
      {s.contadores.length === 0 && <p className="muted mt">Nenhum contador ainda. Escolha um abaixo ou crie o seu.</p>}
      {s.contadores.map(c => {
        const d = direcao(s, c), h = totalDia(c, s.day)
        return aberto === c.id
          ? <div key={c.id} className="card mt-s"><button className="link" style={{ float: 'right' }} onClick={() => setAberto(null)}>Fechar</button><ContadorDetalhe s={s} c={c} /></div>
          : (
            <div key={c.id} className="card mt-s ct-linha">
              <button className="ct-info" onClick={() => setAberto(c.id)}>
                <span className={'tile-ic ' + (d.dir === 'mais' ? 't-blue' : 't-quiz')}><Icon n={c.ic} s={20} /></span>
                <span><b>{c.nome}</b><span className="small muted">{fmt(c, h)} hoje{c.meta ? (d.dir === 'mais' ? ` de ${fmt(c, c.meta)}` : ` · limite ${fmt(c, c.meta)}`) : ''}</span></span>
              </button>
              <button className="ct-plus" onClick={() => somar(c.id, c.passo)} aria-label={`Somar ${fmt(c, c.passo)} de ${c.nome}`}><Icon n="plus" s={18} w={2.4} /><span>{fmt(c, c.passo)}</span></button>
            </div>
          )
      })}
      {!s.painel.includes('cig') && <button className="btn soft full mt-s" onClick={() => { addPainel('cig'); toast('Contador de cigarros adicionado ao painel da tela Hoje.') }}><Icon n="lu:Cigarette" s={18} />Contador de cigarros (com previsão de vontade)</button>}
      <Novo s={s} aoCriar={c => setAberto(c.id)} />
    </>
  )
}
