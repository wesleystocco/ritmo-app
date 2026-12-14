/* Ponte com o Moodle da faculdade/escola (API oficial do app Moodle Mobile).
   POST { acao: 'login', site, usuario, senha } → { token }   (a senha não é guardada)
   POST { acao: 'sync', site, token }           → { site, cursos, eventos }
   O token fica só no celular da pessoa. */
const ok = u => {
  try {
    const x = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u)
    if (x.protocol !== 'https:') return null
    const h = x.hostname
    // não deixa usar a ponte para endereços internos
    if (/^(localhost|0\.|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)|\.local$|\.internal$|^\[|^[\d.]+$/.test(h)) return null
    return (x.origin + x.pathname).replace(/\/(login\/index\.php|my\/?|index\.php)?$/, '').replace(/\/$/, '')
  } catch { return null }
}
async function ws(site, token, fn, params = {}) {
  const body = new URLSearchParams({ wstoken: token, wsfunction: fn, moodlewsrestformat: 'json' })
  for (const [k, v] of Object.entries(params)) body.append(k, String(v))
  const r = await fetch(site + '/webservice/rest/server.php', { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: AbortSignal.timeout(15000) })
  const j = await r.json()
  if (j && j.exception) { const e = new Error(j.message || j.errorcode); e.code = j.errorcode; throw e }
  return j
}
const MSG = {
  invalidlogin: 'Usuário ou senha incorretos.',
  enablewsdescription: 'Sua instituição não liberou o acesso pelo app Moodle. Tente entrar com a chave (token).',
  servicenotavailable: 'Sua instituição não liberou o acesso pelo app Moodle. Tente entrar com a chave (token).',
  invalidtoken: 'A chave expirou. Conecte de novo.',
  accessexception: 'A chave não tem permissão para isso.',
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ erro: 'use POST' })
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  const site = ok(String(b.site || ''))
  if (!site) return res.status(400).json({ erro: 'Endereço do Moodle inválido. Use o endereço https do site (ex.: ava.suafaculdade.edu.br).' })
  try {
    if (b.acao === 'login') {
      const body = new URLSearchParams({ username: String(b.usuario || ''), password: String(b.senha || ''), service: 'moodle_mobile_app' })
      const r = await fetch(site + '/login/token.php', { method: 'POST', body, signal: AbortSignal.timeout(15000) })
      const j = await r.json().catch(() => null)
      if (!j) return res.status(502).json({ erro: 'Não achei um Moodle nesse endereço.' })
      if (!j.token) return res.status(401).json({ erro: MSG[j.errorcode] || j.error || 'Não consegui entrar.' })
      return res.status(200).json({ token: j.token, site })
    }
    if (b.acao === 'sync') {
      const token = String(b.token || '')
      const info = await ws(site, token, 'core_webservice_get_site_info')
      const cursos = (await ws(site, token, 'core_enrol_get_users_courses', { userid: info.userid }) || [])
        .filter(c => !c.hidden && (!c.enddate || c.enddate * 1000 > Date.now() - 30 * 86400e3)).slice(0, 15)
      const out = []
      for (const c of cursos) {
        let topicos = []
        try {
          const sec = await ws(site, token, 'core_course_get_contents', { courseid: c.id })
          topicos = sec.filter(x => x.visible !== 0 && (x.modules || []).length).map(x => ({ nome: String(x.name || '').replace(/<[^>]+>/g, '').trim(), itens: (x.modules || []).filter(m => m.visible !== 0).slice(0, 6).map(m => String(m.name).replace(/<[^>]+>/g, '').trim()) })).filter(x => x.nome).slice(0, 10)
        } catch { /* curso sem permissão de leitura do conteúdo */ }
        out.push({ id: c.id, nome: String(c.fullname || c.shortname).replace(/<[^>]+>/g, '').trim(), topicos })
      }
      let eventos = []
      try {
        const ev = await ws(site, token, 'core_calendar_get_action_events_by_timesort', { timesortfrom: Math.floor(Date.now() / 1000) - 86400, timesortto: Math.floor(Date.now() / 1000) + 45 * 86400, limitnum: 50 })
        eventos = (ev.events || []).map(e => ({ id: e.id, nome: String(e.activityname || e.name).replace(/<[^>]+>/g, '').trim(), curso: e.course?.fullname || '', quando: e.timesort * 1000, tipo: e.modulename || '', url: e.url || '' }))
      } catch { /* versões antigas do Moodle */ }
      return res.status(200).json({ site: { nome: info.sitename, usuario: info.firstname || info.fullname }, cursos: out, eventos })
    }
    return res.status(400).json({ erro: 'ação desconhecida' })
  } catch (e) {
    return res.status(e.code === 'invalidtoken' ? 401 : 502).json({ erro: MSG[e.code] || 'O Moodle não respondeu: ' + String(e.message || e).slice(0, 120) })
  }
}
