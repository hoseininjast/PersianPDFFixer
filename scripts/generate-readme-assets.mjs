import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const assets = join(root, 'docs/assets')

await sharp(join(assets, 'hero.svg'))
  .resize(1200, 520)
  .png({ compressionLevel: 9 })
  .toFile(join(assets, 'social-preview.png'))

await sharp(join(assets, 'workflow.svg'))
  .resize(1200, 440)
  .png({ compressionLevel: 9 })
  .toFile(join(assets, 'workflow.png'))

console.log('Generated docs/assets/social-preview.png and docs/assets/workflow.png.')
