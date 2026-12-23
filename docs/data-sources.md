# Data sources and rights

## Textbooks

- **What:** NCERT textbooks for CBSE Class 10 and Class 12, current editions, English and Hindi medium (plus the Sanskrit subject books). Urdu-medium editions are not used in this phase.
- **Rights:** the team states that the books are available to us for this use through LearningPanda. Statement recorded on 18 Dec 2026.
- **Original source:** https://ncert.nic.in/textbooks.php. The textbooks remain © NCERT.
- **Also used:** CBSE's Class 10 French textbook, *Entre Jeunes* (© CBSE), downloaded from cbseacademic.nic.in by `scripts/ingest/cbse_french.py`.

## Processed text (prepared before the window)

- **Repository:** https://github.com/mithulpranav24012008/ncert-cbse-10-12
- **Created:** 2 Dec 2026, before the hackathon build window (18–25 Dec 2026).
- **What it contains:** text extracted from the NCERT PDFs and split into chapters and chunks. Data only.
- **How this project uses it:** `scripts/ingest/load.ts` reads it from a local checkout (`DATA_REPO_PATH`), re-chunks it, links English and Hindi editions, cleans chapter titles, and builds the search index. All code in this repository was written during the build window. The evaluation questions and design-token reference were drafted on 3 Dec 2026 as planning documents (see `docs/ai-tools.md`). No code from the data repository is used.
- **Not committed here:** the processed chunks and indexes are generated into `data/`, which is git-ignored. Run `npm run ingest` to rebuild them.

We have asked the organisers to confirm that using this pre-window dataset is acceptable.

## Curated metadata

`data-overrides/chapter-titles.json` holds corrected chapter titles for chapters whose extracted titles were wrong or missing. These are our own metadata, written from the books' contents pages.

## Coverage

See `docs/ingest-report.md` (generated) for books, chunk counts and quality flags per book.
