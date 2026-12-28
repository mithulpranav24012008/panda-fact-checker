<h1 align="center">Panda Fact Checker</h1>

<p align="center">
  <img src="./docs/images/banner.webp" alt="Panda Fact Checker: checks AI answers against the NCERT textbooks, CBSE Class 10 and Class 12" width="100%" />
</p>

<p align="center">
  <b>AI answers sound right, even when they are wrong.</b><br />
  Paste one in. Every claim is checked against the NCERT textbooks, and you get a corrected answer with its sources.
</p>

<p align="center">
  <a href="https://panda-fact-checker.vercel.app"><img src="https://img.shields.io/badge/Open_the_live_app-1F6D00?style=for-the-badge" alt="Open the live app" /></a>
  <a href="https://panda-fact-checker.vercel.app/demo.mp4"><img src="https://img.shields.io/badge/Watch_the_2--minute_demo-FFB300?style=for-the-badge" alt="Watch the 2-minute demo" /></a>
</p>

<p align="center">
  <a href="https://github.com/mithulpranav24012008/panda-fact-checker/actions/workflows/ci.yml"><img src="https://github.com/mithulpranav24012008/panda-fact-checker/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/code-MIT-1F6D00" alt="Code license: MIT" /></a>
  <img src="https://img.shields.io/badge/Hackathon-PS01-1F6D00" alt="Hackathon problem statement PS01" />
</p>

<p align="center">
  <a href="https://panda-fact-checker.vercel.app/demo.mp4"><img src="./docs/images/demo-preview.webp" alt="Preview of the demo: an answer with four mistakes, the wrong unit and wrong sum being caught, the corrected answer, and the benchmark result" width="100%" /></a>
  <br /><sub>Silent preview. Click it for the full demo with narration, or <a href="./public/demo.mp4">get the file</a>.</sub>
</p>

Built by team **Render Nest** for **PS01: Autonomous Hallucination Detection and Fact Verification Agent**, Track 1 of the LearningPanda National AI Agents Hackathon 2026.

