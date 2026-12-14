import { useState } from 'react'
import { update, uid, award, toast, setTab } from '../store.js'
import Icon from '../icons.jsx'

/* Lista "Quero fazer": tudo que dá vontade de fazer um dia, sem prazo e sem cobrança.
   O que for de "Aprender" vira tema do Feed. */
export const CATS_LISTA = [
  { id: 'aprender', nome: 'Aprender', ic: 'bulb', cor: 't-violet' },
  { id: 'lugar', nome: 'Lugares', ic: 'map', cor: 't-blue' },
  { id: 'assistir', nome: 'Assistir', ic: 'film', cor: 't-pink' },
  { id: 'jogar', nome: 'Jogar', ic: 'game', cor: 't-red' },
  { id: 'comprar', nome: 'Comprar', ic: 'bag', cor: 't-amber' },
  { id: 'esporte', nome: 'Esporte', ic: 'run', cor: 't-teal' },
  { id: 'amigos', nome: 'Com amigos', ic: 'people', cor: 't-green' },
  { id: 'outro', nome: 'Outros', ic: 'sparkles', cor: 't-slate' },
]
const catOf = id => CATS_LISTA.find(c => c.id === id) || CATS_LISTA[CATS_LISTA.length - 1]
const IDEIAS = {
  aprender: ['Aprender a usar o Figma', 'Fazer um projeto em React', 'Treinar inglês 10 min por dia', 'Aprender SQL de verdade'],
  lugar: ['Ir num parque que nunca fui', 'Viajar para a praia', 'Conhecer um café novo'],
  assistir: ['Ver um documentário', 'Maratonar uma série nova'],
  jogar: ['Zerar um jogo da lista', 'Jogar com os amigos no fim de semana'],
  comprar: ['Um fone bom', 'Uma cadeira confortável'],
  esporte: ['Correr 5 km', 'Fazer uma trilha', 'Ir na academia 3x na semana'],
  amigos: ['Chamar alguém para almoçar', 'Fazer uma noite de jogos'],
  outro: ['Aprender a cozinhar um prato novo', 'Organizar o quarto'],
}

