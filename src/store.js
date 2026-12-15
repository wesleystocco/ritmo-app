import { useSyncExternalStore } from 'react'
import { newBrain, migrateBrain, newTaste, migrateTaste } from './brain.js'
import { novoAprender } from './aprendizagem.js'
import { painelPadrao, limparPainel } from './painel.js'
import { registrarIcone } from './icones.js'

/* ---------- datas ---------- */
export const dayKey = (d = new Date()) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
export const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return dayKey(d) }
export const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }
export const toMin = h => { if (!h) return null; const [a, b] = h.split(':').map(Number); return a * 60 + b }
export const periodoAtual = () => { const h = new Date().getHours(); return h < 12 ? 'manhã' : h < 18 ? 'tarde' : 'noite' }
export const PER_ORD = { 'manhã': 0, 'tarde': 1, 'noite': 2 }
export const uid = () => Math.random().toString(36).slice(2, 9)

/* ---------- catálogos ---------- */
export const CATS = { Conhecimento: '#4F6FA8', 'Saúde': '#2F7D5E', Carreira: '#B0702F', Disciplina: '#6E539C', Descanso: '#B95679' }
export const ENERGY = {
  1: { nome: 'Baixa', sub: 'Modo essencial', meta: 30, max: 5, desc: 'Higiene, comer e 1 coisa importante, na versão mínima.' },
  2: { nome: 'Normal', sub: 'Dia padrão', meta: 80, max: 25, desc: 'Rotinas, trabalho, 1 bloco de estudo e pausas.' },
  3: { nome: 'Alta', sub: 'Dia cheio', meta: 120, max: 50, desc: 'Tudo do normal + o que ficou adiado + projeto pessoal.' },
}
export const LEVELS = ['Andarilho', 'Explorador', 'Ranger', 'Guardião', 'Cartógrafo', 'Sábio', 'Mestre', 'Lenda']
export const level = xp => Math.floor(xp / 500) + 1
export const levelName = l => LEVELS[Math.min(l - 1, LEVELS.length - 1)]

/* Desafios: cada pessoa marca os seus. Cada um vira um botão no "Travei". */
export const DESAFIOS = {
  feed:     { nome: 'Redes sociais / feed', sos: 'Preso no feed', tipo: 'feed' },
  nicotina: { nome: 'Nicotina / vape', sos: 'Vontade de nicotina', tipo: 'urge', coisa: 'nicotina',
              dicas: ['Beber um copo de água gelada', 'Sair do lugar onde você costuma fumar', 'Mascar chiclete ou bala', 'Respirar fundo 5 vezes'],
              ajuda: 'O SUS oferece tratamento gratuito para parar de fumar, inclusive com remédios. O Disque Saúde 136 orienta onde procurar.' },
  jogos:    { nome: 'Jogar mais do que queria', sos: 'Não consigo parar de jogar', tipo: 'urge', coisa: 'continuar jogando',
              dicas: ['Salvar o jogo e levantar', 'Colocar um alarme de 10 minutos para a última partida', 'Beber água e olhar pela janela'] },
  compras:  { nome: 'Compras por impulso', sos: 'Vontade de comprar', tipo: 'urge', coisa: 'comprar',
              dicas: ['Deixar no carrinho por 24 horas', 'Escrever para que você quer isso', 'Fechar o app de compras agora'] },
  alcool:   { nome: 'Álcool', sos: 'Vontade de beber', tipo: 'urge', coisa: 'beber',
              dicas: ['Trocar por uma bebida sem álcool', 'Mandar mensagem para alguém de confiança', 'Comer algo agora'],
              ajuda: 'Os CAPS AD do SUS atendem de graça. Grupos como os Alcoólicos Anônimos também ajudam.' },
  comida:   { nome: 'Comer por ansiedade', sos: 'Vontade de beliscar', tipo: 'urge', coisa: 'comer sem fome',
              dicas: ['Beber um copo de água e esperar 5 minutos', 'Perguntar: é fome ou é ansiedade?', 'Dar uma volta curta'] },
  adulto:   { nome: 'Conteúdo adulto', sos: 'Vontade de abrir conteúdo adulto', tipo: 'urge', coisa: 'abrir esse conteúdo',
              dicas: ['Sair do quarto agora', 'Tomar um banho frio rápido', 'Deixar o celular em outro cômodo'] },
  noite:    { nome: 'Celular até tarde', sos: 'Não consigo largar o celular', tipo: 'urge', coisa: 'ficar no celular',
              dicas: ['Colocar o celular para carregar longe da cama', 'Ligar o modo noturno', 'Ler 2 páginas de um livro'] },
  procrast: { nome: 'Procrastinação', sos: 'Travado para começar', tipo: 'travado' },
}

