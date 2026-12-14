import { useState } from 'react'
import { update, log, toast, openSheet, dayKey, setTab } from '../store.js'
import Icon from '../icons.jsx'
import { previsaoVontade } from '../descobertas.js'

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const dk = t => dayKey(new Date(t))
function porDia(logs, n) {
  const out = []
  for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i); out.push({ key: dayKey(d), d, n: 0 }) }
  const idx = Object.fromEntries(out.map((x, i) => [x.key, i]))
  logs.forEach(t => { const i = idx[dk(t)]; if (i !== undefined) out[i].n++ })
  return out
}
const media = a => a.length ? a.reduce((s, x) => s + x.n, 0) / a.length : 0
const f1 = x => (Math.round(x * 10) / 10).toLocaleString('pt-BR')

export default function Cigarros({ s }) {
  const c = s.cig
  const [anim, setAnim] = useState(0)
  const dias = porDia(c.logs, 14)
  const hoje = dias[13].n, ontem = dias[12].n
  const semana = dias.slice(7), passada = dias.slice(0, 7)
  const mS = media(semana), mP = media(passada)
  const varPct = mP ? Math.round((mS - mP) / mP * 100) : null
  const max = Math.max(4, c.meta || 0, ...dias.map(d => d.n))
  const horas = new Array(24).fill(0); c.logs.filter(t => Date.now() - t < 14 * 86400e3).forEach(t => horas[new Date(t).getHours()]++)
  const hMax = Math.max(1, ...horas), pico = horas.indexOf(Math.max(...horas))
  const ultimo = c.logs[c.logs.length - 1]
  const desde = ultimo ? Math.floor((Date.now() - ultimo) / 60000) : null
  const gasto = (n) => n / (c.porMaco || 20) * (c.preco || 0)
  const nome = c.tipo === 'vape' ? 'puxadas' : 'cigarros'

  const mais = () => {
    update(d => { d.cig.logs.push(Date.now()); log(d, 'cigarro') })
    setAnim(x => x + 1)
    const n = hoje + 1
    toast(c.meta && n > c.meta ? `Anotado (${n}). Passou da meta, e tudo bem. Amanhã é outro dia.` : `Anotado. ${n} hoje.`)
  }
  const desfazer = () => update(d => { const i = d.cig.logs.length - 1; if (i >= 0 && dk(d.cig.logs[i]) === dayKey()) d.cig.logs.pop() })

  // gráfico de 14 dias com linha de média de cada semana
  const W = 340, H = 150, bw = W / 14, y = v => H - 18 - (v / max) * (H - 34)
  return (
    <>
      <div className="hero hero-cig">
        <span className="eyebrow">Contador de {nome}</span>
        <div className="row between" style={{ alignItems: 'flex-end', marginTop: 6 }}>
          <div>
            <b className="count" key={anim}>{hoje}</b>
            <div className="small">hoje{c.meta ? ` · meta ${c.meta}` : ''}</div>
          </div>
          <button className="plus" onClick={mais} aria-label="Registrar mais um"><Icon n="plus" s={40} w={2.4} /></button>
        </div>
        <div className="small" style={{ marginTop: 10, opacity: .85 }}>
          {desde === null ? 'Toque no + sempre que fumar. Só registrar já ajuda a enxergar o padrão.' : desde < 60 ? `Último há ${desde} min.` : `Último há ${Math.floor(desde / 60)}h${String(desde % 60).padStart(2, '0')}. Cada hora conta.`}
          {hoje > 0 && <button className="link inv" onClick={desfazer}> desfazer</button>}
        </div>
      </div>

      <div className="grid3 mt-s">
        <div className="stat"><span className="small muted">Ontem</span><b>{ontem}</b></div>
        <div className="stat"><span className="small muted">Média 7 dias</span><b>{f1(mS)}</b></div>
        <div className="stat"><span className="small muted">Gasto 7 dias</span><b className="sm">R$ {Math.round(gasto(semana.reduce((a, x) => a + x.n, 0)))}</b></div>
      </div>

      <div className={'card mt-s trend ' + (varPct === null ? '' : varPct <= 0 ? 'good' : 'bad')}>
        <Icon n={varPct === null ? 'chart' : varPct <= 0 ? 'down' : 'up'} s={28} w={2.2} />
        <div>
          <b>{varPct === null ? 'Comparação começa semana que vem' : varPct === 0 ? 'Igual à semana passada' : varPct < 0 ? `${Math.abs(varPct)}% a menos que a semana passada` : `${varPct}% a mais que a semana passada`}</b>
          <div className="small muted">Média por dia: esta semana {f1(mS)} · semana passada {f1(mP)}</div>
          {varPct > 0 && <div className="small muted">Subiu um pouco. Sem culpa: dá para olhar o horário de pico abaixo e preparar uma troca.</div>}
        </div>
      </div>

      <div className="card mt-s">
        <div className="row between"><h3>Últimos 14 dias</h3><span className="small muted"><i className="lg a" />passada <i className="lg b" />esta</span></div>
        <svg viewBox={`0 0 ${W} ${H}`} className="chart">
          {[0.25, 0.5, 0.75, 1].map(f => <line key={f} x1="0" x2={W} y1={y(max * f)} y2={y(max * f)} className="grid" />)}
          {dias.map((d, i) => (
            <g key={d.key}>
              <rect x={i * bw + 4} width={bw - 8} y={y(d.n)} height={Math.max(0, H - 18 - y(d.n))} rx="4" className={i < 7 ? 'b-old' : i === 13 ? 'b-today' : 'b-new'} />
              {d.n > 0 && <text x={i * bw + bw / 2} y={y(d.n) - 4} className="v">{d.n}</text>}
              <text x={i * bw + bw / 2} y={H - 4} className="d">{DIAS[d.d.getDay()][0]}</text>
            </g>
          ))}
          <line x1="2" x2={7 * bw - 2} y1={y(mP)} y2={y(mP)} className="avg a" />
          <line x1={7 * bw + 2} x2={W - 2} y1={y(mS)} y2={y(mS)} className="avg b" />
          {c.meta > 0 && <line x1="0" x2={W} y1={y(c.meta)} y2={y(c.meta)} className="meta" />}
        </svg>
        <div className="small muted">Linhas tracejadas: média diária de cada semana{c.meta ? '. Linha dourada: sua meta.' : '.'}</div>
      </div>

      <div className="card mt-s">
        <h3>Que horas bate mais</h3>
        <div className="heat">{horas.map((n, h) => <i key={h} title={`${h}h: ${n}`} style={{ opacity: 0.12 + 0.88 * n / hMax }} />)}</div>
        <div className="row between small muted"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div>
        {c.logs.length >= 5 && <p className="small" style={{ margin: '10px 0 0' }}>Seu pico é por volta das <b>{pico}h</b>. Que tal deixar algo pronto para esse horário: água gelada, chiclete, uma volta curta?</p>}
      </div>

      <div className="grid2 mt-s">
        <button className="btn soft" onClick={() => openSheet('urge', { key: 'nicotina' })}><Icon n="sos" s={18} />Bateu vontade</button>
        <button className="btn soft" onClick={() => openSheet('cigConfig')}><Icon n="edit" s={18} />Meta e preço</button>
      </div>
    </>
  )
}

