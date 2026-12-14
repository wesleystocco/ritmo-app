import { ENERGY, CATS, update, log, toast, openSheet, award, setTab, level, levelName } from '../store.js'
import Icon from '../icons.jsx'
import { CigCard } from './Cigarros.jsx'
import { ContadoresHoje } from './Contadores.jsx'
import { useInstall } from '../components/Extras.jsx'
import { cigsDia } from '../engine.js'
import { useTocando } from './Sons.jsx'
import { somNome } from '../sound.js'
import { candidates, RAZAO, startMission, doneMission, adiar, hojeNao } from '../engine.js'
import { missionLine } from '../copy.js'
import { tick } from '../notify.js'

const HUMOR = ['Péssimo', 'Mal', 'Ok', 'Bem', 'Ótimo']
export function Face({ n, s = 34 }) {
  const c = [-5, -2.5, 0, 3, 5.5][n - 1]
  return <svg width={s} height={s} viewBox="0 0 32 32" className={'face f' + n}><circle cx="16" cy="16" r="14" /><circle cx="11" cy="13" r="1.8" className="e" /><circle cx="21" cy="13" r="1.8" className="e" /><path d={`M10 ${21 - c / 3} Q16 ${21 + c} 22 ${21 - c / 3}`} className="m" /></svg>
}
function Humor({ s }) {
  if (s.humorHoje) return null
  return (
    <div className="card mt-s mood">
      <b>Como você tá hoje?</b>
      <div className="faces">{[1, 2, 3, 4, 5].map(n => <button key={n} onClick={() => { update(d => { d.humorHoje = n; log(d, 'humor', { n }) }); toast(n <= 2 ? 'Valeu por contar. Hoje a gente vai no leve.' : 'Boa! Bora aproveitar.') }} aria-label={HUMOR[n - 1]}><Face n={n} /><span>{HUMOR[n - 1]}</span></button>)}</div>
    </div>
  )
}
function InstallBanner() {
  const { pode, instalado } = useInstall()
  if (instalado) return null
  return (
    <button className="install mt-s" onClick={() => openSheet('instalar')}>
      <span className="tile-ic t-green"><Icon n="download" s={20} /></span>
      <span style={{ flex: 1, textAlign: 'left' }}><b>{pode ? 'Instalar o RITMO' : 'Coloque o RITMO na tela inicial'}</b><span className="small muted">{pode ? 'Um toque e vira app no celular' : 'Veja como, passo a passo'}</span></span>
      <Icon n="right" s={18} />
    </button>
  )
}
function Atalhos({ s }) {
  const toc = useTocando()
  const nmsg = s.amigo.msgs.length
  const T = [
    ['amigo', 'Amigo', 'chat', 't-violet', nmsg ? 'Conversar' : 'Diga oi'],
    ['feed', 'Feed', 'feed', 't-pink', `${Math.round(s.feed.seg / 60)} min hoje`],
    ['estudos', 'Estudos', 'book', 't-blue', s.estudos.materias.length ? `${s.estudos.materias.length} matéria(s)` : 'Enviar PDF'],
    ['contadores', 'Contadores', 'drop', 't-amber', s.contadores.length ? `${s.contadores.length + (s.cig.logs.length ? 1 : 0)} ativos` : `${cigsDia(s)} cigarros hoje`],
    ['sons', 'Sons', 'headphones', 't-slate', toc ? 'tocando: ' + somNome(toc) : 'rádios e sons'],
    ['rotinas', 'Rotinas', 'repeat', 't-green', `${s.rotinas.length} rotinas`],
    ['jornada', 'Jornada', 'mountain', 't-red', levelName(level(s.xpTotal))],
    ['lista', 'Lista', 'list', 't-teal', `${(s.desejos || []).filter(x => !x.feito).length} ideias`],
  ]
  return (
    <div className="tiles mt">
      {T.map(([k, n, ic, cor, sub]) => (
        <button key={k} className={'tile ' + cor} onClick={() => setTab(k, ['amigo', 'feed', 'lista'].includes(k) ? null : 'hoje')}>
          <span className="tile-ic"><Icon n={ic} s={22} /></span><b>{n}</b><span className="small">{sub}</span>
        </button>
      ))}
    </div>
  )
}

