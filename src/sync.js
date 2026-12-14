/* Sincronização da conta: o mesmo progresso no celular e no computador.
   Funciona offline primeiro: tudo continua salvo no aparelho e, quando há
   conta e internet, as mudanças sobem sozinhas e as dos outros aparelhos descem. */
import { useSyncExternalStore } from 'react'
import { getState, substituir, quandoMudar } from './store.js'

const KEY = 'ritmo-conta'
// coisas que são só deste aparelho (lembrete aberto, timer rodando, som tocando, cache do feed)
const LOCAIS = ['notif', 'focus', 'sound']

let conta = null
try { conta = JSON.parse(localStorage.getItem(KEY)) } catch (e) { conta = null }
const subs = new Set()
let status = { fase: conta ? 'ok' : 'off', msg: '' }
function salvar() { try { conta ? localStorage.setItem(KEY, JSON.stringify(conta)) : localStorage.removeItem(KEY) } catch (e) {} }
function avisar(fase, msg = '') { status = { fase, msg }; subs.forEach(f => f()) }
function mudarConta(fn) { conta = conta ? { ...conta, ...fn(conta) } : null; salvar(); subs.forEach(f => f()) }
let snap = { conta, status }
const pegar = () => { if (snap.conta !== conta || snap.status !== status) snap = { conta, status }; return snap }
export const useConta = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, pegar)

async function api(body) {
  const r = await fetch('/api/conta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({ erro: 'O servidor não respondeu.' }))
  if (!r.ok && r.status !== 409) { const e = new Error(j.erro || 'Erro'); e.status = r.status; throw e }
  return { status: r.status, ...j }
}

/* ---------- o que sobe ---------- */
function paraEnviar(s) {
  const o = { ...s }
  LOCAIS.forEach(k => delete o[k])
  if (o.feed) o.feed = { ...o.feed, cache: {} }
  return o
}
function assinatura(o) { const t = JSON.stringify(o); let h = 0; for (let i = 0; i < t.length; i += 7) h = (h * 31 + t.charCodeAt(i)) | 0; return t.length + ':' + h }
function comLocais(remoto) {
  const s = getState(), o = { ...remoto }
  LOCAIS.forEach(k => { o[k] = s[k] })
  if (o.feed) o.feed = { ...o.feed, cache: s.feed?.cache || {} }
  return o
}

/* ---------- juntar dois aparelhos ---------- */
const porId = (a = [], b = []) => { const m = new Map(); [...b, ...a].forEach(x => x && m.set(x.id ?? JSON.stringify(x), x)); return [...m.values()] }
const uniq = (a = [], b = []) => [...new Set([...(a || []), ...(b || [])])]
export function juntar(base, outro) {
  // "base" é o mais recente: vale ele quando os dois mudaram a mesma coisa
  const r = structuredClone(base)
  r.tasks = porId(base.tasks, outro.tasks)
  r.rotinas = porId(base.rotinas, outro.rotinas)
  r.recompensas = porId(base.recompensas, outro.recompensas)
  r.desejos = porId(base.desejos, outro.desejos)
  if (r.estudos && outro.estudos) r.estudos.materias = porId(base.estudos.materias, outro.estudos.materias)
  if (r.cig && outro.cig) r.cig.logs = uniq(base.cig.logs, outro.cig.logs).sort((a, b) => a - b)
  if (base.contadores || outro.contadores) { // contadores: junta por id e soma os registros dos dois aparelhos
    const o = new Map((outro.contadores || []).map(c => [c.id, c]))
    r.contadores = porId(base.contadores || [], outro.contadores || []).map(c => { const x = o.get(c.id); if (!x || x === c) return c; const m = new Map(); [...x.logs, ...c.logs].forEach(l => m.set(l[0] + ':' + l[1], l)); return { ...c, logs: [...m.values()].sort((a, b) => a[0] - b[0]) } })
  }
  if (base.aprender && outro.aprender) { // memória: fica com a lembrança mais recente de cada item
    r.aprender.itens = { ...outro.aprender.itens }
    Object.entries(base.aprender.itens || {}).forEach(([k, v]) => { const x = r.aprender.itens[k]; if (!x || (v.t || 0) >= (x.t || 0)) r.aprender.itens[k] = v })
    const ses = new Map(); [...(outro.aprender.sessoes || []), ...(base.aprender.sessoes || [])].forEach(x => ses.set(x.t, x)); r.aprender.sessoes = [...ses.values()].sort((a, b) => a.t - b.t).slice(-120)
  }
  if (r.amigo && outro.amigo) { const m = new Map(); [...outro.amigo.msgs, ...base.amigo.msgs].forEach(x => m.set(x.ts + x.r + String(x.t).slice(0, 20), x)); r.amigo.msgs = [...m.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0)).slice(-200) }
  const ev = new Map(); [...(outro.eventos || []), ...(base.eventos || [])].forEach(e => ev.set(e.t + e.tipo + (e.ref || ''), e))
  r.eventos = [...ev.values()].sort((a, b) => a.t - b.t).slice(-3000)
  if (r.feed && outro.feed) { r.feed.vids = uniq(base.feed.vids, outro.feed.vids).slice(-400); r.feed.quizFeitos = uniq(base.feed.quizFeitos, outro.feed.quizFeitos).slice(0, 120) }
  r.xpTotal = Math.max(base.xpTotal || 0, outro.xpTotal || 0)
  if (base.day === outro.day) r.dayXp = Math.max(base.dayXp || 0, outro.dayXp || 0)
  return r
}
const temUso = s => s?.perfil?.onboarded && (s.eventos?.length || 0) > 3

