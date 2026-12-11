import { describe, expect, it } from 'vitest'
import {
  normalizePersianCharacters,
  normalizeUnicode,
  reverseArabicRuns,
  reverseRtlWordOrder,
  visualOrderToLogical,
} from '@/lib/unicode'

describe('Persian normalization', () => {
  it('converts Arabic Presentation Forms to base letters', () => {
    expect(normalizeUnicode('ﺍﯾﻦ ﯾﮏ ﺳﻨﺪ')).toBe('این یک سند')
  })

  it('normalizes Arabic yeh, kaf, digits, and bidi controls', () => {
    expect(
      normalizePersianCharacters('اين كتاب ١٢٣\u200F صفحه'),
    ).toBe('این کتاب ۱۲۳ صفحه')
  })

  it('reverses only Arabic runs', () => {
    expect(reverseArabicRuns('نیا PDF کی ۱۲۳ تسا')).toBe('این PDF یک ۱۲۳ است')
  })

  it('reverses RTL word order without reversing digits or Latin', () => {
    expect(reverseRtlWordOrder('است فارسی PDF شماره ۱۲۳ این')).toBe(
      'این ۱۲۳ شماره PDF فارسی است',
    )
  })

  it('repairs fully visual-order RTL text with bidi levels', () => {
    expect(visualOrderToLogical('تسا یسراف دنس کی نیا')).toBe(
      'این یک سند فارسی است',
    )
  })
})
