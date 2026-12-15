/* Escolha de ícone: busca em português na seleção do app e, se quiser,
   nos 2.500+ ícones da biblioteca Lucide (carregados só quando pedidos). */
import { useEffect, useState } from 'react'
import { update, closeSheet } from '../store.js'
import { CATALOGO, buscarIcones, carregarTodos, registrarIcone } from '../icones.js'
import Icon from '../icons.jsx'

export default function IconePicker({ onPick }) {
  const [q, setQ] = useState(''), [todos, setTodos] = useState(null), [carr, setCarr] = useState(false)
  const l = buscarIcones(q, todos)
  const cats = q ? [['Resultados', l]] : Object.entries(l.reduce((a, x) => { (a[x.cat] = a[x.cat] || []).push(x); return a }, {}))
  const escolher = x => {
    if (!CATALOGO.some(y => y.id === x.id)) { registrarIcone(x.id, x.ic); update(d => { d.iconesExtras = { ...(d.iconesExtras || {}), [x.id]: x.ic } }) }
    onPick?.(x.id); closeSheet()
  }
  useEffect(() => { if (q.length > 2 && !todos && !carr) { setCarr(true); carregarTodos().then(setTodos) } }, [q])
  return (
    <>
      <h2>Escolha um ícone</h2>
      <input className="in mt-s" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar: água, livro, academia, cigarro…" autoFocus />
      <div className="ic-lista">
        {cats.map(([cat, xs]) => <div key={cat}>
          <label className="f">{cat}</label>
          <div className="ic-grade">{xs.map(x => <button key={x.id} onClick={() => escolher(x)} title={x.n} aria-label={x.tags ? x.tags.split(' ')[0] : x.n}><Icon n={x.id} s={22} /></button>)}</div>
        </div>)}
        {q && !l.length && <p className="small muted">{todos ? 'Nada com esse nome. Tente em inglês também (ex.: book, water).' : 'Procurando na biblioteca completa…'}</p>}
      </div>
      {!todos && <button className="link mt-s" disabled={carr} onClick={() => { setCarr(true); carregarTodos().then(setTodos) }}>{carr ? 'Carregando…' : 'Buscar também nos 2.500 ícones (nomes em inglês)'}</button>}
      <p className="small muted mt-s">Ícones da biblioteca Lucide, de código aberto.</p>
    </>
  )
}
