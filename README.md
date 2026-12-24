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

**Hallucination benchmark.** The set has 119 short answers, most built from real NCERT sentences and some from worked sums: 48 are correct and 71 carry one planted error: a changed number, a swapped opposite, an invented detail, a fake chapter, a wrong chapter title or a wrong sum. A second, held-out set has 110 new answers and adds right sums that use the wrong formula. Full results: [held-out](eval/results/holdout-after.md) and [original](eval/results/hallucination.md). How the sets are built, and their limits, are in [docs/ps01.md](docs/ps01.md#benchmark).

The checker was scored before and after a fix for false alarms, on two sets. **The held-out set is the fairer test:** the fix was developed while looking at the original set, and the held-out answers were not used for it. Every answer in both sets was judged.

| Held-out set (110 answers: 70 with an error, 40 correct) | Before the fix | After the fix |
|---|---|---|
| Precision | 85.5% | **96.9%** |
| Recall | 92.9% (65 of 70) | **90.0% (63 of 70)** |
| F1 | 89.0% | **93.3%** |
| False-positive rate | 27.5% (11 of 40) | **5.0% (2 of 40)** |

| Original set (119 answers: 71 with an error, 48 correct) | Before the fix | After the fix | Offline (no model) |
|---|---|---|---|
| Precision | 83.3% | 92.1% | 100% |
| Recall | 98.6% (70 of 71) | 98.6% (70 of 71) | 50.7% |
| F1 | 90.3% | 95.2% | 67.3% |
| False-positive rate | 29.2% (14 of 48) | 12.5% (6 of 48) | 0% |
| Planted number or term put back in the corrected answer | 77.3% of 22 | 81.8% of 22 | not measured |
| Textbook references judged correctly (chapter number and title only) | 36 of 36 | 36 of 36 | 36 of 36 |

A blind check of the held-out labels found 7 bad items ([holdout-audit.json](eval/hallucination/holdout-audit.json)). **Second score, without those 7** (103 answers): precision 98.4%, recall 91.0% (61 of 67), F1 94.6%, false-positive rate 2.8% (1 of 36). Before the fix it was 87.5%, 94.0% (63 of 67), 90.6% and 25.0% (9 of 36).

**What got worse.** On the held-out set the fixed checker misses two planted errors that the old one flagged, so recall fell from 92.9% to 90.0%. In both, the step that splits the answer into claims quietly corrected the mistake, and the corrected claim was then marked supported: "February 1836" became 1848, and "8 / 2 = 4" became "2 / 8 = 0.25". The second is a right sum with the wrong formula, a type where the old checker caught 10 of 10 and the new one catches 9 of 10. (The old one flagged that answer only because no textbook mentions its made-up numbers.) On the original set, three correct answers are now wrongly flagged that were not before.

**What still goes wrong.**

- **Swapped opposites are the weakest type:** 6 of 10 caught on the held-out set, the same as before the fix. In two of the four misses the splitting step dropped or rewrote the wrong word. In the other two the judge marked the claim supported even though the reason it gave quotes the right word from the book. The one miss on the original set is also a dropped word.
- **Similar chapter titles:** one wrong chapter title (of 10) passes on the held-out set, because the title check accepts titles that share most of their words.
- **Correct sums still flagged:** 1 of 10 on the held-out set and 4 of 12 on the original set. In three the judge misread a correct calculation; in the other two it did not find the formula in the passages it was given.
- **The other three false alarms** are sentences that make little sense alone ("the given differential equation is…"), or that the judge read too strictly.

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
