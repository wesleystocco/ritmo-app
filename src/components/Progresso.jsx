import { dayKey, level, levelName, openSheet, setTab, CATS, ENERGY } from '../store.js'
import { useConta } from '../sync.js'
import { StatusConta } from './Conta.jsx'
import Icon from '../icons.jsx'
import { descobertas } from '../descobertas.js'

const DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
function ultimosDias(n) {
  const out = []
  for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i); out.push({ key: dayKey(d), dia: DIAS[d.getDay()] }) }
  return out
}
const somaPorDia = (itens, valor) => { const m = {}; itens.forEach(x => { const k = dayKey(new Date(x.t ?? x)); m[k] = (m[k] || 0) + valor(x) }); return m }

/* painel da direita no computador: tudo o que mostra se você está evoluindo */
export default function Progresso({ s }) {
  const { conta } = useConta()
  const lv = level(s.xpTotal), noNivel = s.xpTotal % 500
  const dias = ultimosDias(14)
  const xp = somaPorDia(s.eventos.filter(e => e.tipo === 'xp'), e => e.xp || 0)
  const sem = dias.slice(7).map(d => ({ ...d, v: xp[d.key] || 0 })), ant = dias.slice(0, 7).reduce((a, d) => a + (xp[d.key] || 0), 0)
  const totSem = sem.reduce((a, d) => a + d.v, 0), maxXp = Math.max(40, ...sem.map(d => d.v))
  const ativos = sem.filter(d => d.v > 0).length
  const cig = somaPorDia(s.cig.logs, () => 1)
  const cSem = dias.slice(7).map(d => cig[d.key] || 0), cAnt = dias.slice(0, 7).reduce((a, d) => a + (cig[d.key] || 0), 0), cTot = cSem.reduce((a, b) => a + b, 0)
  const mostraCig = s.perfil.desafios.includes('nicotina') || s.cig.logs.length > 0
  const materias = s.estudos.materias.slice(0, 4)
  const attrMax = Math.max(1, ...Object.values(s.attrs))
  const meta = ENERGY[s.energy || 2].meta
  const varia = (a, b) => !b ? null : Math.round((a - b) / b * 100)

  return (
    <div className="prog">
      <div className="prog-head">
        <h2>Seu progresso</h2>
        {conta ? <StatusConta compacto /> : <button className="link" onClick={() => openSheet('conta')}>Ver também no celular</button>}
      </div>

      <section className="prog-nivel">
        <div className="prog-lv"><b>{lv}</b><span>nível</span></div>
        <div style={{ flex: 1 }}>
          <b>{levelName(lv)}</b>
          <div className="bar" style={{ marginTop: 6 }}><i style={{ width: noNivel / 5 + '%' }} /></div>
          <span className="small muted">{500 - noNivel} XP para o nível {lv + 1}</span>
        </div>
      </section>

      <section>
        <div className="prog-t"><span>Últimos 7 dias</span><span className="small muted">{ativos} de 7 dias ativos</span></div>
        <div className="prog-bars" role="img" aria-label={`XP por dia: ${sem.map(d => d.v).join(', ')}`}>
          {sem.map((d, i) => (
            <div key={d.key} className={i === 6 ? 'hj' : ''}>
              <i style={{ height: Math.max(3, d.v / maxXp * 64) }} title={`${d.v} XP`} />
              <span>{d.dia}</span>
            </div>
          ))}
        </div>
        <p className="small" style={{ margin: '8px 0 0' }}><b>{totSem} XP</b> na semana{ant ? ` · ${varia(totSem, ant) >= 0 ? '+' : ''}${varia(totSem, ant)}% que a anterior` : ''}. Hoje: {s.dayXp}/{meta}.</p>
      </section>

      {mostraCig && (
        <section className="clic" onClick={() => setTab('cigarros', 'hoje')}>
          <div className="prog-t"><span>Cigarros</span><Icon n="right" s={14} className="muted" /></div>
          <div className="prog-mini">{cSem.map((n, i) => <i key={i} className={i === 6 ? 'hj' : ''} style={{ height: Math.max(3, n / Math.max(3, ...cSem) * 30) }} />)}</div>
          <p className="small" style={{ margin: '8px 0 0' }}><b>{cSem[6]}</b> hoje · {cTot} na semana{cAnt ? ` · ${cTot <= cAnt ? `${Math.abs(varia(cTot, cAnt))}% a menos` : `${varia(cTot, cAnt)}% a mais`} que a anterior` : ''}</p>
        </section>
      )}

      {materias.length > 0 && (
        <section className="clic" onClick={() => setTab('estudos', 'hoje')}>
          <div className="prog-t"><span>Estudos</span><Icon n="right" s={14} className="muted" /></div>
          {materias.map(m => {
            const f = m.topicos.filter(t => t.feito).length, tot = Math.max(1, m.topicos.length)
            return (
              <div key={m.id} className="prog-mat">
                <div className="row between small"><span>{m.nome}</span><span className="muted">{m.respondidas ? Math.round((m.acertos || 0) / m.respondidas * 100) + '% acerto' : `${f}/${m.topicos.length}`}</span></div>
                <div className="bar" style={{ marginTop: 4, height: 6 }}><i style={{ width: f / tot * 100 + '%' }} /></div>
              </div>
            )
          })}
        </section>
      )}

      {(() => { const d = descobertas(s).slice(0, 2); return d.length > 0 && (
        <section className="prog-click" onClick={() => setTab('voce')} role="button">
          <div className="prog-t"><span>Descobertas</span><Icon n="right" s={14} className="muted" /></div>
          {d.map((x, i) => <div key={i} className="desc sm"><Icon n={x.ic} s={15} /><p>{x.texto}</p></div>)}
        </section>) })()}
      <section>
        <div className="prog-t"><span>Onde seu XP foi</span></div>
        {Object.entries(s.attrs).map(([k, v]) => (
          <div key={k} className="prog-attr"><span className="small">{k}</span><div className="bar" style={{ height: 6 }}><i style={{ width: v / attrMax * 100 + '%', background: CATS[k] }} /></div><span className="small muted">{v}</span></div>
        ))}
      </section>
    </div>
  )
}