/* ---------- envio e recebimento ---------- */
let enviada = conta?.assinatura || '', timer = null, ocupado = false
async function enviar() {
  if (!conta || ocupado || !navigator.onLine) return
  const dados = paraEnviar(getState()), sig = assinatura(dados)
  if (sig === enviada) return
  ocupado = true; avisar('sync')
  try {
    let r = await api({ acao: 'salvar', token: conta.token, dados, base: conta.versao })
    if (r.status === 409) { // outro aparelho salvou antes: junta e tenta de novo
      const local = getState()
      const juntos = juntar((conta.mudouEm || 0) > (r.atualizado || 0) ? paraEnviar(local) : r.dados, (conta.mudouEm || 0) > (r.atualizado || 0) ? r.dados : paraEnviar(local))
      substituir(comLocais(juntos))
      r = await api({ acao: 'salvar', token: conta.token, dados: paraEnviar(getState()), base: r.versao })
    }
    enviada = assinatura(paraEnviar(getState()))
    mudarConta(() => ({ versao: r.versao, sincronizadoEm: Date.now(), assinatura: enviada }))
    avisar('ok')
  } catch (e) { tratarErro(e) }
  ocupado = false
}
async function receber() {
  if (!conta || ocupado || !navigator.onLine || document.visibilityState === 'hidden') return
  try {
    const v = await api({ acao: 'versao', token: conta.token })
    if (v.versao <= (conta.versao || 0)) { if (assinatura(paraEnviar(getState())) !== enviada) enviar(); return }
    ocupado = true; avisar('sync')
    const r = await api({ acao: 'baixar', token: conta.token })
    const local = paraEnviar(getState()), mudouAqui = assinatura(local) !== enviada
    const novo = mudouAqui ? juntar(r.dados, local) : r.dados
    if (novo) substituir(comLocais(novo))
    enviada = mudouAqui ? '' : assinatura(paraEnviar(getState()))
    mudarConta(() => ({ versao: r.versao, sincronizadoEm: Date.now(), assinatura: enviada }))
    ocupado = false; avisar('ok')
    if (mudouAqui) enviar()
  } catch (e) { ocupado = false; tratarErro(e) }
}
function tratarErro(e) {
  if (e.status === 401) { conta = null; salvar(); enviada = ''; avisar('off', 'Sua sessão expirou. Entre de novo para voltar a sincronizar.') }
  else avisar('erro', navigator.onLine ? (e.message || 'Não deu para sincronizar agora.') : 'Sem internet. Sincronizo quando voltar.')
}

let iniciado = false
export function iniciarSync() {
  if (iniciado) return; iniciado = true
  quandoMudar(() => {
    if (!conta) return
    conta.mudouEm = Date.now(); salvar()
    clearTimeout(timer); timer = setTimeout(enviar, 4000)
  })
  setInterval(receber, 45000)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') receber(); else enviar() })
  window.addEventListener('online', () => receber())
  window.addEventListener('pagehide', () => { if (conta) enviar() })
  setTimeout(receber, 1500)
}

/* ---------- ações da tela de conta ---------- */
export async function criarConta(usuario, senha) {
  const r = await api({ acao: 'criar', usuario, senha })
  conta = { usuario: r.usuario, token: r.token, versao: 0, mudouEm: Date.now() }; salvar(); enviada = ''
  await enviar()
  return r
}
// devolve 'pronto' ou 'escolher' (quando este aparelho e a conta já têm progresso)
export async function entrar(usuario, senha) {
  const r = await api({ acao: 'entrar', usuario, senha })
  conta = { usuario: r.usuario, token: r.token, versao: 0, mudouEm: 0 }; salvar(); enviada = ''
  const b = await api({ acao: 'baixar', token: conta.token })
  if (!b.dados) { await enviar(); return 'pronto' }
  if (temUso(getState())) { pendente = b; subs.forEach(f => f()); return 'escolher' }
  substituir(comLocais(b.dados))
  enviada = assinatura(paraEnviar(getState()))
  mudarConta(() => ({ versao: b.versao, sincronizadoEm: Date.now(), assinatura: enviada }))
  avisar('ok')
  return 'pronto'
}
let pendente = null
export async function escolher(modo) { // 'juntar' | 'conta' | 'aparelho'
  const b = pendente; pendente = null
  if (!b || !conta) return
  const local = paraEnviar(getState())
  const novo = modo === 'conta' ? b.dados : modo === 'aparelho' ? local : juntar(local, b.dados)
  substituir(comLocais(novo))
  mudarConta(() => ({ versao: b.versao }))
  enviada = ''
  if (modo === 'conta') { enviada = assinatura(paraEnviar(getState())); mudarConta(() => ({ sincronizadoEm: Date.now(), assinatura: enviada })); avisar('ok') }
  else await enviar()
}
export async function sincronizarAgora() { if (assinatura(paraEnviar(getState())) !== enviada) await enviar(); await receber() }
export function sair() { conta = null; salvar(); enviada = ''; avisar('off') }
export async function sairDeTodos() { if (conta) await api({ acao: 'sairTodos', token: conta.token }).catch(() => {}); sair() }
export async function apagarConta(senha) { await api({ acao: 'apagar', token: conta.token, senha }); sair() }