**Contents:** [Results](#results) · [See it work](#see-it-work) · [How it works](#how-it-works) · [PS01 checklist](#ps01-checklist) · [Technology](#technology) · [Run it yourself](#run-it-yourself) · [Limitations](#limitations) · [Contributors](#contributors)

## Why we built it

Teachers and students now get answers from AI tools, and one wrong unit or invented chapter looks just as confident as the rest. Checking means going through the textbook line by line. Panda Fact Checker does that first pass, shows the page behind each verdict, and hands anything it can't settle to a teacher.

## Results

Measured on **110 answers held back from development**: 70 with one planted error and 40 correct.

| Precision | Recall | F1 | False-positive rate |
|:---:|:---:|:---:|:---:|
| **96.9%** | **90.0%** | **93.3%** | **5.0%** |
| 63 of 65 flagged answers had an error | 63 of 70 errors caught | | 2 of 40 correct answers flagged |

Our last fix cut false alarms from 11 of 40 to 2 of 40. It also cost two catches: recall was 92.9% before it. The weakest spot is swapped opposites, such as *higher* and *lower*, where it catches 6 of 10.

<details>
<summary><b>Results by error type, and the second benchmark</b></summary>

<br />

| Held-out answers | Flagged |
|---|---|
| Made-up detail | 10 of 10 |
| Fabricated chapter | 10 of 10 |
| Wrong sum | 10 of 10 |
| Changed number | 9 of 10 |
| Wrong chapter title | 9 of 10 |
| Right sum, wrong formula | 9 of 10 |
| Swapped opposite | 6 of 10 |
| *Correct answers (should not be flagged)* | *2 of 40* |

| Benchmark | Precision | Recall | F1 | False-positive rate |
|---|---|---|---|---|
| Held-out set, before the fix | 85.5% | 92.9% | 89.0% | 27.5% |
| **Held-out set, after the fix** | **96.9%** | **90.0%** | **93.3%** | **5.0%** |
| Original set (119 answers), after the fix | 92.1% | 98.6% | 95.2% | 12.5% |
| Original set, offline with no AI model | 100% | 50.7% | 67.3% | 0% |

The held-out set is the fairer test, because the fix was developed while looking at the original set. An answer counts as flagged when any claim in it is contradicted **or** can't be verified.

A blind check of the held-out labels found 7 bad items. The scores above keep them in; without them precision is 98.4%, recall 91.0% and F1 94.6%.

**More measurements**

- Textbook references judged correctly: 36 of 36 on the original set, 96.7% of 30 on the held-out set.
- Planted number or term put back in the corrected answer: 81.8% of 22 (original set).
- Evidence search: the right chapter is in the top 5 results for 98.2% of 271 test questions with a class picked, and 94.7% of 285 with no filter. Measured on 19 December, before search moved to Postgres.
- Cost: about 7,800 tokens per benchmark answer with a correction, 4,600 for detection only.
- Time: median 11 s and 95th percentile 66 s per held-out answer (detection only), including waits for the free tier's limits.

Full reports: [held-out](eval/results/holdout-after.md) · [held-out, before the fix](eval/results/holdout-before.md) · [original](eval/results/hallucination.md) · [evidence search](eval/results/retrieval-hybrid.md). How the sets were built, every known failure and the limits of the test are in [docs/ps01.md](docs/ps01.md#benchmark).

</details>

## See it work

These are screenshots of a real check on the live site. The sample answer has four mistakes: a wrong unit, a wrong rule, a wrong sum and a made-up chapter reference.

**1. Paste an answer and check it.** This run took 12.4 seconds.

<p align="center"><img src="./docs/images/check-summary.webp" alt="Fact check page with a pasted answer about electricity. 8 claims checked: 4 supported, 3 contradicted, 1 can't verify, 1 fake citation, 1 maths error." width="90%" /></p>

**2. Read the verdict on each claim,** with a confidence score, the reason, and a link to the textbook page.

<p align="center"><img src="./docs/images/check-claims.webp" alt="Claim cards. The SI unit of resistance is the volt: contradicted, correct version is the ohm. 3 + 6 = 8: contradicted by recomputing, the result is 9." width="90%" /></p>

**3. Take the corrected answer,** with its sources. Fake references and wrong sums are listed separately.

<p align="center"><img src="./docs/images/check-corrected.webp" alt="Textbook reference marked fabricated because Electricity is chapter 11, not 15. Below it, the corrected answer with source numbers." width="90%" /></p>

**4. Settle what the checker couldn't.** Uncertain claims wait in the review queue for a teacher's verdict.

<p align="center"><img src="./docs/images/review-queue.webp" alt="Review page showing a claim the checker could not verify, with buttons for Supported, Contradicted, Can't verify and Dismiss" width="90%" /></p>

### Try it now

1. Open **[panda-fact-checker.vercel.app](https://panda-fact-checker.vercel.app)** and choose **Continue as demo teacher**. There is no password.
2. Pick a class and subject.
3. Press **Try a sample with mistakes**, then **Check facts**.

The live site uses Gemini's free daily limit. When that runs out, claims are marked *not checked*, never *supported*.

## How it works

```mermaid
flowchart LR
  A[AI answer] --> E[Split into claims]
  A --> M[Recompute sums]
  A --> C[Check references]
  E --> R[Search 18,976<br/>textbook passages]
  R --> J[Judge each claim]
  M --> J
  J --> X[Corrected answer<br/>with sources]
  C --> X
  J --> Q{Unsure?}
  Q -->|yes| H[Teacher decides]
```

| Verdict | What it means |
|---|---|
| **Supported** | The textbook says it, or it follows directly from what the textbook says |
| **Contradicted** | The textbook says something different. You get the correct version |
| **Can't verify** | The textbook neither confirms nor denies it. It goes to a teacher |

What makes it dependable:

- **The textbook decides.** The judge is told not to use its own knowledge, so a true fact that isn't in the books is *can't verify*.
- **Code checks what code can.** Sums and textbook references are checked without AI, so those checks are free and repeatable.
- **It takes a second look.** Before settling on *can't verify*, it searches every book again, because a Class 10 answer may rest on a Class 12 page.
- **It says when it is unsure.** Claims it can't verify, and verdicts under 60% confidence, go to a person.
- **It says when it can't check.** If the model is unavailable, the report says so and runs only the model-free checks.

The books cover English, Hindi and Sanskrit medium, plus CBSE's Class 10 French book: 94 in all. The interface is in English, Hindi and Tamil.

## PS01 checklist

| PS01 asks for | Where it is |
|---|---|
| Extract individual factual claims | [`agent.ts`](src/factcheck/agent.ts), [`factcheck-extract.md`](prompts/system/factcheck-extract.md) |
| Retrieve supporting evidence | [`src/lib/search`](src/lib/search): keyword and vector search combined |
| Supported, contradicted or unverifiable | [`factcheck-judge.md`](prompts/system/factcheck-judge.md) |
| Fabricated citations | [`citations.ts`](src/factcheck/citations.ts): chapters, titles, examples, exercises and figures |
| Maths inconsistencies | [`math.ts`](src/factcheck/math.ts): recomputes written calculations |
| Corrected answer with evidence | [`factcheck-correct.md`](prompts/system/factcheck-correct.md) |
| Confidence for each claim | A score from 0 to 1 on every verdict: [`verdicts.ts`](src/factcheck/verdicts.ts) |
| Escalate uncertain claims | [`review.ts`](src/factcheck/review.ts) and the Review page |
| Evaluation metrics | [`eval/results`](eval/results): precision, recall, F1, false positives, citations, time and tokens |

## Technology

<table align="center">
  <tr>
    <th align="left">App</th>
    <td align="center" width="19%"><img src="./docs/icons/stack/nextdotjs.svg" width="40" height="40" alt="" /><br /><sub><b>Next.js 16</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/react.svg" width="40" height="40" alt="" /><br /><sub><b>React 19</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/typescript.svg" width="40" height="40" alt="" /><br /><sub><b>TypeScript</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/tailwindcss.svg" width="40" height="40" alt="" /><br /><sub><b>Tailwind CSS 4</b></sub></td>
  </tr>
  <tr>
    <th align="left">AI and data</th>
    <td align="center" width="19%"><img src="./docs/icons/stack/googlegemini.svg" width="40" height="40" alt="" /><br /><sub><b>Gemini API</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/huggingface.svg" width="40" height="40" alt="" /><br /><sub><b>Transformers.js</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/postgresql.svg" width="40" height="40" alt="" /><br /><sub><b>Postgres + pgvector</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/supabase.svg" width="40" height="40" alt="" /><br /><sub><b>Supabase</b></sub></td>
  </tr>
  <tr>
    <th align="left">Quality and hosting</th>
    <td align="center" width="19%"><img src="./docs/icons/stack/vitest.svg" width="40" height="40" alt="" /><br /><sub><b>Vitest</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/zod.svg" width="40" height="40" alt="" /><br /><sub><b>Zod</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/githubactions.svg" width="40" height="40" alt="" /><br /><sub><b>GitHub Actions</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/vercel.svg" width="40" height="40" alt="" /><br /><sub><b>Vercel</b></sub></td>
  </tr>
</table>

<details>
<summary><b>What each part does</b></summary>

<br />

| Part | Technology | What it does |
|---|---|---|
| App | Next.js App Router, React, TypeScript, Tailwind CSS | Pages and API routes |
| Reasoning | Gemini `gemini-3.1-flash-lite`, with `gemini-3.5-flash-lite` as fallback | Splits, judges and corrects claims |
| Search | `multilingual-e5-small` through Transformers.js, Postgres full-text search, pgvector | Finds evidence by keyword and by meaning. Embeddings run locally |
| Database | Supabase Postgres when hosted, PGlite on your computer | Textbook passages, vectors, profiles and the review queue |
| Validation | Zod | Checks requests and every model response |
| Checks | Vitest, ESLint, TypeScript, GitHub Actions | Run on every push to main and every pull request |

</details>

**Security.** Database tables have Row Level Security with no public access, sessions are signed, and the Gemini key stays on the server. Pasted answers are sent to Google's Gemini API, so don't paste personal data. Details and known gaps: [docs/security.md](docs/security.md).

## Run it yourself

You only need this to work on the code. To use the checker, open the [live app](https://panda-fact-checker.vercel.app).

**You need** Node.js 22 or later, Python 3, macOS or Linux, about 2.5 GB of disk, and a free [Gemini API key](https://aistudio.google.com/apikey). Without a key, only the sum and reference checks run.

**1. Get the code and the textbook data, side by side**

```bash
git clone https://github.com/mithulpranav24012008/panda-fact-checker.git
git clone https://github.com/mithulpranav24012008/ncert-cbse-10-12.git
cd panda-fact-checker
npm install
```

**2. Add your key**

```bash
cp .env.example .env.local
```

Open `.env.local` and set `GEMINI_API_KEY`. Git ignores this file.

**3. Build the textbook index** (once; the embedding step takes about 20 minutes)

```bash
python3 -m venv data/venv && . data/venv/bin/activate && pip install pypdf
npm run ingest
npm run ingest:embed
npm run db:load
```

**4. Start it**

```bash
npm run dev
```

Open <http://localhost:3000> and choose **Continue as demo teacher**.

### Check from the terminal

Stop `npm run dev` first, because the local database allows one connection at a time.

```bash
npm run check -- "The SI unit of resistance is the volt. 3 + 6 = 8. See NCERT Class 10 Science, Chapter 15 'Electricity'."
```

<details>
<summary><b>All commands</b></summary>

<br />

| Command | What it does |
|---|---|
| `npm run check -- "answer"` | Fact-check from the terminal. Options: `--class=10`, `--subject=Science`, `--file=answer.txt`, `--json` |
| `npm test` | Unit tests. The ones that need the textbook index are skipped until you build it |
| `npm run lint` | Lint the code |
| `npx next typegen && npm run typecheck` | Check types |
| `npm run eval:halluset` | Build the 119-answer benchmark |
| `npm run eval:hallu` | Score the checker. Options: `--offline` for no API calls, `--no-correct` for detection only, `--limit=N` for a sample |
| `npm run eval:retrieval -- --mode=hybrid` | Measure the evidence search |

</details>

<details>
<summary><b>Use Supabase instead of the local database</b></summary>

<br />

With `DATABASE_URL` empty, the app uses [PGlite](https://pglite.dev) in `data/pglite`. To use Supabase:

1. Run the files in [`supabase/migrations`](supabase/migrations) in name order in the project's SQL editor.
2. Set `DATABASE_URL` to the *Transaction pooler* connection string (port 6543).
3. Run `npm run db:load` once.

</details>

<details>
<summary><b>Where things are</b></summary>

<br />

| Folder | What it contains |
|---|---|
| [`src/factcheck`](src/factcheck) | The agent: claims, verdicts, sums, references and review queue |
| [`src/lib/search`](src/lib/search) | Keyword, vector and hybrid search |
| [`src/app`](src/app) | Pages and API routes |
| [`prompts/system`](prompts/system) | The three prompts: extract, judge and correct |
| [`eval`](eval) | Benchmark sets and results |
| [`scripts`](scripts) | Ingest, evaluation and command-line tools |
| [`tests`](tests) | Unit tests |
| [`docs`](docs) | PS01 write-up, security, data sources and AI tools |

</details>

## Limitations

- It knows only the indexed Class 10 and 12 books. A true fact from anywhere else is *can't verify*.
- The confidence score is the model's own estimate and is not calibrated.
- An answer written to manipulate the checker might fool the AI judge. The sum and reference checks are not affected.
- Page numbers in references are not checked, and some Hindi text read from scans has errors.
- The demo sign-in has no password. It is for judging and local use, not real accounts.

## AI tools and data

**AI tools.** Claude Code helped plan, write and review the code, tests and documentation. Gemini and multilingual-e5-small run inside the app. Full declaration: [docs/ai-tools.md](docs/ai-tools.md).

**Data.** Evidence comes from NCERT textbooks (© NCERT) and CBSE's Class 10 French book (© CBSE), prepared in [ncert-cbse-10-12](https://github.com/mithulpranav24012008/ncert-cbse-10-12). Sources and rights: [docs/data-sources.md](docs/data-sources.md). The search and book index come from our earlier project, [Panda Teacher Companion](https://github.com/mithulpranav24012008/learning-panda-teachers-helper).

## Contributors

Team **Render Nest**

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/lolsico9t5">
        <img src="https://github.com/lolsico9t5.png" width="80" alt="Benjamin Franklin A" /><br />
        <sub><b>Benjamin Franklin A</b></sub>
      </a><br />
      <sub>@lolsico9t5</sub>
    </td>
    <td align="center">
      <a href="https://github.com/mithulpranav24012008">
        <img src="https://github.com/mithulpranav24012008.png" width="80" alt="Mithul Pranav R" /><br />
        <sub><b>Mithul Pranav R</b></sub>
      </a><br />
      <sub>@mithulpranav24012008</sub>
    </td>
    <td align="center">
      <a href="https://github.com/claude">
        <img src="https://github.com/claude.png" width="80" alt="Claude" /><br />
        <sub><b>Claude</b></sub>
      </a><br />
      <sub>@claude</sub>
    </td>
  </tr>
</table>

## License

The code is [MIT licensed](LICENSE). Textbook content is not covered by that license and remains © NCERT and © CBSE. Product logos belong to their owners. This project is not affiliated with or endorsed by LearningPanda or NCERT.
