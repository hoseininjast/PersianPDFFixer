import {
  GlobalWorkerOptions,
  getDocument,
  type PDFDocumentProxy,
  type PDFPageProxy,
} from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { assemblePageText } from './layout'

GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export interface LoadedPdf {
  document: PDFDocumentProxy
  pageCount: number
  byteLength: number
  destroy: () => Promise<void>
}

export interface RenderedPage {
  canvas: HTMLCanvasElement
  previewUrl: string
  width: number
  height: number
}

export async function loadPdf(file: File): Promise<LoadedPdf> {
  const data = new Uint8Array(await file.arrayBuffer())
  const base = new URL(import.meta.env.BASE_URL, window.location.href)
  const loadingTask = getDocument({
    data,
    cMapUrl: new URL('pdfjs/cmaps/', base).href,
    cMapPacked: true,
    standardFontDataUrl: new URL('pdfjs/standard_fonts/', base).href,
    useSystemFonts: false,
  })

  try {
    const document = await loadingTask.promise
    return {
      document,
      pageCount: document.numPages,
      byteLength: data.byteLength,
      destroy: () => loadingTask.destroy(),
    }
  } catch (error) {
    await loadingTask.destroy()
    if (isPasswordError(error)) {
      throw new Error('Password-protected PDFs are not supported yet.', {
        cause: error,
      })
    }
    throw error
  }
}

export async function extractPageText(page: PDFPageProxy): Promise<string> {
  const content = await page.getTextContent({
    disableNormalization: false,
    includeMarkedContent: false,
  })
  return assemblePageText(
    content.items
      .filter((item) => 'str' in item)
      .map((item) => ({
        str: item.str,
        transform: item.transform,
        width: item.width,
        height: item.height,
        hasEOL: item.hasEOL,
      })),
  )
}

export async function renderPage(
  page: PDFPageProxy,
  options: { maxDimension: number; previewQuality?: number },
): Promise<RenderedPage> {
  const baseViewport = page.getViewport({ scale: 1 })
  const scale = Math.min(
    3,
    options.maxDimension / Math.max(baseViewport.width, baseViewport.height),
  )
  const viewport = page.getViewport({ scale })
  const canvas = window.document.createElement('canvas')
  canvas.width = Math.max(1, Math.floor(viewport.width))
  canvas.height = Math.max(1, Math.floor(viewport.height))
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('Canvas rendering is unavailable in this browser.')

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({
    canvas,
    canvasContext: context,
    viewport,
  }).promise

  return {
    canvas,
    previewUrl: canvas.toDataURL(
      'image/jpeg',
      options.previewQuality ?? 0.82,
    ),
    width: canvas.width,
    height: canvas.height,
  }
}

export function canvasToOcrSource(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const max = 2600
  const scale = Math.min(1, max / Math.max(canvas.width, canvas.height))
  if (scale === 1) return canvas

  const scaled = window.document.createElement('canvas')
  scaled.width = Math.max(1, Math.floor(canvas.width * scale))
  scaled.height = Math.max(1, Math.floor(canvas.height * scale))
  const context = scaled.getContext('2d', { alpha: false })
  if (!context) return canvas
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, scaled.width, scaled.height)
  context.drawImage(canvas, 0, 0, scaled.width, scaled.height)
  return scaled
}

function isPasswordError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    error.name === 'PasswordException'
  )
}
