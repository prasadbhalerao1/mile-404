# MILE 404 — agent guide

A haunted 1958 tourism site for Hollow Mile. Five real pages; every other URL is the MILE 404 experience.
Design source of truth: `docs/BRIEF.md` (rules) and `docs/STORY_BIBLE.md` (lore, film, side quests).

## Hard rules
- Unknown paths (any depth, including `/404` and `/200`) must return **document status 404** from the server. Never redirect to a 404 page. Never rely on client routing for status.
- Real routes live in `src/routing/routes.ts`. Adding a page means adding it there **and** an `index.html` entry.
- The visitor's path is untrusted: render it only as React text, via `readArrivalRoute()`. Never `innerHTML`, never `dangerouslySetInnerHTML`.
- "Did you mean" links only to `REAL_ROUTES`. No open redirects.
- A plain message and a real `href="/"` Home link must be visible before JS loads and at every moment after.
- Silent until the visitor turns sound on. Respect `prefers-reduced-motion`. Works at 360px, keyboard only, and with a screen reader.
- No trackers, analytics or secrets in client code. Persistent visitor state is `localStorage` only, wrapped in try/catch.
- Horror comes from contradiction and stillness. No gore, jumpscares, VHS filters or black-and-red horror UI.

## Layout
```
index.html, 404.html, <page>/index.html   HTML shells (Vite multi-page)
src/entries/      one entry per HTML shell
src/routing/      routes, arrival-path parsing, suggestions (unit tested)
src/pages/        the tourism site
src/lost/         the 404 experience (world, destinations, interactions)
src/film/         Remotion composition for the welcome film (played in-page by @remotion/player)
src/audio/        Web Audio engine and score
src/state/        narrative state machine and visit memory
src/lore/         all story text and transcripts (no copy hard-coded in components)
src/a11y/         reduced motion, live regions, captions
scripts/          verify-404.mjs and other checks
docs/             brief, story bible, asset credits
research/         private, gitignored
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
