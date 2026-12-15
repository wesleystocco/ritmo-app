/* Monta o Feed: mistura o que a pessoa gosta (notícias, curiosidades) com o
   que ela precisa aprender (micro-aulas, quizzes, vídeos curtos). A rede de
   gostos ordena tudo e a "dose de estudo" cresce aos poucos, conforme a
   pessoa engaja com o conteúdo de estudo. */
import { getState, update, uid } from './store.js'
import { tasteScore } from './brain.js'
import { mundo } from './mundo.js'
import { lembranca } from './aprendizagem.js'
import { candidates } from './engine.js'
import { pedirIA } from './companion.js'
import { temasAprender, categorias, sortearPerguntas, buscaEstudo, relevante } from './learn.js'

export const MAX_CARDS = 28
const DEF_INTERESSES = ['tecnologia', 'games', 'música', 'ciência']
const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q)

const DICAS = [
  { titulo: 'Regra dos 2 minutos', texto: 'Se começar parece pesado, combine consigo só 2 minutos. O cérebro costuma travar no início, não no meio. Depois de começar, continuar é bem mais fácil.', topico: 'produtividade' },
  { titulo: 'Por que o feed prende tanto?', texto: 'Recompensa variável: você não sabe se o próximo vídeo vai ser bom, e isso solta dopamina na expectativa. É o mesmo mecanismo de caça-níquel. Saber disso já ajuda a parar.', topico: 'cérebro' },
  { titulo: 'Vontade de fumar dura pouco', texto: 'A fissura de nicotina costuma passar em 3 a 5 minutos. Água gelada, respirar fundo ou caminhar um pouco ajudam a atravessar a onda.', topico: 'saúde' },
  { titulo: 'Ruído marrom e foco', texto: 'Muita gente relata foco melhor com ruído constante de fundo, principalmente quem se distrai fácil. Ele mascara distrações e dá ao cérebro um estímulo leve e previsível.', topico: 'foco' },
  { titulo: 'Repetição espaçada', texto: 'Revisar algo 1 dia, 3 dias e 7 dias depois fixa muito mais do que estudar tudo de uma vez. Pouco e espaçado ganha de muito e concentrado.', topico: 'estudo' },
  { titulo: 'Body doubling', texto: 'Estudar ou trabalhar perto de alguém (mesmo em chamada de vídeo) ajuda a começar e manter o foco. A presença funciona como âncora.', topico: 'foco' },
  { titulo: 'Sono é ferramenta de estudo', texto: 'Durante o sono o cérebro consolida o que você aprendeu no dia. Dormir bem depois de estudar vale mais que virar a noite.', topico: 'estudo' },
  { titulo: 'Técnica Feynman', texto: 'Explique o assunto como se fosse para uma criança de 12 anos. Onde você travar, é o ponto que ainda não entendeu. Volte só nele.', topico: 'estudo' },
]

export function interesses(s) {
  const base = s.sobre.interesses.length ? s.sobre.interesses : DEF_INTERESSES
  const tp = s.taste.topicos
  return [...base].sort((a, b) => (tp[b.toLowerCase()] || 0) - (tp[a.toLowerCase()] || 0))
}
export function topicosEstudo(s) {
  return temasAprender(s).map(nome => ({ nome, materia: 'objetivo' }))
}

