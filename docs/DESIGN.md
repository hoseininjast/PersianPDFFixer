# Persian PDF Fixer: Design Note

Status: initial design, written before application implementation.

## Goal

Recover readable, copyable Persian text from PDFs whose text layer is broken,
without uploading the PDF or any derived content. The application is a static
site and must continue working after the first successful load when installed as
a PWA.

## Failure Modes

The first release targets these text-layer failures:

1. **Arabic Presentation Forms.** The extractor emits Unicode blocks
   `U+FB50–FDFF` and `U+FE70–FEFF` instead of base Persian letters. This commonly
   appears as disconnected or contextual glyph forms.
2. **Visual-order text.** The PDF stores words or lines in display order rather
   than logical order. Simple string reversal fixes some RTL runs while damaging
   numbers, Latin fragments, punctuation, and mixed-direction lines.
3. **Arabic/Persian character variants.** Arabic yeh/kaf (`ي`, `ك`), Arabic
   digits, tatweel, unusual spaces, and missing zero-width non-joiners survive
   extraction even after normalization.
4. **Missing or incorrect font mappings.** A font's `ToUnicode` table can emit
   replacement characters, control characters, private-use glyphs, or plausible
   but nonsensical letter soup. Deterministic repair often cannot recover this.
5. **Mixed or damaged line structure.** Extraction may omit spaces, merge lines,
   or insert one text item per glyph. The app reconstructs lines from pdf.js text
   items and normalizes line endings, but it does not reconstruct page layout.
6. **Image-only pages.** A page may contain no usable text layer. OCR handles the
   rendered page, subject to the limitations below.

The app does not promise recovery of non-text content or correct reading order
for arbitrary complex layouts. Tables, formulas, footnotes, captions, and
multi-column pages may be interleaved incorrectly even when individual words are
correct.

## Pipeline

Processing is page-oriented and runs entirely in the browser:

1. **Parse.** Load the PDF with pdf.js from a local `ArrayBuffer`. For each page,
   render a preview bitmap to an offscreen canvas and collect text items with
   `getTextContent`.
2. **Build lines.** Group text items by vertical position, sort RTL where the
   evidence supports it, and preserve paragraph-sized gaps. This is a heuristic,
   not a general PDF layout engine.
3. **Score raw text.** Convert scoring tokens to canonical Persian letters and
   compare them with a bundled, MIT-licensed word list. The score combines:
   dictionary-hit ratio (largest weight), Persian-letter ratio, isolated-form
   penalty, presentation-form penalty, and replacement/control-character penalty.
4. **Generate candidates.**
   - Unicode NFKC normalization, followed by presentation-form conversion.
   - Bidi-aware visual-to-logical reordering. `bidi-js` computes Unicode bidi
     levels and reorder segments; the inverse segment mapping preserves embedded
     Latin runs and numbers instead of blindly reversing whole lines.
   - Character normalization: Arabic yeh/kaf to Persian yeh/kaf, Arabic-Indic
     digits to Persian digits, space cleanup, and removal of bidi control marks.
   - Combinations of the above, because real files often contain several faults.
5. **Choose deterministically.** Score every candidate. Keep the raw extraction if
   it is already good; otherwise keep the highest-scoring repaired candidate.
   Tie-breaking prefers the least destructive transformation.
6. **OCR fallback.** If the best candidate is still below the quality threshold,
   rasterize the page at a bounded resolution and recognize it with Tesseract.js
   using the bundled `fas` model. The original page image and result are shown
   side by side. OCR runs page by page with progress and a cancel action.
7. **Review and export.** The user can switch each page between the extracted and
   OCR result. Clipboard, `.txt`, `.md`, and `.docx` exports concatenate the
   selected page texts in page order. Exports are generated locally and revoked
   object URLs after download.

OCR is started only after deterministic repair fails. The UI states that OCR is
running locally and never fabricates a confidence or accuracy number. Tesseract's
reported confidence may be shown as a diagnostic, clearly labelled as such.

## Quality Score

Scores are in the range `0..1`. A provisional "poor" threshold of `0.42` triggers
OCR. The score uses:

- ratio of canonical Persian word tokens found in the bundled dictionary;
- ratio of letters that are Persian/Arabic-script letters;
- rate of Arabic Presentation Forms;
- rate of isolated-form letters;
- rate of control, replacement, and private-use characters.

The dictionary and threshold are heuristics, not a language model. Proper nouns,
specialized vocabulary, OCR errors, and short labels can produce low scores even
when text is readable. The UI exposes the score and lets the user choose the OCR
result, so a false fallback does not permanently discard extraction.

## Stack

- **Vue 3 + TypeScript + Vite** for a small static SPA.
- **pdf.js (`pdfjs-dist`)** for parsing, text extraction, and page rasterization.
  Worker, CMap, and standard-font assets are served from the bundle.
- **Tesseract.js + `tessdata_fast` Persian (`fas`)** for offline OCR. Worker,
  WASM core, and language data are copied into the build; the app makes no CDN
  calls.
- **bidi-js** for Unicode bidi level/reorder calculations.
- **docx** for client-side Word export.
- **vite-plugin-pwa** for manifest, install support, and offline precaching.
- **Vitest** for unit and pipeline tests, plus generated synthetic PDFs.
- **GitHub Actions** for lint, tests, build, and GitHub Pages deployment.

Typography uses bundled Vazirmatn under the SIL Open Font License. There is no
analytics, telemetry, remote OCR API, or server-side processing.

## Synthetic Test Corpus

A Node script will generate small PDFs that exercise:

- Arabic Presentation Forms;
- visual-order/reversed words and mixed Latin/numbers;
- Arabic yeh/kaf and digit variants;
- private-use/control-character "garbage";
- image-only pages requiring OCR.

Tests will parse generated fixtures with pdf.js and assert the expected candidate
or fallback decision. The synthetic files test deterministic behavior, not OCR
accuracy against real documents. OCR integration tests can validate that the
model loads and returns text, but synthetic raster text is not evidence of
real-world accuracy.

## Risks and Known Limitations

- PDF text order is produced by heuristics; columns, tables, mathematical
  formulas, poetry, and interleaved labels may be wrong.
- Bidi repair depends on Unicode character classes. Incorrect bidi metadata in
  the source PDF can make "visual order" ambiguous.
- Missing font maps may yield nonsense with no recoverable relationship to the
  intended letters; only OCR can help.
- OCR speed and accuracy vary by page size, scan quality, device, language
  coverage, and layout. No accuracy claim will be made without a measured corpus.
- OCR on low-resolution scans, rotated pages, handwriting, dense tables, and
  formulas is expected to be weak.
- The word list has 7,216 common words and is not comprehensive; domain terms and
  proper names can lower scores.
- The OCR language model and WASM core meaningfully increase first-load and
  cache size. Precaching them is intentional for offline use.
- Browser memory can be exhausted by very large PDFs. Bounded rendering and page
  cleanup reduce, but do not eliminate, this risk.
- Browser clipboard permissions vary. A fallback textarea and manual copy action
  will be provided.

## Test-Corpus Policy

Real PDFs will be accepted only when the submitter has the right to share them,
has removed sensitive content, and agrees to the repository's test-fixture
license. CI fixtures should be small, deterministic, and clearly labelled as
synthetic or anonymized. Problem reports can use generated reduced pages rather
than complete documents.
