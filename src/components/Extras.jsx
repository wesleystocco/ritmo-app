import { useEffect, useState } from 'react'
import { update, toast, closeSheet } from '../store.js'
import { canPrompt, promptInstall, onInstallChange, isStandalone, isAndroid, isIOS, inApp, isSamsung, chromeIntent } from '../install.js'
import Icon from '../icons.jsx'
import { temasDaArea, TEMAS_BASE } from '../learn.js'

export const INTERESSES = ['games', 'música', 'futebol', 'tecnologia', 'programação', 'anime', 'filmes e séries', 'ciência', 'espaço', 'história', 'memes', 'carros', 'moda', 'academia', 'culinária', 'finanças', 'empreendedorismo', 'arte e desenho', 'psicologia', 'natureza', 'viagem', 'e-sports', 'k-pop', 'skate']

export function useInstall() {
  const [, f] = useState(0)
  useEffect(() => onInstallChange(() => f(x => x + 1)), [])
  return { pode: canPrompt(), instalado: isStandalone() }
}

/* passo a passo de instalação, adaptado ao navegador em que o app foi aberto */
export function Instalar() {
  const { pode, instalado } = useInstall()
  const link = location.origin
  const copiar = async () => { try { await navigator.clipboard.writeText(link); toast('Link copiado.') } catch (e) { toast(link) } }
  if (instalado) return (<><h2>O RITMO já está instalado</h2><p className="muted">Você está usando o app instalado. Pode fixar o ícone na tela inicial.</p><button className="btn acc full mt" onClick={closeSheet}>Fechar</button></>)
  return (
    <>
      <span className="tile-ic lg t-green"><Icon n="phone" s={30} /></span>
      <h2 style={{ marginTop: 12 }}>Instalar no celular</h2>
      {inApp() ? (
        <>
          <p className="muted">Você abriu o link <b>dentro de outro app</b> (WhatsApp, Instagram…). Esses navegadores internos <b>não deixam instalar</b>, por isso o menu de 3 pontinhos não mostrava a opção.</p>
          {isAndroid() && <a className="btn acc full mt" href={chromeIntent()}><Icon n="link" s={18} />Abrir no Chrome</a>}
          <button className="btn soft full mt-s" onClick={copiar}><Icon n="link" s={18} />Copiar link</button>
          <p className="small muted mt-s">{isIOS() ? 'No iPhone: toque nos 3 pontinhos ou no ícone de compartilhar e escolha "Abrir no Safari".' : 'Se não abrir sozinho: toque nos 3 pontinhos deste navegador e escolha "Abrir no Chrome", ou cole o link no Chrome.'}</p>
        </>
      ) : pode ? (
        <>
          <p className="muted">É só tocar no botão. O RITMO vira um app com ícone, abre em tela cheia e manda lembretes.</p>
          <button className="btn acc full mt" onClick={async () => { const r = await promptInstall(); if (r === 'accepted') { toast('Instalado! Procure o ícone RITMO.', 20, true); closeSheet() } }}><Icon n="download" s={20} />Instalar o RITMO</button>
        </>
      ) : isIOS() ? (
        <ol className="steps">
          <li>Abra este link no <b>Safari</b>.</li>
          <li>Toque no ícone de <b>compartilhar</b> (quadrado com seta para cima).</li>
          <li>Role e toque em <b>Adicionar à Tela de Início</b>.</li>
        </ol>
      ) : (
        <ol className="steps">
          <li>Use o <b>Google Chrome</b>{isSamsung() ? ' (ou no Samsung Internet: menu ☰ → "Adicionar página a" → "Tela inicial")' : ''}.</li>
          <li>Toque nos <b>3 pontinhos</b> no canto de cima.</li>
          <li>Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</li>
          <li>Se a opção não aparecer, recarregue a página uma vez e espere 5 segundos: o Chrome só libera depois que o app termina de carregar.</li>
        </ol>
      )}
      <p className="small muted mt">Dica: depois de instalar, deixe o RITMO sem restrição de bateria (Configurações → Apps → RITMO → Bateria → Sem restrições) para os lembretes chegarem certinho.</p>
    </>
  )
}

