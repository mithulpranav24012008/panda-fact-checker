# Panda Fact Checker · PS01

**Live site:** https://panda-fact-checker.vercel.app (choose "Continue as demo teacher"; no password needed). It runs on Gemini's free daily limit; when that is used up, claims are marked *not checked*.

**An agent that fact-checks AI-generated answers about CBSE Class 10 and 12 content against the NCERT textbooks.** Paste an answer from any AI tool. The agent:

1. splits it into single factual claims;
2. finds NCERT evidence for each claim;
3. marks every claim *supported*, *contradicted* or *can't verify*, with a confidence score;
4. recomputes written arithmetic and catches made-up textbook references;
5. writes a corrected answer with citations;
6. sends the claims it is unsure about to a person.

Built for **PS01: Autonomous Hallucination Detection and Fact Verification Agent** (LearningPanda National AI Agent Hackathon, Track 1) by team **Render Nest**. It reuses the indexed NCERT books and search from our [Panda Teacher Companion](https://github.com/mithulpranav24012008/learning-panda-teachers-helper). Full write-up: [docs/ps01.md](docs/ps01.md).

## What PS01 asks for, and where it is

| PS01 asks for | Where it is |
|---|---|
| Extract individual factual claims | `src/factcheck/agent.ts` with `prompts/system/factcheck-extract.md`; splits by sentence when no model is available |
| Retrieve supporting evidence | hybrid keyword + vector search over 18,976 textbook passages (`src/lib/search`), top passages per claim |
| Supported / contradicted / unverifiable | `prompts/system/factcheck-judge.md`: the judge is told not to use its own knowledge |
| Fabricated citations and maths inconsistencies | `src/factcheck/citations.ts` checks chapters, titles, examples, exercises and figures against the books; `src/factcheck/math.ts` recomputes calculations. Neither needs a model |
| Corrected answer with evidence | `prompts/system/factcheck-correct.md`, citing [S1], [S2] …; falls back to fixing claims in place |
| Confidence per claim | 0–1 on every verdict |
| Escalate uncertain claims | unverifiable claims, or verdicts under 0.6 confidence, go to the **Review** queue (`src/factcheck/review.ts`, the `review_items` table, `/review`) |
| Precision, recall, F1, citation validity, false positives, latency, cost | `npm run eval:halluset` then `npm run eval:hallu` write [eval/results/hallucination.md](eval/results/hallucination.md) |

```mermaid
flowchart LR
  A[AI answer] --> E[Claims]
  A --> M[Arithmetic check]
  A --> C[Citation check]
  E --> R[NCERT evidence per claim]
  R --> J[Verdict + confidence]
  M --> J
  J --> X[Corrected answer with sources]
  C --> X
  J --> Q{Unsure?}
  Q -->|yes| H[Review queue: teacher decides]
```

## Try it

Sign in with the demo button, pick a class and subject on the welcome page, then on **Fact check** press *Try a sample with mistakes* and **Check facts**. From the terminal:

```bash
npm run check -- "The SI unit of resistance is the volt. 3 + 6 = 8. See NCERT Class 10 Science, Chapter 15 'Electricity'."
```

Stop `npm run dev` before running terminal commands: the local database (PGlite) allows one connection at a time.

## Setup

You need Node 22+, Python 3, macOS or Linux, about 2.5 GB of disk and a [Gemini API key](https://aistudio.google.com/apikey); the free tier works. Without a key, only the arithmetic and citation checks run.

```bash
git clone https://github.com/mithulpranav24012008/panda-fact-checker.git
git clone https://github.com/mithulpranav24012008/ncert-cbse-10-12.git
cd panda-fact-checker
npm install
python3 -m venv data/venv && . data/venv/bin/activate && pip install pypdf   # used by the ingest step
cp .env.example .env.local      # add GEMINI_API_KEY
npm run ingest                  # processed chunks + keyword index
npm run ingest:embed            # local embeddings (about 20 minutes; downloads a 135 MB model once)
npm run db:load                 # books, passages, vectors and question bank into the database
npm run dev                     # http://localhost:3000 → "Continue as demo teacher"
```

**Database.** Leave `DATABASE_URL` empty to use [PGlite](https://pglite.dev) in `data/pglite`. To use Supabase instead, first run the files in `supabase/migrations/` in name order in the project's SQL editor, then set `DATABASE_URL` to the *Transaction pooler* string (port 6543) and run `npm run db:load` once.

The schema is in [`supabase/migrations/`](supabase/migrations). Row Level Security is on for every table with no policies, so only the app's server can reach the data.

| Command | What it does |
|---|---|
| `npm run check -- "answer"` | Fact-check from the terminal (`--class=10`, `--subject=Science`, `--json`) |
| `npm run eval:halluset` | Build the 119-item hallucination benchmark (`eval/hallucination/set.jsonl`) |
| `npm run eval:hallu` | Score the checker. Use `--offline` for no API calls, `--no-correct` for detection only, `--limit=N` for a sample |
| `npm run eval:retrieval -- --mode=hybrid` | Measure evidence retrieval: is the right chapter in the top 5? |
| `npm test` | Unit tests |

## Evaluation

**Hallucination benchmark.** The set has 119 short answers, most built from real NCERT sentences and some from worked sums: 48 are correct and 71 carry one planted error: a changed number, a swapped opposite, an invented detail, a fake chapter, a wrong chapter title or a wrong sum. Results are in [eval/results/hallucination.md](eval/results/hallucination.md). How the set is built, and its limits, are in [docs/ps01.md](docs/ps01.md#benchmark).

| Measure | With Gemini | Offline (no model) |
|---|---|---|
| Precision | 83.3% | 100% |
| Recall | 98.6% (70 of 71) | 50.7% |
| F1 | 90.3% | 67.3% |
| False-positive rate | 29.2% (14 of 48) | 0% |
| Planted number or term put back in the corrected answer | 77.3% of 22 | not measured |
| Textbook references judged correctly (chapter number and title only) | 36 of 36 | 36 of 36 |

**Main weakness: false alarms.** Nine of the 14 are correct worked sums. The checker treats made-up values in a problem ("an object of mass 5 kg") as claims the textbook should confirm, and marks them "can't verify". Several others come from test sentences that the PDF text garbled. These are first-run scores, with nothing tuned on the set.

**Fix in progress (23 Dec 2026).** The table above is the version before the false-alarm fix. The checker no longer looks up made-up problem values, searches every book before saying "can't verify", and has clearer rules for worked sums. The free Gemini quota ran out partway through rescoring, so there is only a partial comparison, on the 58 answers both versions judged:

| Same 58 answers | Before | After |
|---|---|---|
| Planted errors caught | 33 of 33 | 33 of 33 |
| Correct answers wrongly flagged | 7 of 25 | 2 of 25 |

Small changes made after that run have not been scored. A second set of 110 unseen answers (`--holdout`) guards against tuning to the first; the version before the fix scored precision 85.5%, recall 92.9%, F1 89.0% and a 27.5% false-positive rate on it. The fixed version has not been scored on it yet.

**Evidence retrieval** (285 of the 345 [test questions](eval/test-questions.md) name an expected chapter; 271 are scored with a class filter). Measured on 18–19 Dec with the earlier SQLite index, before search moved to Postgres:

Is the right chapter in the top 5 results?

| Search | Teacher picked a class | No filters |
|---|---|---|
| Keyword only | 0.967 | 0.909 |
| Vectors only (local) | 0.915 | 0.842 |
| **Hybrid + spelling correction + Hindi joiner fix** | **0.982** | **0.947** |

## AI tools declaration

Required by the hackathon rules. Full list: [docs/ai-tools.md](docs/ai-tools.md).

- **Claude Code (Anthropic)** was used to plan, write and review code, tests and documentation.
- **Google Gemini API** is used by the app at runtime to split, judge and correct claims.
- **multilingual-e5-small** (open source, via Hugging Face transformers.js) runs locally for search.

## Data and rights

The evidence comes from the NCERT Class 10 and 12 textbooks (English, Hindi and Sanskrit medium), © NCERT, plus CBSE's Class 10 French book, © CBSE. The processed text comes from [ncert-cbse-10-12](https://github.com/mithulpranav24012008/ncert-cbse-10-12). See [docs/data-sources.md](docs/data-sources.md) and [docs/ingest-report.md](docs/ingest-report.md).

## Limitations

- Evidence comes only from the indexed NCERT and CBSE books. A true fact that is not in them is "can't verify", by design.
- The confidence score is the model's own estimate and is not calibrated. The review queue shows how often teachers agree with the verdicts it was unsure about.
- Some Hindi source text was read from scans (OCR) and has recognition errors.
- The free Gemini tier can be slow or busy. The checker retries, falls back to a second model, and says when it could only run the model-free checks.
- Demo sign-in has no password. It is meant for running locally and for judging.

## Team Render Nest

| Member | Role |
|---|---|
| Mithul Pranav ([@mithulpranav24012008](https://github.com/mithulpranav24012008)) | _role to be added_ |
| _to be added_ | |

_Team details to be completed before submission._

## License

Code: MIT ([LICENSE](LICENSE)). NCERT textbook content is not covered by this license and remains © NCERT. Not affiliated with or endorsed by LearningPanda.
