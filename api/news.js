/* Notícias por assunto (Google Notícias, em português). Sem chave. */
const ent = s => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim()
export default async function handler(req, res) {
  const q = String(req.query.q || 'tecnologia').slice(0, 80)
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:7d')}&hl=pt-BR&gl=BR&ceid=BR:pt-419`
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (RITMO app)' } })
    const xml = await r.text()
    const itens = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 10).map(m => {
      const g = tag => { const x = m[1].match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`)); return x ? ent(x[1]) : '' }
      const titulo = g('title'), fonte = g('source')
      return { titulo: fonte && titulo.endsWith(' - ' + fonte) ? titulo.slice(0, -(fonte.length + 3)) : titulo, link: g('link'), fonte, data: g('pubDate') }
    }).filter(i => i.titulo && i.link)
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600')
    return res.status(200).json({ q, itens })
  } catch (e) {
    return res.status(200).json({ q, itens: [], erro: String(e.message || e) })
  }
}
