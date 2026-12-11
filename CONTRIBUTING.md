# Contributing to Persian PDF Fixer

Thanks for helping improve local Persian text recovery. Bug reports with small,
reproducible PDFs are especially useful, but privacy comes first.

## Development setup

Requirements:

- Node.js 22.13 or newer
- npm

```bash
git clone https://github.com/hoseinfordev/PersianPDFFixer.git
cd PersianPDFFixer
npm ci
npm run dev
```

Before opening a pull request, run:

```bash
npm run lint
npm test
npm run build
```

The optional OCR smoke test requires the bundled model and takes longer:

```bash
npm run test:ocr
```

## Privacy rules

- Never attach a confidential, personal, client, medical, legal, or financial
  document to a public issue.
- Do not assume that removing visible text is enough. PDFs can retain metadata,
  annotations, revisions, embedded files, thumbnails, and hidden text.
- Prefer a one-page synthetic fixture or a newly generated PDF that reproduces
  the same encoding/order failure.
- If the file cannot be shared publicly, open an issue **without an attachment**
  and coordinate a private review channel with a maintainer.

## Submit a real problematic PDF

Use the **My PDF fails** issue template. A useful report includes:

1. **A minimal page.** Reduce the PDF to the smallest page that reproduces the
   problem. Remove unrelated pages, images, attachments, and annotations.
2. **Anonymization details.** Remove author/title/subject/keywords metadata,
   document IDs, comments, form data, embedded files, and any identifying text.
3. **The failure class.** State whether the text is reversed by word, reversed by
   character, emitted as presentation forms, stored with Arabic variants, blank,
   or complete garbage.
4. **Actual and expected text.** Include a short copied snippet and what the page
   should say. This can be more valuable than a screenshot alone.
5. **Environment.** Browser, operating system, whether the PDF was scanned, and
   whether OCR ran.
6. **Rights and license.** Confirm that you have the right to share the fixture
   and agree that the anonymized fixture may be distributed with the repository
   under CC0-1.0. Do not submit third-party text you cannot license.

Maintainers may reject a fixture that is too large, cannot be licensed, or still
contains sensitive data. If a real fixture is accepted, add it under
`tests/fixtures/real/`, document its expected text in a small adjacent JSON or
text file, and keep it out of the generated-fixture directory.

## Synthetic test fixtures

Generated fixtures live in `tests/fixtures/generated/` and are ignored by Git.
They are recreated by:

```bash
npm run fixtures
```

The generator creates deliberately broken PDFs for presentation forms, reversed
characters, visual word order, Arabic variants, garbage mappings, and image-only
pages. Keep new fixtures small and deterministic. If a test requires an exact
PDF byte stream, explain why in the test.

## What the current tests cannot cover

The synthetic suite verifies deterministic transformations and routing decisions,
not real-world document quality. It cannot reproduce:

- real font subsets and broken `ToUnicode` tables from arbitrary PDF producers;
- ambiguous or contradictory bidi metadata in mixed Persian/Latin lines;
- multi-column reading order, tables, captions, footnotes, and formulas;
- scanned noise, skew, rotation, stamps, bleed-through, or handwriting;
- overlapping glyphs, uncommon ligatures, and malformed line matrices;
- browser memory limits or behavior on every mobile device;
- OCR accuracy. The optional OCR test only verifies that the bundled engine and
  `fas` model load and return Persian characters from clean synthetic text.

Do not convert a single fixture result into a general accuracy claim.

## Code guidelines

- Keep processing local. Do not add analytics, remote OCR, CDN assets, or a
  backend dependency.
- Keep runtime requests same-origin. New static assets must be bundled and
  included in the PWA precache.
- Prefer deterministic transformations; if a transformation is destructive,
  score it and keep it reviewable.
- Add a focused Vitest case for scoring, bidi, normalization, line assembly, OCR
  routing, or export behavior changed by a pull request.
- Update English and Persian README files when user-visible behavior or
  limitations change.
- Do not claim OCR accuracy without a documented, reproducible corpus and
  measurement method.

## Commit and review style

Keep commits small and meaningful. Suggested prefixes:

- `feat:`
- `fix:`
- `test:`
- `docs:`
- `build:`
- `chore:`

By contributing code or fixtures, you agree that your contribution may be
distributed under the repository's MIT license (code) and CC0-1.0 (anonymized
test fixtures), and that you have the right to submit it.