/* gostos e área: alimentam o amigo e o Feed */
export function Sobre({ s, close }) {
  const [f, setF] = useState({ ...s.sobre, interesses: [...s.sobre.interesses], aprender: [...(s.sobre.aprender || [])] })
  const [novo, setNovo] = useState(''), [novoA, setNovoA] = useState('')
  const sugA = [...new Set([...temasDaArea(f.area), ...TEMAS_BASE, ...f.aprender])]
  const togA = i => set('aprender', f.aprender.includes(i) ? f.aprender.filter(x => x !== i) : [...f.aprender, i])
  const set = (k, v) => setF(x => ({ ...x, [k]: v }))
  const tog = i => set('interesses', f.interesses.includes(i) ? f.interesses.filter(x => x !== i) : [...f.interesses, i])
  const extras = f.interesses.filter(i => !INTERESSES.includes(i))
  return (
    <>
      <h2>Do que você curte?</h2>
      <p className="muted small">Isso deixa o Feed com a sua cara e dá assunto para o seu amigo.</p>
      <div className="chips mt-s">{[...INTERESSES, ...extras].map(i => <button key={i} className={f.interesses.includes(i) ? 'on' : ''} onClick={() => tog(i)}>{i}</button>)}</div>
      <div className="row mt-s"><input className="in" value={novo} onChange={e => setNovo(e.target.value)} placeholder="Outro assunto" onKeyDown={e => { if (e.key === 'Enter' && novo.trim()) { tog(novo.trim().toLowerCase()); setNovo('') } }} />
        <button className="btn ink sm" style={{ minHeight: 46 }} onClick={() => { if (novo.trim()) { tog(novo.trim().toLowerCase()); setNovo('') } }} aria-label="Adicionar"><Icon n="plus" s={20} /></button></div>
      <label className="f">Jogo favorito</label><input className="in" value={f.jogo} onChange={e => set('jogo', e.target.value)} placeholder="Ex.: Valorant, Minecraft, FIFA" />
      <label className="f">Música / artista que você mais ouve</label><input className="in" value={f.musica} onChange={e => set('musica', e.target.value)} placeholder="Ex.: Matuê, lofi, Arctic Monkeys" />
      <label className="f">Comida favorita</label><input className="in" value={f.comida} onChange={e => set('comida', e.target.value)} placeholder="Ex.: hambúrguer" />
      <label className="f">O que você estuda ou trabalha</label><input className="in" value={f.area} onChange={e => set('area', e.target.value)} placeholder="Ex.: Análise e Desenvolvimento de Sistemas" />
      <h3 className="mt">O que você quer aprender?</h3>
      <p className="muted small" style={{ margin: '4px 0 8px' }}>O Feed mistura vídeos curtos e perguntas rápidas desses temas no meio do que você curte.</p>
      <div className="chips">{sugA.map(i => <button key={i} className={f.aprender.includes(i) ? 'on' : ''} onClick={() => togA(i)}>{i}</button>)}</div>
      <div className="row mt-s"><input className="in" value={novoA} onChange={e => setNovoA(e.target.value)} placeholder="Outro tema (ex.: Node.js)" onKeyDown={e => { if (e.key === 'Enter' && novoA.trim()) { togA(novoA.trim()); setNovoA('') } }} />
        <button className="btn ink sm" style={{ minHeight: 46 }} onClick={() => { if (novoA.trim()) { togA(novoA.trim()); setNovoA('') } }} aria-label="Adicionar tema"><Icon n="plus" s={20} /></button></div>
      <button className="btn acc full mt" onClick={() => { update(d => { Object.assign(d.sobre, { interesses: f.interesses, aprender: f.aprender, jogo: f.jogo.trim(), musica: f.musica.trim(), comida: f.comida.trim(), area: f.area.trim() }); f.interesses.forEach(i => { d.taste.topicos[i.toLowerCase()] = Math.max(d.taste.topicos[i.toLowerCase()] || 0, 1) }) }); close?.() || closeSheet(); toast('Salvo. Toque em atualizar no Feed.') }}>Salvar</button>
    </>
  )
}
