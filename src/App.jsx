import { useEffect, useState } from 'react'
import { useStore, useUI, update, getState, dayKey, rolloverDraft, setTab, openSheet, level } from './store.js'
import { startMission, adiar, hojeNao, focusLeft } from './engine.js'
import { tick, dismissRisk, registerSW } from './notify.js'
import { themeById, themeStyle } from './themes.js'
import { chime } from './sound.js'
import Hoje from './screens/Hoje.jsx'
import Rotinas from './screens/Rotinas.jsx'
import Foco from './screens/Foco.jsx'
import Jornada from './screens/Jornada.jsx'
import Voce from './screens/Voce.jsx'
import Feed from './screens/Feed.jsx'
import Amigo from './screens/Amigo.jsx'
import Estudos from './screens/Estudos.jsx'
import Cigarros from './screens/Cigarros.jsx'
import Contadores from './screens/Contadores.jsx'
import Sons from './screens/Sons.jsx'
import Lista from './screens/Lista.jsx'
import SheetHost from './components/Sheets.jsx'
import Icon from './icons.jsx'
import './install.js'
import Progresso from './components/Progresso.jsx'
import { StatusConta } from './components/Conta.jsx'
import { iniciarSync, useConta } from './sync.js'
import { iniciarMundo } from './mundo.js'
import { prepararFeed } from './feed.js'
import { faseAcabou } from './pomodoro.js'

const TABS = [['hoje', 'Hoje', 'sun'], ['feed', 'Feed', 'feed'], ['amigo', 'Amigo', 'chat'], ['lista', 'Lista', 'list'], ['foco', 'Foco', 'target'], ['voce', 'Você', 'user']]
const SUB = { rotinas: 'Rotinas', jornada: 'Jornada', estudos: 'Estudos', cigarros: 'Cigarros', sons: 'Sons', contadores: 'Contadores' }
// no computador essas páginas ficam direto no menu lateral
const FERRAMENTAS = [['estudos', 'Estudos', 'book'], ['contadores', 'Contadores', 'drop'], ['sons', 'Sons', 'headphones'], ['rotinas', 'Rotinas', 'repeat'], ['jornada', 'Jornada', 'map']]

function Pin({ p }) {
  const [, force] = useState(0)
  useEffect(() => { const t = setInterval(() => force(x => x + 1), 30000); return () => clearInterval(t) }, [])
  const min = Math.floor((Date.now() - p.at) / 60000)
  return (
    <div className={'pin' + (p.ignorada ? ' ign' : '')} role="alert">
      <div className="top"><span>RITMO · lembrete fixo</span><span>{min < 1 ? 'agora' : `há ${min} min`}</span></div>
      <div className="msg">{p.text}</div>
      {p.ignorada && <div className="small muted" style={{ marginTop: -4, marginBottom: 8 }}>Continua aqui quando você quiser. Sem cobrança.</div>}
      {p.kind === 'risco'
        ? <div className="nb"><button onClick={dismissRisk}>Ok, preparado</button><button onClick={() => { const k = p.risco; dismissRisk(); openSheet('urge', { key: k }) }}>Já bateu</button></div>
        : <div className="nb">
            <button onClick={() => startMission(p.id, { canal: 'notif' })}>Começar</button>
            <button onClick={() => adiar(p.id, 'notif')}>Adiar 15 min</button>
            <button onClick={() => hojeNao(p.id, 'notif')}>Hoje não</button>
          </div>}
    </div>
  )
}

