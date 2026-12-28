<h1 align="center">Panda Fact Checker</h1>

<p align="center">
  <img src="./docs/images/banner.svg" alt="Panda Fact Checker checks AI answers against the NCERT textbooks. A panda holds up a notebook page while a red pencil corrects it: the SI unit of resistance is the ohm, not the volt." width="100%" />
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
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-1F6D00" alt="License: MIT" /></a>
  <a href="https://github.com/mithulpranav24012008/panda-fact-checker/releases"><img src="https://img.shields.io/badge/version-1.2.0-1F6D00" alt="Version 1.2.0" /></a>
  <img src="https://img.shields.io/badge/Hackathon-PS01-1F6D00" alt="Hackathon problem statement PS01" />
</p>

https://github.com/user-attachments/assets/be306b9c-4775-478f-9ff3-bfafe0c0465d

<p align="center"><sub>2 minutes, with subtitles. <a href="DEMO.md">What it shows, minute by minute</a> · <a href="./public/demo.mp4">Get the file</a></sub></p>

Built by team **Render Nest** for **PS01: Autonomous Hallucination Detection and Fact Verification Agent**, Track 1 of the LearningPanda National AI Agents Hackathon 2026.

<p align="center">
  <img src="./docs/images/contents/top.svg" width="600" align="top" alt="Contents" /><a href="#the-problem"><img src="./docs/images/contents/1.svg" width="600" align="top" alt="The problem" /></a><a href="#see-it-work"><img src="./docs/images/contents/2.svg" width="600" align="top" alt="See it work" /></a><a href="#how-it-works"><img src="./docs/images/contents/3.svg" width="600" align="top" alt="How it works" /></a><a href="#results"><img src="./docs/images/contents/4.svg" width="600" align="top" alt="Results" /></a><a href="#ps01-checklist"><img src="./docs/images/contents/5.svg" width="600" align="top" alt="PS01 checklist" /></a><a href="#technology"><img src="./docs/images/contents/6.svg" width="600" align="top" alt="Technology" /></a><a href="#run-it-yourself"><img src="./docs/images/contents/7.svg" width="600" align="top" alt="Run it yourself" /></a><a href="#limitations"><img src="./docs/images/contents/8.svg" width="600" align="top" alt="Limitations" /></a><a href="#contributors"><img src="./docs/images/contents/9.svg" width="600" align="top" alt="Contributors" /></a><img src="./docs/images/contents/end.svg" width="600" align="top" alt="" />
</p>

## The problem

<p align="center"><img src="./docs/images/problem.svg" alt="Two rows. Nobody checks it: an AI says 3 + 6 = 8, six pupils write 8 on their slates, and all are marked wrong. Panda checks it: the 8 is circled and corrected to 9, six pupils write 9, and all are marked right." width="100%" /></p>

AI can sound sure and still be wrong. In a classroom, one wrong answer is copied by everyone.

**PS01 asks for an agent that finds the wrong claims, shows the evidence, and corrects the answer.** Ours checks against the CBSE Class 10 and 12 textbooks, and asks a teacher when it can't be sure.

## See it work

<p align="center"><img src="./docs/images/before-after.webp" alt="Left: an AI answer with four mistakes marked: volt, less than the smallest, 3 + 6 = 8, and Chapter 15. Right: the corrected answer, with ohm, greater, 3 + 6 = 9, and the fake reference removed." width="100%" /></p>

<p align="center"><img src="./docs/images/verdicts.webp" alt="Three real claim cards. Supported: Ohm's law, 99% sure, with the textbook page. Contradicted: 3 + 6 = 8, with the correct version. Can't verify: a reference to Chapter 15, Example 12.3, which needs a person to check." width="100%" /></p>

### Try it now

