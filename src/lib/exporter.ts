import type { PageResult } from './types'

export function selectedPageText(page: PageResult): string {
  if (page.selectedSource === 'ocr' && page.ocr) return page.ocr.best.text
  return page.extracted.text
}

export function buildPlainText(pages: readonly PageResult[]): string {
  return pages
    .map((page) => `[Page ${page.pageNumber}]\n${selectedPageText(page).trim()}`)
    .join('\n\n')
    .trim()
}

export function buildMarkdown(
  pages: readonly PageResult[],
  documentName: string,
): string {
  const title = documentName.replace(/\.[^.]+$/u, '')
  return [
    `# ${title}`,
    '',
    ...pages.flatMap((page) => [
      `## Page ${page.pageNumber}`,
      '',
      selectedPageText(page).trim(),
      '',
    ]),
  ]
    .join('\n')
    .trim()
}

export async function buildDocx(
  pages: readonly PageResult[],
  documentName: string,
): Promise<Blob> {
  const {
    AlignmentType,
    Document,
    HeadingLevel,
    Packer,
    Paragraph,
    TextRun,
  } = await import('docx')

  const children = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      bidirectional: true,
      alignment: AlignmentType.RIGHT,
      children: [
        new TextRun({
          text: documentName.replace(/\.[^.]+$/u, ''),
          rightToLeft: true,
          font: 'Vazirmatn',
        }),
      ],
    }),
  ]

  for (const page of pages) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        bidirectional: true,
        alignment: AlignmentType.RIGHT,
        children: [
          new TextRun({
            text: `صفحه ${toPersianDigits(page.pageNumber)}`,
            rightToLeft: true,
            font: 'Vazirmatn',
          }),
        ],
      }),
    )

    const lines = selectedPageText(page).split(/\r?\n/u)
    for (const line of lines) {
      children.push(
        new Paragraph({
          bidirectional: true,
          alignment: AlignmentType.RIGHT,
          children: [
            new TextRun({
              text: line || ' ',
              rightToLeft: true,
              font: 'Vazirmatn',
            }),
          ],
        }),
      )
    }
  }

  const document = new Document({
    creator: 'Persian PDF Fixer',
    title: documentName.replace(/\.[^.]+$/u, ''),
    description: 'Persian text recovered locally by Persian PDF Fixer.',
    sections: [
      {
        properties: {},
        children,
      },
    ],
  })

  return Packer.toBlob(document)
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function safeBaseName(filename: string): string {
  const name = filename.replace(/\.[^.]+$/u, '')
  const cleaned = name
    .replace(/[^\p{L}\p{N}\-_ ]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim()
  return cleaned || 'persian-pdf'
}

function toPersianDigits(value: number): string {
  return String(value).replace(/\d/gu, (digit) =>
    String.fromCharCode(0x06f0 + Number(digit)),
  )
}