export default function App() {
  const s = useStore()
  const ui = useUI()
  const theme = themeById(s.prefs.tema)

  useEffect(() => {
    if (!s.perfil.onboarded) openSheet('onboarding')
    registerSW()
    iniciarSync()
    iniciarMundo()
    setTimeout(() => prepararFeed(), 2500) // o feed fica pronto antes de a pessoa abrir
    // botões tocados na notificação do sistema chegam aqui
    const act = (acao, id) => {
      if (acao === 'comecar' && id) startMission(id, { canal: 'notif' })
      else if (acao === 'adiar' && id) adiar(id, 'notif')
      else if (acao === 'ok') dismissRisk()
    }
    const onMsg = e => { if (e.data?.tipo === 'ritmo-acao') act(e.data.acao, e.data.id) }
    try { navigator.serviceWorker?.addEventListener('message', onMsg) } catch (e) {}
    const q = new URLSearchParams(location.search)
    if (q.get('aba') && (SUB[q.get('aba')] || TABS.some(t => t[0] === q.get('aba')))) setTab(q.get('aba'), SUB[q.get('aba')] ? 'hoje' : null)
    if (q.get('aba') || q.get('origem')) history.replaceState(null, '', location.pathname)
    if (q.get('acao')) { setTimeout(() => act(q.get('acao'), q.get('id')), 300); history.replaceState(null, '', location.pathname) }
    return () => { try { navigator.serviceWorker?.removeEventListener('message', onMsg) } catch (e) {} }
  }, [])
  useEffect(() => {
    const t = setInterval(() => {
      const st = getState()
      if (st.day !== dayKey()) update(rolloverDraft)
      const f = st.focus
      if (f && f.running && focusLeft(f) <= 0 && f.pomo) faseAcabou()
      else if (f && f.running && focusLeft(f) <= 0) {
        update(d => { d.focus.running = false; d.focus.pausedLeft = 0 })
        chime(); openSheet('fimFoco')
      }
    }, 500)
    const n = setInterval(() => tick(), 30000)
    setTimeout(() => tick(), 4000)
    return () => { clearInterval(t); clearInterval(n) }
  }, [])
  // barra do sistema com a cor do tema
  useEffect(() => { document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme.v.bg) }, [theme.id])
  // o lembrete também fica no título da aba e no ícone do app
  useEffect(() => {
    const p = s.notif.pending
    document.title = p ? `(1) ${p.text}` : 'RITMO'
    try { p ? navigator.setAppBadge?.(1) : navigator.clearAppBadge?.() } catch (e) {}
  }, [s.notif.pending])

  const Screen = { hoje: Hoje, rotinas: Rotinas, foco: Foco, jornada: Jornada, voce: Voce, feed: Feed, amigo: Amigo, estudos: Estudos, cigarros: Cigarros, contadores: Contadores, sons: Sons, lista: Lista }[ui.tab] || Hoje
  const modo = ui.tab === 'feed' ? ' full' : ui.tab === 'amigo' ? ' chatmode' : ''
  const tabOn = SUB[ui.tab] ? (ui.back || 'hoje') : ui.tab
  const lv = level(s.xpTotal)
  const { conta } = useConta()
  const comRail = !['feed', 'amigo'].includes(ui.tab)
  return (
    <div className="stage" style={themeStyle(theme, s.prefs)}>
      <div className={'phone' + (s.prefs.calmo ? ' calm' : '') + (comRail ? ' com-rail' : '')} style={{ fontFamily: theme.id === 'papel' ? 'var(--display)' : undefined }}>
        <main className={'screen' + modo} id="screen">
          {s.notif.pending && ui.tab !== 'feed' && <Pin p={s.notif.pending} />}
          {SUB[ui.tab] && <button className="back so-cel" onClick={() => setTab(ui.back || 'hoje')}><Icon n="left" s={20} w={2.2} />{ui.back === 'foco' ? 'Foco' : ui.back === 'voce' ? 'Você' : 'Hoje'}</button>}
          <Screen s={s} />
        </main>
        {['hoje', 'foco', 'rotinas'].includes(ui.tab) && !(ui.tab === 'foco' && s.focus) && (
          <div className="sos so-cel">
            <button className="a" onClick={() => openSheet('naoSei')}><Icon n="compass" s={17} w={2.1} />Não sei o que fazer</button>
            <button className="b" onClick={() => openSheet('travei')}><Icon n="sos" s={17} w={2.1} />Travei</button>
          </div>
        )}
        <nav className="tabs" aria-label="Menu principal">
          <div className="marca so-pc"><img src="/icon.svg" alt="" width="34" height="34" /><b>RITMO</b></div>
          {TABS.map(([k, n, ic]) => (
            <button key={k} className={'tab' + (tabOn === k ? ' on' : '')} onClick={() => setTab(k)} aria-current={tabOn === k}>
              <span className="tab-ic"><Icon n={ic} s={23} w={tabOn === k ? 2.2 : 1.8} /></span>{k === 'foco' && s.focus && <span className="pip" />}{k === 'amigo' && s.amigo.digitando && <span className="pip" />}{n}
            </button>
          ))}
          <div className="so-pc side-extra">
            <span className="side-t">Ferramentas</span>
            {FERRAMENTAS.map(([k, n, ic]) => (
              <button key={k} className={'tab' + (ui.tab === k ? ' on' : '')} onClick={() => setTab(k, 'hoje')} aria-current={ui.tab === k}>
                <span className="tab-ic"><Icon n={ic} s={21} w={ui.tab === k ? 2.2 : 1.8} /></span>{n}
              </button>
            ))}
            <div className="side-sos">
              <button onClick={() => openSheet('naoSei')}><Icon n="compass" s={16} w={2.1} />Não sei o que fazer</button>
              <button className="b" onClick={() => openSheet('travei')}><Icon n="sos" s={16} w={2.1} />Travei</button>
            </div>
            <button className="side-conta" onClick={() => openSheet('conta')}>
              <span className="conta-av">{conta ? conta.usuario.slice(0, 1).toUpperCase() : <Icon n="user" s={16} />}</span>
              <span><b>{conta ? conta.usuario : 'Entrar ou criar conta'}</b><StatusConta compacto /></span>
            </button>
          </div>
        </nav>
        {comRail && <aside className="rail so-pc" aria-label="Seu progresso"><Progresso s={s} /></aside>}
        <SheetHost s={s} sheet={ui.sheet} lv={lv} />
        <div className="toasts">
          {ui.toasts.map(t => (
            <div key={t.id} className={'toast' + (t.big ? ' big' : '')}>
              {t.xp && !t.big ? <span className="xp">+{t.xp} XP</span> : null}{t.msg}{t.xp && t.big ? <b> +{t.xp}</b> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
