import type { RepairCandidate } from './repair'

export type PageSource = 'extracted' | 'ocr'
export type PagePhase =
  | 'pending'
  | 'extracting'
  | 'repairing'
  | 'ocr-queued'
  | 'ocr'
  | 'done'
  | 'cancelled'
  | 'error'

export interface OcrResult {
  text: string
  confidence: number | null
  candidates: RepairCandidate[]
  best: RepairCandidate
}

export interface PageResult {
  pageNumber: number
  previewUrl: string
  width: number
  height: number
  rawText: string
  extracted: RepairCandidate
  extractedCandidates: RepairCandidate[]
  ocr: OcrResult | null
  selectedSource: PageSource
  phase: PagePhase
  progress: number
  progressLabel: string
  error: string | null
}

export interface ProcessingState {
  isProcessing: boolean
  completedPages: number
  totalPages: number
  currentPage: number
  message: string
  error: string | null
}
