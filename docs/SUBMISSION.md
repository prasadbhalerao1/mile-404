# Hack404 submission · MILE 404: Hollow Mile

Paste-ready answers for the haX.baby submission form.

**Live URL:** https://midnight-cipher.cv

**A broken link that lands on the 404:** https://midnight-cipher.cv/this-road-does-not-exist (any path works: try `/blog/my-cat` or `/a/b/c`)

**Repository:** https://github.com/prasadbhalerao1/mile-404 (README explains how to run it)

## Project story

**The world.** Haunted, *The Last Transmission*. On 17 November 1961 Interstate 40 opened and bypassed the small towns on Route 66: places that still existed but could no longer be reached. A 404 in the physical world. Hollow Mile is one of them. Its clocks stopped at 17:17, its tourism bureau never got the memo, and WHM 40.4 still reads road reports for a road nobody drives.

**What the destination represents.** The homepage is the town, and it is a game: a 1961 newsreel hands over to a drivable 3D Hollow Mile at golden hour, and the visitor shuts down the three things that keep its 1961 welcome running (the drive-in projector, the WHM transmitter, the motel's VACANCY sign) before driving home to an ending where the welcome starts again, for them. Every address that doesn't exist is a broken road into the same town after it died: the server answers 404, a short film ends on *YOU WEREN'T SUPPOSED TO BE HERE STOP*, and the visitor arrives at night in a ruined Hollow Mile. A billboard lights up with their URL. Their URL is also a radio frequency: tune the car radio to it and recover one of five fragments of June Bell's final broadcast, which ends with the old road home. Every new broken URL carries another fragment, and the town remembers the broken roads you came in on.

**How it was built.** Vite multi-page app, React 19 and TypeScript; React Three Fiber with the three.js WebGPU renderer (WebGL2 mode) and TSL materials; Rapier physics for the car and loose props; a Web Audio engine with buses, ducking and positional sound, and a score composed in code. Buildings, townspeople and props are Sketchfab (CC BY) and Poly Haven (CC0) models, cleaned and cut in Blender with scripts and compressed with glTF-Transform. Cloudflare Pages serves `404.html` with status 404 for every unknown path (a middleware covers `/404` itself), the help message and Road home link are in the static HTML before any JavaScript, and a service worker keeps the town (and the 404 status) working offline. The visitor register is a shared guestbook on Cloudflare D1. Performance is treated like a game's: models collapse to a few shared shaders and ship KTX2 textures, the film is the loading screen (the gate is up in ~0.4 s and a click starts the film in ~0.1 s), and Lighthouse mobile scores 95 / 100 / 100 / 100.

## Side quests
Guestbook of the lost (the motel register, shared) · It knows the way back (did-you-mean plus the radio's route home) · Sound, with a mute · Works offline · A secret for the curious (tab titles, a console telegram, words in the path, the five fragments) · Lost in three languages (the help bar in six; June on WHM 40.7 in Hindi and Japanese).
