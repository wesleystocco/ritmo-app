import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { update, award, toast, log, setTab, getState, openSheet } from '../store.js'
import { startMission } from '../engine.js'
import { tasteLearn } from '../brain.js'
import { registrarResposta } from '../aprendizagem.js'
import { mundo } from '../mundo.js'
import { prepararFeed, feedAtual, ouvirFeed } from '../feed.js'
import Icon from '../icons.jsx'

const TIPO = {
  noticia: { nome: 'Notícia', ic: 'news', cls: 't-news' },
  aula: { nome: 'Micro-aula', ic: 'bulb', cls: 't-aula' },
  wiki: { nome: 'Para entender', ic: 'book', cls: 't-wiki' },
  curiosidade: { nome: 'Curiosidade', ic: 'sparkles', cls: 't-curio' },
  quiz: { nome: 'Pergunta rápida', ic: 'question', cls: 't-quiz' },
  video: { nome: 'Vídeo', ic: 'video', cls: 't-video' },
  missao: { nome: 'Pausa ativa', ic: 'target', cls: 't-missao' },
}

const ctxNow = s => { const mu = mundo(); return { vistosHoje: s.feed.vistos, dose: s.feed.dose, hora: new Date().getHours() * 60, humor: s.humorHoje, chuva: !!mu?.chuva, folga: [0, 6].includes(new Date().getDay()) || !!mu?.feriado } }
function reagir(item, y, forte = false) {
  update(d => {
    tasteLearn(d.taste, item, ctxNow(d), y)
    if (item.estudo) d.feed.dose = +Math.max(0.3, Math.min(0.85, d.feed.dose + (y ? 0.03 : -0.015) * (forte ? 1.5 : 1))).toFixed(3)
    log(d, 'feed', { tipo: item.tipo, y })
  })
}

