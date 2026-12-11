import { scoreText, type TextQuality } from './scoring'
import {
  normalizePersianCharacters,
  normalizeUnicode,
  visualOrderToLogical,
} from './unicode'

export type RepairStep =
  | 'raw'
  | 'nfkc'
  | 'visual-order'
  | 'persian-characters'

export interface RepairCandidate {
  id: string
  label: string
  text: string
  steps: RepairStep[]
  quality: TextQuality
  rank: number
}

export interface RepairResult {
  best: RepairCandidate
  candidates: RepairCandidate[]
  needsOcr: boolean
}

export function buildRepairCandidates(rawText: string): RepairResult {
  const nfkc = normalizeUnicode(rawText)
  const visual = visualOrderToLogical(rawText)
  const normalized = normalizePersianCharacters(rawText)
  const nfkcNormalized = normalizePersianCharacters(nfkc)
  const visualNormalized = normalizePersianCharacters(visual)

  const definitions: Array<Omit<RepairCandidate, 'quality' | 'rank'>> = [
    {
      id: 'raw',
      label: 'As extracted',
      text: rawText.trim(),
      steps: ['raw'],
    },
    {
      id: 'nfkc',
      label: 'Unicode forms repaired',
      text: nfkc.trim(),
      steps: ['nfkc'],
    },
    {
      id: 'visual',
      label: 'Visual order reversed',
      text: visual.trim(),
      steps: ['visual-order'],
    },
    {
      id: 'normalized',
      label: 'Persian characters normalized',
      text: normalized,
      steps: ['persian-characters'],
    },
    {
      id: 'nfkc-normalized',
      label: 'Unicode + Persian normalization',
      text: nfkcNormalized,
      steps: ['nfkc', 'persian-characters'],
    },
    {
      id: 'visual-normalized',
      label: 'Visual order + Persian normalization',
      text: visualNormalized,
      steps: ['visual-order', 'persian-characters'],
    },
    {
      id: 'nfkc-visual-normalized',
      label: 'All deterministic repairs',
      text: normalizePersianCharacters(visualOrderToLogical(nfkc)),
      steps: ['nfkc', 'visual-order', 'persian-characters'],
    },
  ]

  const seen = new Set<string>()
  const candidates = definitions
    .filter((candidate) => {
      if (seen.has(candidate.text)) return false
      seen.add(candidate.text)
      return true
    })
    .map((candidate, rank) => ({
      ...candidate,
      quality: scoreText(candidate.text),
      rank,
    }))

  const best = candidates.reduce((winner, candidate) => {
    if (candidate.quality.score > winner.quality.score) return candidate
    if (
      candidate.quality.score === winner.quality.score &&
      candidate.rank < winner.rank
    ) {
      return candidate
    }
    return winner
  }, candidates[0]!)

  return {
    best,
    candidates,
    needsOcr: best.quality.needsOcr,
  }
}
