import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Connect, Plugin, ViteDevServer } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { REAL_ROUTES, isRealRoute } from './src/routing/routes.ts'

const root = import.meta.dirname

const API = 'http://127.0.0.1:8788'
const apiProxy = {
  target: API,
  changeOrigin: true,
  configure: (proxy: { on: (event: 'proxyReq', handler: (req: { setHeader: (name: string, value: string) => void }) => void) => void }) =>
    proxy.on('proxyReq', (req) => req.setHeader('origin', API)),
}

// One HTML entry per real page, plus the 404 that every other road leads to.
const pageEntries = Object.fromEntries(
  REAL_ROUTES.map((route) => {
    const name = route.path === '/' ? 'home' : route.path.slice(1)
    const file = route.path === '/' ? 'index.html' : `${route.path.slice(1)}/index.html`
    return [name, resolve(root, file)]
  }),
)

function isDocumentRequest(req: Connect.IncomingMessage): boolean {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false
  const url = new URL(req.url ?? '/', 'http://local')
  if (url.pathname.startsWith('/@') || url.pathname.startsWith('/node_modules/') || url.pathname.startsWith('/api/')) return false
  const hasExtension = /\.[a-z0-9]+$/i.test(url.pathname) && !url.pathname.endsWith('.html')
  return (req.headers.accept ?? '').includes('text/html') || !hasExtension
}

/**
 * Production hosts serve dist/404.html with status 404 for unknown paths.
 * This makes `vite dev` and `vite preview` behave the same, so the real
 * status code is tested from the first line of code, not on deploy day.
 */
function hollowMile404(): Plugin {
  const notFound = (load: (url: string) => Promise<string>): Connect.NextHandleFunction =>
    (req, res, next) => {
      const pathname = new URL(req.url ?? '/', 'http://local').pathname
      if (!isDocumentRequest(req) || isRealRoute(pathname)) return next()
      load(req.url ?? '/')
        .then((html) => {
          res.statusCode = 404
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(req.method === 'HEAD' ? undefined : html)
        })
        .catch(next)
    }

  // Real pages live at /diner/index.html; serve "/diner" from it in place (no redirect).
  const realRouteRewrite: Connect.NextHandleFunction = (req, _res, next) => {
    const url = new URL(req.url ?? '/', 'http://local')
    // The 404 page's own file is not a page either: send it to the 404 handler, not the static server.
    if (url.pathname === '/404.html') {
      req.url = '/__not-a-page__'
      return next()
    }
    if (isDocumentRequest(req) && isRealRoute(url.pathname) && !url.pathname.endsWith('/')) {
      req.url = `${url.pathname}/${url.search}`
    }
    next()
  }

  return {
    name: 'hollow-mile-404',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(realRouteRewrite)
      // Returning a function installs this after Vite's own HTML middleware.
      return () => {
        server.middlewares.use(
          notFound(async (url) =>
            server.transformIndexHtml(url, await readFile(resolve(root, '404.html'), 'utf8')),
          ),
        )
      }
    },
    configurePreviewServer(server) {
      server.middlewares.use(realRouteRewrite)
      return () => {
        server.middlewares.use(notFound(() => readFile(resolve(root, 'dist/404.html'), 'utf8')))
      }
    },
  }
}

export default defineConfig({
  appType: 'mpa',
  plugins: [react(), hollowMile404()],
  // The register's API runs in `wrangler pages dev` (port 8788); dev and preview borrow it.
  // In production the page and API share an origin; the proxy makes that true locally too.
  server: { proxy: { '/api': apiProxy } },
  preview: { proxy: { '/api': apiProxy } },
  build: {
    rollupOptions: {
      input: { ...pageEntries, notFound: resolve(root, '404.html') },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
