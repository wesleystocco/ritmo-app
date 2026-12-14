import { useState } from 'react'
import { getState, toast, openSheet, closeSheet } from '../store.js'
import { useConta, criarConta, entrar, escolher, sincronizarAgora, sair, sairDeTodos, apagarConta } from '../sync.js'
import Icon from '../icons.jsx'

export function quando(t) {
  if (!t) return 'ainda não'
  const m = Math.floor((Date.now() - t) / 60000)
  return m < 1 ? 'agora há pouco' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : new Date(t).toLocaleDateString('pt-BR')
}
export function StatusConta({ compacto }) {
  const { conta, status } = useConta()
  if (!conta) return <span className="sync-dot off">{compacto ? 'Sem conta' : 'Progresso só neste aparelho'}</span>
  const txt = status.fase === 'sync' ? 'Sincronizando…' : status.fase === 'erro' ? status.msg : `Sincronizado ${quando(conta.sincronizadoEm)}`
  return <span className={'sync-dot ' + status.fase}>{txt}</span>
}

/* janela de conta: entrar, criar, escolher o que fazer com o progresso, sair */
export default function Conta() {
  const { conta, status } = useConta()
  const [modo, setModo] = useState('entrar')
  const [u, setU] = useState(''), [p, setP] = useState(''), [ver, setVer] = useState(false)
  const [busy, setBusy] = useState(false), [erro, setErro] = useState(status.msg || '')
  const [fase, setFase] = useState('form') // form | escolher | apagar
  const novato = !getState().perfil.onboarded

  const enviar = async e => {
    e?.preventDefault(); setErro(''); setBusy(true)
    try {
      if (modo === 'criar') { await criarConta(u, p); toast('Conta criada. Seu progresso agora está salvo na nuvem.', 0, true); fechar() }
      else { const r = await entrar(u, p); if (r === 'escolher') setFase('escolher'); else { toast('Pronto! Seu progresso chegou neste aparelho.', 0, true); fechar() } }
    } catch (err) { setErro(err.message) }
    setBusy(false)
  }
  const fechar = () => { closeSheet(); if (!getState().perfil.onboarded) setTimeout(() => openSheet('onboarding'), 50) }
  const decidir = async m => { setBusy(true); await escolher(m); setBusy(false); toast(m === 'conta' ? 'Pronto! Agora este aparelho mostra o progresso da sua conta.' : 'Pronto! Seu progresso foi juntado e está igual em todos os aparelhos.', 0, true); fechar() }

  if (fase === 'escolher') return (
    <div className="conta">
      <h2 style={{ marginTop: 8 }}>Este aparelho também tem progresso</h2>
      <p className="muted">A sua conta já tem dados de outro aparelho. O que eu faço com o que está aqui?</p>
      <div className="opts">
        <button className="opt" disabled={busy} onClick={() => decidir('juntar')}><Icon n="refresh" s={22} /><span><b>Juntar os dois</b><span className="small muted">Tarefas, matérias, cigarros e conversas dos dois lados ficam guardados. Recomendado.</span></span></button>
        <button className="opt" disabled={busy} onClick={() => decidir('conta')}><Icon n="download" s={22} /><span><b>Usar só o da conta</b><span className="small muted">O que está neste aparelho é substituído pelo da conta.</span></span></button>
        <button className="opt" disabled={busy} onClick={() => decidir('aparelho')}><Icon n="upload" s={22} /><span><b>Usar só o deste aparelho</b><span className="small muted">A conta passa a ter o que está aqui.</span></span></button>
      </div>
    </div>
  )

  if (conta) return (
    <div className="conta">
      <div className="row" style={{ gap: 12, marginTop: 6 }}>
        <span className="conta-av">{conta.usuario.slice(0, 1).toUpperCase()}</span>
        <div><h2>{conta.usuario}</h2><StatusConta /></div>
      </div>
      <p className="muted" style={{ marginTop: 14 }}>Entre com esse usuário no celular, no computador ou no tablet e o progresso fica igual em todos. Ele continua funcionando sem internet e sincroniza quando a conexão volta.</p>
      <button className="btn acc full mt-s" disabled={status.fase === 'sync'} onClick={async () => { await sincronizarAgora(); toast('Sincronizado.') }}><Icon n="refresh" s={18} />Sincronizar agora</button>
      <div className="row mt-s" style={{ gap: 8 }}>
        <button className="btn soft" style={{ flex: 1 }} onClick={() => { sair(); toast('Você saiu da conta neste aparelho. O progresso continua aqui.') }}>Sair deste aparelho</button>
        <button className="btn soft" style={{ flex: 1 }} onClick={async () => { await sairDeTodos(); toast('Você saiu da conta em todos os aparelhos.') }}>Sair de todos</button>
      </div>
      {fase === 'apagar' ? (
        <form className="card mt-s" onSubmit={async e => { e.preventDefault(); setBusy(true); try { await apagarConta(p); toast('Conta apagada. O progresso continua só neste aparelho.'); closeSheet() } catch (err) { setErro(err.message) } setBusy(false) }}>
          <b>Apagar a conta da nuvem</b>
          <p className="small muted" style={{ margin: '4px 0 8px' }}>Apaga seus dados do servidor para sempre. O que está neste aparelho continua aqui.</p>
          <input className="in" type="password" value={p} onChange={e => setP(e.target.value)} placeholder="Digite sua senha para confirmar" autoComplete="current-password" />
          {erro && <p className="small erro">{erro}</p>}
          <button className="btn full mt-s" style={{ background: 'var(--plum)', color: '#fff' }} disabled={busy || !p}>Apagar conta para sempre</button>
        </form>
      ) : <button className="link mt-s" onClick={() => { setFase('apagar'); setErro('') }}>Apagar minha conta</button>}
    </div>
  )

  return (
    <form className="conta" onSubmit={enviar}>
      <h2 style={{ marginTop: 8 }}>{modo === 'entrar' ? 'Entrar na sua conta' : 'Criar uma conta'}</h2>
      <p className="muted">{modo === 'entrar' ? 'Use o mesmo usuário em qualquer aparelho para ver o seu progresso.' : 'Com uma conta, seu progresso fica salvo na nuvem e aparece igual no celular e no computador.'}</p>
      <div className="seg">{[['entrar', 'Entrar'], ['criar', 'Criar conta']].map(([k, n]) => <button type="button" key={k} className={modo === k ? 'on' : ''} onClick={() => { setModo(k); setErro('') }}>{n}</button>)}</div>
      <label className="f">Usuário</label>
      <input className="in" value={u} onChange={e => setU(e.target.value.replace(/\s/g, ''))} placeholder="ex.: wesley" autoCapitalize="off" autoCorrect="off" autoComplete="username" required minLength={3} maxLength={24} />
      <label className="f">Senha</label>
      <div className="row" style={{ gap: 6 }}>
        <input className="in" type={ver ? 'text' : 'password'} value={p} onChange={e => setP(e.target.value)} placeholder={modo === 'criar' ? 'Pelo menos 8 caracteres' : 'Sua senha'} autoComplete={modo === 'criar' ? 'new-password' : 'current-password'} required minLength={8} />
        <button type="button" className="iconbtn" onClick={() => setVer(!ver)} aria-label={ver ? 'Esconder senha' : 'Mostrar senha'}><Icon n={ver ? 'x' : 'lock'} s={18} /></button>
      </div>
      {modo === 'criar' && <p className="small muted" style={{ margin: '6px 0 0' }}>Não existe "esqueci a senha" (a conta não pede e-mail). Guarde a senha num lugar seguro.</p>}
      {erro && <p className="small erro">{erro}</p>}
      <button className="btn acc full mt" disabled={busy}>{busy ? 'Um instante…' : modo === 'entrar' ? 'Entrar' : 'Criar conta'}</button>
      {novato && <button type="button" className="link mt-s" onClick={fechar}>Voltar e começar sem conta</button>}
    </form>
  )
}