export function CigConfig({ s, close }) {
  const [f, setF] = useState({ ...s.cig })
  const set = (k, v) => setF(x => ({ ...x, [k]: v }))
  return (
    <>
      <h2>Ajustes do contador</h2>
      <label className="f">O que você usa</label>
      <div className="seg">{[['cigarro', 'Cigarro'], ['vape', 'Vape / pod'], ['palheiro', 'Palheiro']].map(([k, n]) => <button key={k} className={f.tipo === k ? 'on' : ''} onClick={() => set('tipo', k)}>{n}</button>)}</div>
      <label className="f">Meta por dia (0 = sem meta). Comece perto do que você já faz.</label>
      <input className="in" type="number" min="0" max="60" value={f.meta} onChange={e => set('meta', Math.max(0, +e.target.value))} />
      <label className="f">Preço do maço / refil (R$)</label>
      <input className="in" type="number" min="0" step="0.5" value={f.preco} onChange={e => set('preco', +e.target.value)} />
      <label className="f">Unidades por maço / refil</label>
      <input className="in" type="number" min="1" value={f.porMaco} onChange={e => set('porMaco', Math.max(1, +e.target.value))} />
      <button className="btn acc full mt" onClick={() => { update(d => { Object.assign(d.cig, { tipo: f.tipo, meta: f.meta, preco: f.preco, porMaco: f.porMaco }) }); close(); toast('Salvo.') }}>Salvar</button>
      <button className="btn ghost full mt-s" onClick={() => { update(d => { d.cig.logs = [] }); close(); toast('Histórico apagado.') }}>Apagar histórico</button>
    </>
  )
}

/* cartão rápido da tela Hoje: conta, compara com a semana passada e abre o detalhe */
export function CigCard({ s }) {
  const c = s.cig
  const dias = porDia(c.logs, 14), hoje = dias[13].n, ontem = dias[12].n
  const mS = media(dias.slice(7)), mP = media(dias.slice(0, 7))
  const varPct = mP ? Math.round((mS - mP) / mP * 100) : null
  const ult = c.logs[c.logs.length - 1], desde = ult ? Math.floor((Date.now() - ult) / 60000) : null
  const max = Math.max(3, ...dias.slice(7).map(d => d.n))
  const nome = c.tipo === 'vape' ? 'Puxadas' : 'Cigarros'
  const mais = e => { e.stopPropagation(); update(d => { d.cig.logs.push(Date.now()); log(d, 'cigarro') }); toast(`Anotado. ${hoje + 1} hoje.`) }
  return (
    <div className="cigcard mt" onClick={() => setTab('cigarros', 'hoje')} role="button">
      <div style={{ flex: 1 }}>
        <span className="eyebrow">{nome} hoje</span>
        <div className="row" style={{ alignItems: 'flex-end', gap: 10 }}>
          <b className="cc-n pop" key={hoje}>{hoje}</b>
          <span className="small" style={{ paddingBottom: 8, opacity: .9 }}>ontem {ontem}{c.meta ? ` · meta ${c.meta}` : ''}</span>
        </div>
        <div className="cc-bars">{dias.slice(7).map((d, i) => <i key={d.key} style={{ height: Math.max(3, d.n / max * 34) }} className={i === 6 ? 'hj' : ''} title={`${d.n}`} />)}</div>
        <div className="small" style={{ marginTop: 6, opacity: .92 }}>
          {varPct === null ? 'Média da semana: ' + f1(mS) + '/dia' : varPct <= 0 ? `${Math.abs(varPct)}% a menos que a semana passada` : `${varPct}% a mais que a semana passada`}
          {desde !== null && ` · último há ${desde < 60 ? desde + ' min' : Math.floor(desde / 60) + ' h'}`}
        </div>
        {(() => { const p = previsaoVontade(s); return p.pico != null && p.total >= 10 && <div className="small" style={{ marginTop: 4, opacity: .92 }}>A vontade costuma bater por volta das {p.pico}h{p.depoisDe ? `, uns ${p.depoisDe} min depois do último` : ''}</div> })()}
      </div>
      <button className="cc-plus" onClick={mais} aria-label="Fumei um agora"><Icon n="plus" s={30} w={2.4} /></button>
    </div>
  )
}
