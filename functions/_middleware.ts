// Cloudflare Pages serves 404.html at the pretty URL /404 with status 200.
// A missing page must never answer 200, so those paths get the real status.
interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> }
}

interface Context {
  request: Request
  env: Env
  next: () => Promise<Response>
}

const NOT_FOUND_PAGE_PATHS = new Set(['/404', '/404/', '/404.html'])

export async function onRequest({ request, env, next }: Context): Promise<Response> {
  const url = new URL(request.url)
  if (!NOT_FOUND_PAGE_PATHS.has(url.pathname.toLowerCase())) return next()

  // The asset is served at its pretty URL; /404.html itself is only a redirect to it.
  const page = await env.ASSETS.fetch(new Request(new URL('/404', url), request))
  return new Response(request.method === 'HEAD' ? null : page.body, { status: 404, headers: page.headers })
}
