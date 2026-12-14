/* Leitor de materiais de estudo: tira o texto de PDF, Word, Excel, texto e
   imagens (foto do quadro, print do slide). Tudo roda no próprio celular;
   as bibliotecas pesadas só são baixadas quando o tipo de arquivo aparece. */

const LIB = {
  pdf: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.min.mjs',
  pdfWorker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.mjs',
  mammoth: 'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js',
  xlsx: 'https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs',
  tesseract: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
}
export const ACEITA = '.pdf,.doc,.docx,.txt,.md,.csv,.json,.xls,.xlsx,.ods,.png,.jpg,.jpeg,.webp,application/pdf,image/*,text/*'
export const MAX_PAGINAS = 60

const script = (src, global) => new Promise((ok, erro) => {
  if (window[global]) return ok(window[global])
  const el = document.createElement('script'); el.src = src; el.async = true
  el.onload = () => ok(window[global]); el.onerror = () => erro(new Error('não baixou ' + src))
  document.head.appendChild(el)
})
const ext = nome => (nome.split('.').pop() || '').toLowerCase()
const limpa = t => t.replace(/\u0000/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()

let pdfjs = null
async function pdf(file, prog) {
  if (!pdfjs) { pdfjs = await import(/* @vite-ignore */ LIB.pdf); pdfjs.GlobalWorkerOptions.workerSrc = LIB.pdfWorker }
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const n = Math.min(doc.numPages, MAX_PAGINAS), pags = []
  for (let i = 1; i <= n; i++) {
    const p = await doc.getPage(i), c = await p.getTextContent()
    pags.push(c.items.map(x => x.str + (x.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]+/g, ' ').trim())
    prog?.(i / n * 0.8, `Lendo página ${i} de ${n}`)
  }
  // PDF escaneado (sem texto): transforma as primeiras páginas em imagem e lê com OCR
  if (pags.join('').length < 80) {
    const imgs = []
    for (let i = 1; i <= Math.min(n, 6); i++) {
      const p = await doc.getPage(i), vp = p.getViewport({ scale: 1.6 })
      const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height
      await p.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise
      imgs.push(cv)
    }
    const txt = []
    for (let i = 0; i < imgs.length; i++) txt.push(await ocr(imgs[i], f => prog?.((i + f) / imgs.length, `Lendo a página ${i + 1} como imagem`)))
    return { paginas: txt, imagens: imgs.slice(0, 3).map(c => reduzir(c)), escaneado: true }
  }
  return { paginas: pags }
}
async function docx(file) {
  const m = await script(LIB.mammoth, 'mammoth')
  const r = await m.extractRawText({ arrayBuffer: await file.arrayBuffer() })
  return { paginas: paginar(r.value) }
}
// .doc antigo (binário): pega os trechos de texto legíveis
async function docAntigo(file) {
  const b = new Uint8Array(await file.arrayBuffer())
  const latin = new TextDecoder('latin1').decode(b), utf16 = new TextDecoder('utf-16le').decode(b)
  const pedacos = t => (t.match(/[\p{L}\p{N}\s.,;:!?()'"%\-–]{25,}/gu) || []).map(x => x.trim()).filter(x => /\p{L}{3,}/u.test(x))
  const a = pedacos(utf16), c = pedacos(latin)
  return { paginas: paginar((a.join(' ').length > c.join(' ').length ? a : c).join('\n')), aproximado: true }
}
async function planilha(file) {
  const X = await import(/* @vite-ignore */ LIB.xlsx)
  const wb = X.read(await file.arrayBuffer())
  return { paginas: wb.SheetNames.slice(0, 10).map(n => `Planilha "${n}":\n` + X.utils.sheet_to_csv(wb.Sheets[n], { blankrows: false }).split('\n').slice(0, 400).join('\n')) }
}
function reduzir(fonte, max = 1280) {
  const w = fonte.naturalWidth || fonte.width, h = fonte.naturalHeight || fonte.height, k = Math.min(1, max / Math.max(w, h))
  const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k)
  cv.getContext('2d').drawImage(fonte, 0, 0, cv.width, cv.height)
  return cv.toDataURL('image/jpeg', 0.78)
}
let worker = null
async function ocr(img, prog) {
  const T = await script(LIB.tesseract, 'Tesseract')
  if (!worker) worker = await T.createWorker('por', 1, { logger: m => { if (m.status === 'recognizing text') prog?.(m.progress) } })
  const { data } = await worker.recognize(img)
  return data.text
}
async function imagem(file, prog) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = url })
    const foto = reduzir(img)
    prog?.(0.05, 'Baixando o leitor de imagem (só na primeira vez)')
    const txt = await ocr(img, f => prog?.(0.1 + f * 0.9, 'Lendo o texto da imagem'))
    return { paginas: [txt], imagens: [foto] }
  } finally { URL.revokeObjectURL(url) }
}
function paginar(t, tam = 2500) {
  t = limpa(t); const out = []
  for (let i = 0; i < t.length; i += tam) out.push(t.slice(i, i + tam))
  return out.length ? out : ['']
}

