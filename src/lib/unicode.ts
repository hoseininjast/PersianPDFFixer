import bidiFactory from 'bidi-js'

const bidi = bidiFactory()

const ARABIC_PRESENTATION_FORMS = /[\uFB50-\uFDFF\uFE70-\uFEFF]/gu
const ARABIC_SCRIPT_LETTER = /\p{Script=Arabic}/gu
// Control characters are counted as a quality signal rather than rendered.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/gu
const PRIVATE_USE_CHARACTERS = /[\uE000-\uF8FF]/gu

// Unicode names containing "ISOLATED FORM" in the two Arabic Presentation
// Forms blocks. Keeping the ranges explicit lets scoring distinguish isolated
// glyphs from contextual presentation forms without shipping a Unicode names DB.
const ISOLATED_FORM_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0xfb50, 0xfb50],
  [0xfb52, 0xfb52],
  [0xfb56, 0xfb56],
  [0xfb5a, 0xfb5a],
  [0xfb5e, 0xfb5e],
  [0xfb62, 0xfb62],
  [0xfb66, 0xfb66],
  [0xfb6a, 0xfb6a],
  [0xfb6e, 0xfb6e],
  [0xfb72, 0xfb72],
  [0xfb76, 0xfb76],
  [0xfb7a, 0xfb7a],
  [0xfb7e, 0xfb7e],
  [0xfb82, 0xfb82],
  [0xfb84, 0xfb84],
  [0xfb86, 0xfb86],
  [0xfb88, 0xfb88],
  [0xfb8a, 0xfb8a],
  [0xfb8c, 0xfb8c],
  [0xfb8e, 0xfb8e],
  [0xfb92, 0xfb92],
  [0xfb96, 0xfb96],
  [0xfb9a, 0xfb9a],
  [0xfb9e, 0xfb9e],
  [0xfba0, 0xfba0],
  [0xfba4, 0xfba4],
  [0xfba6, 0xfba6],
  [0xfbaa, 0xfbaa],
  [0xfbae, 0xfbae],
  [0xfbb0, 0xfbb0],
  [0xfbd3, 0xfbd3],
  [0xfbd7, 0xfbd7],
  [0xfbd9, 0xfbd9],
  [0xfbdb, 0xfbdb],
  [0xfbdd, 0xfbde],
  [0xfbe0, 0xfbe0],
  [0xfbe2, 0xfbe2],
  [0xfbe4, 0xfbe4],
  [0xfbea, 0xfbea],
  [0xfbec, 0xfbec],
  [0xfbee, 0xfbee],
  [0xfbf0, 0xfbf0],
  [0xfbf2, 0xfbf2],
  [0xfbf4, 0xfbf4],
  [0xfbf6, 0xfbf6],
  [0xfbf9, 0xfbf9],
  [0xfbfc, 0xfbfc],
  [0xfc00, 0xfc63],
  [0xfcf5, 0xfd10],
  [0xfd3d, 0xfd3d],
  [0xfdf0, 0xfdf9],
  [0xfe70, 0xfe70],
  [0xfe72, 0xfe72],
  [0xfe74, 0xfe74],
  [0xfe76, 0xfe76],
  [0xfe78, 0xfe78],
  [0xfe7a, 0xfe7a],
  [0xfe7c, 0xfe7c],
  [0xfe7e, 0xfe7e],
  [0xfe80, 0xfe81],
  [0xfe83, 0xfe83],
  [0xfe85, 0xfe85],
  [0xfe87, 0xfe87],
  [0xfe89, 0xfe89],
  [0xfe8d, 0xfe8d],
  [0xfe8f, 0xfe8f],
  [0xfe93, 0xfe93],
  [0xfe95, 0xfe95],
  [0xfe99, 0xfe99],
  [0xfe9d, 0xfe9d],
  [0xfea1, 0xfea1],
  [0xfea5, 0xfea5],
  [0xfea9, 0xfea9],
  [0xfeab, 0xfeab],
  [0xfead, 0xfead],
  [0xfeaf, 0xfeaf],
  [0xfeb1, 0xfeb1],
  [0xfeb5, 0xfeb5],
  [0xfeb9, 0xfeb9],
  [0xfebd, 0xfebd],
  [0xfec1, 0xfec1],
  [0xfec5, 0xfec5],
  [0xfec9, 0xfec9],
  [0xfecd, 0xfecd],
  [0xfed1, 0xfed1],
  [0xfed5, 0xfed5],
  [0xfed9, 0xfed9],
  [0xfedd, 0xfedd],
  [0xfee1, 0xfee1],
  [0xfee5, 0xfee5],
  [0xfee9, 0xfee9],
  [0xfeed, 0xfeed],
  [0xfeef, 0xfeef],
  [0xfef1, 0xfef1],
  [0xfef5, 0xfef5],
  [0xfef7, 0xfef7],
  [0xfef9, 0xfef9],
  [0xfefb, 0xfefb],
]

const ISOLATED_FORM_CHARACTERS = new Set(
  ISOLATED_FORM_RANGES.flatMap(([start, end]) =>
    Array.from({ length: end - start + 1 }, (_, index) =>
      String.fromCodePoint(start + index),
    ),
  ),
)

