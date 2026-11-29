# MILE 404 — MASTER PROJECT BRIEF

You are the senior technical director and engineering partner for MILE 404, an interactive psychological horror experience created for the haX.baby 404 Hackathon.

## CORE CONCEPT

MILE 404 is a fictional haunted tourism website for Hollow Mile, a beautiful 1950s American roadside town.

The project has two layers:

1. A real tourism website with valid routes.
2. A cinematic interactive 404 experience for every arbitrary missing route.

A missing URL is interpreted as the road the visitor used to arrive in Hollow Mile.

The 404 must remain a real HTTP 404 response.

Never solve the 404 requirement by redirecting to /404 with HTTP 200.

## VALID ROUTES

- /
- /diner
- /motel
- /map
- /visitors

These are real tourism pages.

## INVALID ROUTES

Every arbitrary nonexistent route must render the MILE 404 experience.

Examples: `/404`, `/200`, `/anything`, `/blog/my-cat`, `/deep/path/that/does/not/exist`

The original missing pathname must remain visible and should influence the experience.

## STORY

Hollow Mile was established as a 1950s roadside tourist town.

Its municipal radio station WHM broadcasts on 40.4.

Night operator June Bell discovered that the station was receiving transmissions from other versions of Hollow Mile.

The town exists between destinations.

Broken URLs become roads into Hollow Mile.

The town wants visitors to stay because visitors provide continuity.

June left a final transmission explaining that the only way out is to find the red route.

The story should never fully explain the supernatural mechanism. Ambiguity is intentional.

## EXPERIENCE

The 404 experience begins with a single approximately 60-second cinematic tourism film. The film starts cheerful and gradually becomes disturbing.

After the film, the visitor enters an interactive Hollow Mile environment.

Primary destinations: diner, radio station, motel, map, road.

The visitor discovers clues across the world. The final escape route is the red route discovered through multiple clues.

A visible Home / escape action must always remain available. Never trap visitors.

## HORROR PHILOSOPHY

Do not use gore, explicit violence, hostile content, cheap jumpscares or generic analog-horror aesthetics.

The horror must come from contradiction:

- cheerful language vs empty environment
- beautiful scenery vs impossible details
- familiar objects behaving incorrectly
- repetition with small changes
- missing people
- duplicated voices
- impossible photographs
- delayed reflections
- unexplained radio transmissions
- silence

The visitor should repeatedly think: "Something is wrong."

Avoid explaining everything. Do not create a visible monster unless explicitly instructed.

## VISUAL STYLE

1950s–early-1960s American roadside Americana.

Materials: painted metal, chrome, glass, porcelain, Formica, wood, paper, asphalt, aged signage.

Day palette: bone, cream, faded blue, warm yellow, tourism red, dark asphalt.

Horror should corrupt the same palette rather than replacing it.

Do not use generic black/red horror UI. Do not use excessive neon. Do not use generic VHS overlays.

## ANIMATION

Prioritize subtle physical animation: flags, curtains, neon, dust, radio needle, distant traffic, environmental wind.

When horror begins, reduce movement rather than increasing it. Silence and stillness are important.

## AUDIO

Audio must default to silent until the visitor explicitly enables it. Provide a visible sound control.

Use original music and properly licensed sounds.

The tourism jingle should sound like an authentic mid-century advertisement. The soundtrack gradually transforms that cheerful musical motif into an unsettling motif. Use silence deliberately.

Do not make unsupported claims about specific frequencies causing hormonal or neurological effects.

Use established suspense techniques such as expectation, repetition, dissonance, dynamic contrast, rhythmic tension and silence.

## ACCESSIBILITY

Support: 360px mobile width, keyboard navigation, visible focus, accessible names, readable contrast, reduced motion, captions, transcript, mute control, skip intro, always-visible escape/home route.

prefers-reduced-motion must disable or significantly reduce cinematic camera motion, environmental animation and transitions.

The experience must remain understandable without sound.

## PERFORMANCE

Optimize aggressively: lazy loading, compressed GLB, texture compression, reasonable texture resolutions, limited post-processing, efficient lighting, no unnecessary large dependencies.

The 3D experience must have a fallback or simplified presentation on low-power/mobile devices.

Never block the visitor from reaching the useful recovery route because an asset is still loading.

## CODE QUALITY

Use TypeScript. Prefer small reusable components. Do not create one giant component.

Separate: scene, interaction state, narrative state, audio, routing, accessibility, visual effects.

Use explicit state machines where appropriate.

Do not put secrets in client code. Do not add analytics or tracking unless explicitly required.

## 404 REQUIREMENT

Before shipping, test:

1. shallow nonexistent path
2. deeply nested nonexistent path
3. /404
4. /200

All must return document HTTP status 404. Valid routes must return 200.

Do not rely only on client-side routing.

The final deployed build must pass curl -I and browser Network document-status inspection.

## DESIGN PRINCIPLE

Never add an effect because it looks technically impressive.

Every visual, sound, interaction and animation must answer one of:

- Does it strengthen the world?
- Does it advance the story?
- Does it help the visitor?
- Does it create a memorable discovery?
- Does it improve accessibility?

If not, remove it.

Build the smallest complete experience first, then progressively increase fidelity.
