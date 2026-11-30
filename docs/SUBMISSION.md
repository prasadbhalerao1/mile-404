# Hack404 submission · MILE 404: Hollow Mile

Paste-ready answers for the haX.baby submission form. **Team Midnight Ciphers:** Prasad Bhalerao, Aayush Deshpande, Vipul Nanaware.

## Project title

MILE 404: Hollow Mile

## What did you build, and how?

When we picked the haunted theme, we started by looking at a lot of 404 pages. Almost all of them were the same thing: a big "404", a sad illustration, a button home. Even the clever ones were a single static page you look at for two seconds and leave. So we asked a different question: what if the 404 wasn't the end of the road, but the start of the show?

That became Hollow Mile, a small Route 66 town that vanished on 17 November 1961. That was the day Interstate 40 opened and bypassed it. It still existed, but nobody could get there anymore. A real-world 404. Its clocks stopped at 17:17, its tourism bureau never got the memo, and its radio station, WHM 40.4, still reads road reports for a road nobody drives.

**The homepage is the town in better days, and it's a game.** A 1961 newsreel plays you in. You tune the radio, and you're behind the wheel of a 1953 Cadillac driving into Hollow Mile at golden hour. The town is a little too welcoming. Your job is to shut down the three things keeping that welcome running: the drive-in projector, the WHM transmitter (a radio puzzle called Dead Air), and the motel's VACANCY sign. Then you drive home, to an ending where the welcome starts again, this time for you.

**But the real show starts when you get lost.** Type any address that doesn't exist and the server answers with a true HTTP 404. Instead of an error page, you get a scene:

- A rain-soaked street at night, with a mile marker reading 404 that only lights up when your headlight (your cursor) passes over it.
- A Western Union telegram printing itself, addressed to the broken URL you typed. You can reply to it, and the bureau answers, with a real road home if one exists.
- A short film, *The Telegram*: a car on a dark interstate, your URL painted on the road, a stranger at the window, and a final line: *YOU WEREN'T SUPPOSED TO BE HERE STOP*.
- Then you arrive in the same town after it died, and you can drive it. A billboard lights up with your URL. "NOT FOUND" is painted across the crossroads. A payphone rings.

Your broken URL is also a radio frequency. Tune the car radio to it and you'll catch one of five fragments of June Bell's last broadcast. Every new broken link brings another fragment, and the town remembers every wrong road you came in on. Find them all and the last transmission tells you the way home.

It's meant to be properly unsettling, but never cheap. The horror comes from stillness and things being slightly wrong: clocks that refuse to move, a figure down the street that is only ever closer when you weren't looking. There are exactly five scares, each one happens once, never in the first 40 seconds, always after a warning, with a calm version for anyone who has reduced motion turned on.

**How we built it:**

- **The site:** React and TypeScript.
- **The world:** a real-time 3D town in Three.js on the WebGPU renderer, with Rapier physics for the car.
- **The films:** made in Remotion.
- **The sound:** our own Web Audio engine. The score is composed in code, with positional sound in the town.
- **Models and textures:** Sketchfab (CC BY) and Poly Haven (CC0), cleaned up in Blender and compressed so the town loads fast.
- **The 404:** Cloudflare Pages returns a genuine 404 status for every unknown path. A plain message and a "Road home" link are there before any JavaScript loads, so even a broken visit is never a dead end.
- **The rest:** a shared visitor guestbook, and the whole thing works offline.

We wanted someone who lands on a broken link to forget, for a few minutes, that they were ever lost.

## Live site URL

https://midnight-cipher.cv

## A broken link that shows your 404

https://midnight-cipher.cv/this-road-does-not-exist (any path works: try `/blog/my-cat` or `/a/b/c`)

## Public repository

https://github.com/prasadbhalerao1/mile-404

## Video

https://youtu.be/Ra9OycMDIg0 (2 minutes; the 404 starts at 0:54)

## AI tools used, and what for

- **Claude (Claude Code):** our main building partner. We used it for writing and debugging code, the 3D scenes, the audio engine, the films, performance work and deployment.
- **ElevenLabs:** the character voices (the radio host, the townspeople and the visitor's own lines), from scripts we wrote.
- **Gemini:** a second-opinion code review.

None of the 3D models, textures or sound effects are AI-generated. They're credited Creative Commons assets from Sketchfab, Poly Haven and Freesound, all listed in [ASSET_CREDITS.md](ASSET_CREDITS.md).

## Side quests

Guestbook of the lost (the motel register, shared) · It knows the way back (did-you-mean, the telegram's reply and the radio's route home) · Sound, with a mute · Works offline · A secret for the curious (tab titles, a console telegram, words in the path, the five fragments) · Lost in three languages (the help bar in six; June on WHM 40.7 in Hindi and Japanese).
