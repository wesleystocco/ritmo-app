/* Amigo do RITMO: conversa adaptada à pessoa. Usa a IA do servidor e,
   sem internet, um modo local simples que usa o que já sabe dela. */
import { getState, update, log, DESAFIOS, addDays } from './store.js'
import { candidates, cigsDia } from './engine.js'
import { tasteLearn } from './brain.js'
import { temasAprender } from './learn.js'
import { mundo } from './mundo.js'
import { resumoParaIA, aprendizagemParaIA, contadoresParaIA } from './descobertas.js'

export const HUMORES_IA = [
  { id: 'parceiro', nome: 'Parceiro', desc: 'Tranquilo, leal, fala como amigo', ic: 'heart' },
  { id: 'animado', nome: 'Animado', desc: 'Energia lá em cima, comemora tudo', ic: 'zap' },
  { id: 'zoeiro', nome: 'Zoeiro', desc: 'Piadas leves e memes', ic: 'smile' },
  { id: 'calmo', nome: 'Calmo', desc: 'Fala devagar, traz paz', ic: 'leaf' },
  { id: 'sincero', nome: 'Sincero', desc: 'Direto, sem rodeio, com carinho', ic: 'compass' },
  { id: 'nerd', nome: 'Nerd', desc: 'Curioso, adora explicar coisas', ic: 'bulb' },
]
export const SUGESTOES = ['Joguei hoje', 'Me conta uma piada', 'O que é React?', 'Tô sem vontade de nada', 'Me dá uma ideia do que fazer', 'Fumei menos hoje', 'Quanto é 15% de 80?']

const now = () => Date.now()
function contexto(s) {
  const m = candidates(s).filter(x => x.rank < 5)[0]
  return {
    hora: new Date().toTimeString().slice(0, 5), humor: s.humorHoje, energia: s.energy,
    cigs: cigsDia(s), cigsOntem: cigsDia(s, addDays(-1)), missao: m ? `${m.passo} (${m.titulo})` : '',
    tarefas: s.tasks.filter(t => t.status === 'aberta').slice(0, 6).map(t => t.titulo).join('; '),
    clima: (() => { const m = mundo(); return m ? `${m.desc || ''}${m.temp != null ? ', ' + Math.round(m.temp) + '°C' : ''}${m.cidade ? ' em ' + m.cidade : ''}` : '' })(),
    feriado: mundo()?.feriado || '', descobertas: resumoParaIA(s), aprende: aprendizagemParaIA(s), contadores: contadoresParaIA(s),
  }
}
function perfilIA(s) {
  return { nome: s.perfil.nome, porque: s.perfil.porque, interesses: s.sobre.interesses, jogo: s.sobre.jogo, musica: s.sobre.musica, area: s.sobre.area,
           desafios: s.perfil.desafios.map(k => DESAFIOS[k]?.nome).filter(Boolean).concat(s.perfil.extras) }
}

let iaOffAte = 0 // quando o servidor diz que a IA está desligada, não insiste por 5 min
export const iaDisponivel = () => Date.now() > iaOffAte
export async function pedirIA(corpo, timeout = 25000) {
  if (!iaDisponivel()) throw new Error('IA desligada')
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeout)
  try {
    const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: ctl.signal })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) { if (r.status === 503 || r.status === 404) iaOffAte = Date.now() + 5 * 60e3; throw new Error(j.erro || 'falhou') }
    return j
  } finally { clearTimeout(t) }
}

