import { CATS, DESAFIOS, dayKey, level, levelName, update, log, toast, openSheet } from '../store.js'

const XP_TABLE = [['Começar uma missão (mesmo sem terminar)', 5], ['Concluir etapa ou versão mínima', 10], ['Retomar depois de adiar ou do feed', 15], ['Foco de 15 min', 20], ['Foco de 25 min ou mais', 30], ['Rotina completa', 25], ['Atravessar uma vontade', 15], ['Bater a meta do dia (qualquer energia)', 30]]

export default function Jornada({ s }) {
  const l = level(s.xpTotal), into = s.xpTotal % 500
  const mes = dayKey().slice(0, 7)
  const ativos = new Set(s.eventos.filter(e => e.tipo === 'inicio' && dayKey(new Date(e.t)).startsWith(mes)).map(e => dayKey(new Date(e.t)))).size
  const ev = s.eventos.filter(e => e.t >= Date.now() - 7 * 864e5)
  const cnt = (t, f = () => true) => ev.filter(e => e.tipo === t && f(e)).length
  const minFoco = Math.round(ev.filter(e => e.tipo === 'foco').reduce((a, e) => a + (e.min || 0), 0))
  const maxAttr = Math.max(50, ...Object.values(s.attrs))
  const redeem = r => { update(d => { d.saldo -= r.custo; log(d, 'recompensa', { ref: r.id }) }); toast(`${r.nome}. Aproveite sem culpa.`, null, true) }
  return (
    <>
      <span className="eyebrow">Jornada</span>
      <div className="card inv mt-s">
        <div className="row between"><span className="eyebrow" style={{ color: 'inherit', opacity: .7 }}>Nível {l}</span><span className="chip gold">{s.saldo} XP para gastar</span></div>
        <h1 style={{ marginTop: 8 }}>{levelName(l)}</h1>
        <div className="bar mt-s" style={{ opacity: .9 }}><i style={{ width: into / 5 + '%' }} /></div>
        <div className="small muted" style={{ marginTop: 6 }}>{into} / 500 XP até {levelName(l + 1)} · {s.xpTotal} XP no total</div>
      </div>
      <div className="grid3 mt-s">
        <div className="stat"><b>{ativos}</b><span className="small muted">dias ativos no mês</span></div>
        <div className="stat"><b>{cnt('inicio')}</b><span className="small muted">começos na semana</span></div>
        <div className="stat"><b>{cnt('retomada')}</b><span className="small muted">retomadas na semana</span></div>
      </div>
      <p className="small muted" style={{ margin: '8px 2px 0' }}>Dias ativos nunca diminuem. Não existe sequência para perder.</p>

      <div className="card mt"><h3>Atributos</h3>
        {Object.entries(s.attrs).map(([k, v]) => (
          <div key={k} className="attr"><span><span className="dot" style={{ background: CATS[k] }} /> {k}</span><div className="bar"><i style={{ width: v / maxAttr * 100 + '%', background: CATS[k] }} /></div><b className="small">{v}</b></div>
        ))}
      </div>

      <div className="row between mt"><h3>Menu de recompensas</h3><button className="link" onClick={() => openSheet('recompensa')}>+ Adicionar</button></div>
      <p className="small muted" style={{ margin: '4px 0 0' }}>Você define. O app só registra.</p>
      <div className="card mt-s" style={{ padding: '4px 16px' }}>
        {[...s.recompensas].sort((a, b) => a.custo - b.custo).map(r => (
          <div key={r.id} className="li">
            <span style={{ flex: 1 }}><span className="t">{r.nome}</span><br /><span className="s">{r.custo <= 50 ? 'Pequena' : r.custo <= 150 ? 'Média' : 'Grande'} · {r.custo} XP</span></span>
            <button className={'btn sm ' + (s.saldo >= r.custo ? 'acc' : 'soft')} disabled={s.saldo < r.custo} onClick={() => redeem(r)}>Resgatar</button>
          </div>
        ))}
      </div>

      <div className="card mt"><h3>Resumo da semana</h3>
        <div className="grid3 mt-s">
          <div className="stat"><b>{minFoco}</b><span className="small muted">min de foco</span></div>
          <div className="stat"><b>{cnt('rotina')}</b><span className="small muted">rotinas feitas</span></div>
          <div className="stat"><b>{cnt('urge_ok')}</b><span className="small muted">vontades atravessadas</span></div>
        </div>
        <div className="small gap-s mt-s">
          {s.perfil.desafios.filter(k => DESAFIOS[k] && DESAFIOS[k].tipo !== 'travado').map(k => (
            <div key={k} className="row between"><span>{DESAFIOS[k].nome}</span><b>{cnt('urge', e => e.d === k)} registros</b></div>
          ))}
        </div>
        <p className="small muted" style={{ margin: '10px 0 0' }}>Registrar já ajuda a ver o padrão. O número cair é bônus, não meta.</p>
      </div>

      <div className="card mt"><h3>Como ganhar XP</h3>
        <div className="small gap-s" style={{ marginTop: 8 }}>{XP_TABLE.map(([a, x]) => <div key={a} className="row between"><span>{a}</span><b>+{x}</b></div>)}</div>
      </div>
    </>
  )
}