/* ---------- estado ---------- */
const KEY = 'ritmo-app-v1'
function seed() {
  const tm = addDays(1)
  const T = o => Object.assign({ id: uid(), status: 'aberta', vezesAdiada: 0, etapas: [], combo: '', horario: '', prazo: '', retomou: '' }, o)
  const E = (texto, dur) => ({ id: uid(), texto, dur, feita: false })
  return {
    v: 1, day: dayKey(), energy: null, dayXp: 0, goalHit: false, xpTotal: 0, saldo: 0,
    perfil: { nome: '', porque: '', desafios: [], extras: [], cronotipo: 'neutro', estiloInicial: 'gentil', onboarded: false },
    prefs: { tema: 'aurora', texto: 'normal', calmo: false, quietIni: '23:00', quietFim: '07:00', maxNotif: 8, nudges: true },
    attrs: { Conhecimento: 0, 'Saúde': 0, Carreira: 0, Disciplina: 0, Descanso: 0 },
    tasks: [
      T({ titulo: 'Estudar 25 minutos', categoria: 'Conhecimento', prioridade: 3, duracao: 25, passo: 'Abrir o material e escolher um tópico', versaoMinima: 'Ler só os títulos do material',
          etapas: [E('Abrir o material e escolher um tópico', 3), E('Ler o tópico uma vez, sem anotar', 10), E('Escrever 3 coisas que você lembra', 7), E('Conferir o que faltou', 5)] }),
      T({ titulo: 'Organizar a semana', categoria: 'Disciplina', prioridade: 2, prazo: tm, duracao: 15, passo: 'Abrir o calendário do celular', versaoMinima: 'Anotar só o compromisso mais importante' }),
      T({ titulo: 'Arrumar a mesa', categoria: 'Disciplina', prioridade: 1, duracao: 10, passo: 'Tirar 3 coisas de cima da mesa', versaoMinima: 'Tirar só 1 coisa da mesa', combo: 'com uma música que você gosta' }),
      T({ titulo: 'Caminhar um pouco', categoria: 'Saúde', prioridade: 1, duracao: 15, passo: 'Calçar o tênis', versaoMinima: 'Dar uma volta no quarteirão' }),
      T({ titulo: 'Descansar de verdade', categoria: 'Descanso', prioridade: 1, duracao: 20, passo: 'Deixar o celular em outro lugar', versaoMinima: '5 minutos de olhos fechados' }),
    ],
    rotinas: [
      { id: uid(), nome: 'Rotina da manhã', periodo: 'manhã', ancora: 'Ao desligar o despertador', horario: '07:00', ativa: true, categoria: 'Saúde',
        itens: [E('Levantar da cama', 1), E("Beber um copo d'água", 1), E('Escovar os dentes', 3), E('Banho rápido', 10), E('Passar hidratante', 2), E('Café da manhã', 10)] },
      { id: uid(), nome: 'Pausa da tarde', periodo: 'tarde', ancora: 'Depois do almoço', horario: '13:30', ativa: true, categoria: 'Saúde',
        itens: [E('Levantar e alongar', 2), E('Beber água', 1), E('Olhar pela janela 1 minuto', 1)] },
      { id: uid(), nome: 'Rotina da noite', periodo: 'noite', ancora: 'Depois do jantar', horario: '22:00', ativa: true, categoria: 'Saúde',
        itens: [E('Se arrumar para dormir ouvindo algo que você gosta', 5), E('Escovar os dentes', 3), E('Celular carregando longe da cama', 1)] },
    ],
    recompensas: [
      { id: uid(), nome: '15 min de redes sociais sem culpa', custo: 50 },
      { id: uid(), nome: 'Um lanche favorito', custo: 50 },
      { id: uid(), nome: 'Uma sessão de jogo', custo: 150 },
      { id: uid(), nome: 'Um episódio de série', custo: 150 },
      { id: uid(), nome: 'Algo comprado ou uma saída especial', custo: 500 },
    ],
    menu: { petiscos: ['Alongar 2 minutos', 'Uma música favorita no volume alto', 'Copo de água gelada', 'Ir até a janela ou sair na porta', 'Rabiscar no papel'] },
    eventos: [], skip: {}, snooze: {}, focus: null, sound: 'off',
    brain: newBrain(),
    notif: { day: dayKey(), enviadas: 0, last: 0, pending: null, avisados: {} },
  }
}
/* campos novos (versão 2): amigo IA, feed, cigarros, estudos, gostos */
export const DEF = () => ({
  sobre: { interesses: [], area: '', jogo: '', musica: '', comida: '', objetivos: [], aprender: [] },
  amigo: { humor: 'parceiro', nome: 'Rit', msgs: [], fatos: [], ultima: 0 },
  cig: { logs: [], meta: 0, preco: 12, porMaco: 20, tipo: 'cigarro' },
  estudos: { materias: [], sessoes: [] },
  feed: { day: dayKey(), vistos: 0, seg: 0, dose: 0.45, salvos: [], estudados: 0, cache: {}, vids: [], quizFeitos: [], acertos: 0 },
  desejos: [],
  moodle: null,
  climaDias: {},
  contadores: [],
  aprender: novoAprender(),
  pomo: { foco: 25, pausa: 5, longa: 15, ciclos: 4, agenda: [], avisados: {} },
  iconesExtras: {},
  humorHoje: null,
  taste: newTaste(),
})
export function migrate(s) {
  const d = DEF()
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k]
  ;['sobre', 'amigo', 'cig', 'estudos', 'feed'].forEach(g => { for (const k of Object.keys(d[g])) if (s[g][k] === undefined) s[g][k] = d[g][k] })
  if (s.prefs.volume == null) s.prefs.volume = 0.7
  // v3: novo visual (sai o verde como padrão) e feed com mais estudo
  if (!s.prefs.v3) { s.prefs.v3 = true; if (s.prefs.tema === 'floresta') s.prefs.tema = 'aurora'; s.feed.dose = Math.max(s.feed.dose, 0.45) }
  ;['pomo'].forEach(g => { const b = DEF()[g]; for (const k of Object.keys(b)) if (s[g][k] === undefined) s[g][k] = b[k] })
  // v4: painel personalizável na tela Hoje (antes o cigarro aparecia para todo mundo)
  if (!Array.isArray(s.painel)) s.painel = painelPadrao(s)
  s.painel = limparPainel(s)
  Object.entries(s.iconesExtras || {}).forEach(([id, no]) => registrarIcone(id, no))
  s.brain = migrateBrain(s.brain)
  s.taste = migrateTaste(s.taste)
  return s
}
function load() {
  let s = null
  try { s = JSON.parse(localStorage.getItem(KEY)) } catch (e) { s = null }
  if (!s || s.v !== 1) s = seed()
  migrate(s)
  if (s.day !== dayKey()) rolloverDraft(s)
  return s
}
export function rolloverDraft(s) {
  s.day = dayKey(); s.energy = null; s.dayXp = 0; s.goalHit = false; s.skip = {}; s.snooze = {}
  s.rotinas.forEach(r => r.itens.forEach(i => { i.feita = false }))
  s.tasks.forEach(t => { t.retomou = '' })
  s.notif = { day: dayKey(), enviadas: 0, last: 0, pending: null, avisados: {} }
  if (s.feed) { s.feed.day = dayKey(); s.feed.vistos = 0; s.feed.seg = 0; s.feed.estudados = 0 }
  s.humorHoje = null
}