/* devolve { tipo, paginas: [texto], texto, imagens?: [dataURL], aviso? } */
export async function lerArquivo(file, prog) {
  const e = ext(file.name), mime = file.type || ''
  let r
  if (e === 'pdf' || mime === 'application/pdf') r = { tipo: 'PDF', ...(await pdf(file, prog)) }
  else if (e === 'docx') r = { tipo: 'Word', ...(await docx(file)) }
  else if (e === 'doc') r = { tipo: 'Word antigo', ...(await docAntigo(file)) }
  else if (['xls', 'xlsx', 'ods'].includes(e)) r = { tipo: 'Planilha', ...(await planilha(file)) }
  else if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp'].includes(e)) r = { tipo: 'Imagem', ...(await imagem(file, prog)) }
  else if (mime.startsWith('text/') || ['txt', 'md', 'csv', 'json'].includes(e)) r = { tipo: 'Texto', paginas: paginar(await file.text()) }
  else throw new Error('Tipo de arquivo não suportado')
  r.paginas = r.paginas.map(limpa)
  r.texto = r.paginas.join('\n\n')
  if (r.aproximado) r.aviso = 'Arquivo .doc antigo: li o texto de forma aproximada. Se ficar estranho, salve como .docx ou PDF.'
  return r
}

/* ---------- "interpretação" local (sem IA): resumo, conceitos, tópicos e perguntas ---------- */
const STOP = new Set(('a o e de da do das dos em no na nos nas um uma uns umas para pra por com que se ao aos à às os as é são foi ser ter tem mais menos como seu sua seus suas sobre entre pelo pela pelos pelas ou mas também já não sim muito muita isso esse essa este esta isto ele ela eles elas eu você nós vocês lhe lhes me te nos onde quando qual quais cada pode podem deve devem há houve sendo sido assim então porém pois porque até sem sob após antes depois mesmo mesma outro outra outros outras todo toda todos todas parte forma exemplo caso vez vezes ainda apenas bem dois duas três the and of to in is for').split(' '))
const palavras = t => (t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[a-z][a-z0-9-]{2,}/g) || []).filter(w => !STOP.has(w))
const ehTitulo = l => l.length > 3 && l.length < 70 && !/[.!?;:]$/.test(l) && (/^(\d+(\.\d+)*[.)]?\s+|cap[ií]tulo|unidade|aula|módulo|modulo)/i.test(l) || (l === l.toUpperCase() && /\p{L}{4,}/u.test(l)))
const frasesDe = t => t.split('\n').map(l => l.trim()).filter(l => l && !ehTitulo(l)).join(' ').match(/[^.!?]{25,260}[.!?]/g)?.map(x => x.trim()) || []
const semAcento = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const raiz = w => w.replace(/(oes|aes|ns|s)$/, m => m === 'oes' ? 'ao' : m === 'aes' ? 'ao' : m === 'ns' ? 'm' : '')

