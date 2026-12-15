/* Painel da tela Hoje: uma grade de até 4x4 cards que cada pessoa monta.
   Quem não fuma não vê cigarro; quem só quer água e estudo vê só isso. */
import { update, getState } from './store.js'

export const PAINEL_MAX = 16
export const ATALHOS = {
  'nav:amigo': { nome: 'Amigo', ic: 'chat', cor: 't-violet', tab: 'amigo' },
  'nav:pomodoro': { nome: 'Pomodoro', ic: 'lu:Timer', cor: 't-red', tab: 'foco' },
  'nav:estudos': { nome: 'Estudos', ic: 'book', cor: 't-blue', tab: 'estudos', back: 'hoje' },
  'nav:feed': { nome: 'Feed', ic: 'feed', cor: 't-pink', tab: 'feed' },
  'nav:sons': { nome: 'Sons', ic: 'headphones', cor: 't-slate', tab: 'sons', back: 'hoje' },
  'nav:rotinas': { nome: 'Rotinas', ic: 'repeat', cor: 't-green', tab: 'rotinas', back: 'hoje' },
  'nav:jornada': { nome: 'Jornada', ic: 'mountain', cor: 't-red', tab: 'jornada', back: 'hoje' },
  'nav:lista': { nome: 'Lista', ic: 'list', cor: 't-teal', tab: 'lista' },
  'nav:contadores': { nome: 'Contadores', ic: 'lu:ListTodo', cor: 't-amber', tab: 'contadores', back: 'hoje' },
  'info:humor': { nome: 'Humor', ic: 'lu:Smile', cor: 't-amber' },
  'info:dia': { nome: 'Meu dia', ic: 'lu:CalendarCheck', cor: 't-green' },
  'info:clima': { nome: 'Clima', ic: 'lu:Sun', cor: 't-teal' },
  cig: { nome: 'Cigarros', ic: 'lu:Cigarette', cor: 't-quiz' },
}
export function painelPadrao(s) {
  const l = []
  if (s.perfil.desafios.includes('nicotina') || s.cig.logs.length) l.push('cig')
  ;(s.contadores || []).filter(c => c.fixo !== false).forEach(c => l.push('ct:' + c.id))
  l.push('nav:pomodoro', 'nav:amigo', 'nav:estudos', 'nav:feed', 'info:humor', 'info:dia', 'nav:rotinas', 'nav:sons', 'nav:jornada', 'nav:lista')
  return l.slice(0, PAINEL_MAX)
}
export const addPainel = id => update(d => { if (!d.painel.includes(id) && d.painel.length < PAINEL_MAX) d.painel.push(id) })
export const tiraPainel = id => update(d => { d.painel = d.painel.filter(x => x !== id) })
export function moverPainel(de, para) {
  update(d => { if (para < 0 || para >= d.painel.length) return; const [x] = d.painel.splice(de, 1); d.painel.splice(para, 0, x) })
}
/* tira do painel o que não existe mais (contador removido em outro aparelho) */
export function limparPainel(s) {
  const ids = new Set((s.contadores || []).map(c => 'ct:' + c.id))
  return (s.painel || []).filter(x => x.startsWith('ct:') ? ids.has(x) : !!ATALHOS[x])
}
export const painelCheio = () => getState().painel.length >= PAINEL_MAX
