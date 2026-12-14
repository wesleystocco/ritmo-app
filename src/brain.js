/* =========================================================
   Cérebro do RITMO, versão 3 (redes com o dobro de neurônios). Duas redes neurais que rodam e
   treinam só no aparelho, com os dados de uma pessoa:

   1. Rede de AÇÃO (27 → 64 → 32 → 1): aprende a chance de você
      COMEÇAR algo num contexto (hora, energia, humor, cigarros do
      dia, tempo de tela, categoria, tamanho, tom da mensagem…).
   2. Rede de GOSTOS (164 → 64 → 32 → 1): aprende o que você abre, curte
      ou pula no Feed, a partir das palavras e do tipo de conteúdo.
      Ela decide o que aparece e quando introduzir o que você
      precisa estudar.
   ========================================================= */
export const STYLES = ['gentil', 'direto', 'divertido', 'desafio']
export const STYLE_NOME = { gentil: 'Gentil', direto: 'Direto', divertido: 'Divertido', desafio: 'Desafio' }
const CATS_L = ['Conhecimento', 'Saúde', 'Carreira', 'Disciplina', 'Descanso']
const KINDS = ['task', 'rotina', 'petisco']
export const NIN = 27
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
function step(L, x, y, lr, l2 = 1e-4) {
  const acts = fwd(L, x)
  let delta = [acts[acts.length - 1][0] - y] // gradiente da entropia cruzada com sigmoide
  for (let k = L.length - 1; k >= 0; k--) {
    const l = L[k], a = acts[k], prev = new Array(l.nin).fill(0)
    for (let j = 0; j < l.nout; j++) {
      const d = delta[j], off = j * l.nin
      if (!d) continue
      for (let i = 0; i < l.nin; i++) {
        if (k > 0) prev[i] += d * l.w[off + i]
        if (a[i]) l.w[off + i] -= lr * (d * a[i] + l2 * l.w[off + i])
      }
      l.b[j] -= lr * d
    }
    if (k > 0) delta = prev.map((g, i) => g * (1 - a[i] * a[i]))
  }
  return acts[acts.length - 1][0]
}
const round = L => L.forEach(l => { l.w = l.w.map(r4); l.b = l.b.map(r4) })
export const paramCount = L => L.reduce((s, l) => s + l.w.length + l.b.length, 0)

/* ---------- rede de ação ---------- */
export function newBrain() { return { v: 3, L: newMLP([NIN, 64, 32, 1]), n: 0, pos: 0, buf: [] } }
// rede maior nova, retreinada com a memória da antiga: ninguém perde o que o app já sabia
function retreinar(L, buf, epocas, lr) { for (let e = 0; e < epocas; e++) for (let k = 0; k < buf.length; k++) { const [x, y] = buf[(Math.random() * buf.length) | 0]; step(L, x, y, lr) } round(L) }
export function migrateBrain(b) {
  if (b && b.v === 3 && b.L) return b
  const nb = newBrain()
  if (b && b.buf?.length) { nb.buf = b.buf.filter(r => r[0].length === NIN); nb.n = b.n || 0; nb.pos = b.pos || 0; retreinar(nb.L, nb.buf, 14, 0.05) }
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
  return v
}
export function learn(b, ctx, y) {
  const x = features(ctx)
  b.buf.push([x.map(r => +r.toFixed(3)), y])
  if (b.buf.length > 500) b.buf.shift()
  b.n++; if (y) b.pos++
  step(b.L, x, y, 0.06)
  for (let k = 0; k < 16 && b.buf.length > 1; k++) { const [bx, by] = b.buf[(Math.random() * b.buf.length) | 0]; step(b.L, bx, by, 0.03) }
  round(b.L)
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
  const nn = fwd(b.L, features(c)).pop()[0]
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
const NH_T = 144, NT_V1 = NH_T + TIPOS.length + 9, NT = NT_V1 + 4 // 164 entradas
const STOP = new Set('a o e de da do das dos em no na nos nas um uma para por com que se ao à os as é foi ser ter mais como seu sua sobre entre pelo pela ou'.split(' '))
export const tokens = txt => (txt || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 2 && !STOP.has(w))
export function newTaste() { return { v: 2, L: newMLP([NT, 64, 32, 1]), n: 0, buf: [], topicos: {} } }
export function migrateTaste(t) {
  if (!t) return newTaste()
  if (t.v === 2) return t
  const nt = newTaste(); nt.n = t.n || 0; nt.topicos = t.topicos || {}
  nt.buf = (t.buf || []).map(([x, y]) => [x.length === NT_V1 ? [...x, 0, 0, 0, 0] : x, y]).filter(r => r[0].length === NT)
  if (nt.buf.length) retreinar(nt.L, nt.buf, 9, 0.04)
  return nt
}
export function tasteFeatures(item, ctx = {}) {
  const x = new Array(NT).fill(0)
  const tk = tokens(`${item.titulo} ${item.topico || ''} ${item.topico || ''}`)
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
  return x
}
const comTopico = (t, item, ctx) => ({ ...ctx, topicoScore: t.topicos[(item.topico || '').toLowerCase()] || 0 })
export function tasteScore(t, item, ctx) {
  const nn = fwd(t.L, tasteFeatures(item, comTopico(t, item, ctx))).pop()[0]
  const w = t.n / (t.n + 15)
  // palpite inicial: tópicos que você marcou como gosto
  const pri = 0.45 + 0.25 * Math.tanh((t.topicos[(item.topico || '').toLowerCase()] || 0) / 3)
  return w * nn + (1 - w) * pri
}
export function tasteLearn(t, item, ctx, y) {
  const x = tasteFeatures(item, comTopico(t, item, ctx))
  t.buf.push([x.map(r => +r.toFixed(3)), y]); if (t.buf.length > 400) t.buf.shift()
  t.n++
  step(t.L, x, y, 0.05)
  for (let k = 0; k < 10 && t.buf.length > 1; k++) { const [bx, by] = t.buf[(Math.random() * t.buf.length) | 0]; step(t.L, bx, by, 0.025) }
  round(t.L)
  const tp = (item.topico || '').toLowerCase()
  if (tp) t.topicos[tp] = +(((t.topicos[tp] || 0) * 0.97) + (y ? 1 : -0.5)).toFixed(3)
}
