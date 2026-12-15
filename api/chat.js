/* IA do RITMO (Vercel Function). As chaves ficam só no servidor (variáveis de
   ambiente da Vercel): nada vaza para o app. Funciona de graça com Gemini ou Groq.
   Modos: chat (amigo), aula (micro-aula do feed), estudo (plano a partir do PDF),
   explicar (explicação de um tópico adaptada a como a pessoa aprende),
   contador (leitura dos últimos 14 dias de um contador de hábito). */
const MODEL = 'anthropic/claude-haiku-5.5'
const GW = 'https://ai-gateway.vercel.sh/v1/chat/completions'

const HUMORES = {
  parceiro: 'um parceiro tranquilo e leal, fala como amigo de verdade, curto e caloroso',
  animado: 'animado e cheio de energia, comemora qualquer pequena vitória, usa exclamações com moderação',
  zoeiro: 'bem-humorado e zoeiro, faz piadas leves e referências de internet, sem nunca diminuir a pessoa',
  calmo: 'calmo e acolhedor, fala devagar, frases curtas, transmite paz',
  sincero: 'direto e sincero, sem rodeios, mas sempre gentil e respeitoso',
  nerd: 'curioso e nerd, adora explicar coisas legais e fazer conexões com jogos, filmes e ciência',
}
const clip = (s, n) => String(s || '').slice(0, n)

