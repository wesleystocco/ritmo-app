/* Limites e metas de referência, com a fonte de cada um. Não existe API
   gratuita com esses números, então eles vêm das recomendações publicadas
   pelas próprias organizações. A sugestão pessoal sai dos SEUS dados. */
import { totalDia, serie, direcao, fmt } from './contadores.js'

const sem = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const REFS = [
  [/agua|hidrat/, { tipo: 'meta', valor: 2000, un: 'ml', texto: 'Adultos: cerca de 2 L (mulheres) a 2,5 L (homens) de água por dia, somando o que vem da comida. Calor e exercício pedem mais.', fonte: 'EFSA, Autoridade Europeia de Segurança Alimentar' }],
  [/energetic/, { tipo: 'limite', valor: 2, un: 'latas', texto: 'Uma lata de 250 ml tem cerca de 80 mg de cafeína. Somando com café, o limite seguro de 400 mg por dia chega rápido.', fonte: 'EFSA' }],
  [/cafe|cafeina/, { tipo: 'limite', valor: 4, un: 'xícaras', texto: 'Até 400 mg de cafeína por dia é considerado seguro para adultos saudáveis: umas 4 xícaras de café coado.', fonte: 'FDA (EUA) e EFSA' }],
  [/sono|dormi/, { tipo: 'faixa', de: 7, ate: 9, un: 'h', texto: 'Adultos: de 7 a 9 horas por noite.', fonte: 'National Sleep Foundation e CDC (EUA)' }],
  [/passo/, { tipo: 'meta', valor: 8000, un: 'passos', texto: 'Para quem tem menos de 60 anos, o benefício cresce até uns 8 a 10 mil passos por dia.', fonte: 'The Lancet Public Health (2022), 15 estudos com 47 mil pessoas' }],
  [/exercic|treino|academia|musculac|corrid|caminh|bike|pedal|natac|esporte/, { tipo: 'meta', valor: 30, un: 'min', texto: '150 a 300 minutos de atividade moderada por semana (uns 30 min na maioria dos dias), mais exercício de força 2 vezes por semana.', fonte: 'OMS (2020)' }],
  [/refri|soda/, { tipo: 'limite', valor: 1, un: 'copos', texto: 'Uma lata de refrigerante tem cerca de 35 g de açúcar, mais que os 25 g ideais para o dia inteiro.', fonte: 'OMS' }],
  [/doce|acucar|chocolate|sobremesa|bala/, { tipo: 'limite', valor: 1, un: 'porções', texto: 'Açúcar adicionado abaixo de 10% das calorias do dia; o ideal é abaixo de 5% (cerca de 25 g, 6 colheres de chá).', fonte: 'OMS' }],
  [/alcool|cerveja|vinho|drink|dose|bebida alcool/, { tipo: 'limite', valor: 0, un: 'doses', texto: 'Não existe quantidade de álcool sem risco para a saúde. Quanto menos, melhor.', fonte: 'OMS (2023)' }],
  [/cigar|nicotin|vape|tabac|\bpod\b|fumar/, { tipo: 'limite', valor: 0, texto: 'Não existe quantidade segura de cigarro ou vape. Reduzir já ajuda, e o SUS oferece tratamento gratuito (Disque Saúde 136).', fonte: 'OMS e INCA' }],
  [/redes|tela|tiktok|instagram|scroll|reels|celular|youtube/, { tipo: 'limite', valor: null, texto: 'Não há limite oficial para adultos. O sinal de alerta é quando o uso atrapalha o sono, os estudos ou o humor. Defina o seu.', fonte: 'Sem número oficial' }],
  [/medit|respira/, { tipo: 'meta', valor: 10, un: 'min', texto: 'Não há dose oficial. Estudos com iniciantes costumam usar de 10 a 20 minutos por dia.', fonte: 'Prática comum em pesquisas' }],
  [/fruta|verdura|legume|salada/, { tipo: 'meta', valor: 5, un: 'porções', texto: 'Pelo menos 400 g de frutas, verduras e legumes por dia, cerca de 5 porções.', fonte: 'OMS' }],
]
export function referencia(c) {
  const n = sem(c.nome + ' ' + (c.modelo || ''))
  const r = REFS.find(([re]) => re.test(n))
  return r ? r[1] : null
}

/* sugestão pessoal: parte de onde você está, não de onde "deveria" estar */
const mediana = a => { const l = [...a].sort((x, y) => x - y); return l.length ? l[Math.floor(l.length / 2)] : 0 }
const arred = (v, p) => Math.max(p, Math.round(v / p) * p)
export function sugestao(s, c) {
  const d = direcao(s, c), ref = referencia(c)
  const ult = serie(c, 15).slice(0, 14).map(x => x.v).filter(v => v > 0)
  if (d.faixa) return { valor: d.faixa.ate, texto: `Seus dados mostram que você rende melhor entre ${fmt(c, d.faixa.de)} e ${fmt(c, d.faixa.ate)}.` }
  if (ult.length < 3) return ref?.valor != null && ref.un === c.unidade ? { valor: ref.valor, texto: 'Pela referência oficial. Com uns dias de registros eu ajusto para você.' } : null
  const m = mediana(ult), p = c.passo || 1
  if (d.dir === 'menos') {
    const alvo = arred(m * 0.85, p)
    return { valor: Math.min(alvo, m), texto: `Você costuma ficar em ${fmt(c, m)}. Baixar uns 15% por vez funciona melhor do que cortar tudo de uma vez.` }
  }
  const oficial = ref?.tipo === 'meta' && ref.un === c.unidade ? ref.valor : null
  if (oficial && m >= oficial) return { valor: oficial, texto: `Você já chega na referência (${fmt(c, oficial)}). Manter é o desafio.` }
  const alvo = arred(m * 1.2, p)
  return { valor: oficial ? Math.min(alvo, oficial) : alvo, texto: `Você costuma fazer ${fmt(c, m)}. Subir uns 20% é um passo que dá para manter.` }
}
export { totalDia }
