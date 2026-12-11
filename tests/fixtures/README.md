# Test fixture policy

`generated/` is ignored by Git and is rebuilt with `npm run fixtures`.

Real-world fixtures may be added under `real/` only when:

- the file has been reduced to the smallest page that reproduces the failure;
- metadata, annotations, attachments, forms, comments, and identifying text have
  been removed;
- the submitter has the right to share and license the fixture;
- the anonymized fixture can be distributed under CC0-1.0;
- expected extracted text and expected/repaired text are documented next to the
  fixture.

Never commit a confidential document or a PDF whose hidden data has not been
reviewed. See [CONTRIBUTING.md](../../CONTRIBUTING.md) for the full reporting
process.
