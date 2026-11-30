// Renders the 60-second trailer to docs/trailer/mile-404-trailer.mp4.
// The game's sound is copied next to the captured frames (tools/trailer/public/shots) so Remotion
// serves both from one public directory.
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const pub = `${root}tools/trailer/public`
cpSync(`${root}public/audio`, `${pub}/audio`, { recursive: true })
mkdirSync(`${root}docs/trailer`, { recursive: true })
execFileSync('npx', ['remotion', 'render', 'src/film/index.ts', 'Trailer', 'docs/trailer/mile-404-trailer.mp4', '--public-dir=tools/trailer/public', '--crf=26'], { cwd: root, stdio: 'inherit', shell: true })
