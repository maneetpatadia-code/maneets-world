import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

await mkdir('public/images', { recursive: true })
const assets = [
  ['day', 'artwork/exec-7d6c8736-d1c5-4c2a-ad45-b754c96ed172.png', [768, 1254]],
  ['night', 'artwork/exec-8d50c8b6-2dd4-427d-990d-8f85b7d054be.png', [768, 1254]],
  ['maneet', 'Photos/Personal Photo.jpeg', [320, 1280]],
  ['certificate', 'Photos/Certificate.jpeg', [880, 2400]],
  ['profile', 'Photos/Game.jpeg', [1600]],
  ['grandmaster', 'Photos/Game GM.jpeg', [1600]],
]
for (const [name, source, widths] of assets) {
  for (const width of widths) {
    const result = await sharp(source).autoOrient().resize({width, withoutEnlargement:true})
      .webp({quality: name === 'certificate' ? 90 : 86}).toFile(`public/images/${name}-${width}.webp`)
    console.log(name, result.width, result.height, result.size)
  }
}
