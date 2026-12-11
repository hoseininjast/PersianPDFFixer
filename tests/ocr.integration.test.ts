import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { createWorker, OEM, PSM } from 'tesseract.js'
import { describe, expect, it } from 'vitest'

const runOcrTests = process.env.RUN_OCR_TESTS === '1' ? describe : describe.skip
const root = process.cwd()

runOcrTests(
  'bundled Persian OCR smoke test',
  () => {
    it(
      'loads the local fas model and recognizes clean synthetic Persian text',
      async () => {
        const image = await renderSyntheticPage()
        const worker = await createWorker('fas', OEM.LSTM_ONLY, {
          langPath: join(root, 'public/tessdata'),
          cacheMethod: 'none',
          gzip: true,
        })

        try {
          await worker.setParameters({
            preserve_interword_spaces: '1',
            tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
          })
          const result = await worker.recognize(image)
          const letters = result.data.text.match(/[\u0600-\u06FF]/gu) ?? []

          expect(letters.length).toBeGreaterThan(10)
          expect(typeof result.data.confidence).toBe('number')
        } finally {
          await worker.terminate()
        }
      },
      120_000,
    )
  },
)

async function renderSyntheticPage(): Promise<Buffer> {
  const font = await readFile(
    join(
      root,
      'node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-arabic-wght-normal.woff2',
    ),
  )
  const fontData = font.toString('base64')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="760">
    <defs>
      <style>
        @font-face {
          font-family: Vazirmatn;
          src: url(data:font/woff2;base64,${fontData}) format("woff2");
          font-weight: 100 900;
        }
        text { font-family: Vazirmatn, sans-serif; fill: #18231f; }
      </style>
    </defs>
    <rect width="1400" height="760" fill="#fff"/>
    <text x="1280" y="180" text-anchor="end" font-size="72" font-weight="650">این یک سند فارسی است</text>
    <text x="1280" y="300" text-anchor="end" font-size="48">متن سالم باید قابل کپی و جست‌وجو باشد</text>
    <text x="1280" y="390" text-anchor="end" font-size="48">شماره ۱۲۳ برای بررسی خوانایی</text>
  </svg>`

  return sharp(Buffer.from(svg)).png().toBuffer()
}