export async function enviar(texto) {
  const txt = (texto || '').trim()
  if (txt) update(s => { s.amigo.msgs.push({ r: 'eu', t: txt, ts: now() }); log(s, 'chat') })
  update(s => { s.amigo.digitando = true })
  const s = getState()
  let j = null
  try {
    j = await pedirIA({ modo: 'chat', humor: s.amigo.humor, nomeIA: s.amigo.nome, perfil: perfilIA(s), fatos: s.amigo.fatos, contexto: contexto(s),
                        historico: s.amigo.msgs.slice(-16).map(m => ({ r: m.r === 'ai' ? 'ai' : 'eu', t: m.t })) })
  } catch (e) { j = { ...(await local(s, txt)), offline: true } }
  update(d => {
    d.amigo.digitando = false
    d.amigo.msgs.push({ r: 'ai', t: String(j.resposta || '...').slice(0, 800), ts: now(), off: !!j.offline })
    if (d.amigo.msgs.length > 200) d.amigo.msgs.splice(0, d.amigo.msgs.length - 200)
    ;(j.fatos || []).forEach(f => { f = String(f).trim().slice(0, 120); if (f && !d.amigo.fatos.some(x => x.toLowerCase() === f.toLowerCase())) d.amigo.fatos.push(f) })
    if (d.amigo.fatos.length > 40) d.amigo.fatos.splice(0, d.amigo.fatos.length - 40)
    ;(j.gostos || []).forEach(g => {
      g = String(g).toLowerCase().trim().slice(0, 30); if (!g) return
      d.taste.topicos[g] = +((d.taste.topicos[g] || 0) + 1).toFixed(3)
      if (!d.sobre.interesses.map(x => x.toLowerCase()).includes(g) && d.sobre.interesses.length < 24) d.sobre.interesses.push(g)
    })
    if (j.humor_detectado && !d.humorHoje) d.humorHoje = Math.max(1, Math.min(5, +j.humor_detectado || 3))
    d.amigo.ultima = now()
  })
}

/* ---------- modo simples (sem a IA do servidor) ----------
   Entende as intenções mais comuns, faz contas, busca explicações na
   Wikipédia, lembra do que a pessoa conta e varia as respostas. */
const pick = a => a[(Math.random() * a.length) | 0]
const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[!?.,;]+/g, ' ').replace(/\s+/g, ' ').trim()
const cap = t => t.charAt(0).toUpperCase() + t.slice(1)

