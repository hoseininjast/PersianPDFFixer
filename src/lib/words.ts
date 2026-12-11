import wordSource from '@/data/persian-words.txt?raw'
import { normalizeForLookup } from './unicode'

export const PERSIAN_WORDS = new Set(
  wordSource
    .split(/\r?\n/u)
    .map((word) => normalizeForLookup(word))
    .filter((word) => word.length >= 2),
)

export const WORD_LIST_METADATA = {
  name: 'word-list-fa',
  count: PERSIAN_WORDS.size,
  license: 'MIT',
  source: 'https://github.com/mvalipour/word-list-fa',
} as const
