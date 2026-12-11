import { describe, expect, it } from 'vitest'
import { assemblePageText } from '@/lib/layout'

describe('PDF text line assembly', () => {
  it('groups fragments by baseline and orders RTL fragments right-to-left', () => {
    const text = assemblePageText([
      { str: 'است', transform: [1, 0, 0, 1, 55, 700], width: 30, height: 14 },
      { str: 'فارسی', transform: [1, 0, 0, 1, 100, 699], width: 48, height: 14 },
      { str: 'این', transform: [1, 0, 0, 1, 160, 701], width: 30, height: 14 },
    ])
    expect(text).toBe('این فارسی است')
  })

  it('preserves separate lines', () => {
    const text = assemblePageText([
      { str: 'خط اول', transform: [1, 0, 0, 1, 60, 700], width: 60, height: 14 },
      { str: 'خط دوم', transform: [1, 0, 0, 1, 60, 680], width: 60, height: 14 },
    ])
    expect(text).toBe('خط اول\nخط دوم')
  })

  it('preserves paragraph-sized vertical gaps', () => {
    const text = assemblePageText([
      { str: 'خط اول', transform: [1, 0, 0, 1, 60, 700], width: 60, height: 14 },
      { str: 'خط دوم', transform: [1, 0, 0, 1, 60, 682], width: 60, height: 14 },
      { str: 'پاراگراف تازه', transform: [1, 0, 0, 1, 60, 610], width: 100, height: 14 },
    ])
    expect(text).toBe('خط اول\nخط دوم\n\nپاراگراف تازه')
  })
})
