/* O que a pessoa precisa aprender: temas por área + perguntas rápidas.
   As perguntas ficam no app (funcionam sem internet e sem IA). Cada pessoa
   recebe as categorias que combinam com a área e os objetivos dela. */

// área (texto livre) -> temas sugeridos para o Feed
const AREAS = [
  [/software|sistemas|programa|computa|\bti\b|dev|front|back|web|full ?stack|dados|ads\b|análise e desenvolvimento/i,
    ['React', 'JavaScript', 'banco de dados SQL', 'UI/UX design', 'Git e GitHub', 'TypeScript', 'CSS', 'APIs REST', 'lógica de programação']],
  [/design|ux|ui\b|gráfic|grafic|publicidade/i, ['UI/UX design', 'Figma', 'tipografia', 'teoria das cores', 'design gráfico']],
  [/direito|advoca|jur[ií]d/i, ['direito constitucional', 'direito civil', 'oratória', 'redação jurídica']],
  [/medicina|enfermagem|saúde|saude|farmácia|fisioterapia|nutri/i, ['anatomia humana', 'fisiologia', 'primeiros socorros', 'farmacologia básica']],
  [/administra|gestão|gestao|negócio|negocio|empreend|rh\b|recursos humanos/i, ['gestão de projetos', 'liderança', 'Excel', 'finanças empresariais', 'marketing digital']],
  [/marketing|social media|comunica|jornalis/i, ['marketing digital', 'copywriting', 'redes sociais', 'branding']],
  [/engenharia|mec[aâ]nica|civil|elétrica|eletrica|produção/i, ['cálculo', 'física', 'AutoCAD', 'resistência dos materiais', 'Excel']],
  [/contab|finan|economia|investim/i, ['contabilidade básica', 'Excel', 'finanças pessoais', 'economia']],
  [/psicolog/i, ['psicologia cognitiva', 'neurociência', 'teorias da personalidade']],
  [/pedagog|educa|licencia|professor/i, ['didática', 'neurociência da aprendizagem', 'oratória']],
  [/arquitet/i, ['história da arquitetura', 'SketchUp', 'desenho técnico', 'urbanismo']],
]
// busca de vídeo com contexto, para "React" não virar vídeo de reação
const BUSCA = [[/react/i, 'React JS programação'], [/javascript|\bjs\b/i, 'JavaScript programação'], [/typescript/i, 'TypeScript programação'], [/sql|banco de dados/i, 'banco de dados SQL'],
  [/\bgit/i, 'Git GitHub programação'], [/\bcss\b/i, 'CSS front-end'], [/ui|ux/i, 'UI UX design'], [/figma/i, 'Figma design'], [/python/i, 'Python programação'], [/api/i, 'API REST programação'], [/ingl/i, 'aprender inglês']]
export function buscaEstudo(t) { for (const [re, q] of BUSCA) if (re.test(t)) return q; return t }
const RUIDO = /marvel|humor|meme|reagindo|reação|reacao|reagi|react neves|kkkk|novela|fofoca/i
export function relevante(titulo, tema) {
  const tl = titulo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (RUIDO.test(titulo)) return false
  const chaves = buscaEstudo(tema).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\s+/).filter(w => w.length > 2 && !['programacao', 'design', 'aprender', 'front-end'].includes(w))
  return !chaves.length || chaves.some(w => tl.includes(w))
}
export const TEMAS_BASE = ['produtividade', 'finanças pessoais', 'curiosidades de ciência', 'inglês']

