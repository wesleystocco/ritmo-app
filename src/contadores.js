/* Contadores personalizáveis (água, sono, café, exercício, o que você quiser).
   Quantidade nem sempre é bom: 2 L de água é ótimo, 20 cigarros não. O app
   descobre a direção de cada contador juntando duas pistas:
   1. o que o nome sugere (água, treino, leitura → mais é melhor; álcool,
      doce, aposta → menos é melhor), que vale como palpite inicial;
   2. os SEUS dados: nos dias com mais desse contador, seu humor e seu XP
      ficam melhores ou piores? Com dias suficientes, os dados mandam.
   Também procura uma "faixa ideal" (ex.: sono: nem pouco nem demais).
   Você sempre pode corrigir a direção na mão. */
import { dayKey, uid } from './store.js'

export const MODELOS = {
  agua: { nome: 'Água', ic: 'lu:Droplet', unidade: 'ml', passo: 250, meta: 2000, prior: 0.9 },
  sono: { nome: 'Sono', ic: 'lu:Bed', unidade: 'h', passo: 0.5, meta: 8, prior: 0.5 },
  exercicio: { nome: 'Exercício', ic: 'lu:Dumbbell', unidade: 'min', passo: 10, meta: 30, prior: 0.9 },
  passos: { nome: 'Passos', ic: 'lu:Footprints', unidade: 'passos', passo: 1000, meta: 8000, prior: 0.8 },
  estudo: { nome: 'Estudo', ic: 'lu:GraduationCap', unidade: 'min', passo: 25, meta: 60, prior: 0.8 },
  leitura: { nome: 'Leitura', ic: 'lu:BookOpen', unidade: 'páginas', passo: 5, meta: 20, prior: 0.8 },
  meditacao: { nome: 'Meditação', ic: 'lu:Leaf', unidade: 'min', passo: 5, meta: 10, prior: 0.8 },
  frutas: { nome: 'Frutas e verduras', ic: 'lu:Apple', unidade: 'porções', passo: 1, meta: 5, prior: 0.8 },
  cafe: { nome: 'Café', ic: 'lu:Coffee', unidade: 'xícaras', passo: 1, meta: 3, prior: -0.2 },
  energetico: { nome: 'Energético', ic: 'lu:Zap', unidade: 'latas', passo: 1, meta: 1, prior: -0.6 },
  doces: { nome: 'Doces', ic: 'lu:Candy', unidade: 'porções', passo: 1, meta: 1, prior: -0.7 },
  refri: { nome: 'Refrigerante', ic: 'lu:CupSoda', unidade: 'copos', passo: 1, meta: 1, prior: -0.7 },
  alcool: { nome: 'Álcool', ic: 'lu:Beer', unidade: 'doses', passo: 1, meta: 0, prior: -0.9 },
  tela: { nome: 'Redes sociais', ic: 'lu:Smartphone', unidade: 'min', passo: 15, meta: 60, prior: -0.6 },
  gastos: { nome: 'Gastos por impulso', ic: 'lu:Wallet', unidade: 'reais', passo: 10, meta: 0, prior: -0.6 },
}
const sem = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const BONS = /agua|exercic|academia|treino|corrid|caminh|passos|leitur|livro|pagina|medit|along|fruta|verdura|salada|sono|dormi|estud|gratid|yoga|bike|pedal|natac|vitamina|terapia|oracao|diario|musculac|proteina|sol\b|banho de sol|respira/
const RUINS = /cigar|vape|pod\b|nicotin|tabac|alcool|cerveja|bebida|dose|vinho|drink|refri|doce|acucar|chocolate|fast ?food|lanche|fritura|aposta|\bbet|tigrinho|redes|tiktok|instagram|scroll|reels|energetic|maconha|baseado|briga|procrastin|delivery|ifood|compra|gasto|cafe(?!\s*da\s*manha)|cafeina|soneca/
export function palpiteNome(nome) {
  const n = sem(nome)
  for (const [k, m] of Object.entries(MODELOS)) if (sem(m.nome) === n) return m.prior
  const b = BONS.test(n), r = RUINS.test(n)
  return b && !r ? 0.7 : r && !b ? -0.7 : 0
}

