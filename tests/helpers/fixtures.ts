import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { assemblePageText } from '@/lib/layout'

const fixtureDirectory = join(process.cwd(), 'tests/fixtures/generated')

export async function extractFixtureText(name: string): Promise<string> {
  const data = new Uint8Array(
    await readFile(join(fixtureDirectory, `${name}.pdf`)),
  )
  const loadingTask = getDocument({
    data,
    useSystemFonts: false,
  })
  const document = await loadingTask.promise

  try {
    const page = await document.getPage(1)
    const content = await page.getTextContent()
    return assemblePageText(
      content.items
        .filter((item) => 'str' in item)
        .map((item) => ({
          str: item.str,
          transform: item.transform,
          width: item.width,
          height: item.height,
          hasEOL: item.hasEOL,
        })),
    )
  } finally {
    await loadingTask.destroy()
  }
}
