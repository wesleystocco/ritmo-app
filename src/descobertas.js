/* Descobertas: padrões tirados dos seus próprios dados. Só aparece o que tem
   amostra suficiente; nada de chute. Também prevê quando costuma bater a
   vontade de fumar, para avisar antes. */
import { dayKey } from './store.js'
import { descobertasAprendizagem, resumoAprendizagemIA } from './aprendizagem.js'
import { descobertasContadores, direcao, totalDia, fmt } from './contadores.js'

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const dk = t => dayKey(new Date(t))
const media = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0
const f1 = x => (Math.round(x * 10) / 10).toLocaleString('pt-BR')
function pearson(xs, ys) {
  const mx = media(xs), my = media(ys)
  let n = 0, a = 0, b = 0
  xs.forEach((x, i) => { n += (x - mx) * (ys[i] - my); a += (x - mx) ** 2; b += (ys[i] - my) ** 2 })
  return a && b ? n / Math.sqrt(a * b) : 0
}

/* tabela por dia dos últimos 60 dias: XP, cigarros, humor, uso do feed, clima */
export function porDia(s, nDias = 60) {
  const ini = Date.now() - nDias * 864e5, dias = {}
  const dia = k => (dias[k] ||= { k, xp: 0, cig: 0, humor: null, feed: 0, inicios: 0 })
  s.eventos.forEach(e => {
    if (e.t < ini) return
    const d = dia(dk(e.t))
    if (e.tipo === 'xp') d.xp += e.xp || 0
    else if (e.tipo === 'humor') d.humor = e.n
    else if (e.tipo === 'feed') d.feed++
    else if (e.tipo === 'inicio') d.inicios++
  })
  s.cig.logs.forEach(t => { if (t >= ini) dia(dk(t)).cig++ })
  Object.entries(s.climaDias || {}).forEach(([k, c]) => { if (dias[k]) dias[k].chuva = c.chuva })
  return Object.values(dias).filter(d => d.k !== s.day) // hoje ainda não acabou
}

export function descobertas(s) {
  const out = [], dias = porDia(s)
  const fuma = s.perfil.desafios.includes('nicotina') || s.cig.logs.length > 0

  // 1. período em que você mais começa as coisas
  const ini = s.eventos.filter(e => e.tipo === 'inicio' && e.t > Date.now() - 30 * 864e5 && e.h != null)
  if (ini.length >= 10) {
    const per = { manhã: 0, tarde: 0, noite: 0 }
    ini.forEach(e => { per[e.h < 12 ? 'manhã' : e.h < 18 ? 'tarde' : 'noite']++ })
    const [melhor, n] = Object.entries(per).sort((a, b) => b[1] - a[1])[0]
    if (n / ini.length >= 0.45) out.push({ ic: 'sun', forca: n / ini.length, texto: `Você começa mais coisas de ${melhor}: ${Math.round(n / ini.length * 100)}% dos seus inícios no último mês. Deixe o mais difícil para esse horário.` })
  }
  // 2. humor × cigarros
  if (fuma) {
    const ruins = dias.filter(d => d.humor != null && d.humor <= 2), bons = dias.filter(d => d.humor != null && d.humor >= 4)
    if (ruins.length >= 3 && bons.length >= 3) {
      const r = media(ruins.map(d => d.cig)), b = media(bons.map(d => d.cig))
      if (Math.abs(r - b) >= 1.5) out.push({ ic: 'cig', forca: Math.min(1, Math.abs(r - b) / 5), texto: r > b ? `Nos dias de humor ruim você fuma em média ${f1(r)} cigarros; nos dias bons, ${f1(b)}. Quando o humor cair, vale ter um plano para a vontade.` : `Curioso: nos dias de humor bom você fuma mais (${f1(b)} contra ${f1(r)}). Pode ser o cigarro social ou de comemoração.` })
    }
    // 3. uso do Feed × cigarros
    const comAmbos = dias.filter(d => d.feed > 0 || d.cig > 0)
    if (comAmbos.length >= 7) {
      const r = pearson(comAmbos.map(d => d.feed), comAmbos.map(d => d.cig))
      if (r >= 0.4) out.push({ ic: 'feed', forca: r, texto: `Nos dias em que você passa mais tempo no Feed, você também fuma mais. Trocar uma rolagem por uma missão curta pode ajudar nos dois.` })
    }
    // 4. horário de pico da vontade
    const pico = previsaoVontade(s)
    if (pico.pico != null && pico.total >= 10) out.push({ ic: 'clock', forca: 0.6, texto: `Sua vontade de fumar costuma bater por volta das ${pico.pico}h${pico.depoisDe ? `, geralmente ${pico.depoisDe} min depois do último cigarro` : ''}. Vou te avisar um pouco antes.` })
  }
  // 5. chuva × produtividade (clima vindo da internet)
  const chuva = dias.filter(d => d.chuva === true), seco = dias.filter(d => d.chuva === false)
  if (chuva.length >= 3 && seco.length >= 3) {
    const c = media(chuva.map(d => d.xp)), sc = media(seco.map(d => d.xp))
    if (sc && Math.abs(c - sc) / sc >= 0.25) out.push({ ic: 'rain', forca: Math.min(1, Math.abs(c - sc) / sc), texto: c < sc ? `Em dias de chuva você rende ${Math.round((1 - c / sc) * 100)}% menos XP. Nesses dias, comece pelas versões mínimas.` : `Em dias de chuva você rende ${Math.round((c / sc - 1) * 100)}% mais. Aproveite para os estudos pesados.` })
  }
  // 6. melhor dia da semana
  const ativos = dias.filter(d => d.xp > 0)
  if (ativos.length >= 14) {
    const porDow = Array.from({ length: 7 }, () => [])
    ativos.forEach(d => porDow[new Date(d.k + 'T12:00').getDay()].push(d.xp))
    const meds = porDow.map((l, i) => ({ i, m: media(l), n: l.length })).filter(x => x.n >= 3)
    if (meds.length >= 4) {
      const best = meds.sort((a, b) => b.m - a.m)[0], geral = media(ativos.map(d => d.xp))
      if (best.m >= geral * 1.3) out.push({ ic: 'calendar', forca: 0.5, texto: `${DIAS[best.i][0].toUpperCase() + DIAS[best.i].slice(1)} é o seu dia mais produtivo (${Math.round(best.m)} XP em média, contra ${Math.round(geral)} no geral).` })
    }
  }
  // 7. o que te prende no Feed
  const tp = Object.entries(s.taste?.topicos || {}).sort((a, b) => b[1] - a[1])
  if ((s.taste?.n || 0) >= 25 && tp.length >= 3 && tp[0][1] > 1) {
    const canal = Object.entries(s.taste.canais || {}).sort((a, b) => b[1] - a[1])[0]
    out.push({ ic: 'heart', forca: 0.4, texto: `No Feed, o que mais te prende é ${tp[0][0]}${tp[1][1] > 0.5 ? ` e ${tp[1][0]}` : ''}${canal && canal[1] > 1.5 ? `, e você costuma curtir o canal ${canal[0]}` : ''}.` })
  }
  out.push(...descobertasAprendizagem(s), ...descobertasContadores(s))
  return out.sort((a, b) => b.forca - a.forca)
}