export function novoContador(modelo, extra = {}) {
  const m = MODELOS[modelo] || {}
  return { id: uid(), modelo: modelo || 'custom', nome: m.nome || 'Contador', ic: m.ic || 'plus', unidade: m.unidade || 'vezes', passo: m.passo || 1, meta: m.meta ?? 0, dir: 'auto', fixo: true, criado: Date.now(), logs: [], ...extra }
}
const singular = u => /ões$/.test(u) ? u.replace(/ões$/, 'ão') : u === 'vezes' ? 'vez' : /[^s]s$/.test(u) && u.length > 3 ? u.slice(0, -1) : u
export const fmt = (c, v) => c.unidade === 'ml' && v >= 1000 ? (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' L' : (Math.round(v * 10) / 10).toLocaleString('pt-BR') + ' ' + (Math.abs(v) === 1 ? singular(c.unidade) : c.unidade)
export const totalDia = (c, key) => c.logs.reduce((a, [t, q]) => dayKey(new Date(t)) === key ? a + q : a, 0)
export function serie(c, n = 7) {
  return Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1 - i)); const k = dayKey(d); return { k, v: totalDia(c, k) } })
}

/* ---------- a direção: o nome dá o palpite, os seus dados decidem ---------- */
const media = a => a.reduce((x, y) => x + y, 0) / (a.length || 1)
const dp = a => { const m = media(a); return Math.sqrt(media(a.map(x => (x - m) ** 2))) }
const z = a => { const m = media(a), d = dp(a) || 1; return a.map(x => (x - m) / d) }
const sig = x => 1 / (1 + Math.exp(-x))
function diasComDados(s, c) {
  // dias desde a criação em que você usou o app (dia sem registro conta como 0)
  const ativos = new Map()
  const ini = new Date(c.criado); ini.setHours(0, 0, 0, 0)
  s.eventos.forEach(e => { if (e.t < ini.getTime()) return; const k = dayKey(new Date(e.t)); if (k === s.day) return; const d = ativos.get(k) || { xp: 0, humor: null }; if (e.tipo === 'xp') d.xp += e.xp || 0; if (e.tipo === 'humor') d.humor = e.n; ativos.set(k, d) })
  return [...ativos.entries()].map(([k, d]) => ({ k, v: totalDia(c, k), ...d }))
}
export function direcao(s, c) {
  if (c.dir === 'mais' || c.dir === 'menos') return { dir: c.dir, certeza: 1, fonte: 'voce', texto: 'Você escolheu.' }
  const prior = c.modelo === 'cig' ? -1 : palpiteNome(c.nome)
  const dias = diasComDados(s, c)
  let dadosLogit = 0, n = 0, r = 0, efeito = null
  if (dias.length >= 7 && dp(dias.map(d => d.v)) > 0) {
    // resultado do dia = média do humor e do XP padronizados
    const comH = dias.filter(d => d.humor != null)
    const zx = z(dias.map(d => d.xp)), zh = comH.length >= 5 ? z(comH.map(d => d.humor)) : null
    const res = dias.map((d, i) => { const j = comH.indexOf(d); return zh && j >= 0 ? (zx[i] + zh[j]) / 2 : zx[i] })
    const zv = z(dias.map(d => d.v))
    n = dias.length; r = media(zv.map((v, i) => v * res[i]))
    dadosLogit = Math.atanh(Math.max(-0.95, Math.min(0.95, r))) * Math.sqrt(Math.max(1, n - 3)) * 0.9
    efeito = r
  }
  const priorLogit = prior * 1.6
  const pBom = sig(priorLogit + dadosLogit)
  const dir = pBom >= 0.5 ? 'mais' : 'menos'
  const fonte = Math.abs(dadosLogit) > Math.abs(priorLogit) ? 'dados' : prior !== 0 ? 'nome' : 'incerto'
  const texto = fonte === 'dados' ? `Pelos seus ${n} dias de dados: com mais ${c.nome.toLowerCase()}, seu humor e seu XP ficam ${r > 0 ? 'melhores' : 'piores'}.`
    : fonte === 'nome' ? (n ? `Palpite pelo tipo de contador. Seus ${n} dias ainda não mostram diferença clara.` : 'Palpite pelo tipo de contador. Com uns 7 dias de registros eu confiro nos seus dados.')
    : 'Ainda não sei. Registre por uns dias que eu descubro, ou escolha abaixo.'
  return { dir, certeza: Math.max(pBom, 1 - pBom), fonte, texto, n, efeito, faixa: faixaIdeal(dias) }
}
/* nem pouco nem demais: o meio é melhor que as pontas? */
function faixaIdeal(dias) {
  const l = dias.filter(d => d.v > 0)
  if (l.length < 14) return null
  const ord = [...l].sort((a, b) => a.v - b.v), t = Math.floor(ord.length / 3)
  const g = [ord.slice(0, t), ord.slice(t, ord.length - t), ord.slice(ord.length - t)]
  const zx = new Map(); z(l.map(d => d.xp)).forEach((v, i) => zx.set(l[i], v))
  const m = g.map(x => media(x.map(d => zx.get(d))))
  if (g[1][0].v === g[1][g[1].length - 1].v) return null
  return m[1] > m[0] + 0.3 && m[1] > m[2] + 0.3 ? { de: g[1][0].v, ate: g[1][g[1].length - 1].v } : null
}