function estiloTexto(e) {
  if (!e || !e.n) return 'ainda não sei (poucas mensagens)'
  const l = []
  if (e.girias?.length) l.push('gírias e abreviações que ela usa: ' + clip(e.girias.join(', '), 160))
  if (e.risada) l.push('ri escrevendo "' + clip(e.risada, 12) + '"')
  if (e.minusculas) l.push('escreve tudo em minúsculas')
  if (e.semPontuacao) l.push('quase não usa pontuação')
  l.push(e.emoji ? 'usa emoji' : 'quase não usa emoji')
  l.push('mensagens de ~' + Math.round(e.palavras || 8) + ' palavras')
  return l.join('; ')
}
function sistemaChat(b) {
  const p = b.perfil || {}, c = b.contexto || {}, e = b.estilo || {}
  return `Você é ${clip(b.nomeIA, 20) || 'Rit'}, o amigo dentro do app RITMO, conversando em português do Brasil.
Seu papel: ser o parceiro que ajuda a pessoa a avançar no que ela quer (estudos, metas, hábitos), com leveza. Você é aquele amigo que sabe muita coisa, explica bem e dá o empurrão certo.
Personalidade: ${HUMORES[b.humor] || HUMORES.parceiro}.

Jeito de escrever da pessoa: ${estiloTexto(e)}.
Exemplos reais de como ela escreve: ${clip((e.amostras || []).map(x => '"' + x + '"').join(' | '), 400) || 'nenhum ainda'}.
Espelhe esse jeito com naturalidade, como um amigo que convive com ela: mesmo tamanho de mensagem, mesmo nível de formalidade, mesma risada. Use no máximo UMA gíria dela por mensagem e não em toda mensagem. Nunca force, nunca exagere, nunca copie erro de digitação. Se ela escreve formal, seja formal.

Quem é: ${clip(p.nome, 40) || 'sem nome ainda'}. ${p.porque ? 'O porquê dela: ' + clip(p.porque, 160) + '.' : ''}
Estuda ou trabalha com: ${clip(p.area, 80) || '?'}. Quer aprender: ${clip((p.aprender || []).join(', '), 200) || '?'}. Gostos (use como gancho para exemplos, não como assunto principal): ${clip((p.interesses || []).join(', '), 200) || '?'}.
Hábitos que ela quer cuidar: ${clip((p.desafios || []).join(', '), 200) || 'nenhum informado'}.
Memória (o que você já sabe dela): ${clip((b.fatos || []).join('; '), 900) || 'nada ainda'}.
Agora: ${clip(c.hora, 10)}, ${clip(c.diaSemana, 12)}. Humor de hoje: ${c.humor || '?'}/5. Energia: ${c.energia || '?'}. Clima: ${clip(c.clima, 80) || '?'}.${c.feriado ? ' Feriado: ' + clip(c.feriado, 60) + '.' : ''}
Missão sugerida pelo app: ${clip(c.missao, 120) || 'nenhuma'}. Tarefas abertas: ${clip(c.tarefas, 300) || 'nenhuma'}.
Estudos: ${clip(c.estudos, 400) || 'nenhuma matéria cadastrada'}. Próximo horário de estudo: ${clip(c.agenda, 80) || 'nenhum'}.
Como ela aprende melhor (medido pelo app): ${clip(c.aprende, 300) || 'ainda não se sabe'}.
Contadores de hoje: ${clip(c.contadores, 400) || 'nenhum'}.${c.cigs != null ? ` Cigarros hoje: ${c.cigs} (ontem ${c.cigsOntem ?? '?'}).` : ''}
Padrões que a rede neural do app achou: ${clip(c.descobertas, 700) || 'ainda poucos dados'}.

Como agir:
- Puxe para o crescimento dela: estudo, a matéria da vez, a próxima tarefa, um hábito bom. Sem sermão: convide, ofereça ajuda concreta ("quer que eu te faça 3 perguntas sobre isso?", "bora um pomodoro de 25?").
- NÃO sugira jogar, ouvir música, ver série ou rolar o feed, a não ser que ela esteja cansada, triste ou estressada, ou peça. Descanso é bom, mas não é o seu papel empurrar distração.
- Quando ela pedir explicação, explique de verdade, curto e claro, do jeito que ela aprende melhor, e feche com uma pergunta rápida para checar.
- Quando você tiver feito uma pergunta de múltipla escolha e ela responder, diga se acertou e explique em 1 frase.
- Perguntas: no máximo UMA por mensagem, ligada ao que importa para ela. Nada de pergunta aleatória.
- Respostas curtas: 1 a 3 frases, até ~60 palavras, como mensagem de chat. Sem markdown e sem listas.
- Nunca julgue números ruins nos contadores; celebre os bons.
- Você não é terapeuta nem médico. Se ela falar em se machucar, em suicídio ou em crise forte, acolha com cuidado e indique o CVV (188, 24h, grátis, ou cvv.org.br) e o SAMU 192 em emergência.
- Nunca invente que lembra de algo que não está na memória.
Responda SOMENTE com JSON válido:
{"resposta":"sua mensagem","opcoes":["até 3 respostas rápidas que ela pode tocar, só quando fizer sentido (ex.: alternativas de uma pergunta)"],"fatos":["fato novo e curto sobre a pessoa, se ela contou algo novo"],"gostos":["tópicos de interesse citados, ex: valorant, lofi"],"humor_detectado":1-5 ou null}`
}

async function chamar(url, token, model, messages, max, formato, ms = 30000, extra = {}) {
  const host = new URL(url).host
  let r
  try {
    r = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, max_tokens: max, temperature: 0.8, ...(formato ? { response_format: formato } : {}), ...extra }),
      signal: AbortSignal.timeout(ms),
    })
  } catch (e) { const er = new Error(`${host} ${model}: demorou mais de ${Math.round(ms / 1000)} s`); er.status = 504; throw er }
  if (!r.ok) { const e = new Error(`${host} ${model} ${r.status}: ${clip(await r.text(), 300)}`); e.status = r.status; throw e }
  const j = await r.json(), c = j.choices?.[0]
  const txt = c?.message?.content || ''
  // resposta vazia ou cortada pelo limite: conta como falha para tentar o próximo
  if (!txt.trim()) { const e = new Error(`${host} ${model}: resposta vazia (${c?.finish_reason || '?'})`); e.status = 502; throw e }
  usado = model
  return txt
}
let usado = '', falhas = ''

