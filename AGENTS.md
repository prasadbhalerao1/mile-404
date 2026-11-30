# MILE 404 — agent guide

A haunted 1958 tourism site for Hollow Mile. Five real pages; every other URL is the MILE 404 experience.
Design source of truth: `docs/BRIEF.md` (rules), `docs/HOMEPAGE_STORY.md` (the homepage game) and `docs/STORY_BIBLE.md` (lore, the 404).

## Hard rules
- Unknown paths (any depth, including `/404` and `/200`) must return **document status 404** from the server. Never redirect to a 404 page. Never rely on client routing for status.
- Real routes live in `src/routing/routes.ts`. Adding a page means adding it there **and** an `index.html` entry.
- The visitor's path is untrusted: render it only as React text, via `readArrivalRoute()`. Never `innerHTML`, never `dangerouslySetInnerHTML`.
- "Did you mean" links only to `REAL_ROUTES`. No open redirects.
- A plain message and a real `href="/"` Home link must be visible before JS loads and at every moment after.
- Silent until the visitor turns sound on. Respect `prefers-reduced-motion`. Works at 360px, keyboard only, and with a screen reader.
- No trackers, analytics or secrets in client code. Persistent visitor state is `localStorage` only, wrapped in try/catch.
- Horror comes from contradiction and stillness. No gore, VHS filters or black-and-red horror UI. The only jump moments are the 404's five scares: each fires once, never in the first 40 seconds, after a warning on the gate, with a reduced-motion alternative.
- No box or primitive geometry for anything the visitor looks at: buildings, people and props are real models (credited), cleaned with the scripts in `tools/blender/`.

## Layout
```
index.html, 404.html, <page>/index.html   HTML shells (Vite multi-page)
src/entries/      one entry per HTML shell
src/routing/      routes, arrival-path parsing, suggestions (unit tested)
src/game/         GameStage: the shell (canvas, intro, HUD, story moments)
src/story/front/  the homepage game ("The Welcome Never Ends"): state machine, missions
src/story/back/   the 404 (exploration, the receiver, road memory, easter eggs)
src/world/        the 3D town: plan, building models, kit (colliders), car, haunt/, welcome/
src/intro/        the two films (the homepage newsreel, the 404's Telegram)
src/film/         Remotion composition for the homepage film
src/audio/        Web Audio engine, soundscape director, voice player
src/lore/         all story text and transcripts (no copy hard-coded in components)
src/lost/         the 404 page's help bar (suggestion, translations)
functions/        Cloudflare Pages Functions: the 404 middleware, the register API
scripts/          verify-404, the service worker, llms-full.txt, SEO heads
tools/            asset pipelines: Sketchfab/Poly Haven fetchers, Blender scripts, audio, voices
docs/             brief, stories, voice script, asset credits, submission
```

## Commands
- `npm run dev` · `npm run build` · `npm run preview`
- `npm test` — unit tests · `npm run typecheck`
- `npm run verify:404 -- <baseUrl>` — the judges' status-code bench test (run against dev, preview and production)
- `npm run film` — Remotion Studio for the welcome film
- After cloning: `npx remotion skills add` links the Remotion skills into `.claude/skills/`

## Working agreements
- Every external asset goes into `docs/ASSET_CREDITS.md` before it is committed.
- Small modules. Copy in `src/lore/`. State transitions in explicit state machines.
