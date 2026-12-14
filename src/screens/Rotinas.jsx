import { update, openSheet } from '../store.js'

export default function Rotinas({ s }) {
  return (
    <>
      <span className="eyebrow">Blocos encadeados</span>
      <h1 style={{ marginTop: 6 }}>Rotinas</h1>
      <p className="muted" style={{ margin: '8px 0 0' }}>Uma rotina é um bloco: um lembrete, várias etapas. Cada uma presa a uma âncora: "quando X, faço Y".</p>
      {['manhã', 'tarde', 'noite'].map(p => {
        const rs = s.rotinas.filter(r => r.periodo === p)
        if (!rs.length) return null
        return (
          <div key={p}>
            <div className="eyebrow mt" style={{ textTransform: 'capitalize' }}>{p}</div>
            {rs.map(r => {
              const feitas = r.itens.filter(i => i.feita).length, tot = r.itens.length, dur = r.itens.reduce((a, i) => a + i.dur, 0)
              return (
                <div key={r.id} className="card mt-s" style={{ opacity: r.ativa ? 1 : 0.6 }}>
                  <div className="row between">
                    <div><h3>{r.nome}</h3><div className="small muted">{r.ancora}{r.horario ? ' · ' + r.horario : ''} · {dur} min</div></div>
                    <button className={'tg' + (r.ativa ? ' on' : '')} aria-label="Ligar ou desligar" onClick={() => update(d => { const x = d.rotinas.find(y => y.id === r.id); x.ativa = !x.ativa })} />
                  </div>
                  <div className="dots" style={{ margin: '12px 0' }}>{r.itens.map(i => <i key={i.id} className={i.feita ? 'on' : ''} />)}</div>
                  <div className="small gap-s">
                    {r.itens.map((i, n) => (
                      <div key={i.id} className="row" style={{ gap: 8 }}>
                        <span className="muted" style={{ width: 16 }}>{n + 1}</span>
                        <span style={{ flex: 1, textDecoration: i.feita ? 'line-through' : 'none', color: i.feita ? 'var(--muted)' : undefined }}>{i.texto}</span>
                        <span className="muted">{i.dur}m</span>
                      </div>
                    ))}
                  </div>
                  <div className="row mt-s">
                    {feitas < tot && r.ativa
                      ? <button className="btn acc sm" onClick={() => openSheet('rotina', { id: r.id })}>{feitas ? 'Continuar' : 'Começar'} ({feitas}/{tot})</button>
                      : <span className="chip acc">{feitas === tot ? 'Feita hoje' : 'Desligada'}</span>}
                    <button className="btn ghost sm" onClick={() => openSheet('rotinaForm', { id: r.id })}>Editar</button>
                  </div>
                </div>
              )
            })}
          </div>
        )
      })}
      <button className="btn ink full mt" onClick={() => openSheet('rotinaForm', {})}>+ Nova rotina</button>
    </>
  )
}
