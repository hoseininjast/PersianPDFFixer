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

const WORD_WEIGHT = 0.6
const SCRIPT_WEIGHT = 0.12
const PRESENTATION_WEIGHT = 0.1
const ISOLATED_WEIGHT = 0.08
const BAD_CHARACTER_WEIGHT = 0.1

export interface TextQuality {
  score: number
  validWordRatio: number
  persianLetterRatio: number
  presentationFormRatio: number
  isolatedFormRatio: number
  badCharacterRatio: number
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

  const score = clamp01(
    validWordRatio * WORD_WEIGHT +
      persianLetterRatio * SCRIPT_WEIGHT +
      (1 - presentationFormRatio) * PRESENTATION_WEIGHT +
      (1 - isolatedFormRatio) * ISOLATED_WEIGHT +
      (1 - badCharacterRatio) * BAD_CHARACTER_WEIGHT,
  )

  return {
    score,
    validWordRatio,
    persianLetterRatio,
    presentationFormRatio,
    isolatedFormRatio,
    badCharacterRatio,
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
    wordCount: 0,
    validWordCount: 0,
    needsOcr: true,
  }
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}