async function getJSON(url, ms = 9000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms)
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error(r.status); return await r.json() } finally { clearTimeout(t) }
}
async function noticias(q) {
  const j = await getJSON('/api/news?q=' + encodeURIComponent(q))
  return (j.itens || []).slice(0, 4).map(n => ({ id: 'n' + uid(), tipo: 'noticia', topico: q, titulo: n.titulo, fonte: n.fonte, link: n.link, data: n.data, curto: true }))
}
async function wiki(titulo, estudo) {
  const url = titulo ? 'https://pt.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(titulo.replace(/ /g, '_')) : 'https://pt.wikipedia.org/api/rest_v1/page/random/summary'
  const j = await getJSON(url)
  if (!j.extract || j.type === 'disambiguation') return null
  return { id: 'w' + uid(), tipo: titulo ? 'wiki' : 'curiosidade', topico: titulo || 'curiosidade', titulo: j.title, texto: j.extract.length > 300 ? j.extract.slice(0, 300).replace(/\s\S*$/, '') + '…' : j.extract, img: j.thumbnail?.source, link: j.content_urls?.mobile?.page, estudo: !!estudo }
}
// curiosidade da Wikipédia sobre um assunto que a pessoa curte
async function curiosidade(q) {
  const j = await getJSON('https://pt.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=15&srsearch=' + encodeURIComponent(q))
  const r = (j.query?.search || []).filter(x => !/lista de|desambigua/i.test(x.title))
  if (!r.length) return null
  const w = await wiki(r[(Math.random() * Math.min(r.length, 15)) | 0].title, false)
  return w && { ...w, tipo: 'curiosidade', topico: q }
}
async function aula(s, top) {
  const key = top.nome.toLowerCase()
  const c = s.feed.cache[key]
  let j = c && Date.now() - c.at < 5 * 86400e3 ? c.j : null
  if (!j) {
    j = await pedirIA({ modo: 'aula', topico: top.nome + (top.materia && !['objetivo', 'área'].includes(top.materia) ? ` (matéria: ${top.materia})` : ''), area: s.sobre.area, gostos: interesses(s).slice(0, 5) }, 15000)
    update(d => { d.feed.cache[key] = { j, at: Date.now() }; const ks = Object.keys(d.feed.cache); if (ks.length > 30) delete d.feed.cache[ks[0]] })
  }
  const out = [{ id: 'a' + uid(), tipo: 'aula', topico: top.nome, titulo: j.titulo, gancho: j.gancho, texto: j.texto, pontos: j.pontos || [], estudo: true, video: j.busca_video }]
  if (j.pergunta?.opcoes?.length) out.push({ id: 'q' + uid(), tipo: 'quiz', topico: top.nome, titulo: j.pergunta.q, opcoes: j.pergunta.opcoes, certa: j.pergunta.certa, estudo: true })
  return out
}

// vídeos curtos (tocam dentro do app pelo player do YouTube)
async function videos(q, topico, estudo, tipo = 'shorts') {
  const j = await getJSON('/api/videos?tipo=' + tipo + '&q=' + encodeURIComponent(q), 12000)
  // português primeiro; vídeos 'visuais' (sem fala/texto) entram de vez em quando; inglês fica de fora
  const it = (j.itens || []).filter(v => v.lang !== 'en')
  const pt = it.filter(v => v.lang === 'pt'), vis = it.filter(v => v.lang === 'visual').slice(0, Math.max(1, Math.floor(pt.length / 4)))
  return [...pt, ...vis].map(v => ({ id: 'v' + uid(), tipo: 'video', vid: v.id, vertical: v.vertical, titulo: v.titulo, fonte: v.canal, topico, estudo, pt: v.lang === 'pt', lang: v.lang, views: v.views || 0, seg: v.seg || 0, link: 'https://www.youtube.com/watch?v=' + v.id }))
}
const misturar = listas => { const out = []; let k = 0; while (listas.some(l => l.length)) { const l = listas[k++ % listas.length]; if (l.length) out.push(l.shift()) } return out }

