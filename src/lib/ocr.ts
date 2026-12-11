import type { OcrProgress } from './processing-types'

interface TesseractWorkerLike {
  recognize(
    image: HTMLCanvasElement,
    options?: Record<string, unknown>,
    output?: Record<string, boolean>,
  ): Promise<{ data: { text: string; confidence?: number } }>
  setParameters(params: Record<string, string>): Promise<unknown>
  terminate(): Promise<unknown>
}

let worker: TesseractWorkerLike | null = null
let workerPromise: Promise<TesseractWorkerLike> | null = null
let progressListener: ((progress: OcrProgress) => void) | null = null

export async function recognizePersianPage(
  canvas: HTMLCanvasElement,
  onProgress: (progress: OcrProgress) => void,
  signal: AbortSignal,
): Promise<{ text: string; confidence: number | null }> {
  throwIfAborted(signal)
  progressListener = onProgress
  const activeWorker = await getWorker()
  throwIfAborted(signal)

  let rejectOnAbort: (error: Error) => void = () => undefined
  const aborted = new Promise<never>((_, reject) => {
    rejectOnAbort = reject
  })
  const abortWorker = () => {
    worker = null
    workerPromise = null
    rejectOnAbort(createAbortError())
    // Tesseract does not always reject an in-flight recognize() after its
    // worker is terminated. Stop waiting immediately and terminate in the
    // background so the page can be cancelled without blocking the UI.
    void activeWorker.terminate().catch(() => undefined)
  }
  signal.addEventListener('abort', abortWorker, { once: true })
  if (signal.aborted) abortWorker()

  try {
    const result = await Promise.race([
      activeWorker.recognize(canvas, {}, { text: true }),
      aborted,
    ])
    throwIfAborted(signal)
    return {
      text: result.data.text.trim(),
      confidence:
        typeof result.data.confidence === 'number'
          ? result.data.confidence
          : null,
    }
  } finally {
    signal.removeEventListener('abort', abortWorker)
    progressListener = null
  }
}

export async function terminateOcr(): Promise<void> {
  const activeWorker = worker
  worker = null
  workerPromise = null
  progressListener = null
  if (activeWorker) await activeWorker.terminate()
}

async function getWorker(): Promise<TesseractWorkerLike> {
  if (worker) return worker
  if (workerPromise) return workerPromise

  workerPromise = (async () => {
    const tesseract = await import('tesseract.js')
    const createWorker =
      tesseract.createWorker ??
      (tesseract as unknown as { default: typeof tesseract }).default.createWorker
    const base = new URL(import.meta.env.BASE_URL, window.location.href)
    const created = (await createWorker('fas', tesseract.OEM.LSTM_ONLY, {
      workerPath: new URL('tesseract/worker.min.js', base).href,
      corePath: new URL(
        'tesseract/core/tesseract-core-lstm.wasm.js',
        base,
      ).href,
      langPath: new URL('tessdata/', base).href.replace(/\/$/u, ''),
      cacheMethod: 'none',
      gzip: true,
      logger: (message) => {
        if (!progressListener) return
        const normalized = normalizeProgress(message.status, message.progress)
        progressListener(normalized)
      },
    })) as TesseractWorkerLike
    await created.setParameters({
      preserve_interword_spaces: '1',
      tessedit_pageseg_mode: tesseract.PSM.AUTO,
    })
    return created
  })()

  try {
    worker = await workerPromise
    return worker
  } catch (error) {
    workerPromise = null
    throw error
  }
}

function normalizeProgress(status: string, progress: number): OcrProgress {
  if (status.includes('language')) {
    return { status: 'Loading Persian model', progress: 0.08 + progress * 0.08 }
  }
  if (status.includes('initializ')) {
    return { status: 'Starting OCR engine', progress: 0.16 + progress * 0.08 }
  }
  if (status.includes('recognizing')) {
    return { status: 'Recognizing Persian text', progress: 0.24 + progress * 0.76 }
  }
  return { status: 'Preparing OCR', progress: Math.min(0.24, progress * 0.24) }
}

function throwIfAborted(signal: AbortSignal): void {
  if (!signal.aborted) return
  throw createAbortError()
}

function createAbortError(): Error {
  const error = new Error('Processing cancelled.')
  error.name = 'AbortError'
  return error
}
