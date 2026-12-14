/* =========================================================
   Cérebro do RITMO, versão 4: otimizador Adam (aprende mais rápido com
   poucos exemplos), mais sinais do dia a dia e do mundo lá fora (clima, luz
   do dia, feriados, dia da semana) e medição honesta de quanto ela acerta. Duas redes neurais que rodam e
   treinam só no aparelho, com os dados de uma pessoa:

   1. Rede de AÇÃO (42 → 64 → 32 → 1): aprende a chance de você
      COMEÇAR algo num contexto (hora, energia, humor, cigarros do
      dia, tempo de tela, categoria, tamanho, tom da mensagem…).
   2. Rede de GOSTOS (170 → 64 → 32 → 1): aprende o que você abre, curte
      ou pula no Feed, a partir das palavras e do tipo de conteúdo.
      Ela decide o que aparece e quando introduzir o que você
      precisa estudar.
   ========================================================= */
export const STYLES = ['gentil', 'direto', 'divertido', 'desafio']
export const STYLE_NOME = { gentil: 'Gentil', direto: 'Direto', divertido: 'Divertido', desafio: 'Desafio' }
const CATS_L = ['Conhecimento', 'Saúde', 'Carreira', 'Disciplina', 'Descanso']
const KINDS = ['task', 'rotina', 'petisco']
export const NIN = 42
const NIN_V3 = 27
const K_PRIOR = 25

const randn = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
const sig = z => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))))
const r4 = x => +x.toFixed(4)

/* ---------- MLP genérica (tanh nas camadas ocultas, sigmoide na saída) ---------- */
function newMLP(sizes) {
  const L = []
  for (let k = 0; k < sizes.length - 1; k++) {
    const nin = sizes[k], nout = sizes[k + 1]
    L.push({ nin, nout, w: Array.from({ length: nin * nout }, () => r4(randn() * Math.sqrt(1 / nin))), b: new Array(nout).fill(0) })
  }
  return L
}
function fwd(L, x) {
  const acts = [x]
  let a = x
  L.forEach((l, k) => {
    const out = new Array(l.nout), last = k === L.length - 1
    for (let j = 0; j < l.nout; j++) {
      let z = l.b[j]; const off = j * l.nin
      for (let i = 0; i < l.nin; i++) if (a[i]) z += l.w[off + i] * a[i]
      out[j] = last ? sig(z) : Math.tanh(z)
    }
    acts.push(out); a = out
  })
  return acts
}
const MOM = new Map()
const B1 = 0.9, B2 = 0.999
function step(L, x, y, lr, l2 = 1e-4, tag = '') {
  const acts = fwd(L, x)
  let mom = MOM.get(tag)
  if (!mom || mom.L.length !== L.length || mom.L.some((m, k) => m.length !== L[k].w.length)) { mom = { t: 0, L: L.map(l => new Float32Array(l.w.length)), V: L.map(l => new Float32Array(l.w.length)), Lb: L.map(l => new Float32Array(l.b.length)), Vb: L.map(l => new Float32Array(l.b.length)) }; MOM.set(tag, mom) }
  mom.t++
  const c1 = 1 - Math.pow(B1, mom.t), c2 = 1 - Math.pow(B2, mom.t)
  const adam = (arr, M, V, i, g) => { M[i] = B1 * M[i] + (1 - B1) * g; V[i] = B2 * V[i] + (1 - B2) * g * g; arr[i] -= lr * (M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8) }
  let delta = [acts[acts.length - 1][0] - y] // gradiente da entropia cruzada com sigmoide
  for (let k = L.length - 1; k >= 0; k--) {
    const l = L[k], a = acts[k], prev = new Array(l.nin).fill(0)
    for (let j = 0; j < l.nout; j++) {
      const d = delta[j], off = j * l.nin
      if (!d) continue
      for (let i = 0; i < l.nin; i++) {
        if (k > 0) prev[i] += d * l.w[off + i]
        if (a[i]) adam(l.w, mom.L[k], mom.V[k], off + i, d * a[i] + l2 * l.w[off + i])
      }
      adam(l.b, mom.Lb[k], mom.Vb[k], j, d)
    }
    if (k > 0) delta = prev.map((g, i) => g * (1 - a[i] * a[i]))
  }
  return acts[acts.length - 1][0]
}
const round = L => L.forEach(l => { l.w = l.w.map(r4); l.b = l.b.map(r4) })
export const paramCount = L => L.reduce((s, l) => s + l.w.length + l.b.length, 0)