let state = load()
const subs = new Set()
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch (e) { /* sem armazenamento: segue em memória */ } }
export const getState = () => state
let aoMudar = null
export const quandoMudar = f => { aoMudar = f }
export function update(fn) {
  const next = structuredClone(state)
  fn(next)
  state = next; save(); subs.forEach(f => f())
  aoMudar?.()
}
/* troca o estado inteiro (dados vindos da conta), sem disparar novo envio */
export function substituir(novo) {
  const s = migrate(structuredClone(novo))
  if (s.day !== dayKey()) rolloverDraft(s)
  state = s; save(); subs.forEach(f => f())
}
export function resetAll() { state = migrate(seed()); save(); subs.forEach(f => f()) }
const subscribe = f => { subs.add(f); return () => subs.delete(f) }
export const useStore = () => useSyncExternalStore(subscribe, () => state)

/* ---------- UI efêmera: folhas e avisos ---------- */
let ui = { sheet: null, toasts: [], tab: 'hoje', back: null }
const uiSubs = new Set()
const setUI = p => { ui = { ...ui, ...p }; uiSubs.forEach(f => f()) }
export const getUI = () => ui
export const setTab = (tab, back = null) => { setUI({ tab, back }); const el = document.getElementById('screen'); if (el) el.scrollTop = 0 }
export const useUI = () => useSyncExternalStore(f => { uiSubs.add(f); return () => uiSubs.delete(f) }, () => ui)
export const openSheet = (type, props = {}) => setUI({ sheet: { type, props, k: uid() } })
export const closeSheet = () => setUI({ sheet: null })
export function toast(msg, xp = null, big = false) {
  const id = uid()
  setUI({ toasts: [...ui.toasts, { id, msg, xp, big }] })
  setTimeout(() => setUI({ toasts: ui.toasts.filter(t => t.id !== id) }), 2600)
}