export default function Lista({ s }) {
  const [txt, setTxt] = useState(''), [cat, setCat] = useState('aprender'), [filtro, setFiltro] = useState('todos'), [sorteio, setSorteio] = useState(null)
  const itens = s.desejos || []
  const abertos = itens.filter(x => !x.feito), feitos = itens.filter(x => x.feito)
  const vis = filtro === 'todos' ? abertos : filtro === 'feitos' ? feitos : abertos.filter(x => x.cat === filtro)
  const add = (t = txt, c = cat) => {
    t = t.trim(); if (!t) return
    update(d => { d.desejos.unshift({ id: uid(), texto: t, cat: c, feito: false, criado: Date.now() }) })
    setTxt(''); toast(c === 'aprender' ? 'Anotado. Vai aparecer no seu Feed.' : 'Anotado na lista.')
  }
  const tog = x => update(d => {
    const it = d.desejos.find(y => y.id === x.id); it.feito = !it.feito; it.quando = it.feito ? Date.now() : null
    if (it.feito) award(d, 15, 'Fez algo da lista!', catOf(it.cat).id === 'aprender' ? 'Conhecimento' : 'Descanso')
  })
  const sortear = () => { if (!abertos.length) return toast('Adicione algo primeiro.'); setSorteio(abertos[(Math.random() * abertos.length) | 0]) }
  const virarTarefa = x => {
    update(d => d.tasks.push({ id: uid(), titulo: x.texto, passo: 'Separar 10 minutos para isso', versaoMinima: 'Só pesquisar como começar', categoria: x.cat === 'aprender' ? 'Conhecimento' : 'Descanso', prioridade: 1, prazo: d.day, horario: '', duracao: 15, combo: '', status: 'aberta', vezesAdiada: 0, retomou: '', etapas: [] }))
    setSorteio(null); toast('Virou missão de hoje.'); setTab('hoje')
  }
  return (
    <>
      <div className="hero hero-lista">
        <span className="eyebrow">Lista</span>
        <h1 style={{ marginTop: 6 }}>Coisas que eu quero fazer</h1>
        <p className="small" style={{ opacity: .92, margin: '8px 0 0' }}>Sem prazo e sem cobrança. Anote aqui quando der vontade; quando sobrar tempo, sorteie uma.</p>
        <div className="row mt-s" style={{ position: 'relative', zIndex: 1 }}>
          <span className="chip" style={{ background: 'rgba(255,255,255,.2)', color: '#fff', border: 0 }}><Icon n="list" s={14} />{abertos.length} na lista</span>
          <span className="chip" style={{ background: 'rgba(255,255,255,.2)', color: '#fff', border: 0 }}><Icon n="check" s={14} />{feitos.length} feitas</span>
        </div>
      </div>

      <div className="card mt">
        <div className="row">
          <input className="in" value={txt} onChange={e => setTxt(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder="Quero…" maxLength={120} />
          <button className="send" onClick={() => add()} disabled={!txt.trim()} aria-label="Adicionar"><Icon n="plus" s={22} w={2.2} /></button>
        </div>
        <div className="cats mt-s">{CATS_LISTA.map(c => <button key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => setCat(c.id)}><Icon n={c.ic} s={14} />{c.nome}</button>)}</div>
        {!txt && <div className="small muted mt-s">Ideias: {IDEIAS[cat].slice(0, 3).map((i, k) => <button key={k} className="link" style={{ fontSize: 13, padding: '2px 6px' }} onClick={() => add(i, cat)}>+ {i}</button>)}</div>}
      </div>

      <button className="btn acc full mt-s" onClick={sortear}><Icon n="sparkles" s={18} />Sortear uma para agora</button>
      {sorteio && (
        <div className="card mt-s pop" style={{ borderColor: 'var(--acc)' }}>
          <div className="small muted">Que tal?</div>
          <h2 style={{ marginTop: 4 }}>{sorteio.texto}</h2>
          <div className="grid2 mt-s">
            <button className="btn acc sm" onClick={() => virarTarefa(sorteio)}>Virar missão de hoje</button>
            <button className="btn soft sm" onClick={sortear}>Outra</button>
          </div>
        </div>
      )}

      <div className="cats mt">
        {[{ id: 'todos', nome: 'Tudo', ic: 'list' }, ...CATS_LISTA.filter(c => abertos.some(x => x.cat === c.id)), { id: 'feitos', nome: 'Feitas', ic: 'check' }].map(c => (
          <button key={c.id} className={filtro === c.id ? 'on' : ''} onClick={() => setFiltro(c.id)}><Icon n={c.ic} s={14} />{c.nome}</button>
        ))}
      </div>
      {vis.length ? vis.map(x => {
        const c = catOf(x.cat)
        return (
          <div key={x.id} className={'wish ' + (x.feito ? 'done' : '')}>
            <button className={'ck' + (x.feito ? ' on' : '')} onClick={() => tog(x)} aria-label={x.feito ? 'Desmarcar' : 'Marcar como feito'} />
            <span className={'tile-ic ' + c.cor}><Icon n={c.ic} s={18} /></span>
            <span style={{ flex: 1 }}><b>{x.texto}</b><span className="small muted">{c.nome}{x.feito && x.quando ? ' · feito em ' + new Date(x.quando).toLocaleDateString('pt-BR') : ''}</span></span>
            <button className="del" onClick={() => update(d => { d.desejos = d.desejos.filter(y => y.id !== x.id) })} aria-label="Apagar"><Icon n="trash" s={18} /></button>
          </div>
        )
      }) : <p className="muted small mt-s">{filtro === 'feitos' ? 'Nada marcado ainda. Quando fizer algo da lista, marque aqui e ganhe XP.' : 'Lista vazia. Escreva qualquer coisa que te dê vontade, por menor que seja.'}</p>}
    </>
  )
}
