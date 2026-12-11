import { extractPageText, loadPdf, renderPage } from './pdf'
import { buildRepairCandidates } from './repair'
import { recognizePersianPage, terminateOcr } from './ocr'
import type { PageResult, ProcessingState } from './types'

export interface ProcessingCallbacks {
  onPages: (pages: PageResult[]) => void
  onState: (state: ProcessingState) => void
}

export interface ProcessingOutcome {
  pages: PageResult[]
  cancelled: boolean
}

export async function processPdf(
  file: File,
  callbacks: ProcessingCallbacks,
  signal: AbortSignal,
): Promise<ProcessingOutcome> {
  const pages: PageResult[] = []
  const state: ProcessingState = {
    isProcessing: true,
    completedPages: 0,
    totalPages: 0,
    currentPage: 0,
    message: 'Opening PDF locally',
    error: null,
  }
  const emit = () => callbacks.onState({ ...state })
  callbacks.onState({ ...state })

  let loadedPdf: Awaited<ReturnType<typeof loadPdf>> | null = null
  try {
    loadedPdf = await loadPdf(file)
    state.totalPages = loadedPdf.pageCount
    state.message = `${loadedPdf.pageCount} ${
      loadedPdf.pageCount === 1 ? 'page' : 'pages'
    } ready`
    emit()

    for (let pageNumber = 1; pageNumber <= loadedPdf.pageCount; pageNumber += 1) {
      throwIfAborted(signal)
      state.currentPage = pageNumber
      state.message = `Extracting page ${pageNumber} of ${loadedPdf.pageCount}`
      emit()

      const pdfPage = await loadedPdf.document.getPage(pageNumber)
      const rawText = await extractPageText(pdfPage)
      const extraction = buildRepairCandidates(rawText)
      state.message = `Rendering page ${pageNumber} preview`
      emit()

      const preview = await renderPage(pdfPage, { maxDimension: 1700 })
      const page: PageResult = {
        pageNumber,
        previewUrl: preview.previewUrl,
        width: preview.width,
        height: preview.height,
        rawText,
        extracted: extraction.best,
        extractedCandidates: extraction.candidates,
        ocr: null,
        selectedSource: 'extracted',
        phase: 'done',
        progress: 1,
        progressLabel: extraction.best.label,
        error: null,
      }
      pages.push(page)
      callbacks.onPages([...pages])

      if (extraction.needsOcr) {
        page.phase = 'ocr-queued'
        page.progress = 0
        page.progressLabel = 'Weak text layer: OCR queued'
        callbacks.onPages([...pages])
        state.message = `Preparing OCR for page ${pageNumber}`
        emit()

        try {
          const ocrRender = await renderPage(pdfPage, {
            maxDimension: 2500,
            previewQuality: 0.9,
          })
          page.phase = 'ocr'
          callbacks.onPages([...pages])
          const result = await recognizePersianPage(
            ocrRender.canvas,
            (update) => {
              page.progress = update.progress
              page.progressLabel = update.status
              callbacks.onPages([...pages])
            },
            signal,
          )
          ocrRender.canvas.width = 1
          ocrRender.canvas.height = 1

          throwIfAborted(signal)
          const ocrRepair = buildRepairCandidates(result.text)
          page.ocr = {
            text: result.text,
            confidence: result.confidence,
            candidates: ocrRepair.candidates,
            best: ocrRepair.best,
          }
          if (
            ocrRepair.best.quality.score > extraction.best.quality.score &&
            ocrRepair.best.quality.score >= 0.35
          ) {
            page.selectedSource = 'ocr'
          }
          page.phase = 'done'
          page.progress = 1
          page.progressLabel = 'OCR complete'
        } catch (error) {
          if (isAbortError(error)) {
            page.phase = 'cancelled'
            page.progressLabel = 'Cancelled'
            callbacks.onPages([...pages])
            throw error
          }
          page.phase = 'done'
          page.progress = 0
          page.progressLabel = 'OCR unavailable'
          page.error =
            error instanceof Error ? error.message : 'OCR could not be completed.'
        }
      } else {
        page.progressLabel = 'Text layer is usable'
      }

      state.completedPages = pageNumber
      state.message = `Page ${pageNumber} complete`
      callbacks.onPages([...pages])
      emit()

      pdfPage.cleanup()
    }

    state.isProcessing = false
    state.message = 'All pages processed'
    emit()
    return { pages, cancelled: false }
  } catch (error) {
    if (isAbortError(error)) {
      state.isProcessing = false
      state.message = 'Processing cancelled'
      emit()
      return { pages, cancelled: true }
    }

    state.isProcessing = false
    state.message = 'Processing failed'
    state.error = error instanceof Error ? error.message : 'Unknown PDF error.'
    emit()
    throw error
  } finally {
    await terminateOcr()
    if (loadedPdf) await loadedPdf.destroy()
  }
}

function throwIfAborted(signal: AbortSignal): void {
  if (!signal.aborted) return
  const error = new Error('Processing cancelled.')
  error.name = 'AbortError'
  throw error
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    error.name === 'AbortError'
  )
}