/* quanto o contador está "bom" hoje, de 0 a 1 (para a rede de ação e para as telas) */
export function situacao(s, c) {
  const d = direcao(s, c), hoje = totalDia(c, s.day)
  const sem7 = serie(c, 8).slice(0, 7).map(x => x.v), med = media(sem7)
  if (d.dir === 'mais') return { d, hoje, prog: c.meta ? Math.min(1, hoje / c.meta) : Math.min(1, hoje / Math.max(1, med)), med }
  const lim = c.meta || med || 1
  return { d, hoje, excesso: Math.min(1.5, hoje / lim) / 1.5, med }
}
/* sinais para a rede neural de ação: metas boas cumpridas e excessos de hoje */
export function sinaisContadores(s) {
  const l = (s.contadores || []).map(c => situacao(s, c))
  const bons = l.filter(x => x.d.dir === 'mais'), ruins = l.filter(x => x.d.dir === 'menos')
  return { bons: bons.length ? media(bons.map(x => x.prog)) : null, ruins: ruins.length ? media(ruins.map(x => x.excesso)) : null }
}
export function descobertasContadores(s) {
  const out = []
  ;(s.contadores || []).forEach(c => {
    const d = direcao(s, c)
    if (d.fonte === 'dados' && d.n >= 10 && Math.abs(d.efeito) >= 0.25) {
      const contra = (c.dir === 'auto') && palpiteNome(c.nome) * d.efeito < 0 && palpiteNome(c.nome) !== 0
      out.push({ ic: c.ic, forca: Math.min(1, Math.abs(d.efeito) + 0.2), texto: `Nos dias com mais ${c.nome.toLowerCase()}, seu humor e seu XP ficam ${d.efeito > 0 ? 'melhores' : 'piores'}${contra ? ' (o contrário do que eu imaginava pelo nome)' : ''}.` })
    }
    if (d.faixa) out.push({ ic: c.ic, forca: 0.5, texto: `${c.nome}: seu ponto ideal parece ser entre ${fmt(c, d.faixa.de)} e ${fmt(c, d.faixa.ate)} por dia. Menos ou mais que isso, seus dias rendem menos.` })
  })
  return out
}