/* ---------- rede de ação ---------- */
const novoLin = n => ({ w: new Array(n).fill(0), b: 0 })
export function newBrain() { return { v: 5, L: newMLP([NIN, 64, 32, 1]), lin: novoLin(NIN), perda: [0.25, 0.25], n: 0, pos: 0, buf: [], hist: [] } }
/* Dois especialistas: um modelo linear (aprende rápido com poucos dados) e a
   rede profunda (pega combinações mais complexas com o tempo). O peso de cada
   um vem de quanto acertou recentemente. */
const linP = (m, x) => { let z = m.b; for (let i = 0; i < x.length; i++) if (x[i]) z += m.w[i] * x[i]; return sig(z) }
function linStep(m, x, y, lr, l2 = 1e-3) { const g = linP(m, x) - y; for (let i = 0; i < x.length; i++) m.w[i] -= lr * (g * (x[i] || 0) + l2 * m.w[i]); m.b -= lr * g }
const ETA = 6
function mistura(b, x) {
  const pn = fwd(b.L, x).pop()[0], pl = linP(b.lin, x)
  const [ln, ll] = b.perda || [0.25, 0.25]
  const wn = Math.exp(-ETA * ln), wl = Math.exp(-ETA * ll)
  return { p: (wn * pn + wl * pl) / (wn + wl), pn, pl, wn: wn / (wn + wl) }
}
// rede maior nova, retreinada com a memória da antiga: ninguém perde o que o app já sabia
function retreinar(L, buf, epocas, lr, tag) { MOM.delete(tag); for (let e = 0; e < epocas; e++) for (let k = 0; k < buf.length; k++) { const [x, y] = buf[(Math.random() * buf.length) | 0]; step(L, x, y, lr, 1e-4, tag) } round(L) }
// sinais novos começam neutros (0) nas lembranças antigas
const completar = (x, n) => x.length >= n ? x.slice(0, n) : [...x, ...new Array(n - x.length).fill(0)]
export function migrateBrain(b) {
  if (b && b.v === 5 && b.L) { b.hist ||= []; if (!b.lin) { b.lin = novoLin(NIN); b.perda = [0.25, 0.25]; for (let e = 0; e < 8; e++) b.buf.forEach(([x, y]) => linStep(b.lin, x, y, 0.05)) } return b }
  const nb = newBrain()
  if (b && b.buf?.length) {
    nb.buf = b.buf.filter(r => r[0].length >= NIN_V3 && r[0].length <= NIN).map(([x, y]) => [completar(x, NIN), y])
    nb.n = b.n || 0; nb.pos = b.pos || 0; nb.hist = b.hist || []
    retreinar(nb.L, nb.buf, 6, 0.002, 'acao')
    for (let e = 0; e < 8; e++) nb.buf.forEach(([x, y]) => linStep(nb.lin, x, y, 0.05))
  }
  return nb
}

