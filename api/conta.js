/* Conta única do RITMO: o mesmo progresso no celular e no computador.
   POST { acao, ... }
     criar   { usuario, senha }          → { token, usuario, versao }
     entrar  { usuario, senha }          → { token, usuario, versao, atualizado }
     versao  { token }                   → { versao, atualizado }        (checagem leve)
     baixar  { token }                   → { versao, atualizado, dados }
     salvar  { token, dados, base }      → { versao, atualizado }  ou 409 { versao, dados } se outro aparelho salvou antes
     apagar  { token, senha }            → { ok }
   Senha: scrypt com sal. Dados: comprimidos e criptografados (AES-256-GCM) num
   armazenamento privado. Nada fica legível nem para quem abrir o armazenamento. */
import crypto from 'node:crypto'
import zlib from 'node:zlib'
import { put, get, del } from '@vercel/blob'

const SECRET = process.env.SYNC_SECRET || ''
const DIAS_TOKEN = 180
const MAX_FALHAS = 6, BLOQUEIO_MIN = 10

const b64u = b => Buffer.from(b).toString('base64url')
const chave = rotulo => crypto.createHmac('sha256', SECRET).update('ritmo:' + rotulo).digest()
const idDe = usuario => crypto.createHmac('sha256', chave('id')).update(usuario).digest('hex').slice(0, 40)
const normal = u => String(u || '').trim().toLowerCase()

function hashSenha(senha, sal) {
  return new Promise((ok, erro) => crypto.scrypt(senha, sal, 32, { N: 16384, r: 8, p: 1 }, (e, k) => e ? erro(e) : ok(k.toString('base64'))))
}
function cifrar(obj) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', chave('dados'), iv)
  const ct = Buffer.concat([c.update(zlib.gzipSync(JSON.stringify(obj))), c.final()])
  return JSON.stringify({ iv: b64u(iv), tag: b64u(c.getAuthTag()), ct: ct.toString('base64') })
}
function decifrar(txt) {
  const o = JSON.parse(txt), d = crypto.createDecipheriv('aes-256-gcm', chave('dados'), Buffer.from(o.iv, 'base64url'))
  d.setAuthTag(Buffer.from(o.tag, 'base64url'))
  return JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(Buffer.from(o.ct, 'base64')), d.final()])).toString())
}
function assinar(id, usuario, gen) {
  const corpo = b64u(JSON.stringify({ id, u: usuario, g: gen, exp: Date.now() + DIAS_TOKEN * 86400e3 }))
  return corpo + '.' + crypto.createHmac('sha256', chave('token')).update(corpo).digest('base64url')
}
function lerToken(t) {
  const [corpo, sig] = String(t || '').split('.')
  if (!corpo || !sig) return null
  const certo = crypto.createHmac('sha256', chave('token')).update(corpo).digest('base64url')
  if (sig.length !== certo.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(certo))) return null
  const p = JSON.parse(Buffer.from(corpo, 'base64url').toString())
  return p.exp > Date.now() ? p : null
}

const caminhoConta = id => `contas/${id}.json`
const caminhoDados = id => `dados/${id}.json`
async function ler(caminho) {
  const r = await get(caminho, { access: 'private', useCache: false }).catch(() => null)
  if (!r || r.statusCode !== 200 || !r.stream) return null
  return await new Response(r.stream).text()
}
const gravar = (caminho, txt) => put(caminho, txt, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60 })
async function conta(id) { const t = await ler(caminhoConta(id)); return t ? decifrar(t) : null }
const salvarConta = (id, c) => gravar(caminhoConta(id), cifrar(c))

async function autenticado(token) {
  const p = lerToken(token)
  if (!p) return null
  const c = await conta(p.id)
  return c && c.gen === p.g ? { id: p.id, c } : null
}

