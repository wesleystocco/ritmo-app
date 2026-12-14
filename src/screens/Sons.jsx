import { useEffect, useState } from 'react'
import { update } from '../store.js'
import { SONS, playNoise, stopNoise, playing, setVolume, radioStatus } from '../sound.js'
import Icon from '../icons.jsx'

const GRUPOS = ['Rádios · estudo', 'Música', 'Treino', 'Rádios · treino', 'Natureza', 'Relaxar', 'Rádios · relaxar', 'Ruídos', 'Binaural']
const COR = { 'Ruídos': 't-slate', Natureza: 't-teal', 'Música': 't-pink', Binaural: 't-violet', Treino: 't-red', Relaxar: 't-blue', 'Rádios · estudo': 't-violet', 'Rádios · treino': 't-amber', 'Rádios · relaxar': 't-blue' }

export function useTocando() {
  const [p, setP] = useState(playing())
  const [, f] = useState(0)
  useEffect(() => { const t = setInterval(() => { setP(playing()); f(x => x + 1) }, 400); return () => clearInterval(t) }, [])
  return p
}

export default function Sons({ s }) {
  const tocando = useTocando()
  const tocar = id => {
    if (tocando === id) { stopNoise(); return }
    setVolume(s.prefs.volume ?? 0.7); playNoise(id); update(d => { d.sound = id })
  }
  return (
    <>
      <div className="hero hero-som">
        <span className="eyebrow">Sons</span>
        <h1 style={{ marginTop: 6 }}>Um fundo para o cérebro parar de procurar estímulo.</h1>
        <p className="small" style={{ opacity: .9, margin: '8px 0 0' }}>Rádios com música de verdade para estudar, correr e relaxar, mais sons gerados no próprio celular (esses não gastam internet). O som escolhido toca sozinho quando você inicia um foco.</p>
        <div className="vol mt-s">
          <Icon n={tocando ? 'volume' : 'mute'} s={20} />
          <input type="range" min="0" max="1" step="0.05" value={s.prefs.volume ?? 0.7} onChange={e => { const v = +e.target.value; setVolume(v); update(d => { d.prefs.volume = v }) }} aria-label="Volume" />
          {tocando && <button className="chip" onClick={stopNoise}><Icon n="pause" s={14} />Parar</button>}
        </div>
      </div>
      {GRUPOS.map(g => (
        <div key={g}>
          <div className="row between mt"><h3>{g}</h3>{g === 'Binaural' && <span className="chip"><Icon n="headphones" s={14} />precisa de fone</span>}{g.startsWith('Rádios') && <span className="chip"><Icon n="wifi" s={14} />usa internet</span>}</div>
          <div className="sound-grid">
            {SONS.filter(x => x.grupo === g).map(x => (
              <button key={x.id} className={'sound ' + COR[g] + (tocando === x.id ? ' on' : '') + (s.sound === x.id ? ' sel' : '')} onClick={() => tocar(x.id)}>
                <span className="tile-ic"><Icon n={tocando === x.id ? 'pause' : x.ic} s={22} /></span>
                <b>{x.nome}</b>
                {x.desc && <span className="small">{tocando === x.id && x.radio ? ({ carregando: 'Conectando à rádio…', erro: 'Rádio fora do ar agora. Tente outra.', tocando: 'Tocando ao vivo' }[radioStatus()] || x.desc) : x.desc}</span>}
                {x.radio && <span className="radio">AO VIVO</span>}
                {tocando === x.id && <span className="eq"><i /><i /><i /><i /></span>}
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="small muted mt">Rádios: SomaFM, emissoras independentes e sem anúncios. Batidas binaurais: cada ouvido recebe uma frequência um pouco diferente e o cérebro percebe a diferença como um pulso. Os efeitos variam de pessoa para pessoa; use o que for agradável para você.</p>
    </>
  )
}
