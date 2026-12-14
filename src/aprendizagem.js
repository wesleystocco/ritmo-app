/* Como VOCÊ aprende. Cada pessoa precisa de coisas diferentes, então o app
   testa jeitos de estudar e mede o que de fato funciona:

   1. Métodos (vídeo, leitura, exercícios, cartões, explicar com suas palavras):
      depois de cada sessão vem uma checagem rápida. O ganho de cada método é
      quanto você acertou ACIMA do que a sua memória previa. O app escolhe o
      próximo método por amostragem de Thompson: usa mais o que funciona, mas
      ainda testa os outros de vez em quando.
   2. Memória pessoal: um modelo de meia-vida (quanto tempo cada conteúdo fica
      na sua cabeça) com parâmetros que se ajustam aos SEUS acertos e erros.
      Ele decide quando revisar cada pergunta e cada conceito.
   3. Falsa certeza: compara o quanto você achou que sabia com o que acertou.
   4. Foco ideal, matérias mais difíceis e horário em que você acerta mais.  */

export const METODOS = {
  visual: { nome: 'Ver um vídeo curto', curto: 'Vídeo', ic: 'video', desc: 'Alguém explicando, com exemplos visuais' },
  leitura: { nome: 'Ler uma explicação', curto: 'Leitura', ic: 'book', desc: 'Explicação simples e conceitos, no seu ritmo' },
  pratica: { nome: 'Fazer exercícios', curto: 'Exercícios', ic: 'target', desc: 'Aprender tentando, errando e acertando' },
  cartoes: { nome: 'Cartões de memória', curto: 'Cartões', ic: 'repeat', desc: 'Tentar lembrar antes de ver a resposta' },
  ensinar: { nome: 'Explicar com suas palavras', curto: 'Explicar', ic: 'chat', desc: 'Como se ensinasse um amigo' },
}
export const CONF = { chute: 'Chutei', acho: 'Acho que sim', certeza: 'Tenho certeza' }

export const novoAprender = () => ({
  metodos: {},                // { visual: { n, soma, soma2 } }  soma = ganho acumulado
  itens: {},                  // { idItem: { a: acertos, e: erros, t: última vez, m: matéria } }
  theta: [0.5, 1.2, -0.6],    // log2(meia-vida em dias) = θ0 + θ1·√acertos + θ2·√erros
  sessoes: [],                // últimas sessões de estudo
})
const DIA = 864e5
const media = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0
const mediana = a => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)] }
const r3 = x => +x.toFixed(3)
const ap = s => (s.aprender ||= novoAprender())

/* ---------- memória (meia-vida pessoal) ---------- */
const meiaVida = (th, it) => Math.pow(2, Math.max(-3, Math.min(8, th[0] + th[1] * Math.sqrt(it.a || 0) + th[2] * Math.sqrt(it.e || 0))))
export function lembranca(s, id, agora = Date.now()) {
  const it = s.aprender?.itens?.[id]
  if (!it) return null
  return Math.pow(2, -((agora - it.t) / DIA) / meiaVida(s.aprender.theta, it))
}
/* quanto tempo você costuma reter (em dias): conteúdo novo e depois de 3 acertos */
export function retencao(s) {
  const th = s.aprender?.theta || novoAprender().theta, ate80 = h => h * 0.32 // dias até cair para 80%
  return { novo: ate80(meiaVida(th, { a: 1, e: 0 })), firme: ate80(meiaVida(th, { a: 3, e: 0 })) }
}

/* registra uma resposta (pergunta ou cartão) e ajusta o modelo de memória.
   Chamar DENTRO de update(). Devolve a previsão feita antes de saber a resposta. */
export function registrarResposta(d, { item, mid, ok, conf = null, via = 'treino', metodo = null }) {
  const A = ap(d), agora = Date.now()
  let it = A.itens[item], p = null
  if (it) {
    const h = meiaVida(A.theta, it), dias = (agora - it.t) / DIA
    p = Math.pow(2, -dias / h)
    // o que ficou no dia seguinte: crédito (ou não) para o método da última sessão
    if (it.mt && dias >= 0.5) {
      const x = A.metodos[it.mt] ||= { n: 0, soma: 0, soma2: 0 }, g = (ok ? 1 : 0) - p
      x.n = r3(x.n + 0.5); x.soma = r3(x.soma + 0.5 * g); x.soma2 = r3(x.soma2 + 0.5 * g * g)
      delete it.mt
    }
    // gradiente do erro (p − y)² em relação a θ (como no modelo de meia-vida da Duolingo)
    if (dias > 0.02) {
      const g = 2 * (p - (ok ? 1 : 0)) * p * Math.LN2 * Math.LN2 * dias / h
      const x = [1, Math.sqrt(it.a || 0), Math.sqrt(it.e || 0)]
      A.theta = A.theta.map((t, k) => r3(Math.max(-4, Math.min(6, t - 0.05 * g * x[k]))))
    }
  } else it = A.itens[item] = { a: 0, e: 0, m: mid }
  if (ok) it.a++; else it.e++
  it.t = agora; it.m = mid
  if (metodo && via === 'checagem') it.mt = metodo
  const ks = Object.keys(A.itens); if (ks.length > 900) delete A.itens[ks[0]]
  d.eventos.push({ tipo: 'resposta', t: agora, ref: item, m: mid, ok: ok ? 1 : 0, conf, via, metodo, p: p == null ? null : r3(p), h: new Date().getHours() })
  if (d.eventos.length > 3000) d.eventos.splice(0, d.eventos.length - 3000)
  return p
}

