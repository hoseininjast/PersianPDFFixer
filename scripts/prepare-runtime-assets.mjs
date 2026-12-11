import { cp, mkdir, readdir, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const nodeModules = join(root, 'node_modules')

const copies = [
  ['pdfjs-dist/cmaps', 'public/pdfjs/cmaps'],
  ['pdfjs-dist/standard_fonts', 'public/pdfjs/standard_fonts'],
]

async function copyDirectory(source, destination) {
  if (!existsSync(source)) return
  await mkdir(destination, { recursive: true })
  for (const entry of await readdir(source, { withFileTypes: true })) {
    const from = join(source, entry.name)
    const to = join(destination, entry.name)
    if (entry.isDirectory()) {
      await copyDirectory(from, to)
    } else {
      await cp(from, to)
    }
  }
}

async function copyFile(source, destination) {
  if (!existsSync(source)) return false
  await mkdir(dirname(destination), { recursive: true })
  await cp(source, destination)
  return true
}

for (const [from, to] of copies) {
  await copyDirectory(join(nodeModules, from), join(root, to))
}

const workerSource = join(nodeModules, 'tesseract.js/dist/worker.min.js')
const workerCopied = await copyFile(workerSource, join(root, 'public/tesseract/worker.min.js'))
if (!workerCopied) {
  console.warn('Tesseract worker was not found. Run npm install first.')
}

const coreSource = join(nodeModules, 'tesseract.js-core')
const coreDestination = join(root, 'public/tesseract/core')
if (existsSync(coreSource)) {
  await rm(coreDestination, { recursive: true, force: true })
  await mkdir(coreDestination, { recursive: true })
  // The LSTM .wasm.js build embeds its corresponding wasm binary. Pinning this
  // single portable build avoids shipping every SIMD variant and keeps the PWA
  // offline cache predictable.
  await cp(
    join(coreSource, 'tesseract-core-lstm.wasm.js'),
    join(coreDestination, 'tesseract-core-lstm.wasm.js'),
  )
}
