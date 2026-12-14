import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

await mkdir('public/images', { recursive: true })
const assets = [
  ['signature', 'Photos/MANEET LOGO.png', [1536]],
  ['obsidian', 'artwork/obsidian.png', [840, 1586]],
  ['maneet', 'Photos/Personal Photo.jpeg', [320, 1280]],
  ['certificate', 'Photos/Certificate.jpeg', [880, 2400]],
  ['profile', 'Photos/Game.jpeg', [1600]],
  ['grandmaster', 'Photos/Game GM.jpeg', [1600]],
]
for (const [name, source, widths] of assets.filter(([id]) => !process.argv[2] || id === process.argv[2])) {
  for (const width of widths) {
    const result = await sharp(source).autoOrient().resize({width, withoutEnlargement:true})
      .webp({quality: name === 'certificate' ? 90 : 86}).toFile(`public/images/${name}-${width}.webp`)
    console.log(name, result.width, result.height, result.size)
  }
}