/* itens de uma matéria: perguntas e cartões (conceitos) */
export const idCartao = (mid, i) => `c:${mid}:${i}`
export function itensDaMateria(m) {
  return [...(m.perguntas || []).map(p => ({ id: p.id, tipo: 'pergunta', p })), ...(m.conceitos || []).map((c, i) => ({ id: idCartao(m.id, i), tipo: 'cartao', c }))]
}
/* o que está para revisar: já visto e com lembrança abaixo de 80% (pior primeiro) */
export function pendentes(s, m, limite = 0.8) {
  return itensDaMateria(m).map(x => ({ ...x, r: lembranca(s, x.id) })).filter(x => x.r != null && x.r < limite).sort((a, b) => a.r - b.r)
}
/* perguntas na melhor ordem para fixar: vencidas primeiro, depois as novas, depois as firmes */
export const vistoHaPouco = (s, id, horas = 3) => { const it = s.aprender?.itens?.[id]; return !!it && Date.now() - it.t < horas * 3600e3 }
export function ordemPerguntas(s, m) {
  return (m.perguntas || []).map(p => { const r = lembranca(s, p.id); return { p, k: (r == null ? 0.6 : r) + (vistoHaPouco(s, p.id) ? 2 : 0) } }).sort((a, b) => a.k - b.k).map(x => x.p)
}
/* quando a matéria precisa da próxima revisão (o item mais "esquecível" chega a 80%) */
export function proximaRevisao(s, m) {
  const th = s.aprender?.theta || novoAprender().theta
  const quando = itensDaMateria(m).map(x => s.aprender?.itens?.[x.id]).filter(Boolean).map(it => it.t + meiaVida(th, it) * 0.32 * DIA)
  return quando.length ? new Date(Math.max(Date.now() + DIA * 0.5, mediana(quando))) : null
}

/* ---------- métodos ---------- */
export function metodosPossiveis(m) {
  return Object.keys(METODOS).filter(k => k === 'pratica' ? (m.perguntas?.length || 0) >= 1 : k === 'cartoes' ? (m.conceitos?.length || 0) >= 2 : k === 'ensinar' ? (m.conceitos?.length || 0) + (m.topicos?.length || 0) >= 1 : true)
}
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
export function placarMetodos(s) {
  const M = s.aprender?.metodos || {}
  return Object.keys(METODOS).map(k => { const x = M[k] || { n: 0, soma: 0 }; return { k, n: x.n, ganho: x.n ? x.soma / x.n : 0, est: x.soma / (x.n + 1) } })
}
export function escolherMetodo(s, m) {
  const ok = metodosPossiveis(m)
  if (!navigator.onLine) ok.splice(ok.indexOf('visual'), ok.includes('visual') ? 1 : 0)
  const pl = placarMetodos(s).filter(x => ok.includes(x.k))
  const sorteio = pl.map(x => ({ ...x, v: x.est + gauss() * 0.3 / Math.sqrt(x.n + 1) })).sort((a, b) => b.v - a.v)[0]
  const melhor = [...pl].sort((a, b) => b.est - a.est)[0]
  const motivo = sorteio.n < 2 ? 'Testando esse jeito para te conhecer melhor.'
    : sorteio.k === melhor.k ? `É o jeito que mais funciona com você até agora (${sorteio.ganho >= 0 ? '+' : ''}${Math.round(sorteio.ganho * 100)} pontos de acerto acima do esperado).`
    : 'Variando um pouco: às vezes outro jeito encaixa melhor nesse assunto.'
  return { k: sorteio.k, motivo }
}
/* fim de uma sessão "Estudar agora". Chamar dentro de update(). */
export function registrarSessao(d, { mid, metodo, min, claro, respostas = [], completa = true }) {
  const A = ap(d)
  // só vale como prova o que você não tinha visto nas últimas horas
  const justas = respostas.filter(r => r.justo !== false)
  const ganho = justas.length ? media(justas.map(r => r.ok - (r.p ?? baseMateria(d, mid)))) : null
  if (ganho != null && metodo) {
    const x = A.metodos[metodo] ||= { n: 0, soma: 0, soma2: 0 }
    x.n++; x.soma = r3(x.soma + ganho); x.soma2 = r3(x.soma2 + ganho * ganho)
  }
  const acerto = respostas.length ? media(respostas.map(r => r.ok)) : null
  A.sessoes.push({ t: Date.now(), mid, metodo, min: Math.round(min * 10) / 10, claro, acerto: acerto == null ? null : r3(acerto), ganho: ganho == null ? null : r3(ganho), completa, h: new Date().getHours() })
  if (A.sessoes.length > 120) A.sessoes.shift()
  d.eventos.push({ tipo: 'sessao_estudo', t: Date.now(), ref: mid, metodo, min, claro, acerto })
  return { ganho, acerto }
}
/* acerto de base da pessoa numa matéria (para quando ainda não há previsão de memória) */
function baseMateria(s, mid) {
  const r = s.eventos.filter(e => e.tipo === 'resposta' && e.m === mid).slice(-30)
  return r.length >= 4 ? media(r.map(e => e.ok)) : 0.55
}

