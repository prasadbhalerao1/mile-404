# MILE 404

*Visit Hollow Mile. You'll never want to leave.*

An entry for the [haX.baby 404 Hackathon](https://hax.baby/hack404) (Haunted theme, "The Last Transmission").

Hollow Mile is a cheerful 1958 roadside tourism site. Its five pages are real. Type any other address and the broken URL becomes the road you drove in on: a welcome film that knows where you came from, a radio still broadcasting on 40.4, and a way home that's always on screen.

## Run it

Requires Node 22+.

```bash
npm install
npm run dev          # http://localhost:5173
```

Try `http://localhost:5173/blog/my-cat` or any other made-up path.

## Check the 404 contract

Every invented path returns a real HTTP 404 document; the five real pages return 200.

```bash
npm run verify:404                          # against dev
npm run build && npm run preview            # production build on :4173
npm run verify:404 -- http://localhost:4173
npm test                                    # unit tests
```

## Deploy

Hosted on Cloudflare Pages: **https://mile-404.pages.dev**

```bash
npm run deploy                                    # build and upload (needs wrangler login)
npm run verify:404 -- https://mile-404.pages.dev  # the bench test, live
```

`functions/_middleware.ts` makes `/404`, `/404/` and `/404.html` answer 404 too (Pages would otherwise serve the 404 page at `/404` with status 200). `public/_headers` sets a strict Content-Security-Policy and other security headers.

## How it works

- Vite multi-page build: `index.html`, `diner/`, `motel/`, `map/`, `visitors/` are real pages; `404.html` is served by the host with status 404 for every other path.
- The 404 shows its message and a Home link in plain HTML before any script loads. The experience loads on top.
- The visitor's path is parsed as untrusted text (`src/routing/arrival.ts`) and only rendered as text.
- "Did you mean" (`src/routing/suggest.ts`) fuzzy-matches the path against the real pages only.

See [AGENTS.md](AGENTS.md) for the project layout, and [docs/](docs/) for the brief, story bible and asset credits.
