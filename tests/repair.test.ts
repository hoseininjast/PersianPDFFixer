import { describe, expect, it } from 'vitest'
import { buildRepairCandidates } from '@/lib/repair'
import { scoreText } from '@/lib/scoring'

describe('text quality scoring', () => {
  it('gives readable Persian text a high score', () => {
    const quality = scoreText('این یک سند فارسی است و متن آن قابل کپی است')
    expect(quality.score).toBeGreaterThan(0.75)
    expect(quality.needsOcr).toBe(false)
  })

  it('flags reversed characters as needing repair', () => {
    const quality = scoreText('نیا کی دنس یسراف تسا')
    expect(quality.score).toBeLessThan(0.6)
    expect(quality.orderConformance).toBeLessThanOrEqual(0.5)
  })

  it('flags private-use and control characters', () => {
    const quality = scoreText('گ\u0001ش\uE000ب\uFFFD')
    expect(quality.badCharacterRatio).toBeGreaterThan(0)
    expect(quality.needsOcr).toBe(true)
  })
})

describe('repair candidate selection', () => {
  it('selects NFKC for presentation forms', () => {
    const result = buildRepairCandidates('ﺍﯾﻦ ﯾﮏ ﺳﻨﺪ ﻓﺎﺭﺳﯽ ﺍﺳﺖ')
    expect(result.best.text).toBe('این یک سند فارسی است')
    expect(result.needsOcr).toBe(false)
  })

  it('repairs reversed characters within logical word order', () => {
    const result = buildRepairCandidates('نیا کی دنس یسراف تسا')
    expect(result.best.text).toContain('این یک سند فارسی است')
    expect(result.needsOcr).toBe(false)
  })

  it('repairs visual word order with logical character runs', () => {
    const result = buildRepairCandidates('است فارسی سند یک این')
    expect(result.best.text).toContain('این یک سند فارسی است')
    expect(result.needsOcr).toBe(false)
  })

  it('repairs fully visual-order text', () => {
    const result = buildRepairCandidates('تسا یسراف دنس کی نیا')
    expect(result.best.text).toContain('این یک سند فارسی است')
    expect(result.needsOcr).toBe(false)
  })

  it('keeps unrepairable garbage on the OCR path', () => {
    const result = buildRepairCandidates('گ\u0001ش\uE000ب\uFFFD')
    expect(result.needsOcr).toBe(true)
  })
})
