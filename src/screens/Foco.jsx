import { useEffect, useState } from 'react'
import { update, setTab } from '../store.js'
import { candidates, startMission, freeFocus, togglePause, finishFocus, focusLeft, bucket } from '../engine.js'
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
        <h1 style={{ marginTop: 6 }}>Um bloco curto de cada vez.</h1>
        <p className="muted" style={{ margin: '8px 0 0' }}>Começar já vale XP. Parar no meio não tira nada.</p>
        {m && (
          <div className="card mt">
            <span className="eyebrow">Sugestão agora</span>
            <h2 style={{ marginTop: 6 }}>{m.passo}</h2>
            <div className="small muted" style={{ marginTop: 4 }}>{m.titulo}</div>
            <div className="grid3 mt-s">{[5, 15, 25].map(n => <button key={n} className={'btn ' + (n === bucket(m.dur) ? 'acc' : 'soft')} onClick={() => startMission(m.id, { minutes: n, style: m.style })}>{n} min</button>)}</div>
          </div>
        )}
        <div className="card mt-s">
          <h3>Foco livre</h3>
          <p className="small muted" style={{ margin: '4px 0 10px' }}>Sem tarefa amarrada. Só o timer.</p>
          <div className="grid3">{[5, 15, 25].map(n => <button key={n} className="btn soft" onClick={() => freeFocus(n)}>{n} min</button>)}</div>
        </div>
        <Sound s={s} />
      </>
    )
  }
  const left = focusLeft(f), pct = 1 - left / (f.planned * 60000), R = 112, C = 2 * Math.PI * R
  return (
    <>
      <div className="row between"><span className="eyebrow">Foco · {f.planned} min</span><span className="chip gold">+5 XP por começar</span></div>
      <h2 style={{ marginTop: 10 }}>{f.passo}</h2>
      <div className="small muted" style={{ marginTop: 4 }}>{f.titulo}</div>
      <div className="ring">
        <svg viewBox="0 0 250 250">
          <circle cx="125" cy="125" r={R} stroke="var(--line)" strokeWidth="12" fill="none" />
          <circle cx="125" cy="125" r={R} stroke="var(--acc)" strokeWidth="12" fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} />
        </svg>
        <div className="num"><div><b>{fmt(left)}</b><span className="small muted">{f.running ? 'focando' : 'pausado'}</span></div></div>
      </div>
      <button className={'btn full ' + (f.running ? 'soft' : 'acc')} onClick={togglePause}>{f.running ? 'Pausar' : 'Continuar'}</button>
      <div className="grid2 mt-s">
        <button className="btn ghost" onClick={() => finishFocus('completo')}>Terminei antes</button>
        <button className="btn ghost" onClick={() => finishFocus('parar')}>Vou parar aqui</button>
      </div>
      <Sound s={s} />
    </>
  )
}
