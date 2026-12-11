<p align="center">
  <img src="docs/assets/logo.svg" alt="Persian PDF Fixer" width="620">
</p>

<p align="center">
  <strong>Recover copyable Persian text from broken PDFs — locally in your browser.</strong>
</p>

<p align="center">
  <a href="https://github.com/hoseinfordev/PersianPDFFixer/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/hoseinfordev/PersianPDFFixer/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/hoseinfordev/PersianPDFFixer/actions/workflows/deploy.yml"><img alt="Deploy to GitHub Pages" src="https://github.com/hoseinfordev/PersianPDFFixer/actions/workflows/deploy.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-1b5848"></a>
  <img alt="PWA offline-ready" src="https://img.shields.io/badge/PWA-offline--ready-d8aa4d">
  <img alt="Vue 3 + TypeScript" src="https://img.shields.io/badge/Vue_3-TypeScript-42b883">
  <img alt="No uploads" src="https://img.shields.io/badge/PDF-never_uploaded-163d34">
</p>

<p align="center">
  <a href="README.fa.md">فارسی</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

> **Status:** alpha (`v0.1.x`). The deterministic repair path and local OCR
> fallback are functional. Real-world OCR accuracy has **not** been benchmarked;
> always review pages before exporting.

<p align="center">
  <img src="docs/assets/app-preview.png" alt="Persian PDF Fixer home screen" width="92%">
</p>

## Why this exists

Many Persian PDFs look correct but contain a broken text layer. Copying the text
produces disconnected glyphs, reversed words, Arabic letter variants, or
unmapped garbage. Persian PDF Fixer gives the document a readable text layer
without sending it to a server.

- **100% client-side:** pdf.js, text repair, Tesseract.js OCR, and document
  export run in the browser.
- **No silent uploads:** the PDF is read from a local `File` object. There is no
  backend, analytics, telemetry, account, or remote OCR API.
- **Offline PWA:** the app shell, Persian OCR model, OCR core, pdf.js worker,
  CMaps, and standard fonts are bundled and precached.
- **Repair before OCR:** every page is scored, and OCR is used only when the
  embedded text remains weak.
- **Human in the loop:** compare each result with the rendered original and
  switch that page between extracted text and OCR.
- **Local exports:** copy to clipboard or download `.txt`, `.md`, and `.docx`
  with RTL formatting and a bundled Vazirmatn font.

## Demo

<p align="center">
  <img src="docs/assets/demo-placeholder.svg" alt="Demo GIF placeholder: upload, review, export" width="92%">
</p>

<p align="center">
  <sub>GIF placeholder — replace <code>docs/assets/demo-placeholder.svg</code> with
  <code>docs/assets/demo.gif</code> after recording the walkthrough.</sub>
</p>

## Screenshots

<p align="center">
  <img src="docs/assets/app-results.png" alt="Side-by-side page preview, repaired text, and export panel" width="92%">
</p>

<details>
  <summary>More screenshots</summary>
  <br>
  <p align="center">
    <img src="docs/assets/app-mobile.png" alt="Mobile layout" width="320">
  </p>
  <p align="center">
    <img src="docs/assets/workflow.png" alt="Fully local processing pipeline" width="92%">
  </p>
</details>

## Handled failure modes

| Failure mode | Deterministic repair | Local OCR fallback |
| --- | --- | --- |
| Arabic Presentation Forms (`U+FB50–FDFF`, `U+FE70–FEFF`) | NFKC / base-letter normalization | Yes |
| Characters reversed inside words | Arabic-run reversal | Yes |
| RTL words stored in visual order | Unicode bidi-aware reorder | Yes |
| Arabic yeh/kaf, Arabic-Indic digits, tatweel, bidi marks | Persian normalization | Yes |
| Mixed Persian, Latin, and numbers in reversed lines | Bidi segment preservation | Yes |
| Missing or garbage `ToUnicode` mappings | Scored, usually rejected | Yes, from rendered pixels |
| Image-only/scanned pages | No text layer to repair | Yes |