/* ---------- foco ideal ---------- */
export function focoIdeal(s) {
  const ses = (s.aprender?.sessoes || []).filter(x => x.min >= 2)
  const comp = ses.filter(x => x.completa).map(x => x.min), larg = ses.filter(x => !x.completa).map(x => x.min)
  const focos = s.eventos.filter(e => e.tipo === 'foco' && e.min >= 3).slice(-30).map(e => e.min)
  const base = comp.length >= 3 ? comp : comp.concat(focos)
  if (base.length < 3) return { min: 15, n: base.length, larga: null }
  let min = Math.round(mediana(base))
  const larga = larg.length >= 3 ? Math.round(mediana(larg)) : null
  if (larga && larga < min) min = Math.round((min + larga) / 2) // costuma largar antes: sessões menores
  return { min: Math.max(5, Math.min(50, min)), n: base.length, larga }
}

/* ---------- falsa certeza, dificuldade, melhor horário ---------- */
export function calibracao(s) {
  const r = s.eventos.filter(e => e.tipo === 'resposta' && e.conf)
  const niveis = Object.fromEntries(Object.keys(CONF).map(k => { const l = r.filter(e => e.conf === k); return [k, { n: l.length, acerto: l.length ? media(l.map(e => e.ok)) : null }] }))
  const cert = r.filter(e => e.conf === 'certeza')
  const erroComCerteza = cert.length ? 1 - media(cert.map(e => e.ok)) : null
  // sessões: disse "entendi bem" e errou a checagem
  const ses = (s.aprender?.sessoes || []).filter(x => x.claro === 3 && x.acerto != null)
  const ilusaoSessoes = ses.filter(x => x.acerto < 0.6).length
  const porMat = {}
  cert.forEach(e => { const k = e.m || '?'; (porMat[k] ||= []).push(e.ok) })
  const mats = Object.entries(porMat).filter(([, l]) => l.length >= 4).map(([mid, l]) => ({ mid, nome: s.estudos.materias.find(x => x.id === mid)?.nome || 'Perguntas do Feed', erro: 1 - media(l), n: l.length })).filter(x => x.erro >= 0.3).sort((a, b) => b.erro - a.erro)
  return { niveis, nCerteza: cert.length, erroComCerteza, ilusaoSessoes, sessoesClaras: ses.length, mats }
}
export function dificuldades(s) {
  const r = s.eventos.filter(e => e.tipo === 'resposta' && e.m && e.t > Date.now() - 60 * DIA)
  const por = {}
  r.forEach(e => { (por[e.m] ||= []).push(e.ok) })
  return Object.entries(por).filter(([, l]) => l.length >= 5).map(([mid, l]) => ({ mid, nome: s.estudos.materias.find(x => x.id === mid)?.nome, acerto: media(l.slice(-40)), n: l.length })).filter(x => x.nome).sort((a, b) => a.acerto - b.acerto)
}
export function melhorPeriodo(s) {
  const r = s.eventos.filter(e => e.tipo === 'resposta' && e.h != null && e.t > Date.now() - 60 * DIA)
  const per = { manhã: [], tarde: [], noite: [] }
  r.forEach(e => per[e.h < 12 ? 'manhã' : e.h < 18 ? 'tarde' : 'noite'].push(e.ok))
  const l = Object.entries(per).filter(([, v]) => v.length >= 8).map(([k, v]) => ({ k, acerto: media(v), n: v.length })).sort((a, b) => b.acerto - a.acerto)
  return l.length >= 2 && l[0].acerto - l[l.length - 1].acerto >= 0.12 ? { melhor: l[0], pior: l[l.length - 1] } : null
}

