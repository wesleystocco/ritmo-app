import { useState } from 'react'
import { DESAFIOS, CATS, update, openSheet, toast, level } from '../store.js'
import { THEMES } from '../themes.js'
import { insights, STYLE_NOME, paramCount, metricas } from '../brain.js'
import { descobertas } from '../descobertas.js'
import { mundo } from '../mundo.js'
import { baseCtx } from '../engine.js'
import { permState, askPermission, tick } from '../notify.js'
import Icon from '../icons.jsx'
import { useInstall } from '../components/Extras.jsx'
import { setTab } from '../store.js'
import { useConta } from '../sync.js'
import { StatusConta } from '../components/Conta.jsx'

/* Desenho da rede: cada linha é um peso real; mais forte = mais opaca. */
function NeuralArt({ L }) {
  const W = 340, H = 170, cols = [20, 120, 220, 320]
  const pick = [[0, 3, 6, 9, 13, 17, 22, 24, 25, 26], [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30], [0, 2, 4, 6, 8, 10, 12, 14], [0]]
  const ys = (k, i) => pick[k].length === 1 ? H / 2 : 10 + i * (H - 20) / (pick[k].length - 1)
  const lines = []
  for (let k = 0; k < 3; k++) pick[k].forEach((a, i) => pick[k + 1].forEach((b, j) => {
    const w = L[k].w[b * L[k].nin + a] || 0
    lines.push(<line key={k + '-' + i + '-' + j} x1={cols[k]} y1={ys(k, i)} x2={cols[k + 1]} y2={ys(k + 1, j)} stroke={w > 0 ? 'var(--acc)' : 'var(--plum)'} strokeOpacity={Math.min(0.85, Math.abs(w) * (k === 2 ? 1.2 : 1.6))} strokeWidth={k === 2 ? 1.8 : 1} />)
  }))
  return (
    <svg className="neural" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Desenho da rede neural pessoal">
      {lines}
      {pick.map((col, k) => col.map((_, i) => <circle key={'n' + k + i} cx={cols[k]} cy={ys(k, i)} r={k === 3 ? 10 : 4.5} fill={k === 3 ? 'var(--gold)' : 'var(--card)'} stroke={k === 0 ? 'var(--muted)' : 'var(--ink)'} />))}
    </svg>
  )
}