const saud = () => { const h = new Date().getHours(); return h < 5 ? 'Boa madrugada' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite' }

export function Energia({ s }) {
  return (
    <div className="card mt pop">
      <h2>Como está sua energia agora?</h2>
      <p className="muted small" style={{ margin: '6px 0 0' }}>O dia se ajusta. Qualquer resposta está certa.</p>
      <div className="opts">
        {[1, 2, 3].map(n => (
          <button key={n} className="opt" onClick={() => { update(d => { d.energy = n; log(d, 'checkin', { energia: n }) }); toast(`${ENERGY[n].sub}. Meta: ${ENERGY[n].meta} XP.`) }}>
            <span className="lv">{[1, 2, 3].map(k => <i key={k} className={k <= n ? 'on' : ''} style={{ height: 8 + k * 6 }} />)}</span>
            <span><b>{ENERGY[n].nome}</b><span className="small muted">{ENERGY[n].desc}</span></span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Hoje({ s }) {
  const nome = (s.perfil.nome || '').split(' ')[0]
  const head = (
    <>
      <div className="row between">
        <span className="eyebrow">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        {s.energy && <button className="chip acc" onClick={() => update(d => { d.energy = null })}>Energia {ENERGY[s.energy].nome.toLowerCase()}</button>}
      </div>
      <h1 style={{ marginTop: 6 }}>{saud()}{nome ? `, ${nome}` : ''}.</h1>
      <InstallBanner />
      <Humor s={s} />
    </>
  )
  const cig = <>{(s.perfil.desafios.includes('nicotina') || s.cig.logs.length > 0) && <CigCard s={s} />}<ContadoresHoje s={s} /></>
  if (!s.energy) return <>{head}<Energia s={s} />{cig}<Atalhos s={s} /><Demo /></>

  const meta = ENERGY[s.energy].meta
  const c = candidates(s)
  const m = c.filter(x => x.rank < 5)[0]
  const next = c.filter(x => x !== m).slice(0, 3)
  const seed = new Date().getHours()
  return (
    <>
      {head}
      <div className="mt-s">
        <div className="row between small"><span className="muted">Hoje · {ENERGY[s.energy].sub}</span><b>{s.dayXp} / {meta} XP</b>{s.goalHit && <Icon n="check" s={16} w={2.6} style={{ color: 'var(--acc)' }} />}</div>
        <div className="bar" style={{ marginTop: 7 }}><i style={{ width: Math.min(100, s.dayXp / meta * 100) + '%' }} /></div>
      </div>

      {m ? (
        <div className="mission mt pop" key={m.id}>
          <div className="row between"><span className="eyebrow">Missão agora</span><span className="chip">{RAZAO[m.rank]}</span></div>
          <div className="passo" onClick={() => m.kind === 'task' ? openSheet('detalhe', { id: m.id }) : openSheet('rotina', { id: m.id })}>{m.passo}</div>
          <div className="line">{missionLine(m, m.style, s.perfil, seed)}</div>
          <div className="meta">{m.titulo} · {m.kind === 'rotina' ? `${m.restantes} de ${m.total} etapas · ` : ''}{m.dur} min</div>
          <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
            {m.isMin && <span className="chip">{m.adaptivo ? 'versão mínima (ajustada para você)' : 'versão mínima'}</span>}
            {m.combo && <span className="chip">combo: {m.combo}</span>}
            <span className="chip">{m.cat}</span>
          </div>
          <button className="btn go" onClick={() => startMission(m.id, { style: m.style })}><Icon n="play" s={18} w={2.4} />Começar <span style={{ opacity: .6, fontWeight: 500 }}>+5 XP</span></button>
          {m.kind === 'task' && m.dur > 2 && <button className="two" onClick={() => startMission(m.id, { minutes: 2, style: m.style })}>ou começar só 2 minutos</button>}
          <div className="acts">
            <button onClick={() => doneMission(m.id)}>Concluí</button>
            <button onClick={() => adiar(m.id)}>Adiar 15 min</button>
            <button onClick={() => hojeNao(m.id)}>Hoje não</button>
          </div>
        </div>
      ) : (
        <div className="card mt pop" style={{ textAlign: 'center' }}>
          <h2>Nada pedindo você agora.</h2>
          <p className="muted">Que tal algo do seu menu de dopamina? Descanso também conta.</p>
          <div className="chips" style={{ justifyContent: 'center' }}>
            {s.menu.petiscos.slice(0, 4).map(p => <button key={p} onClick={() => { update(d => { log(d, 'inicio', { ref: 'petisco', h: new Date().getHours() }); award(d, 5, 'Começou: ' + p, 'Descanso') }) }}>{p}</button>)}
          </div>
        </div>
      )}

      {cig}
      <Atalhos s={s} />

      {next.length > 0 && <>
        <div className="row between mt"><h3>Próximas</h3><button className="link" onClick={() => openSheet('todas')}>Ver tudo</button></div>
        <div className="card" style={{ padding: '4px 16px', marginTop: 10 }}>
          {next.map(x => (
            <button key={x.id} className="li" onClick={() => x.kind === 'task' ? openSheet('detalhe', { id: x.id }) : openSheet('rotina', { id: x.id })}>
              <span className="when">{x.horario || x.dur + 'm'}</span>
              <span style={{ flex: 1 }}>
                <span className="t">{x.kind === 'rotina' ? x.titulo : x.passo}</span><br />
                <span className="s"><span className="dot" style={{ background: CATS[x.cat] }} /> {x.kind === 'rotina' ? `${x.restantes} etapas · ${x.dur} min` : x.titulo}</span>
              </span>
              <Icon n="right" s={16} className="muted" />
            </button>
          ))}
        </div>
      </>}

      <div className="grid2 mt">
        <button className="btn soft" onClick={() => openSheet('tarefa', {})}><Icon n="plus" s={18} />Nova tarefa</button>
        <button className="btn soft" onClick={() => openSheet('revisao')}><Icon n="moon" s={18} />Fechar o dia</button>
      </div>
      <Demo />
    </>
  )
}

function Demo() {
  return (
    <div className="demo">Para testar:
      <button onClick={() => tick(true)}>disparar um lembrete agora</button>·
      <button onClick={() => { update(d => { d.day = '1999-01-01' }); toast('Novo dia. Começa limpo.') }}>simular novo dia</button>
    </div>
  )
}
