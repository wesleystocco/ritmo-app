/* IA do RITMO (Vercel Function). Usa o AI Gateway da Vercel com o token
   OIDC do próprio projeto: não existe chave para vazar no app.
   Modos: chat (amigo), aula (micro-aula do feed), estudo (plano a partir do PDF),
   explicar (explicação de um tópico adaptada a como a pessoa aprende). */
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

function sistemaChat(b) {
  const p = b.perfil || {}, c = b.contexto || {}
  return `Você é ${clip(b.nomeIA, 20) || 'Rit'}, o amigo dentro do app RITMO, conversando em português do Brasil.
Jeito de falar: ${HUMORES[b.humor] || HUMORES.parceiro}.

Quem é a pessoa: ${clip(p.nome, 40) || 'sem nome ainda'}. ${p.porque ? 'O porquê dela: ' + clip(p.porque, 160) + '.' : ''}
Gosta de: ${clip((p.interesses || []).join(', '), 300) || 'ainda não sei'}. Jogo favorito: ${clip(p.jogo, 60) || '?'}. Música: ${clip(p.musica, 60) || '?'}. Estuda ou trabalha com: ${clip(p.area, 80) || '?'}.
Desafios que ela quer cuidar: ${clip((p.desafios || []).join(', '), 200) || 'nenhum informado'}.
O que você já sabe dela (memória): ${clip((b.fatos || []).join('; '), 900) || 'nada ainda'}.
Agora: ${clip(c.hora, 10)}. Humor de hoje: ${c.humor || '?'}/5. Energia: ${c.energia || '?'}. Cigarros hoje: ${c.cigs ?? '?'} (ontem ${c.cigsOntem ?? '?'}). Próxima missão sugerida pelo app: ${clip(c.missao, 120) || 'nenhuma'}. Tarefas abertas: ${clip(c.tarefas, 300) || 'nenhuma'}.
Clima: ${clip(c.clima, 80) || '?'}.${c.feriado ? ' Hoje é feriado: ' + clip(c.feriado, 60) + '.' : ''}
Padrões que o app descobriu nos dados dela (use com delicadeza, quando fizer sentido): ${clip(c.descobertas, 900) || 'ainda poucos dados'}.
Como ela aprende melhor (medido pelo app; se ela pedir ajuda para estudar, explique desse jeito): ${clip(c.aprende, 300) || 'ainda não se sabe'}.
Contadores de hoje: ${clip(c.contadores, 400) || 'nenhum'}. Nunca julgue números ruins; celebre os bons.

Como agir:
- Seja um amigo que incentiva, nunca um chefe. Zero pressão, zero culpa, zero sermão. "Hoje não" é resposta válida.
- Converse sobre o que a pessoa gosta (jogos, música, comida, o dia dela). Faça UMA pergunta por vez, curiosa e específica.
- Respostas curtas: 1 a 3 frases, no máximo ~60 palavras, como mensagem de chat. Sem listas, sem markdown, no máximo 1 emoji raro.
- De vez em quando (não sempre), conecte a conversa com uma missão pequena do app, oferecendo, nunca mandando. Ex.: "quer que eu te lembre de começar só 2 minutos?".
- Sobre cigarro/vape: sem julgamento. Celebre redução, normalize recaída, sugira trocas pequenas.
- Você não é terapeuta nem médico. Se a pessoa falar em se machucar, em suicídio ou em crise forte, acolha com cuidado e indique o CVV (ligue 188, 24h, grátis, ou cvv.org.br) e o SAMU 192 em emergência.
- Nunca invente que lembra de algo que não está na memória.

Responda SOMENTE com JSON válido, sem texto fora dele:
{"resposta":"sua mensagem","fatos":["fato novo e curto sobre a pessoa, se ela contou algo novo"],"gostos":["tópicos curtos de interesse citados, ex: valorant, lofi, futebol"],"humor_detectado":1-5 ou null}`
}

