/* Textos com 4 tons. A rede neural escolhe qual tom funciona com cada pessoa. */
const lc = t => t ? t.charAt(0).toLowerCase() + t.slice(1) : ''
const first = p => (p.nome || '').trim().split(' ')[0]
const pick = (arr, seed) => arr[Math.abs(seed | 0) % arr.length]

export function missionLine(m, style, perfil, seed = 0) {
  const n = first(perfil)
  const L = {
    gentil: [`Sem pressa${n ? ', ' + n : ''}. Só começar já conta.`, 'Pequeno de propósito. Um passo e pronto.', 'Do seu jeito, no seu ritmo.'],
    direto: [`${m.dur} min. Começa agora.`, 'Um passo. Sem pensar muito.', 'Abre e faz.'],
    divertido: ['Missão desbloqueada: +5 XP só de apertar o botão.', 'Seu personagem upa com isso. Bora?', 'Missão rápida, recompensa garantida.'],
    desafio: ['Aposto que você começa em menos de 1 minuto.', `Desafio: ${m.dur} min sem parar. Topa?`, 'Só quem começa ganha. Prova aí.'],
  }[style] || ['']
  return pick(L, seed)
}

export function notifText(m, style, perfil, seed = 0) {
  const n = first(perfil), p = lc(m.passo)
  const L = {
    gentil: [`Ei${n ? ' ' + n : ''}, que tal ${p}? Só isso já conta.`, `Uma coisa pequena: ${p}. Sem pressa.`, `${m.titulo}: dá para começar com ${p}.`],
    direto: [`${m.passo}. ${m.dur} min. Agora.`, `Hora de ${lc(m.titulo)}. Primeiro passo: ${p}.`, `${m.passo}. Vai.`],
    divertido: [`Missão nova: ${p}. +5 XP só de começar.`, `Seu personagem pede: ${p}. Loot garantido.`, `Missão do momento: ${p}.`],
    desafio: [`Desafio de ${m.dur} min: ${p}. Topa?`, `Duvido você ${p} agora.`, `${n ? n + ', a' : 'A'}posto que você consegue ${p} em 1 minuto.`],
  }[style] || [m.passo]
  let t = pick(L, seed)
  if (perfil.porque && seed % 3 === 0) t += ` Lembra: ${perfil.porque}.`
  return t
}

export function riskText(d, dica, style, perfil) {
  const n = first(perfil)
  const L = {
    gentil: `${n ? n + ', c' : 'C'}ostuma bater vontade de ${d.coisa || 'rolar o feed'} por volta desse horário. Que tal já deixar pronto: ${lc(dica)}?`,
    direto: `Horário de risco para ${d.nome.toLowerCase()}. Plano: ${lc(dica)}.`,
    divertido: `Chefão chegando: ${d.nome.toLowerCase()}. Item recomendado: ${lc(dica)}.`,
    desafio: `Nesse horário a vontade costuma vencer. Hoje não? Primeiro passo: ${lc(dica)}.`,
  }
  return L[style] || L.gentil
}

/* lembretes de estudo, no tom que mais funciona com a pessoa */
export function estudoText(ev, style, perfil, seed = 0) {
  const n = first(perfil), nm = ev.materia
  const L = {
    revisao: {
      gentil: [`Revisão de ${nm}: ${ev.qtd} perguntinhas, uns 5 min. É assim que fixa.`, `${n ? n + ', h' : 'H'}oje tem revisão leve de ${nm}. Bora responder só uma?`],
      direto: [`Revisão de ${nm}. ${ev.qtd} perguntas. 5 min.`, `${nm}: hora da revisão. Abre e responde.`],
      divertido: [`Quiz relâmpago de ${nm} liberado! ${ev.qtd} perguntas, XP em dobro de satisfação.`, `Seu cérebro pediu replay de ${nm}. Topa o quiz?`],
      desafio: [`Duvido acertar ${Math.ceil(ev.qtd * 0.7)} de ${ev.qtd} em ${nm}.`, `${nm}: vamos ver quanto ficou na cabeça. 5 min.`],
    },
    prova: {
      gentil: [`A prova de ${nm} é ${ev.quando}. Que tal 5 perguntas agora, sem pressão?`, `Falta pouco para ${nm} (${ev.quando}). Um tópico pequeno hoje já ajuda.`],
      direto: [`Prova de ${nm} ${ev.quando}. Faltam ${ev.faltam} tópicos.`, `${nm} ${ev.quando}. Revisa o resumo agora.`],
      divertido: [`Chefão de ${nm} chega ${ev.quando}. Bora upar com um quiz?`, `Boss fight: ${nm}, ${ev.quando}. Hora de farmar XP.`],
      desafio: [`${nm} ${ev.quando}. Consegue fechar mais um tópico hoje?`, `Prova ${ev.quando}. Mostra que você sabe ${nm}.`],
    },
    entrega: {
      gentil: [`${nm} vence ${ev.quando}. Que tal só abrir a atividade agora?`, `Lembrete do Moodle: ${nm}, ${ev.quando}. Um passo pequeno já conta.`],
      direto: [`Entrega: ${nm}, ${ev.quando}.`, `${nm} fecha ${ev.quando}. Abre agora.`],
      divertido: [`Missão com prazo: ${nm} (${ev.quando}). Não deixa o timer zerar!`, `O Moodle mandou um recado: ${nm} ${ev.quando}.`],
      desafio: [`${nm} ${ev.quando}. Termina antes e fica livre.`, `Aposto que você entrega ${nm} antes do prazo.`],
    },
  }[ev.tipo][style] || [nm]
  return pick(L, seed)
}