export const PERSIAN_LETTERS = /[\u0621-\u063A\u0641-\u064A\u066E-\u06D3\u06FA-\u06FF]/u

export function countArabicLetters(text: string): number {
  return Array.from(text.matchAll(ARABIC_SCRIPT_LETTER)).length
}

export function countPresentationForms(text: string): number {
  return Array.from(text.matchAll(ARABIC_PRESENTATION_FORMS)).length
}

export function countIsolatedForms(text: string): number {
  let count = 0
  for (const letter of text) {
    if (ISOLATED_FORM_CHARACTERS.has(letter)) count += 1
  }
  return count
}

export function countBadCharacters(text: string): number {
  const controls = Array.from(text.matchAll(CONTROL_CHARACTERS)).length
  const privateUse = Array.from(text.matchAll(PRIVATE_USE_CHARACTERS)).length
  const replacement = Array.from(text).filter((letter) => letter === '\uFFFD').length
  return controls + privateUse + replacement
}

export function countPersianLetters(text: string): number {
  return Array.from(text).filter((letter) => PERSIAN_LETTERS.test(letter)).length
}

export function containsArabicScript(text: string): boolean {
  return /\p{Script=Arabic}/u.test(text)
}

/**
 * Converts presentation-form glyphs to base code points and composes common
 * Arabic ligatures. NFKC is intentionally the only structural Unicode transform:
 * it is stable and does not apply locale-specific transliteration.
 */
export function normalizeUnicode(text: string): string {
  return text.normalize('NFKC')
}

export function normalizePersianCharacters(text: string): string {
  return text
    .replace(/\u064A/gu, '\u06CC')
    .replace(/\u0649/gu, '\u06CC')
    .replace(/\u0643/gu, '\u06A9')
    .replace(/\u0640/gu, '')
    .replace(/\u200D/gu, '\u200C')
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/gu, '')
    .replace(/[\u0660-\u0669]/gu, (digit) =>
      String.fromCharCode(0x06f0 + digit.charCodeAt(0) - 0x0660),
    )
    .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/gu, ' ')
    .replace(/[ \t]+\n/gu, '\n')
    .replace(/\n{3,}/gu, '\n\n')
    .replace(/[ \t]{2,}/gu, ' ')
    .trim()
}

export function normalizeForLookup(text: string): string {
  return normalizePersianCharacters(normalizeUnicode(text))
    // eslint-disable-next-line no-misleading-character-class
    .replace(/[\u200C\u064B-\u065F\u0670]/gu, '')
    .trim()
}

/**
 * Applies the Unicode Bidirectional Algorithm to an extracted visual-order line.
 * The reorder operations are self-inverse for runs with unchanged bidi classes,
 * so applying them to visual-order text restores logical order while preserving
 * embedded Latin text and numbers. Each line is handled independently.
 */
export function visualOrderToLogical(text: string): string {
  return text
    .split('\n')
    .map((line) => {
      if (!line.trim()) return line
      const embedding = bidi.getEmbeddingLevels(line)
      const flips = bidi.getReorderSegments(line, embedding)
      if (flips.length === 0) return line

      const characters = Array.from(line)
      for (const [start, end] of flips) {
        reverseRange(characters, start, end)
      }
      return characters.join('')
    })
    .join('\n')
}

/**
 * Reverses Arabic-script runs without touching Latin runs, digits, whitespace,
 * or punctuation. This repairs extractors that reverse characters within each
 * RTL word while retaining logical word order.
 */
export function reverseArabicRuns(text: string): string {
  return text.replace(
    // eslint-disable-next-line no-misleading-character-class
    /[\u0621-\u063A\u0641-\u064A\u066E-\u06D5\u06FA-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF\u064B-\u065F\u0670\u200C]+/gu,
    (run) => Array.from(run).reverse().join(''),
  )
}

/**
 * Reverses RTL word order while keeping every word's internal order intact.
 * The bidi base direction is detected first so LTR lines are left alone.
 */
export function reverseRtlWordOrder(text: string): string {
  return text
    .split('\n')
    .map((line) => {
      if (detectBaseDirection(line) !== 'rtl') return line
      const match = line.match(/^(\s*)(.*?)(\s*)$/u)
      if (!match) return line
      const words = match[2].trim().split(/\s+/u)
      if (words.length < 2) return line
      return `${match[1]}${words.reverse().join(' ')}${match[3]}`
    })
    .join('\n')
}

function reverseRange(characters: string[], start: number, end: number): void {
  while (start < end) {
    const value = characters[start]
    characters[start] = characters[end] as string
    characters[end] = value as string
    start += 1
    end -= 1
  }
}

export function detectBaseDirection(text: string): 'rtl' | 'ltr' {
  let rtl = 0
  let ltr = 0
  for (const character of text) {
    if (/[\u0590-\u08FF]/u.test(character)) rtl += 1
    else if (/[A-Za-z]/u.test(character)) ltr += 1
    if (rtl + ltr > 100) break
  }
  return rtl >= ltr ? 'rtl' : 'ltr'
}