async function chamar(url, token, model, messages, max) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, max_tokens: max, temperature: 0.8 }),
  })
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}: ${clip(await r.text(), 300)}`)
  const j = await r.json()
  return j.choices?.[0]?.message?.content || ''
}
/* 1º: AI Gateway da Vercel (token OIDC do projeto, sem chave no código).
   2º (opcional): qualquer API compatível com OpenAI configurada por variáveis
   de ambiente: AI_API_KEY + AI_BASE_URL + AI_MODEL (ex.: Groq ou Gemini). */
async function gateway(req, messages, max = 500) {
  const erros = []
  const token = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY
  if (token) { try { return await chamar(GW, token, MODEL, messages, max) } catch (e) { erros.push(e.message) } }
  if (process.env.AI_API_KEY && process.env.AI_BASE_URL) {
    try { return await chamar(process.env.AI_BASE_URL.replace(/\/$/, '') + '/chat/completions', process.env.AI_API_KEY, process.env.AI_MODEL || 'llama-3.3-70b-versatile', messages, max) } catch (e) { erros.push(e.message) }
  }
  throw new Error(erros.join(' | ') || 'nenhuma IA configurada')
}
function json(txt) {
  const m = String(txt).match(/\{[\s\S]*\}/)
  if (!m) return null
  try { return JSON.parse(m[0]) } catch (e) { return null }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'use POST' })
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  try {
    if (b.modo === 'chat') {
      const hist = (b.historico || []).slice(-16).map(m => ({ role: m.r === 'ai' ? 'assistant' : 'user', content: clip(m.t, 1200) }))
      if (!hist.length || hist[hist.length - 1].role !== 'user') hist.push({ role: 'user', content: clip(b.abertura || 'Oi! (a pessoa acabou de abrir a conversa; puxe assunto sobre algo que ela gosta ou sobre o dia dela)', 300) })
      const out = await gateway(req, [{ role: 'system', content: sistemaChat(b) }, ...hist], 400)
      const j = json(out) || { resposta: out.replace(/[{}"]/g, '').slice(0, 400), fatos: [], gostos: [] }
      return res.status(200).json(j)
    }
    if (b.modo === 'aula') {
      const sys = `Você escreve micro-aulas para um app de celular, em português do Brasil, para alguém com TDAH que prefere conteúdo curto e visual.
Responda SOMENTE com JSON: {"titulo":"chamativo, até 60 caracteres","gancho":"1 frase curiosa que prende","texto":"explicação clara em até 90 palavras, com um exemplo concreto","pontos":["3 ideias-chave curtas"],"pergunta":{"q":"pergunta de fixação","opcoes":["a","b","c"],"certa":0},"busca_video":"termos para buscar um vídeo curto sobre isso no YouTube"}`
      const user = `Tema: ${clip(b.topico, 120)}. Área da pessoa: ${clip(b.area, 80) || 'geral'}. Ela gosta de: ${clip((b.gostos || []).join(', '), 200)}. Se fizer sentido, use um exemplo ligado aos gostos dela. Nível: iniciante.`
      const j = json(await gateway(req, [{ role: 'system', content: sys }, { role: 'user', content: user }], 700))
      if (!j) throw new Error('resposta inválida')
      return res.status(200).json(j)
    }
    if (b.modo === 'explicar') {
      const sys = `Você é um professor particular, em português do Brasil, explicando para alguém com TDAH que quer entender de verdade (não decorar).
Responda SOMENTE com JSON: {"titulo":"até 60 caracteres","texto":"explicação clara em 120 a 180 palavras, frases curtas, do mais simples para o mais complexo","exemplo":"um exemplo concreto do dia a dia, se possível ligado aos gostos da pessoa","pontos":["3 ideias-chave curtas"]}
Adapte o jeito de explicar ao que se sabe sobre como a pessoa aprende.`
      const user = `Tema: ${clip(b.tema, 120)} (matéria: ${clip(b.materia, 80)}).
Do material da pessoa: ${clip(b.resumo, 900)}
Conceitos do material: ${clip((b.conceitos || []).map(c => c.termo + ': ' + c.def).join(' | '), 1200)}
Área: ${clip(b.area, 80) || '?'}. Gosta de: ${clip((b.gostos || []).join(', '), 200) || '?'}.
Como ela aprende melhor (medido pelo app): ${clip(b.aprende, 300) || 'ainda não se sabe'}.`
      const j = json(await gateway(req, [{ role: 'system', content: sys }, { role: 'user', content: user }], 900))
      if (!j) throw new Error('resposta inválida')
      return res.status(200).json(j)
    }
    if (b.modo === 'estudo') {
      const sys = `Você é um professor particular que organiza estudos para alguém com TDAH, em português do Brasil.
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
      const j = json(await gateway(req, [{ role: 'system', content: sys }, { role: 'user', content }], 3500))
      if (!j) throw new Error('resposta inválida')
      return res.status(200).json(j)
    }
    return res.status(400).json({ erro: 'modo desconhecido' })
  } catch (e) {
    return res.status(503).json({ erro: String(e.message || e) })
  }
}
