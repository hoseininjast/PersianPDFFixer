import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import bidiFactory from 'bidi-js'
import reshaper from 'arabic-persian-reshaper'

const bidi = bidiFactory()
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outputDirectory = join(root, 'tests/fixtures/generated')

const fixtures = [
  {
    name: 'reversed-characters',
    title: 'RTL characters reversed within words',
    lines: ['این یک سند فارسی سالم است', 'متن اصلی باید بدون تغییر بماند'],
  },
  {
    name: 'presentation-forms',
    title: 'Arabic Presentation Forms',
    lines: [
      reshaper.PersianShaper.convertArabic('این یک سند فارسی است'),
      reshaper.PersianShaper.convertArabic('متن با شکل‌های نمایشی ذخیره شده است'),
    ],
  },
  {
    name: 'visual-order',
    title: 'Visual-order RTL text',
    lines: [
      toVisual('این یک سند فارسی است'),
      toVisual('گزارش PDF شماره ۱۲۳ برای بررسی است'),
    ],
  },
  {
    name: 'arabic-variants',
    title: 'Arabic yeh, kaf, and digits',
    lines: [
      'اين كتاب شامل ١٢٣ صفحه است',
      'كلمات عربي با ٤٥٦ رقم نوشته شده‌اند',
    ],
  },
  {
    name: 'garbage-mapping',
    title: 'Garbage from broken font mappings',
    lines: [
      'گ\u0001ش\u0002ب\u0003ه \uE000\uE001\uE002 \uFFFD',
      '\u0007\u001F ک\uE00Aل\uE00Bم\uE00Cه',
    ],
  },
  {
    name: 'image-only',
    title: 'Image-only page',
    lines: [],
    drawingOnly: true,
  },
]

await mkdir(outputDirectory, { recursive: true })

for (const fixture of fixtures) {
  const pdf = buildPdf(fixture.lines, Boolean(fixture.drawingOnly))
  await writeFile(
    join(outputDirectory, `${fixture.name}.pdf`),
    pdf,
  )
  console.log(`Generated ${fixture.name}.pdf (${fixture.title})`)
}

function toVisual(text) {
  const embedding = bidi.getEmbeddingLevels(text)
  const flips = bidi.getReorderSegments(text, embedding)
  const characters = Array.from(text)
  for (const [start, end] of flips) {
    reverseRange(characters, start, end)
  }
  return characters.join('')
}

function reverseRange(characters, start, end) {
  while (start < end) {
    const value = characters[start]
    characters[start] = characters[end]
    characters[end] = value
    start += 1
    end -= 1
  }
}

function buildPdf(lines, drawingOnly) {
  const codePoints = new Map()
  for (const line of lines) {
    for (const character of line) {
      if (!codePoints.has(character)) {
        codePoints.set(character, codePoints.size + 1)
      }
    }
  }

  const contentLines = drawingOnly ? drawingCommands() : textCommands(lines, codePoints)
  const content = contentLines.join('\n')
  const toUnicode = buildToUnicode(codePoints)

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    streamObject(
      `<< /Length ${byteLength(content)} >>`,
      content,
    ),
    '<< /Type /Font /Subtype /Type0 /BaseFont /PersianFixture /Encoding /Identity-H /DescendantFonts [6 0 R] /ToUnicode 8 0 R >>',
    '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /PersianFixture /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor 7 0 R /DW 1000 >>',
    '<< /Type /FontDescriptor /FontName /PersianFixture /Flags 4 /FontBBox [0 0 1000 1000] /ItalicAngle 0 /Ascent 800 /Descent -200 /CapHeight 700 /StemV 80 >>',
    streamObject(`<< /Length ${byteLength(toUnicode)} >>`, toUnicode),
  ]

  return assemblePdf(objects)
}

function textCommands(lines, codePoints) {
  const commands = [
    '0.98 0.97 0.93 rg',
    '0 0 612 792 re f',
    'BT',
    '/F1 19 Tf',
  ]

  lines.forEach((line, index) => {
    const hex = Array.from(line, (character) =>
      codePoints.get(character).toString(16).padStart(4, '0'),
    ).join('')
    commands.push(`1 0 0 1 55 ${722 - index * 34} Tm`)
    commands.push(`<${hex}> Tj`)
  })
  commands.push('ET')
  return commands
}

function drawingCommands() {
  return [
    '0.98 0.97 0.93 rg',
    '0 0 612 792 re f',
    '0.15 0.34 0.29 rg',
    '52 90 508 610 re f',
    '0.96 0.84 0.56 rg',
    '84 128 444 496 re f',
    '0.15 0.34 0.29 rg',
    '132 570 288 18 re f',
    '132 520 396 18 re f',
    '132 470 342 18 re f',
    '132 420 390 18 re f',
    '132 370 302 18 re f',
  ]
}

function buildToUnicode(codePoints) {
  const mappings = [...codePoints.entries()]
    .map(
      ([character, code]) =>
        `<${code.toString(16).padStart(4, '0')}> <${utf16Hex(character)}>`,
    )
    .join('\n')

  return `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
${codePoints.size} beginbfchar
${mappings}
endbfchar
endcmap
CMapName currentdict /CMap defineresource pop
end
end`
}

function utf16Hex(character) {
  const value = character.codePointAt(0)
  if (value <= 0xffff) return value.toString(16).padStart(4, '0')
  const adjusted = value - 0x10000
  const high = 0xd800 + (adjusted >> 10)
  const low = 0xdc00 + (adjusted & 0x3ff)
  return `${high.toString(16)}${low.toString(16)}`
}

function streamObject(dictionary, body) {
  return `${dictionary}\nstream\n${body}\nendstream`
}

function assemblePdf(objects) {
  const chunks = [Buffer.from('%PDF-1.7\n%\u00E2\u00E3\u00CF\u00D3\n', 'binary')]
  const offsets = [0]
  let offset = chunks[0].length

  objects.forEach((object, index) => {
    offsets[index + 1] = offset
    const chunk = Buffer.from(`${index + 1} 0 obj\n${object}\nendobj\n`, 'utf8')
    chunks.push(chunk)
    offset += chunk.length
  })

  const xrefOffset = offset
  const xref = [
    'xref',
    `0 ${objects.length + 1}`,
    '0000000000 65535 f ',
    ...offsets.slice(1).map((value) => `${String(value).padStart(10, '0')} 00000 n `),
    'trailer',
    `<< /Size ${objects.length + 1} /Root 1 0 R >>`,
    'startxref',
    String(xrefOffset),
    '%%EOF',
    '',
  ].join('\n')
  chunks.push(Buffer.from(xref, 'ascii'))
  return Buffer.concat(chunks)
}

function byteLength(text) {
  return Buffer.byteLength(text, 'utf8')
}