export async function montarFeed(parcial) {
  const s = getState()
  const ints = interesses(s), temas = temasAprender(s)
  const vistos = new Set(s.feed.vids || [])
  const relev = t => v => v.filter(x => relevante(x.titulo, t))
  const jobsEst = temas.slice(0, 4).map(t => videos(buscaEstudo(t) + ' explicado', t, true).then(relev(t)).then(v => v.length >= 3 ? v : videos(buscaEstudo(t) + ' aula', t, true, 'curtos').then(relev(t)).then(w => [...v, ...w])))
  const jobsFun = ints.slice(0, 3).map(q => { const busca = /^games?$|jogos?/i.test(q) && s.sobre.jogo ? s.sobre.jogo : q; return videos(busca + ' brasil', busca, false) })
  const jobsTxt = [...ints.slice(0, 2).map(q => noticias(q)), ...temas.slice(0, 1).map(t => noticias(t)), ...ints.slice(0, 2).map(q => curiosidade(q)), ...temas.slice(0, 1).map(t => aula(s, { nome: t, materia: 'objetivo' }))]
  // cada busca entra assim que chega; o feed aparece com os primeiros vídeos, o resto entra depois
  const est = jobsEst.map(() => []), fun = jobsFun.map(() => []), txt = []
  const pegar = (l, i) => j => j.then(v => { if (v) l[i] = [].concat(v) }, () => {})
  const pVid = Promise.all([...jobsEst.map((j, i) => pegar(est, i)(j)), ...jobsFun.map((j, i) => pegar(fun, i)(j))])
  const pTxt = Promise.all(jobsTxt.map((j, i) => pegar(txt, i)(j)))
  const contar = () => est.flat().length + fun.flat().length
  if (parcial) {
    await Promise.race([pVid, new Promise(r => { const t0 = Date.now(), iv = setInterval(() => { if (contar() >= 8 || Date.now() - t0 > 4000) { clearInterval(iv); r() } }, 150) })])
    if (contar()) { const p = juntar(s, est, fun, txt, vistos, temas); parcial(p); await Promise.allSettled([pVid, pTxt]); return { mais: true, ...resto(s, est, fun, txt, vistos, temas, p) } }
  }
  await Promise.allSettled([pVid, pTxt])
  return juntar(s, est, fun, txt, vistos, temas)
}
/* segunda etapa: o que chegou depois vai para o fim, sem mexer no que a pessoa já está vendo */
function resto(s, est, fun, txt, vistos, temas, ja) {
  const usados = new Set(ja.map(x => x.vid || x.qid || x.titulo))
  const fora = l => l.filter(x => !usados.has(x.vid || x.qid || x.titulo))
  const tudo = juntar(s, est.map(fora), fun.map(fora), txt.map(l => fora(l || [])), vistos, temas)
  return { itens: fora(tudo).slice(0, MAX_CARDS) }
}
function juntar(s, est, fun, txt, vistos, temas) {
  const novo = v => v && !vistos.has(v.vid)
  const vEst = misturar(est.map(l => l.filter(novo).slice(0, 5)))
  const vFun = misturar(fun.map(l => l.filter(novo).slice(0, 4)))
  const outros = txt.filter(Boolean).flat()
  // perguntas do material que a pessoa enviou vêm primeiro (prova mais perto = mais perguntas)
  const feitas = new Set(s.feed.quizFeitos || [])
  const doMaterial = s.estudos.materias.flatMap(m => {
    const dias = m.prova ? Math.max(0, (new Date(m.prova) - Date.now()) / 86400e3) : 30
    const n = dias <= 3 ? 4 : dias <= 7 ? 3 : 2
    // repetição espaçada pessoal: o que está esfriando na memória volta primeiro; depois as novas
    return (m.perguntas || []).map(p => ({ p, r: lembranca(s, p.id) })).filter(x => x.r == null ? !feitas.has(x.p.id) : x.r < 0.8)
      .map(x => ({ ...x, k: (x.r ?? 0.6) + Math.random() * 0.1 })).sort((a, b) => a.k - b.k).slice(0, n).map(x => x.p)
      .map(p => ({ id: 'q' + uid(), tipo: 'quiz', qid: p.id, mid: m.id, material: true, topico: m.nome, titulo: p.q, opcoes: p.opcoes, certa: p.certa, exp: p.exp, estudo: true, pt: true }))
  })
  const quiz = [...misturar([doMaterial]), ...sortearPerguntas(categorias(temas), s.feed.quizFeitos || [], 8).map(p => ({ id: 'q' + uid(), tipo: 'quiz', qid: p.id, topico: { ingles: 'Inglês', js: 'JavaScript', react: 'React', sql: 'SQL', css: 'CSS', git: 'Git', design: 'Design', python: 'Python', produtividade: 'Produtividade' }[p.cat] || p.cat, titulo: p.q, opcoes: p.o, certa: p.c, exp: p.e, estudo: true }))]
  // sem internet: dicas fixas para o feed nunca ficar vazio
  if (!vEst.length && !vFun.length) DICAS.forEach(d => outros.push({ id: 'd' + uid(), tipo: 'aula', ...d, estudo: true, pontos: [], curto: true }))
  return ordenar(getState(), { vEst, vFun, outros, quiz: quiz.slice(0, 10) })
}

/* "For you" controlado: blocos de vídeos curtos, com mais ou menos estudo
   conforme a dose (que sobe quando a pessoa engaja com conteúdo de estudo),
   uma pergunta rápida depois de cada bloco e, às vezes, uma notícia/curiosidade. */