export function temasDaArea(area) {
  for (const [re, t] of AREAS) if (re.test(area || '')) return t
  return TEMAS_BASE
}
// lista final de temas de estudo, em ordem de prioridade
export function temasAprender(s) {
  const t = []
  const add = x => { x = String(x || '').trim(); if (x && !t.some(y => y.toLowerCase() === x.toLowerCase())) t.push(x) }
  ;(s.sobre.aprender || []).forEach(add)
  ;(s.desejos || []).filter(x => x.cat === 'aprender' && !x.feito).slice(0, 3).forEach(x => add(x.texto.replace(/^(aprender|estudar|fazer um projeto em|treinar)\s+(a\s+)?(usar\s+(o|a)\s+)?/i, '').replace(/\s+(de verdade|por dia|10 min.*)$/i, '')))
  s.estudos.materias.forEach(m => m.topicos.filter(x => !x.feito).slice(0, 2).forEach(x => add(x.nome)))
  ;(s.sobre.objetivos || []).forEach(add)
  if (t.length < 3) temasDaArea(s.sobre.area).slice(0, 4).forEach(add)
  return t.slice(0, 8)
}

// tema -> categoria do banco de perguntas
const CAT_RE = [
  ['react', /react|jsx|hook/i], ['js', /javascript|\bjs\b|typescript|node|program|lógica|logica|front|web/i],
  ['sql', /sql|banco|dados|database/i], ['css', /css|html|front|layout/i], ['git', /git/i],
  ['design', /design|ux|ui|figma|cor|tipograf/i], ['python', /python/i], ['ingles', /ingl|english/i],
  ['produtividade', /produtiv|estudo|foco|hábito|habito/i],
]
export function categorias(temas) {
  const c = new Set()
  temas.forEach(t => CAT_RE.forEach(([k, re]) => { if (re.test(t)) c.add(k) }))
  if (c.size < 2) c.add('produtividade')
  return [...c]
}