export function features(c) {
  const a = (c.hora / 1440) * 2 * Math.PI
  const v = [Math.sin(a), Math.cos(a), c.weekend ? 1 : 0]
  ;[1, 2, 3].forEach(e => v.push(c.energy === e ? 1 : 0))
  CATS_L.forEach(k => v.push(c.cat === k ? 1 : 0))
  KINDS.forEach(k => v.push(c.kind === k ? 1 : 0))
  v.push(Math.log1p(c.dur || 5) / Math.log(91))
  v.push(c.isMin ? 1 : 0)
  v.push(Math.min(c.adiada || 0, 5) / 5)
  STYLES.forEach(s => v.push(c.style === s ? 1 : 0))
  v.push(c.canal === 'notif' ? 1 : 0)
  v.push(c.ignoreRate || 0)
  v.push(Math.min(c.sinceStart ?? 240, 480) / 480)
  v.push(c.humor ? (c.humor - 3) / 2 : 0)          // humor de hoje (-1 a 1)
  v.push(Math.min(c.cigs || 0, 20) / 20)            // cigarros hoje
  v.push(Math.min(c.feedMin || 0, 60) / 60)         // minutos no Feed hoje
  // v4: dia da semana, mundo lá fora e ritmo recente
  const dw = ((c.dow ?? new Date().getDay()) / 7) * 2 * Math.PI
  v.push(Math.sin(dw), Math.cos(dw))
  v.push(c.feriado ? 1 : 0)
  v.push(c.chuva ? 1 : 0)
  v.push(c.temp == null ? 0 : Math.max(-1, Math.min(1, (c.temp - 23) / 12)))
  v.push(c.diaClaro == null ? 0 : c.diaClaro ? 1 : -1)
  v.push(c.desdeCig == null ? 0 : Math.min(c.desdeCig, 480) / 480)   // tempo desde o último cigarro
  v.push(Math.min(c.feitas24 || 0, 10) / 10)                         // missões concluídas nas últimas 24 h
  v.push(Math.min(c.focoHoje || 0, 180) / 180)                       // minutos de foco hoje
  v.push(Math.min(c.progresso || 0, 1.5) / 1.5)                      // XP de hoje / meta
  v.push((c.prio || 2) / 3)                                          // prioridade
  v.push(c.prazoDias == null ? 0 : 1 - Math.min(c.prazoDias, 14) / 14) // prazo perto = 1
  v.push(c.revisao ? 1 : 0)                                          // revisão de estudo
  // v5: contadores pessoais (a direção de cada um é descoberta pelos seus dados)
  v.push(c.bons == null ? 0 : c.bons * 2 - 1)                        // metas boas de hoje (água, sono…)
  v.push(c.ruins == null ? 0 : c.ruins)                              // excessos de hoje (álcool, doces…)
  return v
}
const r3 = x => +x.toFixed(3)
// avaliação honesta: a previsão é anotada ANTES de a rede ver a resposta
function anotar(h, p, y) { h.push([r3(p), y]); if (h.length > 300) h.shift() }
export function metricas(h = []) {
  const n = h.length
  if (n < 8) return { n, pronto: false }
  const base = h.reduce((a, [, y]) => a + y, 0) / n
  let brier = 0, brierBase = 0, acertos = 0
  h.forEach(([p, y]) => { brier += (p - y) ** 2; brierBase += (base - y) ** 2; if ((p >= 0.5) === (y === 1)) acertos++ })
  brier /= n; brierBase /= n
  const rec = h.slice(-30), recAc = rec.filter(([p, y]) => (p >= 0.5) === (y === 1)).length / rec.length
  return { n, pronto: true, acerto: acertos / n, recente: recAc, brier, ganho: brierBase ? 1 - brier / brierBase : 0, base }
}
// lembra mais do que é recente, sem esquecer o antigo
const sorteiaRecente = buf => buf[buf.length - 1 - Math.floor(buf.length * Math.pow(Math.random(), 1.7))]
export function learn(b, ctx, y, perfil) {
  const x = features(ctx)
  b.hist ||= []
  if (!b.lin) { b.lin = novoLin(NIN); b.perda = [0.25, 0.25] }
  anotar(b.hist, perfil ? predict(b, ctx, perfil) : mistura(b, x).p, y)
  const { pn, pl } = mistura(b, x)
  b.perda = [0.9 * b.perda[0] + 0.1 * (pn - y) ** 2, 0.9 * b.perda[1] + 0.1 * (pl - y) ** 2].map(r3)
  b.buf.push([x.map(r3), y])
  if (b.buf.length > 600) b.buf.shift()
  b.n++; if (y) b.pos++
  step(b.L, x, y, 0.002, 1e-4, 'acao'); linStep(b.lin, x, y, 0.05)
  for (let k = 0; k < 12 && b.buf.length > 1; k++) { const [bx, by] = sorteiaRecente(b.buf); step(b.L, bx, by, 0.001, 1e-4, 'acao'); linStep(b.lin, bx, by, 0.02) }
  round(b.L); b.lin.w = b.lin.w.map(r4); b.lin.b = r4(b.lin.b)
}
export function prior(c, perfil) {
  let p = 0.55
  p -= 0.12 * (Math.log1p(c.dur || 5) / Math.log(91))
  if (c.isMin) p += 0.1
  p -= 0.06 * Math.min(c.adiada || 0, 3)
  const h = c.hora / 60
  if (perfil.cronotipo === 'manhã') p += h < 12 ? 0.1 : h >= 21 ? -0.1 : 0
  if (perfil.cronotipo === 'noite') p += h < 10 ? -0.1 : h >= 18 ? 0.1 : 0
  if (c.style && c.style === perfil.estiloInicial) p += 0.08
  p -= 0.2 * (c.ignoreRate || 0)
  if (c.kind === 'petisco') p += 0.1
  if (c.humor && c.humor <= 2) p -= 0.08
  return Math.max(0.05, Math.min(0.95, p))
}
export function predict(b, c, perfil) {
  const nn = b.lin ? mistura(b, features(c)).p : fwd(b.L, features(c)).pop()[0]
  const w = b.n / (b.n + K_PRIOR)
  return w * nn + (1 - w) * prior(c, perfil)
}
const hash = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
export function chooseStyle(b, c, perfil, seed) {
  const eps = Math.max(0.08, 0.35 * K_PRIOR / (K_PRIOR + b.n))
  const r = hash(seed) / 4294967295
  if (r < eps) return STYLES[hash(seed + 'x') % STYLES.length]
  let best = STYLES[0], bp = -1
  for (const s of STYLES) { const p = predict(b, { ...c, style: s }, perfil); if (p > bp) { bp = p; best = s } }
  return best
}
export function insights(s, baseCtx) {
  const b = s.brain, perfil = s.perfil
  const styleScores = STYLES.map(st => {
    let acc = 0
    CATS_L.forEach(cat => { acc += predict(b, { ...baseCtx, cat, style: st }, perfil) })
    return { st, p: acc / CATS_L.length }
  }).sort((a, z) => z.p - a.p)
  const bestHours = CATS_L.map(cat => {
    let bh = 8, bp = -1
    for (let h = 7; h <= 23; h++) { const p = predict(b, { ...baseCtx, cat, hora: h * 60 }, perfil); if (p > bp) { bp = p; bh = h } }
    return { cat, hora: bh, p: bp }
  })
  const durs = [2, 5, 15, 25, 50].map(dur => ({ dur, p: predict(b, { ...baseCtx, dur }, perfil) }))
  const sweet = [...durs].reverse().find(z => z.p >= 0.5) || durs[0]
  return { n: b.n, taxa: b.n ? b.pos / b.n : null, confianca: b.n / (b.n + K_PRIOR), styleScores, bestHours, durs, sweet, params: paramCount(b.L) }
}

