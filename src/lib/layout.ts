import { countArabicLetters, countPersianLetters } from './unicode'

export interface PositionedTextItem {
  str: string
  transform?: number[]
  width?: number
  height?: number
  hasEOL?: boolean
}

interface TextFragment {
  text: string
  x: number
  y: number
  width: number
  height: number
}

interface LineGroup {
  y: number
  fragments: TextFragment[]
}

/**
 * Reconstructs readable lines from pdf.js text items using vertical positions
 * and the dominant script of each line. This deliberately does not attempt full
 * layout analysis; it only prevents common one-fragment-per-line extraction.
 */
export function assemblePageText(
  items: ReadonlyArray<PositionedTextItem>,
): string {
  const fragments = items
    .filter((item) => typeof item.str === 'string' && item.str.length > 0)
    .map(toFragment)

  if (fragments.length === 0) return ''

  const lines: LineGroup[] = []
  for (const fragment of fragments) {
    const tolerance = Math.max(2, fragment.height * 0.45)
    const line = lines.find(
      (candidate) => Math.abs(candidate.y - fragment.y) <= tolerance,
    )
    if (line) {
      line.fragments.push(fragment)
    } else {
      lines.push({ y: fragment.y, fragments: [fragment] })
    }
  }

  const orderedLines = lines.sort((a, b) => b.y - a.y)
  return orderedLines
    .map((line, index) => {
      if (index === 0) return buildLine(line)
      const previous = orderedLines[index - 1]!
      const lineHeight = Math.max(...line.fragments.map((fragment) => fragment.height))
      const previousHeight = Math.max(
        ...previous.fragments.map((fragment) => fragment.height),
      )
      const paragraphGap =
        previous.y - line.y > Math.max(lineHeight, previousHeight) * 2.2
      return `${paragraphGap ? '\n' : ''}${buildLine(line)}`
    })
    .filter(Boolean)
    .join('\n')
    .replace(/[ \t]+\n/gu, '\n')
    .replace(/\n{3,}/gu, '\n\n')
    .trim()
}

function toFragment(item: PositionedTextItem): TextFragment {
  const transform = item.transform ?? [1, 0, 0, 1, 0, 0]
  return {
    text: item.str,
    x: transform[4] ?? 0,
    y: transform[5] ?? 0,
    width: Math.max(0, item.width ?? 0),
    height: Math.max(1, item.height ?? Math.abs(transform[3] ?? 1)),
  }
}

function buildLine(line: LineGroup): string {
  const text = line.fragments.map((fragment) => fragment.text).join(' ')
  const rtl =
    countArabicLetters(text) + countPersianLetters(text) >=
    (text.match(/[A-Za-z]/gu)?.length ?? 0)

  const fragments = [...line.fragments].sort((a, b) =>
    rtl ? b.x - a.x : a.x - b.x,
  )

  let output = ''
  let previous: TextFragment | null = null
  for (const fragment of fragments) {
    if (!previous) {
      output = fragment.text
      previous = fragment
      continue
    }

    const gap = rtl
      ? previous.x - (fragment.x + fragment.width)
      : fragment.x - (previous.x + previous.width)
    const threshold = Math.max(0.8, Math.min(previous.height, fragment.height) * 0.2)
    const needsSpace =
      !/\s$/u.test(output) &&
      !/^\s/u.test(fragment.text) &&
      gap > threshold

    output += `${needsSpace ? ' ' : ''}${fragment.text}`
    previous = fragment
  }

  return output.replace(/[ \t]+/gu, ' ').trim()
}