/* o player do vídeo seguinte já fica carregado (pausado): ao rolar, ele só dá play */
const cmd = (el, func) => { try { el?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*') } catch (e) { /* player ainda não pronto */ } }
function Video({ it, ativo, perto }) {
  const ref = useRef(null), [pronto, setPronto] = useState(false)
  const src = `https://www.youtube-nocookie.com/embed/${it.vid}?enablejsapi=1&playsinline=1&rel=0&modestbranding=1&loop=1&playlist=${it.vid}&autoplay=${ativo ? 1 : 0}`
  const [inicial] = useState(src) // o endereço não muda depois de montado, para não recarregar
  useEffect(() => {
    if (!pronto) return
    if (!ativo) { cmd(ref.current, 'pauseVideo'); return }
    cmd(ref.current, 'playVideo'); const t = setTimeout(() => cmd(ref.current, 'playVideo'), 600)
    return () => clearTimeout(t)
  }, [ativo, pronto])
  const montar = ativo || perto
  return (
    <div className={'vframe' + (it.vertical ? ' vert' : '')}>
      <img src={`https://i.ytimg.com/vi/${it.vid}/hqdefault.jpg`} alt="" loading={perto ? 'eager' : 'lazy'} />
      {!(montar && pronto) && <span className="vplay"><Icon n="play" s={34} w={1.6} /></span>}
      {montar && <iframe ref={ref} src={inicial} title={it.titulo} onLoad={() => setPronto(true)} style={{ opacity: pronto ? 1 : 0 }} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
    </div>
  )
}

function Card({ it, ativo, perto, onOpen }) {
  const t = TIPO[it.tipo] || TIPO.aula
  const [esc, setEsc] = useState(null), [gostei, setGostei] = useState(null)
  const like = y => { if (gostei !== null) return; setGostei(y); reagir(it, y ? 1 : 0, true); if (y) update(d => { d.feed.salvos.unshift({ titulo: it.titulo, link: it.link, tipo: it.tipo, at: Date.now() }); d.feed.salvos = d.feed.salvos.slice(0, 50) }) }
  const abrir = () => { reagir(it, 1); onOpen?.(); if (it.link) window.open(it.link, '_blank', 'noopener') }
  return (
    <section className={'fcard ' + t.cls + (it.vid ? ' isvid' : '')} data-id={it.id}>
      {it.vid && <Video it={it} ativo={ativo} perto={perto} />}
      {!it.vid && <div className="fbg" style={it.img ? { backgroundImage: `url(${it.img})` } : undefined} />}
      {!it.vid && !it.img && it.tipo !== 'quiz' && <span className="fdeco"><Icon n={t.ic} s={220} w={1} /></span>}
      <div className="finner">
        <span className="ftag"><Icon n={it.vid && it.estudo ? 'bulb' : t.ic} s={15} w={2.2} />{it.vid ? (it.estudo ? 'Aprender' : 'Pra você') : it.material ? 'Do seu material' : t.nome}{it.topico && it.tipo !== 'missao' ? ` · ${it.topico}` : ''}</span>
        {it.tipo === 'quiz' ? (
          <>
            <h2 className="ftitle">{it.titulo}</h2>
            <div className="quiz">
              {it.opcoes.map((o, i) => (
                <button key={i} className={esc === null ? '' : i === it.certa ? 'ok' : i === esc ? 'no' : 'dim'} onClick={() => {
                  if (esc !== null) return; setEsc(i)
                  const ok = i === it.certa
                  reagir(it, 1)
                  update(d => { d.feed.estudados++; if (it.qid) registrarResposta(d, { item: it.qid, mid: it.mid || null, ok, via: 'feed' }); if (it.qid) { d.feed.quizFeitos = [it.qid, ...(d.feed.quizFeitos || []).filter(x => x !== it.qid)].slice(0, 120) } if (ok) { d.feed.acertos = (d.feed.acertos || 0) + 1; award(d, 5, 'Acertou', 'Conhecimento') } const mat = it.mid && d.estudos.materias.find(x => x.id === it.mid); if (mat) { mat.respondidas = (mat.respondidas || 0) + 1; if (ok) mat.acertos = (mat.acertos || 0) + 1 } })
                }}>{o}</button>
              ))}
            </div>
            {esc !== null && <p className="fexp pop"><b>{esc === it.certa ? 'Isso aí!' : 'Quase!'}</b> {it.exp || 'Agora você sabe a certa.'}</p>}
          </>
        ) : it.tipo === 'missao' ? (
          <>
            <h2 className="ftitle">Que tal uma pausa de verdade?</h2>
            <p className="ftext">Você já viu um tanto. Uma missão rápida agora: <b>{it.titulo}</b> ({it.sub}, {it.dur} min).</p>
            <button className="btn acc full mt" onClick={() => { startMission(it.ref, { minutes: 2 }); setTab('foco') }}>Começar só 2 minutos</button>
          </>
        ) : (
          <>
            {it.gancho && <p className="fhook">{it.gancho}</p>}
            <h2 className="ftitle">{it.titulo}</h2>
            {it.texto && <p className="ftext">{it.texto}</p>}
            {it.pontos?.length > 0 && <ul className="fpts">{it.pontos.map((p, i) => <li key={i}><Icon n="check" s={16} w={2.4} />{p}</li>)}</ul>}
            {it.fonte && <p className="small fsrc">{it.fonte}</p>}
            {it.tipo === 'video' && !it.vid && <div className="fplay" onClick={abrir}><Icon n="play" s={40} w={1.6} /></div>}
            <div className="row" style={{ gap: 8, marginTop: 16 }}>
              {it.link && <button className="btn sm fbtn" onClick={abrir}><Icon n={it.tipo === 'video' ? 'video' : 'link'} s={17} />{it.vid ? 'YouTube' : it.tipo === 'video' ? 'Assistir' : 'Abrir'}</button>}
              {it.video && <button className="btn sm fbtn" onClick={() => { reagir(it, 1); window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(it.video), '_blank', 'noopener') }}><Icon n="video" s={17} />Ver vídeo</button>}
              {it.estudo && it.tipo === 'aula' && <button className="btn sm fbtn" onClick={() => { update(d => { d.feed.estudados++; award(d, 3, 'Aprendeu algo novo', 'Conhecimento') }); reagir(it, 1, true) }}><Icon n="bulb" s={17} />Aprendi</button>}
            </div>
          </>
        )}
      </div>
      <div className="fside">
        <button className={gostei === 1 ? 'on' : ''} onClick={() => like(1)} aria-label="Curti"><Icon n="heart" s={26} /><span>Curti</span></button>
        <button className={gostei === 0 ? 'on' : ''} onClick={() => like(0)} aria-label="Menos disso"><Icon n="x" s={26} /><span>Menos</span></button>
      </div>
    </section>
  )
}

export default function Feed({ s }) {
  const { itens, carregando } = useSyncExternalStore(ouvirFeed, feedAtual)
  const box = useRef(null), vis = useRef({}), visto = useRef(new Set())
  // no computador: setas, J/K ou PageUp/PageDown passam os vídeos
  useEffect(() => {
    const k = e => {
      if (/input|textarea/i.test(e.target.tagName) || !box.current || document.querySelector('.sheet')) return
      const d = ['ArrowDown', 'j', 'J', 'PageDown'].includes(e.key) ? 1 : ['ArrowUp', 'k', 'K', 'PageUp'].includes(e.key) ? -1 : 0
      if (!d) return
      e.preventDefault(); box.current.scrollBy({ top: d * box.current.clientHeight, behavior: 'smooth' })
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  const [ativo, setAtivo] = useState(null)
  const carregar = () => { prepararFeed(true); box.current?.scrollTo({ top: 0 }) }
  useEffect(() => { if (!itens) prepararFeed() }, [])
  // aprende com o tempo de tela em cada card (sem precisar tocar em nada)
  useEffect(() => {
    if (!itens?.length || !box.current) return
    const io = new IntersectionObserver(ents => {
      ents.forEach(e => {
        const id = e.target.dataset.id, it = itens.find(x => x.id === id); if (!it) return
        if (e.isIntersecting) { setAtivo(id); vis.current[id] = Date.now(); if (it.vid) update(d => { d.feed.vids = [it.vid, ...(d.feed.vids || []).filter(x => x !== it.vid)].slice(0, 400) }); if (!visto.current.has(id)) { visto.current.add(id); update(d => { d.feed.vistos++ }) } }
        else if (vis.current[id]) {
          const seg = (Date.now() - vis.current[id]) / 1000; delete vis.current[id]
          update(d => { d.feed.seg += Math.min(seg, 120) })
          if (it.tipo !== 'quiz' && it.tipo !== 'missao') { if (seg > 7) reagir(it, 1); else if (seg < 1.5) reagir(it, 0) }
        }
      })
    }, { root: box.current, threshold: 0.6 })
    box.current.querySelectorAll('.fcard:not([data-obs])').forEach(el => { el.dataset.obs = 1; io.observe(el) })
    return () => { io.disconnect(); box.current?.querySelectorAll('[data-obs]').forEach(el => delete el.dataset.obs) }
  }, [itens])

  const min = Math.round(s.feed.seg / 60)
  return (
    <div className="feed" ref={box}>
      <div className="feed-top">
        <b className="display">Feed</b>
        <span className="chip">{min} min · {Math.round(s.feed.dose * 100)}% estudo</span>
        <button className="iconbtn" onClick={() => openSheet('sobre')} aria-label="O que aparece no feed"><Icon n="edit" s={17} /></button>
        <button className="iconbtn" onClick={carregar} aria-label="Atualizar"><Icon n="refresh" s={18} /></button>
      </div>
      {carregando && !itens?.length && <section className="fcard t-load"><div className="finner" style={{ textAlign: 'center' }}><div className="spin" /><p className="ftext">Separando vídeos curtos do que você curte e do que você quer aprender…</p></div></section>}
      {itens?.map((it, i) => <Card key={it.id} it={it} ativo={ativo === it.id} perto={!!ativo && [itens[i - 1]?.id, itens[i + 1]?.id].includes(ativo)} />)}
      {carregando && itens?.length > 0 && <div className="feed-mais"><div className="spin" /></div>}
      {!carregando && itens && (
        <section className="fcard t-fim">
          <div className="finner" style={{ textAlign: 'center' }}>
            <span className="bigic"><Icon n="trophy" s={44} w={1.6} /></span>
            <h2 className="ftitle">Você está em dia.</h2>
            <p className="ftext">Feed com fim de propósito. Hoje: {s.feed.estudados} pergunta{s.feed.estudados === 1 ? '' : 's'} e conteúdos de estudo, {s.feed.acertos || 0} acerto{s.feed.acertos === 1 ? '' : 's'}.</p>
            <div className="grid2 mt">
              <button className="btn acc" onClick={() => setTab('hoje')}>Ver missão</button>
              <button className="btn fbtn" onClick={() => setTab('amigo')}>Conversar</button>
            </div>
            <button className="link mt" onClick={carregar}>Carregar mais um pouco</button>
          </div>
        </section>
      )}
    </div>
  )
}
