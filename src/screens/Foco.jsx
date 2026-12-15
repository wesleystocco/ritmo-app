import { useEffect, useState } from 'react'
import { update, setTab, toast } from '../store.js'
import { candidates, startMission, togglePause, finishFocus, focusLeft, bucket } from '../engine.js'
import { iniciarPomodoro, pularFase, pararPomodoro, novoHorario, proximoAgendado, baixarCalendario, DIAS } from '../pomodoro.js'
import { playNoise, stopNoise, playing, SONS, setVolume } from '../sound.js'
import Icon from '../icons.jsx'
let autoSom = false

const fmt = ms => { const t = Math.ceil(ms / 1000); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') }

function Sound({ s }) {
  const set = k => {
    update(d => { d.sound = k })
    if (k === 'off') { stopNoise(); return }
    if (s.focus && s.focus.running) { setVolume(s.prefs.volume ?? 0.7); playNoise(k); autoSom = true }
  }
  const fav = ['off', 'r-fluid', 'marrom', 'chuva', 'lofi', 'beta']
  if (s.sound && !fav.includes(s.sound)) fav.push(s.sound)
  return (
    <div className="mt">
      <div className="row between"><div className="small muted" style={{ fontWeight: 600 }}>Som durante o foco</div><button className="link" onClick={() => setTab('sons', 'foco')}>Todos os sons</button></div>
      <div className="chips mt-s">{fav.map(k => { const x = SONS.find(y => y.id === k); return <button key={k} className={s.sound === k ? 'on' : ''} onClick={() => set(k)}><Icon n={x.ic} s={14} /> {x.nome}</button> })}</div>
    </div>
  )
}

function Passo({ rot, v, opts, set }) {
  return <div className="pomo-op"><span className="small muted">{rot}</span><div className="seg">{opts.map(o => <button key={o} className={v === o ? 'on' : ''} onClick={() => set(o)}>{o}</button>)}</div></div>
}
function PomodoroCard({ s }) {
  const p = s.pomo, [mid, setMid] = useState(''), [titulo, setTitulo] = useState('')
  const set = (k, v) => update(d => { d.pomo[k] = v })
  const total = p.ciclos * p.foco + (p.ciclos - 1) * p.pausa
  const m = s.estudos.materias.find(x => x.id === mid)
  return (
    <div className="card mt pomo">
      <div className="row between"><h2><Icon n="lu:Timer" s={22} /> Pomodoro</h2><span className="chip">{Math.floor(total / 60) ? Math.floor(total / 60) + ' h ' : ''}{total % 60} min no total</span></div>
      <p className="small muted" style={{ margin: "4px 0 10px" }}>Blocos de foco com pausas curtas (tempos em minutos). A cada 4 blocos, uma pausa longa de {p.longa} min.</p>
      <Passo rot="Foco" v={p.foco} opts={[15, 25, 45, 50]} set={v => set('foco', v)} />
      <Passo rot="Pausa" v={p.pausa} opts={[3, 5, 10]} set={v => set('pausa', v)} />
      <Passo rot="Blocos" v={p.ciclos} opts={[1, 2, 3, 4, 6]} set={v => set('ciclos', v)} />
      {s.estudos.materias.length > 0
        ? <select className="in mt-s" value={mid} onChange={e => setMid(e.target.value)} aria-label="Matéria"><option value="">Sem matéria específica</option>{s.estudos.materias.map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>
        : <input className="in mt-s" value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="No que você vai focar? (opcional)" maxLength={40} />}
      <button className="btn acc full mt-s" onClick={() => iniciarPomodoro({ titulo: m ? 'Estudar ' + m.nome : titulo.trim() || 'Foco', mid: mid || null })}><Icon n="play" s={18} w={2.4} />Começar pomodoro <span style={{ opacity: .6, fontWeight: 500 }}>+5 XP</span></button>
    </div>
  )
}

function Horario({ s, a }) {
  const ed = (k, v) => update(d => { const x = d.pomo.agenda.find(y => y.id === a.id); if (x) x[k] = v })
  return (
    <div className={'agenda-item' + (a.ativo === false ? ' off' : '')}>
      <div className="row" style={{ gap: 8 }}>
        <input className="in" value={a.titulo} onChange={e => ed('titulo', e.target.value.slice(0, 30))} aria-label="O que fazer" />
        <input className="in" type="time" value={a.hora} onChange={e => ed('hora', e.target.value || '19:00')} style={{ maxWidth: 112 }} aria-label="Horário" />
      </div>
      <div className="dias mt-s">{DIAS.map((n, i) => <button key={i} className={a.dias.includes(i) ? 'on' : ''} onClick={() => ed('dias', a.dias.includes(i) ? a.dias.filter(x => x !== i) : [...a.dias, i].sort())} aria-pressed={a.dias.includes(i)}>{n[0]}<span className="sr">{n}</span></button>)}</div>
      <div className="row between mt-s" style={{ gap: 8, flexWrap: 'wrap' }}>
        <div className="row" style={{ gap: 6 }}>
          <span className="small muted">Blocos</span>
          <div className="seg mini">{[1, 2, 4].map(n => <button key={n} className={a.ciclos === n ? 'on' : ''} onClick={() => ed('ciclos', n)}>{n}</button>)}</div>
        </div>
        {s.estudos.materias.length > 0 && <select className="in sm" value={a.mid || ''} onChange={e => ed('mid', e.target.value || null)} aria-label="Matéria"><option value="">Qualquer matéria</option>{s.estudos.materias.map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>}
        <div className="row" style={{ gap: 12 }}>
          <label className="row small" style={{ gap: 6 }}><input type="checkbox" checked={a.ativo !== false} onChange={e => ed('ativo', e.target.checked)} />Ativo</label>
          <button className="link" style={{ color: 'var(--bad)' }} onClick={() => update(d => { d.pomo.agenda = d.pomo.agenda.filter(x => x.id !== a.id) })}>Apagar</button>
        </div>
      </div>
    </div>
  )
}
function Agenda({ s }) {
  const l = s.pomo.agenda, p = proximoAgendado(s)
  return (
    <div className="card mt-s">
      <div className="row between"><h3>Horários de estudo</h3>{p && <span className="chip acc">Próximo: {DIAS[p.quando.getDay()]} {p.a.hora}</span>}</div>
      <p className="small muted" style={{ margin: '4px 0 0' }}>Na hora marcada, o app toca um aviso e abre o pomodoro. Para o celular avisar mesmo com o app fechado, coloque os horários no calendário dele.</p>
      {l.map(a => <Horario key={a.id} s={s} a={a} />)}
      <div className="grid2 mt-s">
        <button className="btn soft" onClick={() => update(d => { d.pomo.agenda.push(novoHorario({ mid: d.estudos.materias[0]?.id || null })) })}><Icon n="plus" s={16} />Novo horário</button>
        <button className="btn soft" disabled={!l.some(a => a.ativo !== false && a.dias.length)} onClick={() => { baixarCalendario(s); toast('Abra o arquivo para pôr no calendário.') }}><Icon n="calendar" s={16} />Pôr no calendário</button>
      </div>
    </div>
  )
}

export default function Foco({ s }) {
  const f = s.focus
  const [, setT] = useState(0)
  useEffect(() => { const t = setInterval(() => setT(x => x + 1), 500); return () => clearInterval(t) }, [])
  useEffect(() => {
    if (f && f.running && s.sound && s.sound !== 'off' && playing() !== s.sound) { setVolume(s.prefs.volume ?? 0.7); playNoise(s.sound); autoSom = true }
    if ((!f || !f.running) && autoSom) { stopNoise(); autoSom = false }
  }, [f?.running, f?.id])

  if (!f) {
    const m = candidates(s).filter(x => x.kind === 'task' && x.rank < 5)[0]
    return (
      <>
        <span className="eyebrow">Modo foco</span>
        <h1 style={{ marginTop: 6 }}>Um bloco de cada vez.</h1>
        <p className="muted" style={{ margin: '8px 0 0' }}>Começar já vale XP. Parar no meio não tira nada.</p>
        <PomodoroCard s={s} />
        <Agenda s={s} />
        {m && (
          <div className="card mt-s">
            <span className="eyebrow">Ou foque numa tarefa</span>
            <h3 style={{ marginTop: 6 }}>{m.passo}</h3>
            <div className="small muted" style={{ marginTop: 4 }}>{m.titulo}</div>
            <div className="grid3 mt-s">{[5, 15, 25].map(n => <button key={n} className={'btn ' + (n === bucket(m.dur) ? 'acc' : 'soft')} onClick={() => startMission(m.id, { minutes: n, style: m.style })}>{n} min</button>)}</div>
          </div>
        )}
        <Sound s={s} />
      </>
    )
  }
  const left = focusLeft(f), pct = 1 - left / (f.planned * 60000), R = 112, C = 2 * Math.PI * R
  const q = f.pomo, pausa = q?.fase === 'pausa'
  return (
    <>
      <div className="row between">
        <span className="eyebrow">{q ? (pausa ? `Pausa · ${f.planned} min` : `Foco ${q.ciclo} de ${q.ciclos} · ${f.planned} min`) : `Foco · ${f.planned} min`}</span>
        {q ? <span className="tomates" aria-label={`${q.feitos} de ${q.ciclos} blocos feitos`}>{Array.from({ length: q.ciclos }, (_, i) => <i key={i} className={i < q.feitos ? 'ok' : i === q.feitos && !pausa ? 'agora' : ''} />)}</span> : <span className="chip gold">+5 XP por começar</span>}
      </div>
      <h2 style={{ marginTop: 10 }}>{pausa ? 'Sai da tela. Água, alongar, olhar longe.' : f.passo}</h2>
      {!pausa && f.titulo !== f.passo && <div className="small muted" style={{ marginTop: 4 }}>{f.titulo}</div>}
      <div className={'ring' + (pausa ? ' pausa' : '')}>
        <svg viewBox="0 0 250 250">
          <circle cx="125" cy="125" r={R} stroke="var(--line)" strokeWidth="12" fill="none" />
          <circle cx="125" cy="125" r={R} stroke={pausa ? 'var(--gold)' : 'var(--acc)'} strokeWidth="12" fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} />
        </svg>
        <div className="num"><div><b>{fmt(left)}</b><span className="small muted">{!f.running ? 'pausado' : pausa ? 'pausa' : 'focando'}</span></div></div>
      </div>
      <button className={'btn full ' + (f.running ? 'soft' : 'acc')} onClick={togglePause}>{f.running ? 'Pausar' : 'Continuar'}</button>
      {q ? (
        <div className="grid2 mt-s">
          <button className="btn ghost" onClick={pularFase}>{pausa ? 'Pular a pausa' : 'Terminei o bloco'}</button>
          <button className="btn ghost" onClick={pararPomodoro}>Encerrar</button>
        </div>
      ) : (
        <div className="grid2 mt-s">
          <button className="btn ghost" onClick={() => finishFocus('completo')}>Terminei antes</button>
          <button className="btn ghost" onClick={() => finishFocus('parar')}>Vou parar aqui</button>
        </div>
      )}
      <Sound s={s} />
    </>
  )
}
