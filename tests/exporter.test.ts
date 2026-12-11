import { describe, expect, it } from 'vitest'
import { buildMarkdown, buildPlainText, safeBaseName } from '@/lib/exporter'
import type { PageResult } from '@/lib/types'
import type { RepairCandidate } from '@/lib/repair'
import { scoreText } from '@/lib/scoring'

const text = 'این یک سند فارسی است.'
const candidate: RepairCandidate = {
  id: 'raw',
  label: 'As extracted',
  text,
  steps: ['raw'],
  quality: scoreText(text),
  rank: 0,
}

const pages: PageResult[] = [
  {
    pageNumber: 1,
    previewUrl: '',
    width: 612,
    height: 792,
    rawText: text,
    extracted: candidate,
    extractedCandidates: [candidate],
    ocr: null,
    selectedSource: 'extracted',
    phase: 'done',
    progress: 1,
    progressLabel: 'Done',
    error: null,
  },
]

describe('text exports', () => {
  it('builds plain text with page markers', () => {
    expect(buildPlainText(pages)).toContain('[Page 1]')
    expect(buildPlainText(pages)).toContain(text)
  })

  it('builds Markdown headings', () => {
    const markdown = buildMarkdown(pages, 'sample.pdf')
    expect(markdown).toContain('# sample')
    expect(markdown).toContain('## Page 1')
  })

  it('sanitizes download filenames while retaining Persian', () => {
    expect(safeBaseName('گزارش / نهایی.pdf')).toBe('گزارش نهایی')
  })
})