1. Open **[panda-fact-checker.vercel.app](https://panda-fact-checker.vercel.app)** and choose **Continue as demo teacher**. There is no password.
2. Pick a class and subject.
3. Press **Try a sample with mistakes**, then **Check facts**.

The live site uses Gemini's free daily limit. When that runs out, claims are marked *not checked*, never *supported*.

## How it works

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="./docs/images/how-it-works-phone.webp" />
    <img src="./docs/images/how-it-works.webp" alt="Cards from one real check with an arrow to each step: paste an answer, split into claims, search the textbooks, judge each claim, ask a teacher when unsure, catch fake references, recompute the sums, correct the answer. The table below describes them." width="100%" />
  </picture>
</p>

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | Step | What happens |
|:---:|:---|:---|
| <img src="./docs/icons/steps/clipboard-paste.svg" width="20" height="20" align="absmiddle" alt="" /> | **1.&nbsp;Paste** | Paste an answer from any AI tool, up to 8,000 characters. Pick a class and subject, or search all your books. |
| <img src="./docs/icons/steps/split.svg" width="20" height="20" align="absmiddle" alt="" /> | **2.&nbsp;Split** | Gemini breaks the answer into single claims, so one wrong word can't hide in a long paragraph. |
| <img src="./docs/icons/steps/search.svg" width="20" height="20" align="absmiddle" alt="" /> | **3.&nbsp;Search** | Each claim is looked up in 18,976 textbook passages, by keyword and by meaning. If nothing settles it, every book is searched again. |
| <img src="./docs/icons/steps/scale.svg" width="20" height="20" align="absmiddle" alt="" /> | **4.&nbsp;Judge** | Each claim is supported, contradicted or can't be verified, with a confidence score. The judge is told not to use its own knowledge. |
| <img src="./docs/icons/steps/user-check.svg" width="20" height="20" align="absmiddle" alt="" /> | **5.&nbsp;Teacher** | Claims it can't verify, and verdicts under 60% confidence, wait on the Review page for a person. |
| <img src="./docs/icons/steps/book-x.svg" width="20" height="20" align="absmiddle" alt="" /> | **6.&nbsp;References** | Chapters, titles, examples, exercises and figures are looked up in the books by code, not by AI. |
| <img src="./docs/icons/steps/calculator.svg" width="20" height="20" align="absmiddle" alt="" /> | **7.&nbsp;Sums** | Written calculations are recomputed by code, not by AI. |
| <img src="./docs/icons/steps/file-check.svg" width="20" height="20" align="absmiddle" alt="" /> | **8.&nbsp;Correct** | The answer is rewritten with the mistakes fixed and numbered sources. If the AI model is unavailable, the report says so and runs only the code checks. |

The library is 94 books: English, Hindi and Sanskrit medium, plus CBSE's Class 10 French book. The interface is in English, Hindi and Tamil.

<details>
<summary><b>The pipeline as a diagram</b></summary>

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

</details>

## Results

Measured on **110 answers held back from development**: 70 with one planted error and 40 correct.

| Measure | Score | What it means |
|:---|:---:|:---|
| Precision | **96.9%** | 63 of the 65 answers it flagged had an error |
| Recall | **90.0%** | It caught 63 of the 70 errors |
| F1 | **93.3%** | Precision and recall combined |
| False positives | **5.0%** | It wrongly flagged 2 of the 40 correct answers |

Our last fix cut false alarms from 11 of 40 to 2 of 40. It also cost two catches: recall was 92.9% before it. The weakest spot is swapped opposites, such as *higher* and *lower*, where it catches 6 of 10.

<details>
<summary><b>Results by error type, and the second benchmark</b></summary>

<br />

| Held-out answers | Flagged |
|:---|:---:|
| Made-up detail | 10&nbsp;of&nbsp;10 |
| Fabricated chapter | 10&nbsp;of&nbsp;10 |
| Wrong sum | 10&nbsp;of&nbsp;10 |
| Changed number | 9&nbsp;of&nbsp;10 |
| Wrong chapter title | 9&nbsp;of&nbsp;10 |
| Right sum, wrong formula | 9&nbsp;of&nbsp;10 |
| Swapped opposite | 6&nbsp;of&nbsp;10 |
| *Correct answers (should not be flagged)* | *2&nbsp;of&nbsp;40* |

| Benchmark | Precision | Recall | F1 | False-positive rate |
|:---|:---:|:---:|:---:|:---:|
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

## PS01 checklist

| PS01 asks for | Where it is |
|:---|:---|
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
    <td align="center" width="19%"><img src="./docs/icons/stack/nextdotjs.svg" width="40" height="40" alt="" /><br /><sub><b>Next.js&nbsp;16</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/react.svg" width="40" height="40" alt="" /><br /><sub><b>React&nbsp;19</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/typescript.svg" width="40" height="40" alt="" /><br /><sub><b>TypeScript</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/tailwindcss.svg" width="40" height="40" alt="" /><br /><sub><b>Tailwind&nbsp;CSS&nbsp;4</b></sub></td>
  </tr>
  <tr>
    <th align="left">AI&nbsp;and&nbsp;data</th>
    <td align="center" width="19%"><img src="./docs/icons/stack/googlegemini.svg" width="40" height="40" alt="" /><br /><sub><b>Gemini&nbsp;API</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/huggingface.svg" width="40" height="40" alt="" /><br /><sub><b>Transformers.js</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/postgresql.svg" width="40" height="40" alt="" /><br /><sub><b>Postgres</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/supabase.svg" width="40" height="40" alt="" /><br /><sub><b>Supabase</b></sub></td>
  </tr>
  <tr>
    <th align="left">Delivery</th>
    <td align="center" width="19%"><img src="./docs/icons/stack/vitest.svg" width="40" height="40" alt="" /><br /><sub><b>Vitest</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/zod.svg" width="40" height="40" alt="" /><br /><sub><b>Zod</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/githubactions.svg" width="40" height="40" alt="" /><br /><sub><b>GitHub&nbsp;Actions</b></sub></td>
    <td align="center" width="19%"><img src="./docs/icons/stack/vercel.svg" width="40" height="40" alt="" /><br /><sub><b>Vercel</b></sub></td>
  </tr>
</table>

<details>
<summary><b>What each part does</b></summary>

<br />

| Part | Technology | What it does |
|:---|:---|:---|
| App | Next.js App Router, React, TypeScript, Tailwind CSS | Pages and API routes |
| Reasoning | Gemini `gemini-3.1-flash-lite`, with `gemini-3.5-flash-lite` as fallback | Splits, judges and corrects claims |
| Search | `multilingual-e5-small` through Transformers.js, Postgres full-text search, pgvector | Finds evidence by keyword and by meaning. Embeddings run locally |
| Database | Supabase Postgres when hosted, PGlite on your computer | Textbook passages, vectors, profiles and the review queue |
| Validation | Zod | Checks requests and every model response |
| Encryption | Node.js crypto | Encrypts teachers' data before it is stored |
| Checks | Vitest, ESLint, TypeScript, GitHub Actions | Run on every push to main and every pull request |

</details>

### Security and privacy

| What | How it is protected |
|:---|:---|
| Between you and the site | HTTPS only |
| Between the site and the database | TLS 1.2 or later, with the database's certificate checked |
| Names, profiles, claims and notes in the database | Encrypted with AES-256-GCM before they are stored |
| Database access | Row Level Security on every table, with no public access |
| Sign-in | Signed, HTTP-only cookies that expire after 7 days |
| Keys | Kept on the server, never sent to the browser or committed |

Pasted answers are sent to Google's Gemini API to be checked, so don't paste personal data. Details and known gaps: [docs/security.md](docs/security.md).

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
|:---|:---|
| `npm run check` | Fact-check an answer from the terminal |
| `npm test` | Run the unit tests. Some are skipped without the textbook index |
| `npm run lint` | Lint the code |
| `npm run typecheck` | Check types. Run `npx next typegen` once first |
| `npm run eval:halluset` | Build the 119-answer benchmark |
| `npm run eval:hallu` | Score the checker on the benchmark |
| `npm run eval:retrieval` | Measure the evidence search |

Options go after `--`:

```bash
npm run check -- --class=10 --subject=Science --file=answer.txt --json
npm run eval:hallu -- --offline       # no API calls
npm run eval:hallu -- --no-correct    # detection only
npm run eval:hallu -- --limit=20      # a sample
npm run eval:retrieval -- --mode=hybrid
```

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
|:---|:---|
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

**AI tools.** Claude Code helped plan, write and review the code, tests and documentation. Gemini and multilingual-e5-small run inside the app. The demo video is narrated by a computer voice. Full declaration: [docs/ai-tools.md](docs/ai-tools.md).

**Data.** Evidence comes from NCERT textbooks (© NCERT) and CBSE's Class 10 French book (© CBSE), prepared in [ncert-cbse-10-12](https://github.com/mithulpranav24012008/ncert-cbse-10-12). Sources and rights: [docs/data-sources.md](docs/data-sources.md). The search and book index come from our earlier project, [Panda Teacher Companion](https://github.com/mithulpranav24012008/learning-panda-teachers-helper).

## Contributing

Found a wrong verdict or a bug? [Open an issue](https://github.com/mithulpranav24012008/panda-fact-checker/issues/new/choose). To change the code, start with [CONTRIBUTING.md](CONTRIBUTING.md). What changed in each version is in the [changelog](CHANGELOG.md).

## Contributors

Team **Render Nest**

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://github.com/lolsico9t5">
        <img src="https://github.com/lolsico9t5.png" width="80" alt="Benjamin Franklin A" /><br />
        <sub><b>Benjamin&nbsp;Franklin&nbsp;A</b></sub>
      </a><br />
      <sub>@lolsico9t5</sub>
    </td>
    <td align="center" width="33%">
      <a href="https://github.com/mithulpranav24012008">
        <img src="https://github.com/mithulpranav24012008.png" width="80" alt="Mithul Pranav R" /><br />
        <sub><b>Mithul&nbsp;Pranav&nbsp;R</b></sub>
      </a><br />
      <sub>@mithulpranav24012008</sub>
    </td>
    <td align="center" width="33%">
      <a href="https://github.com/claude">
        <img src="https://github.com/claude.png" width="80" alt="Claude" /><br />
        <sub><b>Claude</b></sub>
      </a><br />
      <sub>@claude</sub>
    </td>
  </tr>
</table>

## License

[MIT](LICENSE) © 2026 Team Render Nest. Textbook content is not covered by that license and remains © NCERT and © CBSE. Product logos belong to their owners, and the step icons are from [Lucide](https://lucide.dev) (ISC). This project is not affiliated with or endorsed by LearningPanda or NCERT.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/images/footer-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/images/footer-light.svg" />
    <img src="./docs/images/footer-light.svg" alt="Check it before you teach it. Split, search, judge, correct." width="840" />
  </picture>
</p>