const erro = (res, code, msg) => res.status(code).json({ erro: msg })

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return erro(res, 405, 'use POST')
  if (!SECRET || !(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)) return erro(res, 503, 'As contas ainda não estão ligadas no servidor.')
  let b = req.body
  try { if (typeof b === 'string') b = JSON.parse(b || '{}') } catch { return erro(res, 400, 'Pedido inválido.') }
  b = b || {}
  try {
    if (b.acao === 'criar' || b.acao === 'entrar') {
      const usuario = normal(b.usuario), senha = String(b.senha || '')
      if (!/^[a-z0-9._-]{3,24}$/.test(usuario)) return erro(res, 400, 'O usuário precisa ter de 3 a 24 letras, números, ponto, traço ou _ (sem espaço).')
      if (senha.length < 8 || senha.length > 200) return erro(res, 400, 'A senha precisa ter pelo menos 8 caracteres.')
      const id = idDe(usuario)
      const c = await conta(id)
      if (b.acao === 'criar') {
        if (c) return erro(res, 409, 'Esse usuário já existe. Escolha outro ou entre com ele.')
        const sal = b64u(crypto.randomBytes(16))
        const nova = { usuario, sal, hash: await hashSenha(senha, sal), criado: Date.now(), gen: 1, versao: 0, atualizado: 0, falhas: 0, bloqueioAte: 0 }
        await salvarConta(id, nova)
        return res.status(200).json({ token: assinar(id, usuario, 1), usuario, versao: 0, atualizado: 0 })
      }
      if (!c) return erro(res, 401, 'Usuário ou senha incorretos.')
      if (c.bloqueioAte > Date.now()) return erro(res, 429, `Muitas tentativas. Tente de novo em ${Math.ceil((c.bloqueioAte - Date.now()) / 60000)} min.`)
      const h = await hashSenha(senha, c.sal)
      if (!crypto.timingSafeEqual(Buffer.from(h), Buffer.from(c.hash))) {
        c.falhas = (c.falhas || 0) + 1
        if (c.falhas >= MAX_FALHAS) { c.falhas = 0; c.bloqueioAte = Date.now() + BLOQUEIO_MIN * 60000 }
        await salvarConta(id, c)
        return erro(res, 401, 'Usuário ou senha incorretos.')
      }
      if (c.falhas) { c.falhas = 0; await salvarConta(id, c) }
      return res.status(200).json({ token: assinar(id, usuario, c.gen), usuario, versao: c.versao, atualizado: c.atualizado })
    }

    const a = await autenticado(b.token)
    if (!a) return erro(res, 401, 'Sua sessão expirou. Entre de novo.')
    const { id, c } = a

    if (b.acao === 'versao') return res.status(200).json({ versao: c.versao, atualizado: c.atualizado })
    if (b.acao === 'baixar') {
      const t = c.versao ? await ler(caminhoDados(id)) : null
      return res.status(200).json({ versao: c.versao, atualizado: c.atualizado, dados: t ? decifrar(t) : null })
    }
    if (b.acao === 'salvar') {
      if (!b.dados || typeof b.dados !== 'object') return erro(res, 400, 'Sem dados para salvar.')
      // outro aparelho salvou depois da última vez que este baixou: devolve o atual para juntar
      if (c.versao && b.base !== c.versao) {
        const t = await ler(caminhoDados(id))
        return res.status(409).json({ versao: c.versao, atualizado: c.atualizado, dados: t ? decifrar(t) : null })
      }
      await gravar(caminhoDados(id), cifrar(b.dados))
      c.versao = (c.versao || 0) + 1; c.atualizado = Date.now()
      await salvarConta(id, c)
      return res.status(200).json({ versao: c.versao, atualizado: c.atualizado })
    }
    if (b.acao === 'sairTodos') { c.gen = (c.gen || 1) + 1; await salvarConta(id, c); return res.status(200).json({ ok: true }) }
    if (b.acao === 'apagar') {
      const h = await hashSenha(String(b.senha || ''), c.sal)
      if (!crypto.timingSafeEqual(Buffer.from(h), Buffer.from(c.hash))) return erro(res, 401, 'Senha incorreta.')
      await del([caminhoDados(id), caminhoConta(id)].map(String)).catch(() => {})
      return res.status(200).json({ ok: true })
    }
    return erro(res, 400, 'Ação desconhecida.')
  } catch (e) {
    console.error('conta', e)
    return erro(res, 500, 'Não consegui falar com o armazenamento agora. Tente de novo em instantes.')
  }
}
