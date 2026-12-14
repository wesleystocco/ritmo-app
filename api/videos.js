/* Vídeos curtos por assunto, para o Feed tocar dentro do app.
   Lê a página pública de busca do YouTube (sem chave) e devolve só id,
   título, canal e duração. Os vídeos tocam pelo player oficial (embed). */
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
// sp: EgIQCQ== = só Shorts; EgIYAQ== = vídeos com menos de 4 min
const FILTRO = { shorts: 'EgIQCQ%3D%3D', curtos: 'EgIYAQ%3D%3D' }

// idioma pelo título: 'pt', 'en' ou 'visual' (quase sem palavras, só hashtag/emoji)
const PT = new Set('de do da dos das que como em para pra você voce vc não nao é o a os as um uma isso esse essa com no na nos nas aprenda entenda explicado explicando minutos segundos melhor melhores fazer jeito porque quando ele ela eu meu minha seu sua sobre até ate mais muito vai tudo aqui agora nunca sempre primeiro jogo jogos'.split(' '))
const EN = new Set('the and you your how what this that with for is in to of my why best learn every never when this it its are was will can do does get make just only from about who most into'.split(' '))
function idioma(t) {
  const limpo = t.replace(/#[\w\u00C0-\u017F]+/g, ' ').replace(/[^\p{L}\s']/gu, ' ').toLowerCase()
  const w = limpo.split(/\s+/).filter(Boolean)
  if (w.length < 3) return 'visual'
  let pt = /[ãõçâêôáéíóú]/.test(limpo) ? 2 : 0, en = 0
  for (const x of w) { if (PT.has(x)) pt++; if (EN.has(x)) en++ }
  return pt >= en && pt > 0 ? 'pt' : en > pt ? 'en' : 'visual'
}

function dados(html) {
  const i = html.indexOf('var ytInitialData = ')
  if (i < 0) return null
  const ini = i + 'var ytInitialData = '.length
  const fim = html.indexOf(';</script>', ini)
  try { return JSON.parse(html.slice(ini, fim)) } catch (e) { return null }
}
function coletar(no, out, vistos) {
  if (!no || typeof no !== 'object' || out.length >= 40) return
  if (Array.isArray(no)) { for (const x of no) coletar(x, out, vistos); return }
  const v = no.videoRenderer
  if (v && v.videoId && !vistos.has(v.videoId)) {
    vistos.add(v.videoId)
    const dur = v.lengthText?.simpleText || ''
    const seg = dur.split(':').reduce((a, x) => a * 60 + (+x || 0), 0)
    if (!v.badges?.some(b => /AO VIVO|LIVE/i.test(JSON.stringify(b))) && dur && seg <= 600)
      out.push({ id: v.videoId, titulo: v.title?.runs?.map(r => r.text).join('') || '', canal: v.ownerText?.runs?.[0]?.text || '', dur, seg, vertical: false })
  }
  const s = no.shortsLockupViewModel
  if (s) {
    const id = (s.entityId || '').replace('shorts-shelf-item-', '') || s.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId
    if (id && /^[\w-]{11}$/.test(id) && !vistos.has(id)) {
      vistos.add(id)
      out.push({ id, titulo: s.overlayMetadata?.primaryText?.content || s.accessibilityText || '', canal: '', dur: '', seg: 45, vertical: true })
    }
  }
  for (const k in no) if (k !== 'videoRenderer' && k !== 'shortsLockupViewModel') coletar(no[k], out, vistos)
}

export default async function handler(req, res) {
  const q = String(req.query.q || 'curiosidades').slice(0, 100)
  const tipo = req.query.tipo === 'curtos' ? 'curtos' : 'shorts'
  const lang = String(req.query.hl || 'pt-BR').slice(0, 5)
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=${FILTRO[tipo]}&hl=${lang}&gl=BR`
    const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': lang + ',pt;q=0.9,en;q=0.8', Cookie: 'CONSENT=YES+1; SOCS=CAI' } })
    const j = dados(await r.text())
    const out = []
    if (j) coletar(j, out, new Set())
    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400')
    const spam = /\bad review\b|\bads?\b|anúncio|patrocinado|sponsored|download now|baixe agora/i
    return res.status(200).json({ q, itens: out.filter(v => !spam.test(v.titulo)).map(v => ({ ...v, lang: idioma(v.titulo) })).slice(0, 20) })
  } catch (e) {
    return res.status(200).json({ q, itens: [], erro: String(e.message || e) })
  }
}