export function ordenar(s, { vEst, vFun, outros, quiz }) {
  const mu = mundo()
  const ctx = { vistosHoje: s.feed.vistos, dose: s.feed.dose, hora: new Date().getHours() * 60, humor: s.humorHoje, chuva: !!mu?.chuva, folga: [0, 6].includes(new Date().getDay()) || !!mu?.feriado }
  // explora mais no começo; quando a rede já conhece a pessoa, foca no que funciona
  const explora = 0.3 / Math.sqrt(1 + (s.taste.n || 0) / 15)
  const rank = l => l.map(x => [tasteScore(s.taste, x, ctx) + Math.random() * explora, x]).sort((a, b) => b[0] - a[0]).map(x => x[1])
  const fun = rank(vFun), extra = rank(outros)
  const est = vEst // mantém a mistura entre temas
  const out = []
  let bloco = 0
  while (out.length < MAX_CARDS - 1 && (est.length || fun.length || extra.length || quiz.length)) {
    const dose = Math.min(0.85, s.feed.dose + bloco * 0.05)
    const nEst = dose < 0.3 ? 1 : dose < 0.5 ? 2 : 3
    const nFun = bloco === 0 ? 1 : Math.max(0, 3 - nEst)
    if (bloco === 0 && fun.length) out.push(fun.shift())
    for (let i = 0; i < nEst && est.length; i++) out.push(est.shift())
    for (let i = bloco === 0 ? 1 : 0; i < nFun && fun.length; i++) out.push(fun.shift())
    if (quiz.length) out.push(quiz.shift())
    if (bloco % 2 === 1 && extra.length) out.push(extra.shift())
    if (bloco === 2) { const m = candidates(s).filter(z => z.rank < 5)[0]; if (m) out.push({ id: 'm' + uid(), tipo: 'missao', titulo: m.passo, sub: m.titulo, ref: m.id, dur: m.dur }) }
    if (!est.length && !fun.length) while (extra.length && out.length < MAX_CARDS - 1) { out.push(extra.shift()); if (quiz.length) out.push(quiz.shift()) }
    bloco++
  }
  return out.slice(0, MAX_CARDS)
}

/* ---------- feed pronto antes de a pessoa abrir ----------
   Monta em segundo plano logo que o app abre, mostra os primeiros vídeos
   assim que chegam e guarda o último feed para abrir na hora da próxima vez. */
const CK = 'ritmo-feed'
let atual = { itens: null, carregando: false }, montando = null
const ouvintes = new Set()
const avisar = () => ouvintes.forEach(f => f())
export const feedAtual = () => atual
export const ouvirFeed = f => { ouvintes.add(f); return () => ouvintes.delete(f) }
const chave = x => x.vid || x.qid || x.tipo + ':' + x.titulo
function lerCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CK) || 'null')
    if (!c || Date.now() - c.at > 12 * 3600e3) return null
    const s = getState(), vistos = new Set(s.feed.vids || []), feitas = new Set(s.feed.quizFeitos || [])
    const l = c.itens.filter(x => !(x.vid && vistos.has(x.vid)) && !(x.qid && feitas.has(x.qid)) && x.tipo !== 'missao')
    return l.length >= 4 ? l : null
  } catch (e) { return null }
}
export function prepararFeed(forcar = false) {
  if (montando && !forcar) return
  const base = forcar ? null : atual.itens || lerCache()
  atual = { itens: base, carregando: !base }; avisar()
  const meu = {}; montando = meu
  const add = l => {
    if (montando !== meu || !l) return
    const ja = new Set((atual.itens || []).map(chave))
    atual = { itens: [...(atual.itens || []), ...l.filter(x => !ja.has(chave(x)))].slice(0, 90), carregando: false }; avisar()
  }
  montarFeed(add)
    .then(r => add(Array.isArray(r) ? r : r?.itens))
    .catch(() => {})
    .finally(() => {
      if (montando !== meu) return
      montando = null
      if (!atual.itens) atual = { itens: [], carregando: false }
      atual = { ...atual, carregando: false }; avisar()
      try { localStorage.setItem(CK, JSON.stringify({ at: Date.now(), itens: atual.itens.slice(-50) })) } catch (e) { /* sem espaço: tudo bem */ }
    })
}