function conta(t) {
  let e = t.toLowerCase().replace(/quanto (e|é|da|dá)|calcula|resultado de|\?|=/g, ' ')
    .replace(/(\d)\s*[x×]\s*(?=\d)/g, '$1*').replace(/\bvezes\b/g, '*').replace(/\bmais\b/g, '+').replace(/\bmenos\b/g, '-')
    .replace(/dividido por|÷/g, '/').replace(/(\d),(\d)/g, '$1.$2').replace(/\^/g, '**').replace(/(\d+(?:\.\d+)?)\s*%\s*de\s*(\d+(?:\.\d+)?)/g, '($1/100*$2)')
  const m = e.match(/[\d.\s+\-*/()]+/g)
  const expr = (m || []).sort((a, b) => b.length - a.length)[0]?.trim()
  if (!expr || !/\d/.test(expr) || !/[+\-*/]/.test(expr.replace(/^-/, '')) || !/^[\d.\s+\-*/()]+$/.test(expr)) return null
  try { const v = Function('"use strict";return (' + expr + ')')(); return Number.isFinite(v) ? { expr, v: Math.round(v * 1e6) / 1e6 } : null } catch (er) { return null }
}
async function explicar(termo) {
  const ctl = new AbortController(); setTimeout(() => ctl.abort(), 8000)
  const busca = await fetch('https://pt.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=5&srsearch=' + encodeURIComponent(termo), { signal: ctl.signal }).then(r => r.json())
  const titulos = (busca.query?.search || []).map(x => x.title).filter(t => !/desambigua|lista de/i.test(t))
  const tl = termo.toLowerCase().trim(), nota = t => { t = t.toLowerCase(); return t === tl ? 3 : t.startsWith(tl + ' (') ? 2 : t.startsWith(tl) ? 1 : 0 }
  titulos.sort((x, y) => nota(y) - nota(x))
  for (const titulo of titulos.slice(0, 4)) {
    const j = await fetch('https://pt.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(titulo.replace(/ /g, '_')), { signal: ctl.signal }).then(r => r.json()).catch(() => ({}))
    if (!j.extract || j.type === 'disambiguation' || /pode referir-se|pode se referir/i.test(j.extract)) continue
    const frases = j.extract.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ')
    return frases.length > 360 ? frases.slice(0, 360).replace(/\s\S*$/, '') + '…' : frases
  }
  return null
}
// o que a pessoa contou de si (vira memória e gosto)
function aprender(txt) {
  const t = txt.trim(), fatos = [], gostos = []
  let m
  if ((m = t.match(/meu nome (?:é|e) ([A-Za-zÀ-ú]+)/i))) fatos.push('Se chama ' + cap(m[1]))
  if ((m = t.match(/(?:eu )?(?:gosto|curto|amo|adoro) (?:muito )?(?:de |do |da |dos |das )?([^,.!?]{2,40})/i))) { gostos.push(m[1].toLowerCase().split(' ').slice(0, 3).join(' ')); fatos.push('Gosta de ' + m[1].trim()) }
  if ((m = t.match(/(?:comi|almocei|jantei|tomei) ([^,.!?]{2,40})/i))) fatos.push('Comeu/tomou ' + m[1].trim() + ' (' + new Date().toLocaleDateString('pt-BR') + ')')
  if ((m = t.match(/(?:trabalho|estudo|faço|faco) (?:com |de |em |na |no )?([^,.!?]{3,50})/i))) fatos.push('Estuda/trabalha: ' + m[1].trim())
  if ((m = t.match(/(?:jogo|jogando|joguei) ([A-Z][\w: ]{2,30})/))) gostos.push(m[1].trim().toLowerCase())
  return { fatos, gostos }
}
const ESTILO = {
  parceiro: { oi: ['Opa', 'Eaí', 'Fala'], ok: ['Massa', 'Boa', 'Show'], fim: ['', ''] },
  animado: { oi: ['OPAAA', 'Eaí!!', 'Fala, campeão'], ok: ['Que demais!', 'Boaaa!', 'Amei!'], fim: ['!', ' 🔥'] },
  zoeiro: { oi: ['Eaí, lenda', 'Salve salve', 'Olha quem apareceu'], ok: ['Brabo', 'Monstro', 'Aí sim, hein'], fim: [' kkkk', ''] },
  calmo: { oi: ['Oi', 'Olá', 'Oi, que bom te ver'], ok: ['Que bom', 'Entendo', 'Legal'], fim: ['', ''] },
  sincero: { oi: ['Oi', 'E aí', 'Fala'], ok: ['Certo', 'Ok', 'Justo'], fim: ['', ''] },
  nerd: { oi: ['Saudações', 'Oi', 'Olá, humano favorito'], ok: ['Interessante', 'Fascinante', 'Faz sentido'], fim: ['', ''] },
}
const PIADAS = ['Por que o programador foi ao médico? Porque estava com muitos bugs.', 'O que o zero disse pro oito? Que cinto bonito!', 'Por que o livro de matemática estava triste? Porque tinha muitos problemas.', 'Qual é o café mais perigoso do mundo? O ex-presso.', 'Sabe por que o JavaScript usa óculos? Porque ele não consegue C#.']

async function local(s, txt) {
  const raw = (txt || '').trim(), t = norm(raw), nome = (s.perfil.nome || '').split(' ')[0], so = s.sobre
  const E = ESTILO[s.amigo.humor] || ESTILO.parceiro
  const fim = pick(E.fim), oi = pick(E.oi) + (nome ? ', ' + nome : '')
  const m = candidates(s).filter(x => x.rank < 5)[0]
  const ultimaIA = [...s.amigo.msgs].reverse().find(x => x.r === 'ai')?.t || ''
  const ap = aprender(raw)
  const R = (resposta, extra = {}) => ({ resposta, fatos: ap.fatos, gostos: ap.gostos, ...extra })
  const h = new Date().getHours()

  if (!t) return R(pick([
    so.jogo ? oi + '! Jogou ' + so.jogo + ' hoje ou deu uma pausa?' : oi + '! Como tá o dia até agora?',
    so.musica ? oi + '! Tá ouvindo ' + so.musica + ' hoje?' : oi + '! O que você tá ouvindo ultimamente?',
    oi + '! Já comeu alguma coisa boa hoje?',
  ]))
  if (/(me matar|suicid|sumir pra sempre|nao aguento mais viver|quero morrer|me machucar)/.test(t))
    return R('Fico muito feliz que você me contou. Você não precisa passar por isso sozinho: liga agora pro CVV, 188, é grátis e 24h, ou entra em cvv.org.br. Se for emergência, SAMU 192. Tô aqui com você.')
  const c = conta(raw)
  if (c) return R(pick([c.expr.replace(/\*/g, '×') + ' = ' + c.v.toLocaleString('pt-BR') + '. ' + pick(['Fácil', 'Tá na mão', 'Calculadora ambulante aqui']) + fim, 'Dá ' + c.v.toLocaleString('pt-BR') + '. Quer que eu calcule mais alguma coisa?']))
  if (/^(oi+|ola|eai|e ai|eae|salve|opa|hey|hello|fala|bom dia|boa tarde|boa noite|iae|coe)( .{0,12})?$/.test(t))
    return R(oi + '! ' + pick([h < 12 ? 'Bom dia! Dormiu bem?' : h < 18 ? 'Como tá sendo a tarde?' : 'Como foi o dia hoje?', so.jogo ? 'Rolou ' + so.jogo + ' hoje?' : 'O que você tá fazendo agora?', 'Tô aqui. Bora conversar ou quer uma ideia do que fazer?']))
  if (/(como (vc|voce|tu) (ta|esta|vai)|tudo bem|td bem|tudo certo|beleza\b|suave\b|como vai)/.test(t))
    return R(pick(['Tô bem, ainda mais agora que você apareceu' + fim + '. E você, de 0 a 10, como tá hoje?', 'Tô de boa! Aqui é tudo processamento e boa vontade' + fim + '. E aí, como você tá?', 'Tranquilo por aqui. E contigo, o dia tá leve ou pesado?']))
  if (/^(bem|to bem|estou bem|otimo|de boa|tranquilo|suave|top|show|tudo otimo|[7-9]|10)( .*)?$/.test(t))
    return R(pick([pick(E.ok) + '! Fico feliz' + fim + '. Aproveita a energia: ' + (m ? 'que tal ' + m.passo.toLowerCase() + '? Só 2 minutos.' : 'quer ver uns vídeos curtos no Feed?'), pick(E.ok) + '. O que tá deixando o dia bom?']))
  if (/(mal|triste|cansad|ansios|estressad|sem vontade|desanimad|pra baixo|chateado|[0-4] de 10|^[0-4]$)/.test(t))
    return R(pick(['Poxa, sinto muito. Dia assim acontece e não quer dizer nada sobre você. Quer desabafar ou prefere uma coisa bem pequena pra fazer agora?', 'Tô contigo. Que tal 1 minuto de respiração? Tem no botão "Travei" da tela Hoje. Sem pressão nenhuma.', 'Entendo. Bebe uma água e me conta: foi alguma coisa específica ou só o dia pesado?']), { humor_detectado: 2 })
  if (/(quem (e|é) (vc|voce)|o que (vc|voce) (faz|e)|seu nome)/.test(t))
    return R('Sou o ' + (s.amigo.nome || 'Rit') + ', seu amigo aqui no RITMO. Converso, lembro do que você me conta, faço contas, explico coisas e te ajudo a começar tarefas sem pressão.')
  if (/(que horas|que dia (e|é) hoje|data de hoje)/.test(t))
    return R('Agora são ' + new Date().toTimeString().slice(0, 5) + ', ' + new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) + '.')
  if (/(obrigad|valeu|vlw|tmj)/.test(t)) return R(pick(['Tamo junto' + fim + '!', 'Sempre! Qualquer coisa tô aqui.', 'De nada! Conta comigo.']))
  if (/piada|me faz rir|algo engracado/.test(t)) return R(pick(PIADAS) + ' ' + pick(['Kkkk', 'Foi mal', 'Essa foi ruim, eu sei']))
  if (/(fum|cigarr|vape|pod\b)/.test(t)) {
    const hoje = cigsDia(s), ontem = cigsDia(s, addDays(-1))
    return R(hoje < ontem ? 'Hoje foram ' + hoje + ', ontem ' + ontem + '. Isso é avanço de verdade! Quer marcar no contador?' : pick(['Sem julgamento aqui. Quando a vontade bater, usa o botão de vontade: são só 3 minutos de onda.', 'Registrar já é metade do caminho. Quer abrir o contador de cigarros pra ver sua média?']))
  }
  const q = raw.match(/(?:o que (?:é|e|significa|sao|são)|quem (?:foi|é|e|eram)|me explica|explica|como funciona|sabe o que (?:é|e)|o que voce sabe sobre|fala sobre|me fala de)\s+(?:o |a |os |as |um |uma )?(.{2,60}?)\??$/i)
  if (q) {
    try { const ex = await explicar(q[1]); if (ex) return R(ex + ' ' + pick(['Quer que eu coloque vídeos sobre isso no seu Feed?', 'Faz sentido?', 'Curioso, né?']), { gostos: [...ap.gostos, q[1].toLowerCase().slice(0, 30)] }) } catch (er) { /* sem internet */ }
    return R('Boa pergunta! Agora não consegui buscar sobre "' + q[1] + '". Quer que eu coloque isso nos temas do seu Feed?')
  }
  if (/(o que (eu )?fa(c|ç)o|tedio|ideia|entediad|sem nada pra fazer)/.test(t))
    return R(m ? 'Ideia: ' + m.passo.toLowerCase() + ' (' + m.titulo + '). Só 2 minutos. Se não for o momento, o Feed tem vídeos curtos de ' + (temasAprender(s)[0] || 'coisas legais') + '.' : 'Bora ver uns vídeos curtos no Feed? Separei do jeito que você curte.')
  if (/(estud|prova|faculdade|trabalho da|materia|aula)/.test(t))
    return R(pick(['Quer quebrar isso em passos pequenos? Na tela Estudos você manda o PDF da aula e eu monto o plano.', 'Bora começar pelo menor passo possível: abrir o material. Só isso já conta.', 'Estudo bom é estudo curto e frequente. 15 minutos agora valem mais que 3 horas amanhã.']))
  if (/(jog|game|partida|rank|valorant|minecraft|lol|cs\b|fifa|fortnite)/.test(t))
    return R(pick([so.jogo ? so.jogo + ' de novo? Conta aí, foi vitória ou raiva?' : 'Que jogo foi? Tô curioso.', 'Ganhou ou perdeu? Me conta a melhor jogada.', 'Qual personagem/arma você mais usa?']))
  if (/(music|ouvindo|playlist|banda|cantor|rap|trap|funk|rock|lofi)/.test(t))
    return R(pick([so.musica ? 'Ainda na vibe de ' + so.musica + '? Já tentou focar com ela tocando?' : 'Qual música tá no repeat?', 'Boa! Na aba Sons tem rádios de lofi e beats pra estudar e pra treinar, se quiser.']))
  if (/(comi|almoc|jant|cafe|fome|lanche|pizza|hamburg|comida)/.test(t))
    return R(pick(['Boa! Comida boa muda o dia. Tava bom?', 'Hmm, agora fiquei com fome' + fim + '. Lembra de beber água também.', so.comida ? 'Melhor que ' + so.comida + '?' : 'Qual sua comida favorita?']))
  if (/^(sim|s|ss|claro|bora|quero|pode|uhum|aham)$/.test(t)) {
    if (/feed|video/i.test(ultimaIA)) return R('Fechado! Dá um pulo na aba Feed, já tá montado pra você.')
    if (/2 minutos|missao|passo/i.test(ultimaIA) && m) return R('Bora! Toca em "Começar" na tela Hoje: ' + m.passo.toLowerCase() + '. Eu espero aqui.')
    return R(pick(['Fechou! Me conta mais então.', 'Boa! E aí, o que mais?']))
  }
  if (/^(nao|n|nn|nada|agora nao|depois)$/.test(t)) return R(pick(['Tudo bem, sem pressão nenhuma.', 'Tranquilo. Tô aqui quando quiser.', 'De boa. Quer só conversar então?']))
  // resposta padrão: reage ao que foi dito sem repetir a última
  const op = [
    ap.gostos.length ? pick(E.ok) + '! Anotei que você curte ' + ap.gostos[0] + '. Vou colocar isso no seu Feed.' : null,
    ap.fatos.length ? 'Anotado' + fim + '. ' + pick(['E como foi?', 'Conta mais!', 'E o resto do dia?']) : null,
    'Entendi. ' + pick(['Como você tá se sentindo com isso?', 'E o que você quer fazer agora?', 'Me conta mais.']),
    raw.length > 60 ? 'Obrigado por me contar isso. ' + pick(['Faz sentido o que você sente.', 'Parece que tem bastante coisa aí.']) + ' Quer que eu te ajude a escolher um próximo passo pequeno?' : null,
    'Hmm, ' + pick(['me explica melhor?', 'não sei se entendi direito. Pode falar de outro jeito?']) + ' (Ainda tô no modo simples.)',
  ].filter(Boolean).filter(x => x !== ultimaIA)
  return R(op[0] && (ap.gostos.length || ap.fatos.length) ? op[0] : pick(op))
}

/* ---------- helpers usados pelo feed e pela tela ---------- */
export const marcarGosto = (item, ctx, y) => update(s => { tasteLearn(s.taste, item, ctx, y) })
