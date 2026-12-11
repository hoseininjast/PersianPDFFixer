import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(root, 'public/logo-mark.svg')
const icons = join(root, 'public/icons')

await mkdir(icons, { recursive: true })

const outputs = [
  ['favicon.png', 64],
  ['apple-touch-icon.png', 180],
  ['pwa-192.png', 192],
  ['pwa-512.png', 512],
  ['pwa-maskable-512.png', 512],
]

for (const [filename, size] of outputs) {
  await sharp(source)
    .resize(size, size, { fit: 'contain', background: '#163d34' })
    .png({ compressionLevel: 9 })
    .toFile(join(icons, filename))
}

await sharp(source)
  .resize(512, 512, { fit: 'contain', background: '#163d34' })
  .png({ compressionLevel: 9 })
  .toFile(join(root, 'public/favicon.png'))

console.log(`Generated ${outputs.length + 1} icon files.`)
