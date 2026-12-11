import { describe, expect, it } from 'vitest'
import { extractFixtureText } from './helpers/fixtures'
import { buildRepairCandidates } from '@/lib/repair'
import { OCR_QUALITY_THRESHOLD, scoreText } from '@/lib/scoring'
import { countPresentationForms } from '@/lib/unicode'

describe('generated broken PDF fixtures', () => {
  it('repairs RTL characters that are reversed within words', async () => {
    const raw = await extractFixtureText('reversed-characters')
    expect(scoreText(raw).needsOcr).toBe(true)

    const result = buildRepairCandidates(raw)
    expect(result.best.text).toContain('این یک سند فارسی')
    expect(result.best.text).toContain('متن اصلی باید')
    expect(result.needsOcr).toBe(false)
  })

  it('repairs Arabic Presentation Forms', async () => {
    const raw = await extractFixtureText('presentation-forms')
    expect(countPresentationForms(raw)).toBeGreaterThan(0)

    const result = buildRepairCandidates(raw)
    expect(result.best.text).toContain('این یک سند فارسی است')
    expect(countPresentationForms(result.best.text)).toBe(0)
  })

  it('repairs visual word order while preserving Latin and Persian digits', async () => {
    const raw = await extractFixtureText('visual-order')
    expect(raw).toContain('PDF')

    const result = buildRepairCandidates(raw)
    expect(result.best.text).toContain('این یک سند فارسی است')
    expect(result.best.text).toContain('PDF')
    expect(result.best.text).toContain('۱۲۳')
  })

  it('normalizes Arabic yeh, kaf, and Arabic-Indic digits', async () => {
    const raw = await extractFixtureText('arabic-variants')
    const result = buildRepairCandidates(raw)
    expect(result.best.text).toContain('این کتاب')
    expect(result.best.text).toContain('۱۲۳')
    expect(result.best.text).toContain('۴۵۶')
    expect(result.best.text).not.toContain('ي')
    expect(result.best.text).not.toContain('ك')
  })

  it('routes missing font mappings to OCR', async () => {
    const raw = await extractFixtureText('garbage-mapping')
    const result = buildRepairCandidates(raw)
    expect(result.best.quality.score).toBeLessThan(OCR_QUALITY_THRESHOLD)
    expect(result.needsOcr).toBe(true)
  })

  it('routes image-only pages to OCR', async () => {
    const raw = await extractFixtureText('image-only')
    expect(raw).toBe('')
    expect(buildRepairCandidates(raw).needsOcr).toBe(true)
  })
})