export default function Voce({ s }) {
  const [perm, setPerm] = useState(permState())
  const lv = level(s.xpTotal)
  const ins = insights(s, baseCtx(s))
  const P = (k, v) => update(d => { d.prefs[k] = v })
  const conf = Math.round(ins.confianca * 100)
  const { conta } = useConta()
  const desc = descobertas(s), mA = metricas(s.brain.hist), mG = metricas(s.taste.hist), mu = mundo()
  const pct = x => Math.round(x * 100) + '%'
  return (
    <>
      <span className="eyebrow">Você</span>
      <h1 style={{ marginTop: 6 }}>{s.perfil.nome || 'Seu perfil'}</h1>
      {s.perfil.porque && <p className="muted" style={{ margin: '6px 0 0' }}>Seu porquê: {s.perfil.porque}</p>}

      <button className="card mt conta-card" onClick={() => openSheet('conta')}>
        <span className="tile-ic sm t-blue"><Icon n="user" s={18} /></span>
        <span style={{ flex: 1, textAlign: 'left' }}><b>{conta ? 'Conta: ' + conta.usuario : 'Usar no celular e no computador'}</b><br /><StatusConta />{!conta && <span className="small muted"> · crie uma conta para sincronizar</span>}</span>
        <Icon n="right" s={16} className="muted" />
      </button>

      <div className="card mt-s">
        <div className="row between"><h3>Seus desafios</h3><button className="link" onClick={() => openSheet('onboarding', { step: 1 })}>Editar perfil</button></div>
        <p className="small muted" style={{ margin: '4px 0 10px' }}>Cada um vira um botão no "Travei", com ajuda feita para ele.</p>
        <div className="chips">
          {s.perfil.desafios.map(k => DESAFIOS[k] && <button key={k} className="on">{DESAFIOS[k].nome}</button>)}
          {s.perfil.extras.map(x => <button key={x} className="on">{x}</button>)}
        </div>
      </div>

      <div className="card mt-s">
        <div className="row between"><h3>Seus gostos</h3><button className="link" onClick={() => openSheet('sobre')}>Editar</button></div>
        <p className="small muted" style={{ margin: '4px 0 10px' }}>Alimentam o Feed e as conversas com {s.amigo.nome || 'seu amigo'}.</p>
        <div className="chips">{s.sobre.interesses.length ? s.sobre.interesses.slice(0, 14).map(i => <button key={i} className="on">{i}</button>) : <button onClick={() => openSheet('sobre')}>Escolher assuntos</button>}</div>
        <div className="gostos mt-s">
          {[['game', 'Jogo', s.sobre.jogo], ['music', 'Música', s.sobre.musica], ['book', 'Área', s.sobre.area]].map(([ic, n, v]) => (
            <div key={n}><span className="muted"><Icon n={ic} s={17} />{n}</span><b>{v || '—'}</b></div>
          ))}
        </div>
      </div>
      <Install />

      <h2 className="mt">Seu RITMO aprendendo</h2>
      <p className="small muted" style={{ margin: '4px 0 0' }}>Uma rede neural que roda só no seu aparelho e aprende com o que você começa, adia ou ignora. Ninguém mais vê esses dados.</p>
      <div className="card mt-s">
        <NeuralArt L={s.brain.L} />
        <div className="small muted" style={{ marginTop: 4 }}>42 sinais → 64 → 32 neurônios → chance de começar · {ins.params.toLocaleString('pt-BR')} pesos. Somando a rede de gostos, são {(ins.params + paramCount(s.taste.L)).toLocaleString('pt-BR')} pesos treinados só no seu celular</div>
        <div className="row between small" style={{ marginTop: 6 }}><span className="muted">{ins.n} interações aprendidas</span><b>{conf}% de você, {100 - conf}% palpite inicial</b></div>
        <div className="bar" style={{ marginTop: 6 }}><i style={{ width: conf + '%', background: 'var(--acc)' }} /></div>
        {ins.n < 10 && <p className="small muted" style={{ margin: '10px 0 0' }}>Ainda estou te conhecendo. Cada "Começar", "Adiar" ou "Hoje não" me ensina algo.</p>}
        <div className="acerto mt-s">
          <div><span className="small muted">Acerto ao prever se você vai começar</span><b>{mA.pronto ? pct(mA.acerto) : '...'}</b>{mA.pronto && <span className="small muted">últimas 30: {pct(mA.recente)}</span>}</div>
          <div><span className="small muted">Acerto ao prever o que você curte no Feed</span><b>{mG.pronto ? pct(mG.acerto) : '...'}</b>{mG.pronto && <span className="small muted">últimos 30: {pct(mG.recente)}</span>}</div>
        </div>
        <p className="small muted" style={{ margin: '8px 0 0' }}>{mA.pronto ? `Cada previsão é anotada antes de a rede ver o que você fez. ${mA.ganho > 0.02 ? `Ela erra ${pct(mA.ganho)} menos do que um chute pela média.` : 'Ainda está ficando melhor que um chute pela média.'}` : 'O acerto aparece depois de umas 8 previsões conferidas.'}</p>
        {mu && <p className="small muted" style={{ margin: '6px 0 0' }}>Lá fora agora: {mu.desc}{mu.temp != null && `, ${Math.round(mu.temp)}°C`}{mu.cidade && ` em ${mu.cidade}`}{mu.feriado && ` · feriado: ${mu.feriado}`}. A rede leva o clima e a luz do dia em conta.</p>}
      </div>
      <div className="card mt-s">
        <h3>O que descobri sobre você</h3>
        {desc.length ? desc.map((d, i) => <div key={i} className="desc"><Icon n={d.ic} s={18} /><p>{d.texto}</p></div>)
          : <p className="small muted" style={{ margin: '6px 0 0' }}>Ainda não tenho dados suficientes para afirmar nada com segurança. Conforme você usa (humor, cigarros, missões, Feed), os padrões aparecem aqui.</p>}
      </div>
      <div className="card mt-s">
        <h3>Tom que mais funciona com você</h3>
        {ins.styleScores.map(({ st, p }) => (
          <div key={st} className="attr"><span>{STYLE_NOME[st]}</span><div className="bar"><i style={{ width: p * 100 + '%', background: 'var(--plum)' }} /></div><b className="small">{Math.round(p * 100)}%</b></div>
        ))}
        <p className="small muted" style={{ margin: '10px 0 0' }}>Chance estimada de você começar quando a mensagem vem nesse tom.</p>
      </div>
      <div className="card mt-s">
        <h3>Melhor horário para cada área</h3>
        {ins.bestHours.map(({ cat, hora, p }) => (
          <div key={cat} className="row between small" style={{ marginTop: 8 }}><span><span className="dot" style={{ background: CATS[cat] }} /> {cat}</span><b>{hora}h · {Math.round(p * 100)}%</b></div>
        ))}
        <p className="small muted" style={{ margin: '10px 0 0' }}>Tamanho de missão que mais rende para você agora: <b>{ins.sweet.dur} min</b>.</p>
      </div>

      <div className="card mt-s">
        <h3>Rede de gostos (Feed)</h3>
        <p className="small muted" style={{ margin: '4px 0 8px' }}>170 sinais → 64 → 32 neurônios ({paramCount(s.taste.L).toLocaleString('pt-BR')} pesos). Ela aprende o que te prende no Feed: quanto tempo você fica em cada card, o que curte e o que pula, e também o canal, a duração e a popularidade de cada vídeo. Ela também decide quando colocar conteúdo de estudo.</p>
        <div className="row between small"><span className="muted">{s.taste.n} sinais aprendidos</span><b>{Math.round(s.feed.dose * 100)}% de estudo no feed</b></div>
        <div className="bar" style={{ marginTop: 6 }}><i style={{ width: s.feed.dose / 0.6 * 100 + '%', background: 'var(--plum)' }} /></div>
        <div className="chips mt-s">{Object.entries(s.taste.topicos).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t, v]) => <button key={t} className={v > 0 ? 'on' : ''}>{t}</button>)}</div>
      </div>

      <h2 className="mt">Tema</h2>
      <div className="theme-grid">
        {THEMES.map(t => {
          const locked = lv < t.nivel
          return (
            <button key={t.id} className={'theme' + (s.prefs.tema === t.id ? ' on' : '')} disabled={locked} onClick={() => P('tema', t.id)}>
              <div className="sw" style={{ background: t.v.bg }}>{[t.v.acc, t.v.gold, t.v.plum].map((c, i) => <i key={i} style={{ background: c }} />)}</div>
              <div className="tx" style={{ fontFamily: t.font }}><b>{t.nome}</b><span className="muted">{locked ? `Desbloqueia no nível ${t.nivel}` : t.desc}</span></div>
            </button>
          )
        })}
      </div>
      <div className="card mt-s">
        <div className="row between"><span>Texto maior</span><button className={'tg' + (s.prefs.texto === 'grande' ? ' on' : '')} onClick={() => P('texto', s.prefs.texto === 'grande' ? 'normal' : 'grande')} aria-label="Texto maior" /></div>
        <div className="row between mt-s"><span>Modo calmo (sem animações)</span><button className={'tg' + (s.prefs.calmo ? ' on' : '')} onClick={() => P('calmo', !s.prefs.calmo)} aria-label="Modo calmo" /></div>
      </div>

      <h2 className="mt">Lembretes</h2>
      <div className="card mt-s">
        <p className="small" style={{ marginTop: 0 }}>O lembrete fica <b>fixo no topo de todas as telas</b>, no título da aba e no ícone do app até você responder. Se você ignorar, ele não some: só muda de cor e para de insistir.</p>
        <div className="row between mt-s">
          <span className="small">Notificação do sistema: <b>{{ granted: 'ativada', denied: 'bloqueada', default: 'não ativada', unsupported: 'indisponível aqui' }[perm]}</b></span>
          {perm === 'default' && <button className="btn acc sm" onClick={async () => setPerm(await askPermission())}>Ativar</button>}
        </div>
        {perm === 'unsupported' && <p className="small muted">Este ambiente não deixa a página mandar notificação. Abra o RITMO pelo endereço próprio dele e instale.</p>}
        <p className="small muted">Com o app instalado, o lembrete chega na barra do celular com os botões Começar e Adiar enquanto o RITMO está aberto ou em segundo plano. Com o app fechado de vez, o lembrete espera você abrir.</p>
        <div className="grid2 mt-s">
          <div><label className="f">Silêncio a partir de</label><input className="in" type="time" value={s.prefs.quietIni} onChange={e => P('quietIni', e.target.value)} /></div>
          <div><label className="f">Até</label><input className="in" type="time" value={s.prefs.quietFim} onChange={e => P('quietFim', e.target.value)} /></div>
        </div>
        <label className="f">Máximo por dia: {s.prefs.maxNotif}</label>
        <input type="range" min="2" max="8" value={s.prefs.maxNotif} onChange={e => P('maxNotif', +e.target.value)} style={{ width: '100%', accentColor: 'var(--acc)' }} />
        <div className="row between mt-s"><span className="small">Empurrões quando a rede achar um bom momento</span><button className={'tg' + (s.prefs.nudges ? ' on' : '')} onClick={() => P('nudges', !s.prefs.nudges)} aria-label="Empurrões" /></div>
        <button className="btn soft full mt-s" onClick={() => { if (s.notif.pending) toast('Já tem um lembrete esperando no topo.'); else tick(true) }}>Testar um lembrete agora</button>
      </div>

      <h2 className="mt">Cuidados</h2>
      <div className="card mt-s small gap-s">
        <p style={{ margin: 0 }}>O RITMO é uma ferramenta de organização, não um tratamento. Psicólogo e psiquiatra fazem muita diferença para TDAH e ansiedade.</p>
        <p style={{ margin: 0 }}>Se estiver muito difícil, o CVV atende de graça 24h pelo <b>188</b> ou pelo site cvv.org.br. Para parar de fumar, o <b>Disque Saúde 136</b> orienta onde buscar tratamento gratuito.</p>
        <p style={{ margin: 0 }} className="muted">Seus dados (humor, vontades, rede neural) ficam só neste aparelho.</p>
      </div>
      <button className="btn ghost full mt" onClick={() => openSheet('apagar')}>Apagar todos os dados</button>
    </>
  )
}

function Install() {
  const { instalado } = useInstall()
  return (
    <button className="install mt-s" onClick={() => instalado ? null : openSheet('instalar')}>
      <span className="tile-ic t-green"><Icon n={instalado ? 'check' : 'phone'} s={20} /></span>
      <span style={{ flex: 1, textAlign: 'left' }}><b>{instalado ? 'App instalado' : 'Instalar no celular'}</b><span className="small muted">{instalado ? 'Você está usando o app' : 'Passo a passo para o seu navegador'}</span></span>
      {!instalado && <Icon n="right" s={18} />}
    </button>
  )
}
