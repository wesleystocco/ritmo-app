import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

/* Só no desenvolvimento: faz o servidor local responder /api/* com as mesmas
   funções que rodam na Vercel (lendo .env.local). Não entra no build. */
function apiLocal() {
  return {
    name: 'api-local',
    apply: 'serve',
    configureServer(server) {
      Object.assign(process.env, loadEnv('development', server.config.root, ''))
      delete process.env.VERCEL_OIDC_TOKEN
      server.middlewares.use(async (req, res, next) => {
        const m = req.url.match(/^\/api\/([a-z]+)(\?.*)?$/)
        if (!m) return next()
        try {
          const mod = await server.ssrLoadModule(`/api/${m[1]}.js`)
          let raw = ''
          for await (const c of req) raw += c
          const url = new URL(req.url, 'http://x')
          const rq = { method: req.method, headers: req.headers, query: Object.fromEntries(url.searchParams), body: raw && /json/.test(req.headers['content-type'] || '') ? JSON.parse(raw) : raw }
          const rs = {
            setHeader: (k, v) => res.setHeader(k, v),
            status(c) { res.statusCode = c; return rs },
            json(o) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)) },
            send(o) { res.end(typeof o === 'string' ? o : JSON.stringify(o)) },
          }
          await mod.default(rq, rs)
        } catch (e) { res.statusCode = 500; res.end(JSON.stringify({ erro: String(e.message || e) })) }
      })
    },
  }
}
export default defineConfig({ plugins: [react(), apiLocal()], base: './', build: { assetsInlineLimit: 0 } })