export function interpretarLocal(nome, paginas) {
  const texto = paginas.join('\n')
  const frases = frasesDe(texto), corpo = frases.join(' ')
  const freq = {}; palavras(corpo).forEach(w => { const r = raiz(w); freq[r] = (freq[r] || 0) + 1 })
  // grafia original preferida: minúscula e no singular, se existir
  const orig = {}
  ;(corpo.match(/[\p{L}][\p{L}\p{N}-]{2,}/gu) || []).forEach(w => { const k = raiz(semAcento(w)); if (!freq[k]) return; const atual = orig[k]; if (!atual || (atual === atual.toUpperCase() && w !== w.toUpperCase()) || (w.length < atual.length && w.toLowerCase() === w)) orig[k] = w })
  // expressões de 2-3 palavras que se repetem ("chave primária", "banco de dados")
  const ng = {}
  frases.forEach(f => { const w = (f.match(/[\p{L}][\p{L}\p{N}-]*/gu) || []); for (let i = 0; i < w.length - 1; i++) {
    const a = w[i].toLowerCase(), b2 = w[i + 1].toLowerCase(), c = (w[i + 2] || '').toLowerCase()
    if (STOP.has(semAcento(a)) || a.length < 3) continue
    if (!STOP.has(semAcento(b2)) && b2.length > 3) { const k = a + ' ' + b2; ng[k] = (ng[k] || 0) + 1 }
    if (['de', 'da', 'do'].includes(b2) && c.length > 3 && !STOP.has(semAcento(c))) { const k = a + ' ' + b2 + ' ' + c; ng[k] = (ng[k] || 0) + 1 }
  } })
  const expr = Object.entries(ng).filter(([, n]) => n >= 2).sort((x, y) => y[1] - x[1] || y[0].length - x[0].length).map(([k]) => k)
  const exprFinal = expr.filter(e => !expr.some(o => o !== e && o.includes(e))).slice(0, 6)
  const usadas = new Set(exprFinal.flatMap(e => e.split(' ').map(w => raiz(semAcento(w)))))
  const soltas = Object.entries(freq).filter(([w, n]) => n >= 2 && w.length > 3 && !usadas.has(w)).sort((x, y) => y[1] - x[1]).map(([w]) => orig[w] || w)
  const termos = [...exprFinal, ...soltas].slice(0, 14)
  const nota = f => palavras(f).reduce((s2, w) => s2 + (freq[raiz(w)] || 0), 0) / Math.sqrt(palavras(f).length + 1)
  const top = frases.map((f, i) => [nota(f), i, f]).sort((x, y) => y[0] - x[0]).slice(0, 4).sort((x, y) => x[1] - y[1]).map(x => x[2])
  // conceitos: frase que parece definição ("X é ...", "X são ...", "X: ...")
  const conceitos = termos.slice(0, 10).map(t => {
    const re = new RegExp(t.replace(/[-]/g, '\\-') + '\\s+(é|são|significa|consiste|refere-se|serve)', 'i')
    const f = frases.find(x => re.test(x)) || frases.find(x => x.toLowerCase().includes(t.toLowerCase()))
    return f && { termo: t, def: f.length > 200 ? f.slice(0, 200) + '…' : f }
  }).filter((c, i, arr) => c && arr.findIndex(o => o && o.def === c.def) === i).slice(0, 6)
  // tópicos: títulos do material (linhas curtas, numeradas ou em maiúsculas) ou blocos
  const titulos = texto.split('\n').map(l => l.trim()).filter(ehTitulo)
  const unicos = [...new Set(titulos.map(t => t.replace(/\s+/g, ' ')))].slice(0, 7)
  let topicos
  if (unicos.length >= 2) topicos = unicos.map(t => ({ nome: t.length > 60 ? t.slice(0, 60) : t, resumo: '' }))
  else {
    const por = Math.max(1, Math.ceil(paginas.length / 5)); topicos = []
    for (let i = 0; i < paginas.length; i += por) {
      const bloco = paginas.slice(i, i + por).join(' '), f = {}; palavras(bloco).forEach(w => { if (w.length > 4) f[w] = (f[w] || 0) + 1 })
      const chave = Object.entries(f).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([w]) => orig[w] || w)
      topicos.push({ nome: chave.length ? chave.join(' e ') : `Parte ${topicos.length + 1}`, resumo: (frasesDe(bloco)[0] || '').slice(0, 140) })
    }
  }
  topicos = topicos.map(t => ({ ...t, etapas: [{ texto: `Ler a parte "${t.nome}" passando o olho`, min: 5 }, { texto: 'Ler com calma e anotar 3 ideias', min: 15 }, { texto: 'Explicar em voz alta sem olhar', min: 5 }] }))
  // perguntas de completar a frase, com termos do próprio material
  const perguntas = []
  for (const t of termos) {
    if (perguntas.length >= 8) break
    const f = frases.find(x => x.toLowerCase().includes(t.toLowerCase()) && x.length < 220 && !perguntas.some(p => p.base === x))
    if (!f) continue
    const pos = f.toLowerCase().indexOf(t.toLowerCase()); let fim = pos + t.length; while (fim < f.length && /\p{L}/u.test(f[fim])) fim++
    const erradas = termos.filter(x => x !== t && !semAcento(x).includes(semAcento(t)) && !semAcento(t).includes(semAcento(x))).sort(() => Math.random() - 0.5).slice(0, 2)
    if (erradas.length < 2) break
    const opcoes = [t, ...erradas].sort(() => Math.random() - 0.5)
    perguntas.push({ base: f, q: 'Complete com o termo certo: "' + f.slice(0, pos) + '_____' + f.slice(fim) + '"', opcoes, certa: opcoes.indexOf(t), exp: f })
  }
  return { materia: nome, resumo: top.join(' ') || `Material com ${paginas.length} parte(s).`, termos: termos.slice(0, 10), conceitos, topicos, perguntas: perguntas.map(({ base, ...p }) => p), local: true }
}