/* ---------- XP e eventos (rodam dentro de update) ---------- */
export const log = (s, tipo, extra = {}) => { s.eventos.push(Object.assign({ tipo, t: Date.now() }, extra)); if (s.eventos.length > 3000) s.eventos.splice(0, 500) }
export function award(s, xp, motivo, cat) {
  const before = level(s.xpTotal)
  s.xpTotal += xp; s.saldo += xp; s.dayXp += xp
  if (cat && s.attrs[cat] != null) s.attrs[cat] += xp
  log(s, 'xp', { xp, motivo })
  setTimeout(() => toast(motivo, xp), 0)
  const meta = ENERGY[s.energy || 2].meta
  if (!s.goalHit && s.dayXp >= meta) {
    s.goalHit = true; s.xpTotal += 30; s.saldo += 30; s.dayXp += 30
    log(s, 'xp', { xp: 30, motivo: 'Meta do dia' })
    setTimeout(() => toast('Meta do dia batida. Dia vitorioso!', 30, true), 700)
  }
  const after = level(s.xpTotal)
  if (after > before) setTimeout(() => toast(`Nível ${after}: ${levelName(after)}!`, null, true), 1400)
}
export const prazoLabel = (p, s) => !p ? 'Sem prazo' : p === s.day ? 'Hoje' : p === addDays(1) ? 'Amanhã' : p.slice(8, 10) + '/' + p.slice(5, 7)