/* previsão da vontade de fumar: taxa por hora (dias parecidos pesam mais e
   o recente pesa mais) + intervalo típico entre cigarros */
export function previsaoVontade(s, agora = new Date()) {
  const logs = s.cig.logs.filter(t => t > Date.now() - 21 * 864e5)
  const fds = d => [0, 6].includes(d.getDay())
  const taxa = new Array(24).fill(0)
  let pesoDias = 0
  const vistos = new Set()
  logs.forEach(t => {
    const d = new Date(t), idade = (Date.now() - t) / 864e5
    const w = Math.exp(-idade / 10) * (fds(d) === fds(agora) ? 1 : 0.4)
    taxa[d.getHours()] += w
    const k = dk(t); if (!vistos.has(k)) { vistos.add(k); pesoDias += Math.exp(-idade / 10) * (fds(d) === fds(agora) ? 1 : 0.4) }
  })
  if (logs.length < 5 || !pesoDias) return { total: logs.length, porHora: taxa, pico: null }
  const porHora = taxa.map(x => x / pesoDias) // cigarros esperados naquela hora, num dia parecido
  const pico = porHora.indexOf(Math.max(...porHora))
  const ints = []
  for (let i = 1; i < logs.length; i++) { const m = (logs[i] - logs[i - 1]) / 60000; if (m > 5 && m < 360) ints.push(m) }
  ints.sort((a, b) => a - b)
  const depoisDe = ints.length >= 5 ? Math.round(ints[Math.floor(ints.length / 2)] / 5) * 5 : null
  return { total: logs.length, porHora, pico, depoisDe }
}
/* vontade provável nos próximos ~30 min? */
export function vontadeChegando(s) {
  const p = previsaoVontade(s)
  if (p.total < 10 || p.pico == null) return null
  const agora = new Date(), h = agora.getHours(), prox = agora.getMinutes() >= 40 ? (h + 1) % 24 : h
  const lambda = p.porHora[prox], mediaHora = p.porHora.reduce((a, b) => a + b, 0) / 24
  const ult = s.cig.logs[s.cig.logs.length - 1], desde = ult ? (Date.now() - ult) / 60000 : 999
  // hora forte e já passou boa parte do intervalo de costume desde o último
  if (lambda >= 0.5 && lambda >= mediaHora * 1.6 && (!p.depoisDe || desde >= p.depoisDe * 0.7)) return { h: prox, lambda }
  return null
}
export const resumoParaIA = s => descobertas(s).slice(0, 5).map(d => d.texto).join(' ')
export const aprendizagemParaIA = resumoAprendizagemIA
export const contadoresParaIA = s => (s.contadores || []).map(c => { const d = direcao(s, c); return `${c.nome}: ${fmt(c, totalDia(c, s.day))} hoje${c.meta ? ' (' + (d.dir === 'mais' ? 'meta ' : 'limite ') + fmt(c, c.meta) + ')' : ''}, ${d.dir === 'mais' ? 'mais é melhor' : 'menos é melhor'}` }).join('; ')