The app does not promise correct reading order for arbitrary layouts. See
[Known limitations](#known-limitations).

## How it works

<p align="center">
  <img src="docs/assets/workflow.svg" alt="Extract, score, repair, optional OCR, review, export" width="92%">
</p>

For each page:

1. **Extract.** pdf.js reads text items and reconstructs lines using vertical
   positions and dominant script direction.
2. **Score.** Tokens are compared with a bundled 7,216-word Persian list. The
   score also considers Persian-letter ratio, Arabic Presentation Forms,
   isolated forms, bad characters, bidi order signals, and Arabic/Persian
   variants.
3. **Generate repair candidates.** The app tries NFKC, presentation-form
   normalization, bidi-aware visual-to-logical reordering, RTL word/run
   reversal, Persian character normalization, and useful combinations.
4. **Choose.** The highest-scoring candidate wins; ties prefer the least
   destructive path. The raw extraction remains available if it already wins.
5. **OCR only if weak.** The page is rasterized and recognized with the bundled
   Tesseract `fas` model. Progress is shown per page and can be cancelled.
6. **Review and export.** The rendered page and recovered text appear side by
   side. Each page can use either source. Selected text is exported in page
   order.

The quality score is a heuristic signal, **not an accuracy percentage**.

## Quick start

Requirements: Node.js **22.13+** and npm.

```bash
git clone https://github.com/hoseinfordev/PersianPDFFixer.git
cd PersianPDFFixer
npm ci
npm run dev
```

Open the local Vite URL, then drop a PDF into the page. `npm install` and each
dev/build run copy the pdf.js runtime assets and Tesseract worker/core into
`public/`. The Persian `fas` model is checked in at
`public/tessdata/fas.traineddata.gz`.

```bash
npm run lint       # ESLint
npm test           # fixture generation + Vitest
npm run test:ocr   # optional local Tesseract smoke test
npm run build      # type-check + static production build
npm run preview    # serve dist locally
```

## Deploy to GitHub Pages

The Pages workflow builds with `VITE_BASE_PATH=/<repository-name>/`, uploads
`dist/`, and deploys from the `main` branch. In the repository settings, choose
**Settings → Pages → Source: GitHub Actions**.

For a project hosted at a different path, override `VITE_BASE_PATH` at build
time:

```bash
VITE_BASE_PATH=/my-path/ npm run build
```

The workflow is ready but this repository is not deployed by the development
setup; deployment only happens when the workflow runs in GitHub.

## Privacy and offline behavior

- A PDF is never passed to `fetch`, an API, a worker on a remote origin, or an
  analytics service.
- pdf.js runs in a bundled worker. CMaps and standard fonts are served from the
  same origin.
- Tesseract.js loads its worker, WASM core, and `fas` traineddata from local
  static paths.
- Workbox precaches the app and runtime assets. After a successful first load and
  install, processing can continue offline.
- The only external links are ordinary documentation links. There are no runtime
  third-party requests.

The screenshot smoke test fails if the browser makes a non-local request while
opening the app or processing a sample PDF.

## Exports

- **Clipboard:** copy all selected page text.
- **`.txt`:** page markers plus plain text.
- **`.md`:** document and page headings plus text.
- **`.docx`:** RTL paragraphs, right alignment, and Vazirmatn as the preferred
  font.

Line breaks come from reconstructed PDF lines and paragraph-sized vertical gaps.
OCR line breaks come from Tesseract. Exports are generated entirely in the
browser.

## Testing

`scripts/generate-fixtures.mjs` creates small PDFs for:

- reversed characters within RTL words;
- fully visual-order RTL text with Latin and Persian digits;
- Arabic Presentation Forms;
- Arabic yeh/kaf and Arabic-Indic digits;
- control/private-use/replacement-character garbage;
- image-only pages;
- RTL line assembly and paragraph gaps;
- candidate scoring and selection;
- plain text, Markdown, and filename export behavior.

The normal suite is deterministic and does not need a browser or OCR engine:

```bash
npm test
```

The optional OCR test loads the bundled model and checks that Tesseract can
recognize clean synthetic Persian text. It is a smoke test, not an accuracy
benchmark:

```bash
npm run test:ocr
```

## Known limitations

- **Tables and multi-column layouts** are not reconstructed as structured
  regions. Columns, captions, and footnotes may interleave.
- **Formulas and mathematical notation** are not understood and are likely to be
  damaged unless the original text layer is already good.
- **Poetry and deliberately fragmented lines** may be misread as paragraphs or
  reordered incorrectly.
- **Scans and low-quality images:** OCR is expected to struggle with skew, noise,
  compression artifacts, stamps, handwriting, faint text, and very small type.
- **Rotated or overlapping text**, unusual font subsets, and incorrect bidi
  metadata can defeat deterministic repair.
- **Missing glyph mappings** may produce letter soup. If the correct text is not
  encoded and OCR cannot read the page, recovery may be impossible.
- **OCR accuracy is not measured.** No percentage or benchmark claim is made.
  Tesseract's engine confidence is displayed only as a diagnostic.
- **The word list is not comprehensive.** Proper nouns, specialized vocabulary,
  and short labels can trigger unnecessary OCR or lower the heuristic score.
- **Large PDFs consume browser memory.** Pages are cleaned up and OCR is bounded,
  but very large or heavily illustrated files may still fail on constrained
  devices.
- **Password-protected PDFs** are not supported yet.

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | Vue 3 + TypeScript |
| Build | Vite |
| PDF parsing/rendering | pdf.js (`pdfjs-dist`) |
| Bidi logic | `bidi-js` |
| OCR | Tesseract.js + `tessdata_fast` Persian (`fas`) |
| Word export | `docx` |
| Offline/PWA | `vite-plugin-pwa` + Workbox |
| Tests | Vitest + generated PDFs |
| CI/CD | GitHub Actions + GitHub Pages |

## Project structure

```text
src/components/     Vue UI components
src/lib/            PDF, layout, scoring, repair, OCR, export logic
src/data/           Bundled Persian word list
scripts/            Fixture, asset, icon, and screenshot generators
tests/              Unit, fixture, export, and optional OCR tests
public/             Static app assets and locally bundled runtime assets
licenses/           Third-party data/font licenses
docs/               Design note and README images
.github/            CI, Pages deployment, and issue templates
```

## License and third-party data

The application code is available under the [MIT License](LICENSE).

| Asset | License | Source |
| --- | --- | --- |
| Persian word list | MIT | [mvalipour/word-list-fa](https://github.com/mvalipour/word-list-fa) |
| Vazirmatn font | SIL OFL 1.1 | [rastikerdar/vazirmatn](https://github.com/rastikerdar/vazirmatn) |
| `tessdata_fast` Persian model | Apache-2.0 | [tesseract-ocr/tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast) |

License texts are included in [`licenses/`](licenses/). pdf.js, Tesseract.js, Vue,
and the remaining dependencies retain their own upstream licenses.

## Contributing

Contributions are welcome, especially anonymized real-world fixtures, bidi edge
cases, and layout improvements. Read [CONTRIBUTING.md](CONTRIBUTING.md) before
submitting a problematic PDF. Never upload confidential documents.

<p align="center">
  <sub>Built for private local repair. Verify every page before relying on the text.</sub>
</p>