/* {id, cat, q, o: opções, c: índice da certa, e: explicação curta} */
export const PERGUNTAS = [
  // ---------- inglês ----------
  { id: 'en1', cat: 'ingles', q: 'Como se diz "eu estou atrasado" em inglês?', o: ['I am late', 'I am delay', 'I have late'], c: 0, e: '"Late" é atrasado. "Delay" é atraso (substantivo) ou atrasar (verbo).' },
  { id: 'en2', cat: 'ingles', q: '"Actually" significa…', o: ['Atualmente', 'Na verdade', 'Ativamente'], c: 1, e: 'Falso cognato! "Atualmente" em inglês é "currently" ou "nowadays".' },
  { id: 'en3', cat: 'ingles', q: 'Complete: "She ___ to the gym every day."', o: ['go', 'goes', 'going'], c: 1, e: 'Com he/she/it no presente simples, o verbo ganha -s: goes.' },
  { id: 'en4', cat: 'ingles', q: '"Pretend" quer dizer…', o: ['Pretender', 'Fingir', 'Prender'], c: 1, e: 'Outro falso cognato. "Pretender" (ter intenção) é "intend".' },
  { id: 'en5', cat: 'ingles', q: 'Qual é o passado de "buy"?', o: ['buyed', 'bought', 'brought'], c: 1, e: 'Buy → bought. Cuidado: "brought" é o passado de "bring" (trazer).' },
  { id: 'en6', cat: 'ingles', q: '"I\'m looking forward to it" significa…', o: ['Estou olhando pra frente', 'Mal posso esperar', 'Estou procurando isso'], c: 1, e: '"Look forward to" = aguardar ansiosamente algo bom.' },
  { id: 'en7', cat: 'ingles', q: 'Qual frase está certa?', o: ['I have 21 years', 'I am 21 years old', 'I make 21 years'], c: 1, e: 'Em inglês a idade usa o verbo "to be": I am 21 (years old).' },
  { id: 'en8', cat: 'ingles', q: '"Deadline" no trabalho é…', o: ['Prazo final', 'Linha morta', 'Demissão'], c: 0, e: 'Deadline = data limite para entregar algo.' },
  { id: 'en9', cat: 'ingles', q: 'Complete: "There ___ many people here."', o: ['is', 'are', 'be'], c: 1, e: '"People" é plural, então usamos "there are".' },
  { id: 'en10', cat: 'ingles', q: '"Push" na porta significa…', o: ['Puxe', 'Empurre', 'Pare'], c: 1, e: 'Push = empurrar. Pull = puxar.' },
  { id: 'en11', cat: 'ingles', q: '"Bug" em programação, traduzindo ao pé da letra, é…', o: ['Inseto', 'Erro', 'Vírus'], c: 0, e: 'O termo vem de uma mariposa achada dentro de um computador em 1947.' },
  { id: 'en12', cat: 'ingles', q: 'Qual o plural de "child"?', o: ['childs', 'children', 'childrens'], c: 1, e: 'Plural irregular: child → children.' },
  { id: 'en13', cat: 'ingles', q: '"Could you help me?" é um pedido…', o: ['Grosseiro', 'Educado', 'Ordem direta'], c: 1, e: '"Could you…?" é uma forma educada de pedir algo.' },
  { id: 'en14', cat: 'ingles', q: '"Eventually" significa…', o: ['Eventualmente', 'No fim das contas', 'Às vezes'], c: 1, e: 'Falso cognato: eventually = finalmente, com o tempo.' },
  { id: 'en15', cat: 'ingles', q: 'Complete: "I ___ never been to London."', o: ['have', 'has', 'am'], c: 0, e: 'Present perfect com "I": have + particípio (been).' },
  { id: 'en16', cat: 'ingles', q: '"Ship it" no mundo tech quer dizer…', o: ['Mandar por navio', 'Lançar/publicar', 'Apagar'], c: 1, e: 'Ship = entregar o produto para os usuários.' },
  // ---------- JavaScript ----------
  { id: 'js1', cat: 'js', q: 'Qual declara uma variável que NÃO pode ser reatribuída?', o: ['var', 'let', 'const'], c: 2, e: 'const não deixa reatribuir. Mas objetos dentro dela ainda podem mudar.' },
  { id: 'js2', cat: 'js', q: 'Quanto vale 0.1 + 0.2 === 0.3 em JS?', o: ['true', 'false', 'erro'], c: 1, e: 'Ponto flutuante: 0.1 + 0.2 dá 0.30000000000000004.' },
  { id: 'js3', cat: 'js', q: 'O que [1, 2, 3].map(x => x * 2) devolve?', o: ['[2, 4, 6]', '12', '[1, 2, 3]'], c: 0, e: 'map cria um array novo aplicando a função em cada item.' },
  { id: 'js4', cat: 'js', q: 'Qual a diferença de == para ===?', o: ['Nenhuma', '=== compara também o tipo', '== é mais rápido'], c: 1, e: '=== não converte tipos: "5" === 5 é false.' },
  { id: 'js5', cat: 'js', q: 'O que typeof null retorna?', o: ['"null"', '"object"', '"undefined"'], c: 1, e: 'Um bug histórico da linguagem que ficou para sempre.' },
  { id: 'js6', cat: 'js', q: 'Para esperar uma Promise dentro de uma função async, usamos…', o: ['wait', 'await', 'then()'], c: 1, e: 'await pausa a função async até a Promise resolver.' },
  { id: 'js7', cat: 'js', q: 'O que [...a, ...b] faz?', o: ['Junta os dois arrays', 'Compara os arrays', 'Dá erro'], c: 0, e: 'Spread espalha os itens: cria um array novo com tudo.' },
  { id: 'js8', cat: 'js', q: 'Qual método filtra itens de um array?', o: ['find', 'filter', 'reduce'], c: 1, e: 'filter devolve todos que passam no teste. find devolve só o primeiro.' },
  { id: 'js9', cat: 'js', q: 'O que const { nome } = user faz?', o: ['Cria user.nome', 'Pega user.nome numa variável', 'Apaga nome'], c: 1, e: 'Desestruturação: tira a propriedade do objeto direto para uma variável.' },
  { id: 'js10', cat: 'js', q: 'Em TypeScript, como tipar um array de números?', o: ['number[]', 'array<num>', '[number]'], c: 0, e: 'number[] ou Array<number>.' },
  // ---------- React ----------
  { id: 're1', cat: 'react', q: 'Qual hook guarda um estado no componente?', o: ['useEffect', 'useState', 'useRef'], c: 1, e: 'const [valor, setValor] = useState(inicial).' },
  { id: 're2', cat: 'react', q: 'useEffect(() => {...}, []) roda quando?', o: ['Toda renderização', 'Só ao montar', 'Nunca'], c: 1, e: 'Array de dependências vazio = roda uma vez, ao montar.' },
  { id: 're3', cat: 'react', q: 'Por que listas precisam de "key"?', o: ['Para estilizar', 'Para o React saber qual item mudou', 'É opcional sempre'], c: 1, e: 'A key ajuda o React a reaproveitar os elementos certos.' },
  { id: 're4', cat: 'react', q: 'Como passar dados do pai para o filho?', o: ['props', 'state', 'context obrigatório'], c: 0, e: 'Props descem do pai para o filho. Estado é interno.' },
  { id: 're5', cat: 'react', q: 'Em JSX, como se escreve a classe CSS?', o: ['class', 'className', 'cssClass'], c: 1, e: '"class" é palavra reservada no JS, por isso className.' },
  { id: 're6', cat: 'react', q: 'Qual hook guarda um valor sem re-renderizar?', o: ['useRef', 'useState', 'useMemo'], c: 0, e: 'Mudar ref.current não dispara nova renderização.' },
  { id: 're7', cat: 'react', q: 'setCount(count + 1) duas vezes seguidas soma…', o: ['2', '1', 'depende'], c: 1, e: 'Os dois usam o mesmo "count" antigo. Use setCount(c => c + 1).' },
  { id: 're8', cat: 'react', q: 'Para mostrar algo só se "logado" for true:', o: ['{logado && <Painel />}', '{if logado <Painel />}', '<Painel if={logado} />'], c: 0, e: 'Renderização condicional com && ou com o ternário.' },
  { id: 're9', cat: 'react', q: 'useMemo serve para…', o: ['Guardar um cálculo pesado', 'Fazer requisições', 'Criar estado global'], c: 0, e: 'Só recalcula quando as dependências mudam.' },
  { id: 're10', cat: 'react', q: 'Um componente React é basicamente…', o: ['Uma classe CSS', 'Uma função que retorna JSX', 'Um arquivo HTML'], c: 1, e: 'Hoje quase tudo é componente de função.' },
  // ---------- SQL ----------
  { id: 'sq1', cat: 'sql', q: 'Qual comando busca dados?', o: ['GET', 'SELECT', 'FIND'], c: 1, e: 'SELECT colunas FROM tabela WHERE condição.' },
  { id: 'sq2', cat: 'sql', q: 'INNER JOIN retorna…', o: ['Tudo das duas tabelas', 'Só o que combina nas duas', 'Só a tabela da esquerda'], c: 1, e: 'LEFT JOIN traz tudo da esquerda, mesmo sem par.' },
  { id: 'sq3', cat: 'sql', q: 'Para filtrar depois de um GROUP BY, usamos…', o: ['WHERE', 'HAVING', 'FILTER'], c: 1, e: 'WHERE filtra linhas antes de agrupar; HAVING filtra os grupos.' },
  { id: 'sq4', cat: 'sql', q: 'Uma chave primária (PRIMARY KEY)…', o: ['Pode repetir', 'É única e não nula', 'É sempre texto'], c: 1, e: 'Identifica cada linha de forma única.' },
  { id: 'sq5', cat: 'sql', q: 'COUNT(*) faz o quê?', o: ['Soma valores', 'Conta linhas', 'Ordena'], c: 1, e: 'SUM soma; COUNT conta.' },
  { id: 'sq6', cat: 'sql', q: 'Qual ordena do maior para o menor?', o: ['ORDER BY x ASC', 'ORDER BY x DESC', 'SORT x DOWN'], c: 1, e: 'DESC = decrescente. ASC é o padrão.' },
  { id: 'sq7', cat: 'sql', q: 'Uma chave estrangeira (FOREIGN KEY) serve para…', o: ['Ligar tabelas', 'Criptografar', 'Indexar texto'], c: 0, e: 'Aponta para a chave primária de outra tabela.' },
  { id: 'sq8', cat: 'sql', q: 'UPDATE sem WHERE…', o: ['Dá erro', 'Atualiza TODAS as linhas', 'Não faz nada'], c: 1, e: 'Clássico desastre. Sempre confira o WHERE.' },
  { id: 'sq9', cat: 'sql', q: 'WHERE nome LIKE \'A%\' encontra nomes que…', o: ['Terminam com A', 'Começam com A', 'Têm só a letra A'], c: 1, e: '% é "qualquer coisa depois".' },
  { id: 'sq10', cat: 'sql', q: 'Normalizar um banco serve para…', o: ['Evitar dados repetidos', 'Deixar mais lento', 'Apagar tabelas'], c: 0, e: 'Separa os dados em tabelas para não duplicar informação.' },
  // ---------- CSS ----------
  { id: 'cs1', cat: 'css', q: 'Para centralizar com flexbox:', o: ['justify-content + align-items: center', 'text-align: middle', 'float: center'], c: 0, e: 'display:flex; justify-content:center; align-items:center.' },
  { id: 'cs2', cat: 'css', q: 'Qual unidade é relativa à fonte do elemento raiz?', o: ['em', 'rem', 'px'], c: 1, e: 'rem = root em. em é relativo ao elemento pai.' },
  { id: 'cs3', cat: 'css', q: 'position: absolute se posiciona em relação a…', o: ['Ao ancestral posicionado mais próximo', 'Sempre à página', 'Ao irmão'], c: 0, e: 'Por isso colocamos position: relative no pai.' },
  { id: 'cs4', cat: 'css', q: 'Qual cria um layout em grade?', o: ['display: grid', 'display: table-row', 'grid: on'], c: 0, e: 'grid-template-columns define as colunas.' },
  { id: 'cs5', cat: 'css', q: 'Media query serve para…', o: ['Tocar vídeo', 'Adaptar a tela (responsivo)', 'Importar fontes'], c: 1, e: '@media (max-width: 600px) { ... }' },
  // ---------- Git ----------
  { id: 'gi1', cat: 'git', q: 'Qual comando salva as mudanças no histórico local?', o: ['git push', 'git commit', 'git save'], c: 1, e: 'commit salva localmente; push envia para o servidor.' },
  { id: 'gi2', cat: 'git', q: 'git pull faz…', o: ['Envia commits', 'Baixa e junta mudanças', 'Apaga a branch'], c: 1, e: 'pull = fetch + merge.' },
  { id: 'gi3', cat: 'git', q: 'Para criar e entrar numa branch nova:', o: ['git checkout -b nome', 'git branch go nome', 'git new nome'], c: 0, e: 'Ou o mais novo: git switch -c nome.' },
  { id: 'gi4', cat: 'git', q: 'Pull Request serve para…', o: ['Pedir revisão antes de juntar o código', 'Baixar o repositório', 'Apagar commits'], c: 0, e: 'Outra pessoa revisa antes de entrar na main.' },
  { id: 'gi5', cat: 'git', q: 'O arquivo .gitignore…', o: ['Lista o que o Git não deve versionar', 'Apaga arquivos', 'Guarda senhas'], c: 0, e: 'Ex.: node_modules, .env.' },
  // ---------- design ----------
  { id: 'de1', cat: 'design', q: 'Hierarquia visual serve para…', o: ['Guiar o olho para o mais importante', 'Usar muitas cores', 'Encher a tela'], c: 0, e: 'Tamanho, peso, cor e espaço dizem o que ler primeiro.' },
  { id: 'de2', cat: 'design', q: 'Contraste mínimo de texto normal (WCAG AA):', o: ['2:1', '4.5:1', '10:1'], c: 1, e: 'Texto grande pode usar 3:1.' },
  { id: 'de3', cat: 'design', q: 'Espaço em branco no layout…', o: ['É desperdício', 'Ajuda a respirar e a ler', 'Só serve no mobile'], c: 1, e: 'Respiro deixa a interface mais clara.' },
  { id: 'de4', cat: 'design', q: 'Tamanho mínimo recomendado de área de toque:', o: ['24px', '44–48px', '100px'], c: 1, e: 'Dedos precisam de alvo grande.' },
  { id: 'de5', cat: 'design', q: 'Fontes com serifa são aquelas…', o: ['Com "pezinhos" nas letras', 'Sem acento', 'Em negrito'], c: 0, e: 'Ex.: Times. Sem serifa: Inter, Arial.' },
  { id: 'de6', cat: 'design', q: 'No Figma, "Auto Layout" serve para…', o: ['Elementos se ajustarem sozinhos', 'Exportar PDF', 'Animar'], c: 0, e: 'Funciona como o flexbox do CSS.' },
  { id: 'de7', cat: 'design', q: 'Cores complementares ficam…', o: ['Lado a lado no círculo', 'Opostas no círculo cromático', 'Sempre em tons de cinza'], c: 1, e: 'Ex.: azul e laranja. Alto contraste.' },
  { id: 'de8', cat: 'design', q: 'UX é sobre…', o: ['Só a aparência', 'A experiência de usar', 'O código'], c: 1, e: 'UI é a interface; UX é como a pessoa se sente usando.' },
  // ---------- Python ----------
  { id: 'py1', cat: 'python', q: 'Como se escreve um comentário em Python?', o: ['// texto', '# texto', '<!-- texto -->'], c: 1, e: 'Python usa #.' },
  { id: 'py2', cat: 'python', q: 'len([1, 2, 3]) retorna…', o: ['2', '3', '6'], c: 1, e: 'len conta os itens.' },
  { id: 'py3', cat: 'python', q: 'Em Python, blocos de código são definidos por…', o: ['Chaves {}', 'Indentação', 'Ponto e vírgula'], c: 1, e: 'Por isso o espaço no início da linha importa.' },
  { id: 'py4', cat: 'python', q: '[x*2 for x in range(3)] dá…', o: ['[0, 2, 4]', '[2, 4, 6]', '[0, 1, 2]'], c: 0, e: 'range(3) é 0, 1, 2. Isso é uma list comprehension.' },
  // ---------- produtividade / geral ----------
  { id: 'pr1', cat: 'produtividade', q: 'A técnica Pomodoro clássica usa blocos de…', o: ['10 min', '25 min', '60 min'], c: 1, e: '25 de foco + 5 de pausa. Mas o melhor tempo é o que funciona para você.' },
  { id: 'pr2', cat: 'produtividade', q: 'O que ajuda mais a lembrar de algo?', o: ['Reler várias vezes', 'Tentar lembrar sem olhar', 'Grifar tudo'], c: 1, e: 'Recuperação ativa ganha de reler.' },
  { id: 'pr3', cat: 'produtividade', q: 'Uma tarefa travada fica mais fácil quando…', o: ['Você espera ter vontade', 'Você quebra em um passo físico pequeno', 'Você faz tudo de uma vez'], c: 1, e: 'A vontade costuma vir depois de começar.' },
  { id: 'pr4', cat: 'produtividade', q: 'Celular longe da mesa durante o estudo…', o: ['Não faz diferença', 'Melhora a atenção', 'Atrapalha'], c: 1, e: 'Só ter o celular à vista já puxa parte da atenção.' },
]

export function sortearPerguntas(cats, feitas = [], n = 6) {
  const pool = PERGUNTAS.filter(p => cats.includes(p.cat))
  const novas = pool.filter(p => !feitas.includes(p.id))
  const base = (novas.length >= n ? novas : pool).sort(() => Math.random() - 0.5)
  // varia as categorias: uma de cada antes de repetir
  const out = [], usadas = new Set()
  for (const p of base) if (!usadas.has(p.cat)) { out.push(p); usadas.add(p.cat); if (out.length >= n) break }
  for (const p of base) { if (out.length >= n) break; if (!out.includes(p)) out.push(p) }
  return out
}
