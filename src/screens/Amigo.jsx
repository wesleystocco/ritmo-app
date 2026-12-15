import { useEffect, useRef, useState } from 'react'
import { update, openSheet } from '../store.js'
import { enviar, HUMORES_IA, sugestoes } from '../companion.js'
import Icon from '../icons.jsx'

export function Avatar({ humor, size = 44 }) {
  const h = HUMORES_IA.find(x => x.id === humor) || HUMORES_IA[0]
  return <span className={'avatar h-' + h.id} style={{ width: size, height: size }}><Icon n={h.ic} s={size * 0.5} w={2} /></span>
}

export default function Amigo({ s }) {
  const a = s.amigo
  const [txt, setTxt] = useState('')
  const end = useRef(null)
  const humor = HUMORES_IA.find(x => x.id === a.humor) || HUMORES_IA[0]
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [a.msgs.length, a.digitando])
  // abre a conversa sozinho, puxando assunto, se faz tempo que não falam
  useEffect(() => {
    const last = a.msgs[a.msgs.length - 1]
    if (!a.digitando && (!last || Date.now() - (last.ts || 0) > 3 * 3600e3)) enviar('')
    else if (a.digitando && Date.now() - (a.ultima || 0) > 60000) update(d => { d.amigo.digitando = false })
  }, [])
  const send = t => { const v = (t ?? txt).trim(); if (!v || a.digitando) return; setTxt(''); enviar(v) }

  return (
    <div className="chat">
      <div className="chat-head">
        <Avatar humor={a.humor} />
        <div style={{ flex: 1 }}>
          <b className="display">{a.nome || 'Rit'}</b>
          <div className="small muted">{a.digitando ? 'digitando…' : `seu amigo · humor ${humor.nome.toLowerCase()}`}</div>
        </div>
        <button className="iconbtn" onClick={() => openSheet('humorIA')} aria-label="Trocar humor da IA"><Icon n="palette" /></button>
        <button className="iconbtn" onClick={() => openSheet('memoria')} aria-label="O que ele sabe de você"><Icon n="brain" /></button>
      </div>

      {a.msgs.length > 0 && [...a.msgs].reverse().find(m => m.r === 'ai')?.off && (
        <div className="chat-note"><Icon n="bulb" s={16} /><span><b>Modo simples.</b> A IA completa ainda não está ligada no servidor. Eu converso o básico, faço contas, explico coisas ("o que é…") e lembro do que você me conta.</span></div>
      )}
      <div className="msgs">
        {a.msgs.length === 0 && !a.digitando && (
          <div className="empty">
            <Avatar humor={a.humor} size={72} />
            <h2 style={{ marginTop: 14 }}>Oi! Eu sou o {a.nome || 'Rit'}.</h2>
            <p className="muted">Tiro dúvida de matéria, faço perguntas rápidas para você treinar, conto curiosidades e te ajudo a começar o que está travado. Pode falar do seu jeito.</p>
          </div>
        )}
        {a.msgs.map((m, i) => (
          <div key={i} className={'bubble ' + (m.r === 'ai' ? 'ai' : 'me')}>
            {m.t}
            {m.opcoes?.length > 0 && i === a.msgs.length - 1 && !a.digitando && <div className="opcoes">{m.opcoes.map(o => <button key={o} onClick={() => send(o)}>{o}</button>)}</div>}
          </div>
        ))}
        {a.digitando && <div className="bubble ai typing"><i /><i /><i /></div>}
        <div ref={end} />
      </div>

      <div className="chat-foot">
        <div className="sugs">{sugestoes(s).map(x => <button key={x} onClick={() => send(x)}>{x}</button>)}</div>
        <div className="compose">
          <input className="in" value={txt} onChange={e => setTxt(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} placeholder="Escreve aqui…" maxLength={600} />
          <button className="send" onClick={() => send()} disabled={!txt.trim() || a.digitando} aria-label="Enviar"><Icon n="send" s={20} w={2} /></button>
        </div>
      </div>
    </div>
  )
}

export function HumorIA({ s, close }) {
  const [nome, setNome] = useState(s.amigo.nome || 'Rit')
  return (
    <>
      <h2>Como seu amigo fala com você?</h2>
      <p className="muted small">Troque quando quiser. Ele continua lembrando de tudo.</p>
      <div className="opts">
        {HUMORES_IA.map(h => (
          <button key={h.id} className={'opt' + (s.amigo.humor === h.id ? ' on' : '')} onClick={() => update(d => { d.amigo.humor = h.id })}>
            <Avatar humor={h.id} size={40} /><span><b>{h.nome}</b><span className="small muted">{h.desc}</span></span>
          </button>
        ))}
      </div>
      <label className="f">Nome do seu amigo</label>
      <input className="in" value={nome} maxLength={20} onChange={e => setNome(e.target.value)} onBlur={() => update(d => { d.amigo.nome = nome.trim() || 'Rit' })} />
      <button className="btn acc full mt" onClick={() => { update(d => { d.amigo.nome = nome.trim() || 'Rit' }); close() }}>Pronto</button>
    </>
  )
}

export function Memoria({ s }) {
  const f = s.amigo.fatos
  return (
    <>
      <h2>O que {s.amigo.nome || 'Rit'} sabe de você</h2>
      <p className="muted small">Aprendido nas conversas. Fica só no seu aparelho e é enviado à IA só quando vocês conversam. Toque para apagar.</p>
      {f.length ? <div className="chips mt-s">{f.map(x => <button key={x} className="on" onClick={() => update(d => { d.amigo.fatos = d.amigo.fatos.filter(y => y !== x) })}>{x} ×</button>)}</div>
        : <p className="muted">Nada ainda. Conversa um pouco com ele.</p>}
      <div className="grid2 mt">
        <button className="btn soft" onClick={() => update(d => { d.amigo.msgs = [] })}>Limpar conversa</button>
        <button className="btn soft" onClick={() => update(d => { d.amigo.fatos = [] })}>Esquecer tudo</button>
      </div>
    </>
  )
}
