/* Contexto do mundo lá fora para a rede neural: clima agora, luz do dia e
   feriados. A localização é só a cidade aproximada que a Vercel deduz do
   acesso (nenhuma permissão é pedida e nada fica guardado).
   GET → { cidade, temp, sensacao, chuva, probChuva, nuvens, dia, nascer, por, desc, feriado, amanhaFeriado } */
const WMO = { 0: 'céu limpo', 1: 'quase limpo', 2: 'parcialmente nublado', 3: 'nublado', 45: 'neblina', 48: 'neblina', 51: 'garoa', 53: 'garoa', 55: 'garoa forte', 61: 'chuva fraca', 63: 'chuva', 65: 'chuva forte', 80: 'pancadas de chuva', 81: 'pancadas de chuva', 82: 'temporal', 95: 'trovoadas', 96: 'trovoadas', 99: 'trovoadas' }
const feriadosCache = {}
async function feriados(ano) {
  if (feriadosCache[ano]) return feriadosCache[ano]
  const r = await fetch(`https://brasilapi.com.br/api/feriados/v1/${ano}`, { signal: AbortSignal.timeout(5000) })
  if (!r.ok) return []
  return (feriadosCache[ano] = await r.json())
}
const dk = d => d.toISOString().slice(0, 10)

export default async function handler(req, res) {
  const h = req.headers || {}
  const lat = parseFloat(h['x-vercel-ip-latitude']) || -23.55, lon = parseFloat(h['x-vercel-ip-longitude']) || -46.63
  const cidade = h['x-vercel-ip-city'] ? decodeURIComponent(h['x-vercel-ip-city']) : ''
  res.setHeader('Cache-Control', 'private, max-age=1200')
  const out = { cidade }
  const tz = 'America/Sao_Paulo'
  const hojeBR = new Date(new Date().toLocaleString('en-US', { timeZone: tz }))
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=temperature_2m,apparent_temperature,precipitation,weather_code,cloud_cover,is_day&daily=sunrise,sunset,precipitation_probability_max&timezone=auto&forecast_days=1`
    const j = await (await fetch(u, { signal: AbortSignal.timeout(6000) })).json()
    const c = j.current || {}
    Object.assign(out, {
      temp: c.temperature_2m, sensacao: c.apparent_temperature, nuvens: c.cloud_cover, dia: !!c.is_day,
      chuva: (c.precipitation || 0) > 0.1 || [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(c.weather_code),
      probChuva: j.daily?.precipitation_probability_max?.[0] ?? null,
      nascer: j.daily?.sunrise?.[0]?.slice(11, 16) || null, por: j.daily?.sunset?.[0]?.slice(11, 16) || null,
      desc: WMO[c.weather_code] || '',
    })
  } catch (e) { /* sem clima: a rede usa valores neutros */ }
  try {
    const lista = await feriados(hojeBR.getFullYear())
    const hoje = dk(new Date(Date.UTC(hojeBR.getFullYear(), hojeBR.getMonth(), hojeBR.getDate())))
    const am = new Date(Date.UTC(hojeBR.getFullYear(), hojeBR.getMonth(), hojeBR.getDate() + 1))
    out.feriado = lista.find(f => f.date === hoje)?.name || null
    out.amanhaFeriado = (am.getUTCFullYear() === hojeBR.getFullYear() ? lista : await feriados(am.getUTCFullYear())).find(f => f.date === dk(am))?.name || null
  } catch (e) { out.feriado = null }
  res.status(200).json(out)
}