/* ---------- rede de gostos ---------- */
export const TIPOS = ['noticia', 'aula', 'wiki', 'quiz', 'video', 'missao', 'curiosidade']
const NH_T = 144, NT_V1 = NH_T + TIPOS.length + 9, NT_V2 = NT_V1 + 4, NT = NT_V2 + 6 // 170 entradas
const STOP = new Set('a o e de da do das dos em no na nos nas um uma para por com que se ao à os as é foi ser ter mais como seu sua sobre entre pelo pela ou'.split(' '))
export const tokens = txt => (txt || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 2 && !STOP.has(w))
export function newTaste() { return { v: 3, L: newMLP([NT, 64, 32, 1]), lin: novoLin(NT), perda: [0.25, 0.25], n: 0, buf: [], topicos: {}, canais: {}, hist: [] } }
export function migrateTaste(t) {
  if (!t) return newTaste()
  if (t.v === 3) { t.hist ||= []; t.canais ||= {}; if (!t.lin) { t.lin = novoLin(NT); t.perda = [0.25, 0.25]; for (let e = 0; e < 6; e++) t.buf.forEach(([x, y]) => linStep(t.lin, x, y, 0.05)) } return t }
  const nt = newTaste(); nt.n = t.n || 0; nt.topicos = t.topicos || {}
  nt.buf = (t.buf || []).filter(r => [NT_V1, NT_V2, NT].includes(r[0].length)).map(([x, y]) => [completar(x, NT), y])
  if (nt.buf.length) { retreinar(nt.L, nt.buf, 4, 0.002, 'gosto'); for (let e = 0; e < 6; e++) nt.buf.forEach(([x, y]) => linStep(nt.lin, x, y, 0.05)) }
  return nt
}
export function tasteFeatures(item, ctx = {}) {
  const x = new Array(NT).fill(0)
  const tk = tokens(`${item.titulo} ${item.topico || ''} ${item.topico || ''}`)
  if (item.fonte) tk.push('canal_' + tokens(item.fonte).join('_'))   // o canal também vira sinal
  tk.forEach(w => { x[hash(w) % NH_T] += 1 / Math.sqrt(tk.length || 1) })
  const ti = TIPOS.indexOf(item.tipo); if (ti >= 0) x[NH_T + ti] = 1
  const o = NH_T + TIPOS.length
  x[o] = item.estudo ? 1 : 0                          // é conteúdo do que você precisa aprender
  x[o + 1] = Math.min(ctx.vistosHoje || 0, 40) / 40   // quanto já viu hoje
  x[o + 2] = ctx.dose || 0                            // dose de estudo atual
  const a = ((ctx.hora ?? 720) / 1440) * 2 * Math.PI; x[o + 3] = Math.sin(a); x[o + 4] = Math.cos(a)
  x[o + 5] = ctx.humor ? (ctx.humor - 3) / 2 : 0
  x[o + 6] = item.curto ? 1 : 0
  x[o + 7] = Math.min((item.titulo || '').length, 140) / 140
  x[o + 8] = 1
  x[o + 9] = item.pt ? 1 : 0                          // em português
  x[o + 10] = item.vertical ? 1 : 0                   // vídeo vertical (estilo shorts)
  x[o + 11] = item.material ? 1 : 0                   // veio do material que a pessoa enviou
  x[o + 12] = Math.tanh((ctx.topicoScore || 0) / 3)   // quanto a pessoa curte esse tema
  x[o + 13] = item.views ? Math.min(Math.log10(item.views + 1), 8) / 8 : 0   // popularidade online
  x[o + 14] = item.seg ? Math.min(item.seg, 600) / 600 : 0                    // duração
  x[o + 15] = Math.tanh((ctx.canalScore || 0) / 2)                            // já curtiu esse canal
  x[o + 16] = ctx.chuva ? 1 : 0
  x[o + 17] = ctx.folga ? 1 : 0                                               // fim de semana ou feriado
  x[o + 18] = item.lang === 'visual' ? 1 : 0
  return x
}
const comTopico = (t, item, ctx) => ({ ...ctx, topicoScore: t.topicos[(item.topico || '').toLowerCase()] || 0, canalScore: (t.canais || {})[(item.fonte || '').toLowerCase()] || 0 })
export function tasteScore(t, item, ctx) {
  const x = tasteFeatures(item, comTopico(t, item, ctx))
  const nn = t.lin ? mistura(t, x).p : fwd(t.L, x).pop()[0]
  const w = t.n / (t.n + 15)
  // palpite inicial: tópicos que você marcou como gosto
  const pri = 0.45 + 0.25 * Math.tanh((t.topicos[(item.topico || '').toLowerCase()] || 0) / 3)
  return w * nn + (1 - w) * pri
}
export function tasteLearn(t, item, ctx, y) {
  const x = tasteFeatures(item, comTopico(t, item, ctx))
  t.hist ||= []; anotar(t.hist, tasteScore(t, item, ctx), y)
  if (!t.lin) { t.lin = novoLin(NT); t.perda = [0.25, 0.25] }
  const { pn, pl } = mistura(t, x)
  t.perda = [0.9 * t.perda[0] + 0.1 * (pn - y) ** 2, 0.9 * t.perda[1] + 0.1 * (pl - y) ** 2].map(r3)
  t.buf.push([x.map(r3), y]); if (t.buf.length > 500) t.buf.shift()
  t.n++
  step(t.L, x, y, 0.002, 1e-4, 'gosto'); linStep(t.lin, x, y, 0.05)
  for (let k = 0; k < 10 && t.buf.length > 1; k++) { const [bx, by] = sorteiaRecente(t.buf); step(t.L, bx, by, 0.001, 1e-4, 'gosto'); linStep(t.lin, bx, by, 0.02) }
  round(t.L); t.lin.w = t.lin.w.map(r4); t.lin.b = r4(t.lin.b)
  const cn = (item.fonte || '').toLowerCase()
  if (cn) { t.canais ||= {}; t.canais[cn] = +(((t.canais[cn] || 0) * 0.95) + (y ? 1 : -0.6)).toFixed(3); const ks = Object.keys(t.canais); if (ks.length > 150) delete t.canais[ks[0]] }
  const tp = (item.topico || '').toLowerCase()
  if (tp) t.topicos[tp] = +(((t.topicos[tp] || 0) * 0.97) + (y ? 1 : -0.5)).toFixed(3)
}
