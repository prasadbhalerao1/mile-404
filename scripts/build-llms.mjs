// Writes dist/llms-full.txt after `vite build`: llms.txt followed by the story and design docs,
// so language models get the whole of Hollow Mile in one plain-text file.
import { readFile, writeFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const parts = ['public/llms.txt', 'docs/LORE.md', 'docs/GAME_GUIDE.md', 'docs/HOMEPAGE_STORY.md', 'docs/STORY_BIBLE.md', 'docs/VOICE_SCRIPT.md', 'docs/AUDIO_DESIGN.md', 'docs/ASSET_CREDITS.md']
const text = await Promise.all(parts.map(async (part) => `\n\n<!-- ${part} -->\n\n${await readFile(new URL(part, root), 'utf8')}`))
await writeFile(new URL('dist/llms-full.txt', root), text.join('').trim() + '\n')
console.log(`llms-full.txt: ${parts.length} sources`)
