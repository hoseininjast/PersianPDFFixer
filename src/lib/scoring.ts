import { PERSIAN_WORDS } from './words'
import {
  countArabicLetters,
  countBadCharacters,
  countIsolatedForms,
  countPersianLetters,
  countPresentationForms,
  normalizeForLookup,
} from './unicode'

export const OCR_QUALITY_THRESHOLD = 0.46

const WORD_WEIGHT = 0.55
const SCRIPT_WEIGHT = 0.09
const PRESENTATION_WEIGHT = 0.08
const ISOLATED_WEIGHT = 0.06
const BAD_CHARACTER_WEIGHT = 0.08
const ORDER_WEIGHT = 0.09
const VARIANT_WEIGHT = 0.05

const FINAL_WORDS = new Set([
  'است',
  'هست',
  'نیست',
  'بود',
  'شد',
  'شده',
  'باشد',
  'دارد',
  'دارند',
  'کرد',
  'کردند',
  'کند',
  'کنند',
  'میکند',
  'میکنند',
  'میشود',
  'میشوند',
])

const INITIAL_WORDS = new Set([
  'این',
  'آن',
  'یک',
  'در',
  'برای',
  'با',
  'از',
  'به',
  'که',
  'ما',
  'شما',
  'او',
  'آنها',
  'اگر',
  'اما',
  'و',
  'یا',
  'هر',
  'هیچ',
  'چه',
])

export interface TextQuality {
  score: number
  validWordRatio: number
  persianLetterRatio: number
  presentationFormRatio: number
  isolatedFormRatio: number
  badCharacterRatio: number
  orderConformance: number
  variantRatio: number
  wordCount: number
  validWordCount: number
  needsOcr: boolean
}

export function scoreText(text: string): TextQuality {
  const trimmed = text.trim()
  if (!trimmed) return emptyQuality()

  const words = Array.from(
    trimmed.matchAll(/[\p{Script=Arabic}\p{M}\u200C]+/gu),
    (match) => normalizeForLookup(match[0]),
  ).filter((word) => word.length >= 2)
  const validWordCount = words.filter((word) => PERSIAN_WORDS.has(word)).length
  const wordCount = words.length
  const validWordRatio = wordCount === 0 ? 0 : validWordCount / wordCount

  const arabicLetterCount = Math.max(1, countArabicLetters(trimmed))
  const persianLetterRatio = clamp01(countPersianLetters(trimmed) / arabicLetterCount)
  const presentationFormRatio = clamp01(countPresentationForms(trimmed) / arabicLetterCount)
  const isolatedFormRatio = clamp01(countIsolatedForms(trimmed) / arabicLetterCount)
  const badCharacterRatio = clamp01(countBadCharacters(trimmed) / Math.max(1, trimmed.length))
  const orderConformance = calculateOrderConformance(trimmed)
  const arabicVariants = Array.from(
    trimmed.matchAll(/[\u064A\u0649\u0643\u0660-\u0669]/gu),
  ).length
  const variantRatio = clamp01(
    arabicVariants / Math.max(1, arabicLetterCount),
  )

  const score = clamp01(
    validWordRatio * WORD_WEIGHT +
      persianLetterRatio * SCRIPT_WEIGHT +
      (1 - presentationFormRatio) * PRESENTATION_WEIGHT +
      (1 - isolatedFormRatio) * ISOLATED_WEIGHT +
      (1 - badCharacterRatio) * BAD_CHARACTER_WEIGHT +
      orderConformance * ORDER_WEIGHT +
      (1 - variantRatio) * VARIANT_WEIGHT,
  )

  return {
    score,
    validWordRatio,
    persianLetterRatio,
    presentationFormRatio,
    isolatedFormRatio,
    badCharacterRatio,
    orderConformance,
    variantRatio,
    wordCount,
    validWordCount,
    needsOcr: score < OCR_QUALITY_THRESHOLD,
  }
}

function emptyQuality(): TextQuality {
  return {
    score: 0,
    validWordRatio: 0,
    persianLetterRatio: 0,
    presentationFormRatio: 0,
    isolatedFormRatio: 0,
    badCharacterRatio: 0,
    orderConformance: 0.5,
    variantRatio: 0,
    wordCount: 0,
    validWordCount: 0,
    needsOcr: true,
  }
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

function calculateOrderConformance(text: string): number {
  const lines = text.split(/\r?\n/u).filter((line) => line.trim())
  if (lines.length === 0) return 0.5

  let checks = 0
  let matches = 0
  for (const line of lines) {
    const lineWords = Array.from(
      line.matchAll(/[\p{Script=Arabic}\p{M}\u200C]+/gu),
      (match) => normalizeForLookup(match[0]),
    ).filter((word) => word.length >= 2)
    if (lineWords.length < 3) continue

    const first = lineWords[0]!
    const last = lineWords.at(-1)!

    if (FINAL_WORDS.has(last)) {
      checks += 1
      matches += 1
    } else if (FINAL_WORDS.has(first)) {
      checks += 1
    }

    if (INITIAL_WORDS.has(first)) {
      checks += 1
      matches += 1
    } else if (INITIAL_WORDS.has(last)) {
      checks += 1
    }
  }

  if (checks === 0) return 0.5
  return matches / checks
}