/* resumo completo para telas, descobertas e para a IA */
export function perfilAprendizagem(s) {
  const pl = placarMetodos(s).filter(x => x.n > 0).sort((a, b) => b.est - a.est)
  const respostas = s.eventos.filter(e => e.tipo === 'resposta').length
  return { metodos: pl, melhor: pl.length && pl[0].n >= 2 && pl[0].ganho > 0 ? pl[0] : null, foco: focoIdeal(s), calib: calibracao(s), dificeis: dificuldades(s).slice(0, 3), periodo: melhorPeriodo(s), retencao: retencao(s), respostas, sessoes: (s.aprender?.sessoes || []).length }
}
export function resumoAprendizagemIA(s) {
  const p = perfilAprendizagem(s), out = []
  if (p.melhor) out.push(`aprende melhor com: ${METODOS[p.melhor.k].curto.toLowerCase()}${p.metodos[1] && p.metodos[1].n >= 2 ? ` (depois ${METODOS[p.metodos[1].k].curto.toLowerCase()})` : ''}`)
  if (p.foco.n >= 3) out.push(`foco ideal de ~${p.foco.min} min por sessão`)
  if (p.dificeis[0] && p.dificeis[0].acerto < 0.6) out.push(`mais dificuldade em ${p.dificeis.map(d => d.nome).slice(0, 2).join(' e ')}`)
  if (p.calib.nCerteza >= 6 && p.calib.erroComCerteza >= 0.3) out.push('às vezes acha que domina e ainda erra: vale checar entendimento com perguntas')
  if (p.periodo) out.push(`acerta mais de ${p.periodo.melhor.k}`)
  return out.join('; ')
}
export function descobertasAprendizagem(s) {
  const p = perfilAprendizagem(s), out = [], pct = x => Math.round(x * 100)
  if (p.melhor && p.metodos.length >= 2) {
    const pior = p.metodos[p.metodos.length - 1]
    out.push({ ic: METODOS[p.melhor.k].ic, forca: 0.75, texto: `Você aprende melhor com ${METODOS[p.melhor.k].curto.toLowerCase()}: depois dessas sessões você acerta ${pct(p.melhor.ganho)} pontos acima do que a sua memória previa${pior.k !== p.melhor.k && pior.n >= 2 ? `, contra ${pct(pior.ganho)} com ${METODOS[pior.k].curto.toLowerCase()}` : ''}.` })
  }
  if (p.calib.nCerteza >= 6 && p.calib.erroComCerteza >= 0.3) out.push({ ic: 'shield', forca: 0.7, texto: `Quando você marca "tenho certeza", ainda erra ${pct(p.calib.erroComCerteza)}% das vezes${p.calib.mats[0] ? `, principalmente em ${p.calib.mats[0].nome}` : ''}. Reler dá a sensação de saber; testar é o que confirma. Vou trazer essas perguntas de volta.` })
  else if (p.calib.sessoesClaras >= 3 && p.calib.ilusaoSessoes / p.calib.sessoesClaras >= 0.4) out.push({ ic: 'shield', forca: 0.6, texto: `Em ${p.calib.ilusaoSessoes} de ${p.calib.sessoesClaras} sessões em que você disse "entendi bem", a checagem mostrou que ainda não estava firme. Por isso sempre termino com perguntas.` })
  if (p.foco.n >= 4) out.push({ ic: 'clock', forca: 0.45, texto: `Seu foco ideal para estudar é de uns ${p.foco.min} minutos${p.foco.larga ? `; quando passa de ${p.foco.larga} min você costuma largar` : ''}. Vou montar as sessões nesse tamanho.` })
  if (p.periodo) out.push({ ic: 'sun', forca: 0.5, texto: `Você acerta mais estudando de ${p.periodo.melhor.k} (${pct(p.periodo.melhor.acerto)}%) do que de ${p.periodo.pior.k} (${pct(p.periodo.pior.acerto)}%).` })
  if (p.dificeis[0] && p.dificeis[0].acerto < 0.55) out.push({ ic: 'mountain', forca: 0.4, texto: `${p.dificeis[0].nome} é o que está mais difícil agora (${pct(p.dificeis[0].acerto)}% de acerto). Ela vai aparecer mais no Feed e nas revisões.` })
  return out
}
