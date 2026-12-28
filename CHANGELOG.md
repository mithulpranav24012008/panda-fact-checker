# Changelog

Each entry notes the evaluation scores it moved, if any.

## 1.2.0 — 28 Dec 2026

Every page and button was tested on the live site, on a laptop and a phone, in light and dark and in three languages. The prompts and verdict rules did not change, so the scores are those of 24 Dec.

- **Fixed: Review could fail to open.** Each new server ran the table setup again, and two starting together made one fail. The table is now created only when it is missing.
- **Fixed: a check could hang.** The first check on a new server waited without limit for the search model to download. Every wait now has a limit: search uses keywords only until the model is ready, a lost database reply is asked for again, and a check answers within about 75 seconds.
- **Fixed: the language.** Settings and the welcome page are now in Hindi and Tamil too, and change as soon as a language is picked. About is rewritten in all three.
- **New:** a proper page for wrong addresses, and one for pages that fail to load.
- **Look:** a plainer design without glows and colour washes, a panda in the header, a one-row menu on phones, and the footer at the bottom of short pages. The README banner and footer are redrawn as a teacher's red pencil marking a page.
- **License:** the file now holds only the MIT text, so GitHub recognises it. Textbook rights are explained in the README.

## 1.1.0 — 28 Dec 2026

Security, clean-up and a new look. The checker's prompts, search and verdict rules did not change, and the benchmark was not run again: the scores are those of 24 Dec.

- **Encrypted database connection:** the driver was never told to use TLS. It now requires TLS 1.2 or later and checks Supabase's certificate.
- **Encrypted data:** names, profiles, claims, reasons, evidence and notes are encrypted with AES-256-GCM before they are stored. Review items saved earlier, and the teachers they belong to, are encrypted when the app next uses the review queue.
- **Faster when Gemini is busy:** a rate-limited or slow main model is given up on early for the fallback model. Before, a check could wait 40 seconds or more. The live site may therefore use the fallback more often than the benchmark did.
- **Fairer limits:** checks are also limited per network address, so new sign-ins cannot use up the daily AI quota.
- **Less to see:** `/api/health` no longer reports models, database type or whether a key is set.
- **Removed:** the unused Urdu transcription and model-list scripts, the one-time data import from the older app, and about 400 translations for screens that no longer exist.
- **README:** animated banner and footer. The demo video has a thumbnail.

## 1.0.0 — 28 Dec 2026

First tagged version: the PS01 fact checker, its two benchmarks and the live site. This entry changes documentation and media only, so the scores are those of 24 Dec (held-out set: precision 96.9%, recall 90.0%, F1 93.3%, false-positive rate 5.0%).

- **Demo video:** now explains the PS01 problem and has subtitles, still in 2 minutes. The before-and-after comparison of the false-alarm fix moved out of the video; it is in the README and `docs/ps01.md`.
- **README:** rebuilt around the problem, one before-and-after picture, an annotated "How it works" and the results.
- **Repository:** contributing guide, security policy, and issue and pull request templates.

## 23 Dec 2026 — Panda Fact Checker (PS01)

- New repository for PS01 (hallucination detection and fact verification), started from Panda Teacher Companion.
- **Fact check** is the home page. It splits an AI answer into claims and finds NCERT evidence for each. Every claim gets supported, contradicted or can't verify, plus a confidence score. It also recomputes arithmetic, checks textbook references and writes a corrected answer with citations.
- **Review** queue: unverifiable or low-confidence claims wait for the teacher's verdict, and agreement with the checker is tracked.
- **Benchmark:** 119 answers, 71 with a planted error. `npm run eval:hallu` reports precision, recall, F1, false-positive rate, recall per error type, correction accuracy, citation validity, latency and tokens. First full run with Gemini (before the false-alarm fix): precision 83.3%, recall 98.6%, F1 90.3%, false-positive rate 29.2%. Offline (model-free checks only): precision 100%, recall 50.7%, no false positives.
- **Fewer false alarms:** made-up values in worked problems are no longer treated as claims; claims with no evidence get a second search over every book; the judge has rules for worked sums and is told when a sum was recomputed. Scored in full on 24 Dec. Held-out set: precision 85.5% → 96.9%, recall 92.9% → 90.0%, F1 89.0% → 93.3%, false-positive rate 27.5% → 5.0%. Original set: precision 83.3% → 92.1%, recall 98.6% → 98.6%, F1 90.3% → 95.2%, false-positive rate 29.2% → 12.5%. The cost: two held-out errors caught before are now missed, because the claim splitter silently corrected them.
- **Fixed:** correct printed page numbers were called fabricated. Page numbers are no longer judged.
- **Fixed (24 Dec):** on the live site a check with many claims could wait forever. The database client sent several queries at once on one pooled connection, and Supabase's transaction pooler lost replies; it now sends one at a time per connection.
- **Held-out benchmark:** 110 new answers, including right sums that use the wrong formula (`--holdout`).
- Rewrote the security page for this app, corrected the setup steps, and removed leftover embed code and book-question answers.
- Removed features unrelated to PS01: teaching kits and the workspace, class planner, homework, test generator, book questions page, notes, history, the LearningPanda embed, sign-in bridge and partner API, and the pedagogy research library.

## 23 Dec 2026 — The whole app runs on Supabase Postgres

- **Database moved from SQLite files to Postgres** (Supabase project `panda-teacher-companion`, Mumbai). Teachers, sessions' one-time tokens, kits, notes (with voice recordings), the 94-book catalog, 18,976 passages with their 384-number search vectors, the spelling vocabulary, 4,614 book questions and their answers are all tables in [`supabase/migrations/`](supabase/migrations). Row Level Security is on for every table and the public API roles have no access; only the app's server connects, with `DATABASE_URL`.
- Search is now Postgres full-text search (weighted: chapter title, section, text) plus pgvector (HNSW, cosine), fused as before. Hindi and Tamil words are matched whole; English words of 5+ letters also match their longer forms.
- Without `DATABASE_URL` the app uses PGlite (Postgres in WebAssembly) in `data/pglite`, so it still runs with no account; unit tests use an in-memory PGlite.
- `npm run db:load` copies the content into the database.
- Ready for Vercel: prompts are bundled with the server functions, the search model downloads into `/tmp`, search falls back to keywords if the model cannot load, functions run in Mumbai, and `AUTH_SECRET` is required when deployed. GitHub Actions checks types, lint and unit tests on every push.

## Before this repository

This project started from Panda Teacher Companion, built between 18 and 23 Dec 2026. Its history, including how search was built and measured, is in [that project's changelog](https://github.com/mithulpranav24012008/learning-panda-teachers-helper/blob/main/CHANGELOG.md).