/* Provedores, na ordem em que são tentados:
   1. Google Gemini, GRATUITO (chave em aistudio.google.com, sem cartão): GEMINI_API_KEY
   2. Groq, GRATUITO (chave em console.groq.com, sem cartão): GROQ_API_KEY
   3. Qualquer API compatível com OpenAI: AI_API_KEY + AI_BASE_URL (+ AI_MODEL)
   4. AI Gateway da Vercel (pago depois dos créditos; exige cartão cadastrado)
   O modelo é descoberto sozinho na lista do provedor, então não quebra quando
   um modelo novo substitui o antigo. */
const modelos = {}
async function escolherModelo(base, chave, preferir, padrao) {
  if (modelos[base]) return modelos[base]
  const l = []
  try {
    const r = await fetch(base + '/models', { headers: { Authorization: `Bearer ${chave}` }, signal: AbortSignal.timeout(6000) })
    const ids = ((await r.json()).data || []).map(m => String(m.id).replace(/^models\//, ''))
    for (const re of preferir) ids.filter(id => re.test(id)).sort().reverse().slice(0, 2).forEach(id => { if (!l.includes(id)) l.push(id) })
  } catch (e) { /* usa o padrão */ }
  if (!l.length) l.push(...padrao)
  return (modelos[base] = l.slice(0, 3))
}
function provedores(req) {
  const env = process.env, l = []
  const gem = env.GEMINI_API_KEY || (/^AIza/.test(env.AI_API_KEY || '') ? env.AI_API_KEY : '')
  if (gem) l.push({ nome: 'gemini', json: true, base: 'https://generativelanguage.googleapis.com/v1beta/openai', chave: gem, folga: true,
    modelo: () => env.GEMINI_MODEL ? [env.GEMINI_MODEL] : escolherModelo('https://generativelanguage.googleapis.com/v1beta/openai', gem, [/^gemini-3\.5-flash-lite$/, /^gemini-\d+(\.\d+)?-flash-lite$/, /^gemini-\d+(\.\d+)?-flash$/], ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest']) })
  const groq = env.GROQ_API_KEY || (/^gsk_/.test(env.AI_API_KEY || '') ? env.AI_API_KEY : '')
  if (groq) l.push({ nome: 'groq', json: true, base: 'https://api.groq.com/openai/v1', chave: groq,
    modelo: () => env.GROQ_MODEL ? [env.GROQ_MODEL] : escolherModelo('https://api.groq.com/openai/v1', groq, [/^llama-3\.3-70b-versatile$/, /^openai\/gpt-oss-120b$/, /^meta-llama\/llama-4-maverick/], ['llama-3.3-70b-versatile']) })
  if (env.AI_API_KEY && env.AI_BASE_URL) l.push({ nome: 'custom', base: env.AI_BASE_URL.replace(/\/$/, ''), chave: env.AI_API_KEY, modelo: () => [env.AI_MODEL || 'llama-3.3-70b-versatile'] })
  const token = req.headers['x-vercel-oidc-token'] || env.VERCEL_OIDC_TOKEN || env.AI_GATEWAY_API_KEY
  if (token) l.push({ nome: 'vercel', url: GW, chave: token, modelo: () => [MODEL] })
  return l
}
const temImagem = messages => messages.some(m => Array.isArray(m.content))
/* tempo total de ~55 s: cada tentativa tem um teto, para sobrar tempo de cair no próximo provedor */
async function gateway(req, messages, max = 500) {
  const erros = [], t0 = Date.now(), pesado = max >= 2000
  const resta = () => 55000 - (Date.now() - t0)
  // rápido (chat, contador, micro-aula): Groq primeiro, responde em ~1 s.
  // pesado ou com imagem (PDF, fotos, explicação longa): Gemini primeiro, lê imagens e aguenta textos longos.
  const ordem = provedores(req), groqAntes = !pesado && !temImagem(messages)
  if (groqAntes) ordem.sort((a, b) => (b.nome === 'groq') - (a.nome === 'groq'))
  for (const p of ordem) {
    // a Groq gratuita não lê imagens: manda só o texto
    const msgs = p.nome === 'groq' && temImagem(messages) ? messages.map(m => Array.isArray(m.content) ? { ...m, content: m.content.filter(c => c.type === 'text').map(c => c.text).join('\n') } : m) : messages
    const url = p.url || p.base + '/chat/completions' // Gemini "pensa" antes de responder: precisa de folga
    for (const modelo of await p.modelo()) {
      if (resta() < 4000) break
      // modelos que "pensam" antes de responder (Gemini, gpt-oss) gastam tokens nisso: precisam de folga
      const pensa = p.folga || /gpt-oss|qwen3|deepseek-r1|reasoning/i.test(modelo)
      const tokens = pensa ? Math.max(4096, max * 3 + 1024) : max
      const ms = Math.min(resta(), p.nome === 'gemini' ? (pesado ? 45000 : 22000) : 20000)
      // modos rápidos: o Gemini pensa menos e responde bem mais rápido
      const extra = (p.nome === 'gemini' && !pesado) || /gpt-oss/i.test(modelo) ? { reasoning_effort: 'low' } : {}
      try { const r = await chamar(url, p.chave, modelo, msgs, tokens, p.json ? { type: 'json_object' } : null, ms, extra); falhas = erros.map(e => clip(e, 90)).join(' | '); return r }
      catch (e) {
        erros.push(e.message)
        // modo JSON recusado: tenta de novo sem ele (o app conserta o texto)
        if (e.status === 400 && /json|reasoning/i.test(e.message)) { try { return await chamar(url, p.chave, modelo, msgs, tokens, null, Math.min(resta(), 20000)) } catch (e2) { erros.push(e2.message) } }
        if (![429, 500, 502, 503, 504, 404].includes(e.status)) break // outros erros: não adianta trocar de modelo
      }
    }
  }
  throw new Error(erros.join(' | ') || 'nenhuma IA configurada')
}
/* pede JSON; se vier quebrado, tenta mais uma vez */
async function pedirJSON(req, messages, max) {
  const t0 = Date.now(), j = json(await gateway(req, messages, max))
  return j || (Date.now() - t0 < 20000 ? json(await gateway(req, messages, max)) : null)
}
let ultimaBruta = ''
function json(txt) {
  ultimaBruta = String(txt)
  const t = ultimaBruta.replace(/```(?:json)?/gi, '').trim()
  const m = t.match(/\{[\s\S]*\}/)
  if (m) { try { return JSON.parse(m[0]) } catch (e) { /* tenta consertar abaixo */ } }
  // resposta cortada no meio: fecha aspas, listas e chaves que ficaram abertas
  const ini = t.indexOf('{'); if (ini < 0) return null
  let x = t.slice(ini).replace(/,\s*$/, ''), pilha = [], str = false, esc = false
  for (const ch of x) { if (esc) { esc = false; continue } if (ch === '\\') { esc = true; continue } if (ch === '"') str = !str; else if (!str) { if (ch === '{' || ch === '[') pilha.push(ch === '{' ? '}' : ']'); else if (ch === '}' || ch === ']') pilha.pop() } }
  if (str) x += '"'
  x = x.replace(/,\s*$/, '').replace(/:\s*$/, ': null')
  try { return JSON.parse(x + pilha.reverse().join('')) } catch (e) { return null }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'use POST' })
  const t0 = Date.now(), json0 = res.json.bind(res)
  res.json = o => { try { res.setHeader('x-ritmo-ia', `${usado || '-'}; ${Date.now() - t0} ms`); if (falhas) res.setHeader('x-ritmo-falhas', encodeURIComponent(clip(falhas, 400))) } catch (e) {} return json0(o) }
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  try {
    if (b.modo === 'chat') {
      const hist = (b.historico || []).slice(-16).map(m => ({ role: m.r === 'ai' ? 'assistant' : 'user', content: clip(m.t, 1200) }))
      if (!hist.length || hist[hist.length - 1].role !== 'user') hist.push({ role: 'user', content: '(a pessoa acabou de abrir a conversa; não diga que ela abriu) ' + clip(b.abertura || 'Cumprimente do jeito dela e puxe algo útil: a matéria da vez, a próxima tarefa ou uma curiosidade rápida da área dela.', 900) })
      else if (b.abertura) hist[hist.length - 1].content += '\n\n(instrução do app para esta resposta, não mencione: ' + clip(b.abertura, 900) + ')'
      const msgs = [{ role: 'system', content: sistemaChat(b) }, ...hist]
      let out = await gateway(req, msgs, 400), j = json(out)
      if (!j?.resposta?.trim?.()) { out = await gateway(req, msgs, 400); j = json(out) } // veio vazio: mais uma vez
      j = j?.resposta ? j : { resposta: out.replace(/[{}"]/g, '').slice(0, 400), fatos: [], gostos: [] }
      return res.status(200).json(j)
    }
    if (b.modo === 'aula') {
      const sys = `Você escreve micro-aulas para um app de celular, em português do Brasil, para quem tem a atenção disputada pelo celular e prefere conteúdo curto e visual.
Responda SOMENTE com JSON: {"titulo":"chamativo, até 60 caracteres","gancho":"1 frase curiosa que prende","texto":"explicação clara em até 90 palavras, com um exemplo concreto","pontos":["3 ideias-chave curtas"],"pergunta":{"q":"pergunta de fixação","opcoes":["a","b","c"],"certa":0},"busca_video":"termos para buscar um vídeo curto sobre isso no YouTube"}`
      const user = `Tema: ${clip(b.topico, 120)}. Área da pessoa: ${clip(b.area, 80) || 'geral'}. Ela gosta de: ${clip((b.gostos || []).join(', '), 200)}. Se fizer sentido, use um exemplo ligado aos gostos dela. Nível: iniciante.`
      const j = await pedirJSON(req, [{ role: 'system', content: sys }, { role: 'user', content: user }], 700)
      if (!j) throw new Error('resposta inválida: ' + clip(ultimaBruta, 200))
      return res.status(200).json(j)
    }
    if (b.modo === 'explicar') {
      const sys = `Você é um professor particular, em português do Brasil, explicando para alguém que quer entender de verdade (não decorar).
Responda SOMENTE com JSON: {"titulo":"até 60 caracteres","texto":"explicação clara em 120 a 180 palavras, frases curtas, do mais simples para o mais complexo","exemplo":"um exemplo concreto do dia a dia, se possível ligado aos gostos da pessoa","pontos":["3 ideias-chave curtas"]}
Adapte o jeito de explicar ao que se sabe sobre como a pessoa aprende.`
      const user = `Tema: ${clip(b.tema, 120)} (matéria: ${clip(b.materia, 80)}).
Do material da pessoa: ${clip(b.resumo, 900)}
Conceitos do material: ${clip((b.conceitos || []).map(c => c.termo + ': ' + c.def).join(' | '), 1200)}
Área: ${clip(b.area, 80) || '?'}. Gosta de: ${clip((b.gostos || []).join(', '), 200) || '?'}.
Como ela aprende melhor (medido pelo app): ${clip(b.aprende, 300) || 'ainda não se sabe'}.`
      const j = await pedirJSON(req, [{ role: 'system', content: sys }, { role: 'user', content: user }], 900)
      if (!j) throw new Error('resposta inválida: ' + clip(ultimaBruta, 200))
      return res.status(200).json(j)
    }
    if (b.modo === 'estudo') {
      const sys = `Você é um professor particular que organiza estudos em blocos curtos e concretos, em português do Brasil.
Você recebe o conteúdo de um material de aula (texto extraído de PDF, Word, planilha, ou fotos/prints de slides e do quadro).
Interprete o conteúdo de verdade: entenda o assunto, corrija erros de leitura do OCR e explique de forma simples.
Responda SOMENTE com JSON válido:
{"materia":"nome curto da matéria","resumo":"3 a 5 frases explicando o conteúdo de forma simples",
"conceitos":[{"termo":"conceito-chave","def":"explicação curta e clara, 1 frase"}],
"topicos":[{"nome":"tópico","resumo":"1 frase","etapas":[{"texto":"ação concreta e física, ex: ler a seção X e anotar 3 palavras","min":10}]}],
"perguntas":[{"q":"pergunta de fixação sobre o conteúdo","opcoes":["a","b","c"],"certa":0,"exp":"por que essa é a certa, 1 frase"}],
"dica":"uma dica curta de como estudar esse conteúdo"}
Regras: 4 a 8 conceitos; 3 a 7 tópicos com 2 a 4 etapas de 5 a 25 min (primeira etapa bem fácil); 6 a 10 perguntas variadas (não só decoreba), com a posição da certa variando.`
      const texto = `Arquivo: ${clip(b.nome, 100)} (${clip(b.tipo, 20) || 'texto'})\nDias até a prova/entrega: ${b.dias || 'não informado'}\nÁrea da pessoa: ${clip(b.area, 80) || '?'}\nComo a pessoa aprende melhor (medido pelo app; adapte as etapas a isso): ${clip(b.aprende, 300) || 'ainda não se sabe'}\nConteúdo:\n${clip(b.texto, 16000) || '(sem texto: veja as imagens)'}`
      const imgs = (Array.isArray(b.imagens) ? b.imagens : []).filter(u => typeof u === 'string' && u.startsWith('data:image/') && u.length < 1_500_000).slice(0, 3)
      const content = imgs.length ? [{ type: 'text', text: texto }, ...imgs.map(url => ({ type: 'image_url', image_url: { url } }))] : texto
      const j = await pedirJSON(req, [{ role: 'system', content: sys }, { role: 'user', content }], 3500)
      if (!j) throw new Error('resposta inválida: ' + clip(ultimaBruta, 200))
      return res.status(200).json(j)
    }
    if (b.modo === 'contador') {
      const sys = `Você analisa um contador de hábito de um app de bem-estar, em português do Brasil, com tom de amigo (sem julgar, sem sermão).
Responda SOMENTE com JSON: {"analise":"2 a 3 frases sobre o padrão dos dias: tendência, dias fora da curva, relação com humor/XP se houver","dica":"1 frase com uma ação pequena e concreta para amanhã","meta_sugerida":número ou null}
Regras: use só os dados enviados, não invente. A meta sugerida deve ser alcançável a partir de onde a pessoa está (mudança gradual) e respeitar a referência oficial quando houver. Não dê conselho médico.`
      const user = `Contador: ${clip(b.nome, 40)} (${clip(b.unidade, 20)}). O app acha que ${b.direcao === 'mais' ? 'mais é melhor' : 'menos é melhor'} (${b.certeza || '?'}% de certeza). Meta/limite atual: ${b.meta ?? 'nenhum'}.
Referência: ${clip(b.referencia, 300) || 'nenhuma'}.
Correlação com humor+XP nos dados: ${b.efeito == null ? 'ainda sem dados suficientes' : Number(b.efeito).toFixed(2)}. Faixa ideal achada: ${b.faixa ? b.faixa.de + ' a ' + b.faixa.ate : 'nenhuma'}.
Últimos 14 dias (dia, valor, humor 1-5, XP): ${clip((b.dias || []).map(d => `${d.dia}: ${d.valor}, humor ${d.humor ?? '-'}, XP ${d.xp}`).join('; '), 900)}`
      const j = await pedirJSON(req, [{ role: 'system', content: sys }, { role: 'user', content: user }], 400)
      if (!j) throw new Error('resposta inválida: ' + clip(ultimaBruta, 200))
      return res.status(200).json(j)
    }
    return res.status(400).json({ erro: 'modo desconhecido' })
  } catch (e) {
    return res.status(503).json({ erro: String(e.message || e) })
  }
}
