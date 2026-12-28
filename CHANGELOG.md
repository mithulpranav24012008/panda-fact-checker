# Changelog

Each entry notes the evaluation metric it moved, once the eval harness exists (Day 2+).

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
- `npm run db:load [-- --app-data]` copies the content (and optionally the old SQLite app data) into the database; `npm run questions:import` writes the answers there.
- Ready for Vercel: prompts are bundled with the server functions, the search model downloads into `/tmp`, search falls back to keywords if the model cannot load, functions run in Mumbai, and `AUTH_SECRET` is required when deployed. GitHub Actions checks types, lint and unit tests on every push.

## 23 Dec 2026 — Early answers re-checked against the chapter text (all 29 chunks)

- The 29 chunks written before the "read the chapter text first" rule were re-checked with `data/answers/RECHECK.md`: every answer compared with the chapter text, the printed answers or the worked example's solution, numbers recomputed, invented or unsupported details removed. Backups of the originals are kept outside the repo.
- Re-checked: Class 10 Science, Maths, Physical Education, Political Science, Geography, Economics, First Flight, Words and Expressions, and Hindi-medium Science, Political Science and Maths; Class 12 Biology, Business Studies (both parts), Biotechnology (first two chunks), Accountancy, Chemistry Part 1 and Part 2.
- Maths answers were almost all right (a few garbled working lines, one wrong final line, one misread figure). Text subjects had many details the chapter does not give, now removed, and some real errors: e.g. nucellus placed in the ovary, wrong logistic-curve phases, bioreactor size, titanium complex colour, Sonchuri grove area, banks' cash reserve, a reversed point on advertising vs personal selling, and the debenture-discount balance-sheet line. Statuses were corrected where the book does or does not print the answer; answers the chapter cannot settle are marked "Check before use".

## 23 Dec 2026 — Every book question now has its answer

- **All 4,614 questions and worked examples in the bank have a written answer**, shown directly on the Book questions page: 1,753 match the book's own answer (NCERT's printed answers or the worked example's solution), 2,755 are verified against the chapter text (numbers recomputed), and 106 are marked "Check before use" with the reason (usually a misprint in the book, a figure that could not be read, or a fact the chapter does not give).
- Written by Claude subagents chunk by chunk (96 chunks of up to 80 questions) following `data/answers/INSTRUCTIONS.md`, which now requires reading the chapter text first (the readable `content.md` is used for Hindi books whose PDF font is garbled). Chunks first written without the chapter text (Class 10 Hindi Kshitij and Kritika, Class 12 Biotechnology) were re-checked against it and corrected.
- **Clean-up:** the extractor had picked up 110 entries that are not questions (chapter summaries, headings, table rows, author introductions) and 38 repeated entries. They are listed in `data/answers/exclude.json` and left out of the question bank by `scripts/ingest/build-questions.ts`; the importer skips them and removes any old answers. 15 entries whose stored text was a reference list or a summary sentence get the book's question text from `data/answers/question-fixes.json`.
- `scripts/questions/import-answers.ts` accepts answers that span several lines or put parts inside steps, runs in one transaction (under a second), and allows up to 80 parts for merged questions. `scripts/questions/export-tasks.py` rebuilds the task files.
- Verified answers now say "Checked against the chapter text" instead of "Checked by working it out again".

## 22 Dec 2026 — Book question answers: Hindi-medium Class 12 Maths and Physics

- Added 504 answers written by Claude for the seven chunks that had none yet: Ganit Part I (lhmh1-1, 1-2, 1-3), Ganit Part II (lhmh2-1, 2-2, 2-3) and Bhautiki Part I worked examples (lhph1-1). All in Hindi, numbers recomputed with Python.
- The Hindi OCR loses most symbols and matrices, so each question was read alongside the English edition (lemh1, lemh2, leph1), which has the same chapters and question numbers. Where the extracted text ran several questions into one item, all of them are answered as parts and the `note` says so.
- Status: 449 match the book, 52 verified, 3 marked "Check before use": lhmh1-06-e027 (the Hindi tank example's data disagree with its own solution), lhmh2-07-x004 (three Hindi questions in 13.1 differ from the English book) and lhph1-04-e007 (the index picked up the wrong text for उदाहरण 4.8; answered the solenoid example).
- 3,308 of 4,762 answers are now in the repository.

## 22 Dec 2026 — Book question answers written by Claude, not Gemini

- The answers to the book questions are now **written by Claude (Anthropic)**, not generated by Gemini. Gemini is removed from this feature (solver, prompts, solve API, "Solve it now"); the answers Gemini had made were cleared.
- Workflow: `data/answers/tasks/` holds one task file per book (the question, its PDF page, the book's solution for examples) and the book's printed answers where it has them; it is split into 96 chunks of up to 80 questions (`data/answers/chunks/`). Claude subagents answer a chunk each following `data/answers/INSTRUCTIONS.md`: read the question (the PDF page when symbols, tables or figures were lost), write the answer part by part in the book's language, recompute numbers with Python, compare with the printed answer or the example's book solution, and mark it "matches the book", "verified" or "check before use". `npm run questions:import` validates and loads `data/answers/out/*.jsonl`.
- A question without an answer yet says so; nothing is generated on the page.
- Pilot (Class 10 Science, 80 questions): 21 match NCERT's printed answers, 59 verified, none flagged; spot-checked (a mirror numerical, a neutralisation MCQ, a long answer) and correct.

## 22 Dec 2026 — Book question answers prepared in advance

- Answers are now **ready when a question is opened**, not generated on click. `npm run questions:solve` (`scripts/questions/solve-all.ts`) solves every question and worked example in advance, chapter by chapter: up to 8 questions per request from the chapter PDF, checked together by the second model in one request; flagged ones are solved again on their own with the problem pointed out (`solveBatch` in `src/lib/questions/solve.ts`). Answers are in the book's language; Tamil teachers see the English-book answers. Resumable after a daily-quota stop.
- The page shows each answer with its verification under the question; a question the run has not reached yet says "The answer is being prepared" with a small "Solve it now" button.
- First batches: 46 answers before the full run (12 match the book's printed answer, 34 verified by the second solution, none flagged); the full run over 4,762 questions continues in the background.

## 22 Dec 2026 — Book questions with checked step-by-step solutions

- **Book questions** tab (`/questions`): every book-back question and worked example of the teacher's chapters, with a search bar (keyword index over the question, the book's solution, chapter and exercise), a chapter filter and Exercises / Worked examples. Each card shows the exercise and number, the chapter, and a link that opens the PDF at the question's page.
- **Index** (`npm run ingest:questions`): `scripts/ingest/questions.py` finds questions in each chapter's text from exercise headings (EXERCISE 2.1, Exercises, Intext Questions, Understanding the Text, अभ्यास, प्रश्नावली…, also when they appear inline), from the block after a summary (Science's end-of-chapter exercises) and from in-text question boxes; splits them by number (Devanagari digits too); and takes worked examples ("Example 2 :", "Example 1.1", "उदाहरण 3 :") with the book's solution. `build-questions.ts` adds a `questions` table and `questions_fts` to the search database. 3,854 exercise questions and 908 worked examples from 426 of 721 chapters.
- **Solutions** (`src/lib/questions/solve.ts`, `POST /api/questions/:id/solve`): Gemini gets the chapter PDF (local copy or a cached download from NCERT/CBSE) and the question's page, exercise, number and first words, and writes the solution part by part (prompts/system/solve.md). A second, different model solves it independently and compares (prompts/system/check-solution.md), also against NCERT's printed answers section or the example's book solution; on disagreement the solution is rewritten once with the problem, then checked again. Status: verified and matches the book / verified / check before use (with what was wrong). Saved per question and language (`question_solutions` in app.db) and shared; 20 new solutions per teacher per 10 minutes.
- Live checks: Science "How many 176 Ω resistors…" → 4 (matches NCERT's answer); Maths Exercise 2.2 Q1 all six parts (match the printed answers); a worked example (matches the book's solution); a Physical Education question (verified; no printed answer).
- Tests: +4 unit tests (215); e2e searches "176 resistors", opens the checked solution and a worked example's book solution.

## 21 Dec 2026 — Homework generator merged into the planner

- The separate **Homework generator** tab and page are gone: homework is made in the Class planner (for the ticked topics, right after the plan or later from the saved plan in History). `/homework` redirects to `/plan`; `POST /api/homework` is unchanged (the planner uses it).
- E2E: the planner test now also checks the question split and the topic on the homework sheet; a new test checks the menu has no Homework generator and `/homework` opens the planner.

## 21 Dec 2026 — Planner: "Generate homework", also after the class

- The homework card under a plan ("Homework for this lesson": number of questions, easy, challenging, medium shown) has a **Generate homework** button and is now its own component (`src/components/plan-homework.tsx`).
- On the Class planner the homework controls now sit **inside the planner's own card**, under "Plan my class" (they appear once a plan is made); the homework sheet shows below the plan. A plan opened from History keeps it as a card under the plan.
- The plan now keeps the ticked chapters and topics (`chapters`, `topic_ids` in `POST /api/plan`, echoed in `meta`), so **a plan opened from History has the same card**: after taking the class, the teacher opens the plan and generates homework for exactly the planned topics. Plans saved earlier fall back to the chapters their facts came from.
- E2E: the planner test generates the homework, then opens the saved plan from History and finds the card.

## 21 Dec 2026 — Planner: tick topics instead of typing

- Today's topics are now **ticked**, not typed: the same chapter picker as the Homework and Test generators (chapters of the teacher's subjects for the class, then "Choose topics" to tick topics and subtopics; a chapter with nothing ticked is planned as a whole). Up to 5; a "Today, in this order" list shows what the plan is for, e.g. "Ohm’s Law (Electricity)". The type-ahead suggestion box is gone.
- "Homework for this lesson" uses the ticked chapters (at most 4) and topics directly.
- E2E: the planner test ticks Electricity → 11.4 Ohm's Law and 11.6.1 Resistors in Series, makes the plan and its homework (passes).

## 21 Dec 2026 — Planner: topic suggestions and homework for the lesson

- **Topic box with suggestions**: each topic field offers the teacher's chapters and numbered topics/subtopics (from their subjects, in their language's edition) as a type-ahead list (`<datalist>`), e.g. "Ohm’s Law · 11.4 · Electricity"; typing anything still works. Matching ignores case, spacing and apostrophe style.
- **Homework for this lesson**: after a plan is made, a card under it sets homework on the planned topics: number of questions and the easy/challenging split, then "Make homework". It uses the chapters and topics picked from the list, or else the chapters the plan's facts came from (at most 4), and shows the homework sheet with its answer key below; it is saved to History like other homework.
- E2E: the planner test checks the suggestion list, makes a 35-minute plan for Ohm's law and resistors in series, then makes the homework for it (passes, about 50 s).

## 21 Dec 2026 — Hindi only in Hindi mode

- Workspace: the "Plan a lesson in a minute" card with the Try-one examples now spans the full width, below both the chapter sidebar and the question box.
- The language choice in Settings and the welcome question is labelled **Languages** (was "Kits in"), and the **Both** option is gone there and on the sign-in card. A profile saved with "Both" now works in English; the partner API still accepts `both`.
- Removed the "English medium" / "हिन्दी माध्यम" labels from the syllabus.
- In English (or Tamil) mode no Hindi is shown: the sign-in page, the welcome and Settings forms, the Workspace hint under the question box ("Ask in English, Hindi, Hinglish or Tamil") and the expired-link page lost their Hindi subtitles; "Both · दोनों" is now "Both". Language names in the pickers stay in their own script (हिन्दी, தமிழ்).
- The chapter reader follows the teacher's language, not the book's edition: its buttons, page labels and the link to the other edition ("Read in Hindi") are in the teacher's language, and its kit link no longer forces Hindi.
- In Hindi mode the page headings, intros and menu are now in Hindi too (they stayed English before): `PageShell` takes `titleHi` / `introHi`.
- E2E: the Notes edit waits for the save request before reloading (it could reload first and lose the edit); the reader test follows "Read in Hindi".

## 21 Dec 2026 — No "Change in Settings" links

- **Syllabus** shows only the teacher's subjects (from sign-in / Settings), in the edition of their language; the Class 10/12 tabs appear only for a teacher with both classes. Chapters linked from elsewhere (e.g. a kit's sources) still open in the reader.
- Class planner: no "Class" line for a teacher with one class (the plan uses that class); a teacher with both classes in Settings still picks one. "How long is the class?" is now the first block.
- Class planner: the class-length quick picks are now 30, 45 and 60 minutes; any other length (10–180) goes in the box next to them.
- Also removed the "Your subjects" line from the Class planner and the "Language: …" line from the planner and the Homework and Test generators; the saved subjects and language are still used.

- Removed the "Change in Settings" links from the Workspace sidebar, the Homework and Test generators and the Class planner. The language and subjects in use are still shown as plain text; Settings is in the main menu.

## 21 Dec 2026 — Planner: no subject picker

- The Class planner no longer has a subject dropdown. Subjects (and classes) are set only at sign-in and in Settings: the planner shows "Your subjects: … · Change in Settings", offers only the teacher's classes (a single class is shown as text), and looks for the topics only in the teacher's subjects for that class (`subjects` in `POST /api/plan`; a single `subject` is still accepted for the partner API).
- E2E: the planner tests check there is no subject picker and that the saved subject is used.

## 21 Dec 2026 — One edition per book; microphone fix

- **Chapter pickers show one edition**: the Homework and Test generators and the Workspace list only the edition in the Settings language (Hindi → Hindi edition; English, Tamil or both → English edition). A book with no counterpart in that language (e.g. Computerised Accounting, the Hindi and Sanskrit language books, French) is still shown; a chapter opened from the syllabus reader stays available. Shared rule in `src/lib/syllabus/editions.ts` (+3 unit tests).
- **Dictation and voice notes could not use the microphone** when Notes was opened from the menu: the microphone was allowed only on `/notes`, but the browser fixes that policy when a page first loads, and the menu changes pages without a reload. Now `microphone=(self)` is sent on every page (still this site only). The error message also says to use Chrome, Edge or Safari when inside an app's built-in browser, which blocks microphones.
- E2E: the history test opens the English kit by its question (the Hindi kit is newest); the test-paper check matches the header exactly (Gemini may repeat "Maximum Marks" in the instructions).

## 21 Dec 2026 — Notes

- New **Notes** tab: a teacher can **type** a note, **dictate** one (the browser's speech recognition turns speech into text in the Settings language: en-IN, hi-IN or ta-IN; only the text is saved; Chrome uses Google's speech service, which the page says) or record a **voice note** (up to 5 minutes; the audio is stored and plays back). Notes have an optional title, can be searched, edited and deleted (with a confirm step).
- Storage: a `notes` table in `data/app.db` (audio as a BLOB). API: `GET/POST /api/notes`, `PATCH/DELETE /api/notes/:id`, `GET /api/notes/:id/audio`. Every query is scoped to the owner; same-origin check, rate limit (30/min), 500 notes per teacher, 20,000 characters, 10 MB audio; the audio's declared type must be webm/ogg/mp4/mpeg/wav and its first bytes must match that format; audio is served `private, no-store` with `nosniff`.
- Security headers: `microphone=(self)` (this site only; other sites and embeds get no microphone). It is set on every page: the browser fixes the policy when a page loads, so a `/notes`-only rule blocked the microphone whenever Notes was opened from the menu. CSP gains `media-src 'self' blob:` to play recordings. Note: the Claude app's built-in browser pane blocks microphones entirely; use Chrome, Edge or Safari for dictation and voice notes.
- Tests: +3 unit tests (owner scoping, limits, audio checks); a new e2e test types, edits, records a voice note from Chromium's fake microphone, plays it back from the server and deletes it.

## 21 Dec 2026 — One language setting

- **The output language is set in one place:** Settings (and the sign-in card). The language pickers are gone from the Homework generator, Test generator and Class planner, and the "In Hindi / In English" button is gone from under a kit in the Workspace. Each of these pages shows the language in use with a "Change in Settings" link. (A chapter's "Make a teaching kit" link from the Hindi reader still opens a Hindi kit.)
- E2E: the Hindi-kit and refusal tests switch the language in Settings; the separate language-switch test is gone (13 tests). History now holds the English and the Hindi kit (2). Gemini was overloaded during the final run, so the kit-making tests could not complete then.

## 21 Dec 2026 — Test generator: questions by topic

- The **Time** field is removed from the test generator. `minutes` is now optional in `POST /api/test`: when given, the paper's header prints it and Gemini is told the duration; papers saved before keep showing their time.
- New **Questions by topic (optional)** table under the kinds of question: add any topic or subtopic of the chosen chapters (or a whole chapter) and set how many questions of each kind come from it; a "left for any topic" row shows what is still unassigned, and a kind cannot be over-assigned. Topics offered follow the topics picked in the chapter list (with their subtopics).
- The request carries `topics: [{ chapter, topic, count }]` per kind (validated: within the kind's total, from the chosen chapters). Each assigned topic's own pages are added to the sources; the paper structure tells Gemini how many of each section's questions go on each topic, and every question records its `topic`. The answer key shows it, the blueprint adds **marks by topic**, and the teacher is warned if a section comes back with fewer questions on a topic than asked.
- Live check (Class 10 Electricity): 2 MCQs on 11.4 Ohm's Law, 1 on 11.6.2 Resistors in Parallel, 2 short answers on 11.8 Electric Power, 1 long answer on 11.6 — all came back on exactly those topics, with the asked difficulty split. Tests: +2 unit tests (204); the e2e test assigns two MCQs to Ohm's law (Gemini was overloaded during the final e2e run, so the paper step could not complete then).

## 21 Dec 2026 — Language choice moved to sign-in and Settings

- The kit-language switch is gone from the Workspace header. The language is chosen on the **sign-in card** (English · हिन्दी · தமிழ் · Both; the card's own text follows it) and changed in **Settings**. A returning teacher's profile takes the sign-in choice at once; a new teacher finds it already picked on the first-sign-in question (a short-lived `ptc_lang` cookie).
- The Workspace sidebar shows the language in use next to the class and subject ("Class 10 Mathematics · English · Change in Settings"). The "In Hindi / In English" button under a kit still remakes that kit in the other language.
- E2E: the sign-in test picks தமிழ் and checks the card switches; the language tests use the button under the kit (14/14).

## 21 Dec 2026 — French (Class 10)

- **CBSE's French textbook *Entre Jeunes* (Class X)** is in the library: 12 lessons plus the reviews and self-evaluations, the grammar summary and conjugation tables, and the glossary (102 passages). NCERT publishes no French book; CBSE prescribes its own and hosts it free on cbseacademic.nic.in. Book code `jcfr1` (j = Class 10, c = CBSE).
- `npm run ingest:extra` (`scripts/ingest/cbse_french.py`) downloads the PDF from CBSE and converts it into the same layout as the NCERT books (lessons from the running headers, page numbers as PDF positions); the loader reads `data/extra-books/` next to the NCERT data.
- French shows up as a Class 10 subject in the welcome question, Settings, the chapter pickers and the syllabus ("Français · CBSE book"). Source links and the reader's button open CBSE's PDF at the cited page ("Open CBSE PDF"). Kits are written in English, Hindi or Tamil from the French text.
- Live check: "Explain le subjonctif présent" found Lesson 8 and the grammar appendix; 9 of 9 statements supported by the book. Index: 18,976 passages from 94 books. Tests: +3 unit tests (202); e2e 14/14.
- **Other Class 10 languages:** CBSE offers about 40, but prescribes other publishers' books for most of them (e.g. German: *Beste Freunde*, Hueber/Goyal; Bengali: West Bengal board books), which are not free to copy. **Tamil** uses the Tamil Nadu government's textbooks (Class X Tamil, 2024 edition; Class XII *Pothu Tamil*), but no official download exists online (only third-party copies), so it is skipped for now; it can be added with `cbse_french.py`-style conversion if official PDFs are supplied. CBSE also hosts a Punjabi reader (*Sahitik Kiran*), but its text uses an old non-Unicode font and the current syllabus points to Punjab board books.

## 21 Dec 2026 — Library check: missing books

- **Compared the library with NCERT's Class 10 and 12 list.** Every English- and Hindi-medium book NCERT serves is in it (93 books with Sanskrit).
- **Stray chapters removed:** chapter 8 of Class 12 Hindi *Samkalin Vishwa Rajniti* (lhps1) and *Bhartiya Samaj* (lhsy1) was an English page from another book (NCERT's server returns a stray file at that address). The loader now drops a chapter of a Hindi book that is not in Hindi. Index: 18,874 passages (68 fewer).
- **Not available from NCERT:** Heritage Crafts (English and Hindi) and New Age Graphics Design are listed on ncert.nic.in, but every chapter link and the full-book zip return the home page instead of a PDF. Antra lists 21 chapters, but only 17 exist on the server.
- **Urdu (41 books) left out by decision.** The Urdu-medium subject books cover the same chapters as their English editions, which are in the library; only the 10 Urdu language books are missing. Their text in the data repo came from Tesseract (best Urdu model, 300 dpi) and is too garbled to cite. Gemini reads Urdu well (a 12-page chapter came back clean), but its recitation filter refuses most textbook pages, and the Flash models allow only ~20 requests a day on the free tier. The code is ready for Urdu once clean text exists: `npm run ingest:urdu` (Gemini, in ≤10-page pieces, each checked against the scan), Urdu medium in the loader and search (left out of searches unless an Urdu book or subject is chosen or the question is in Urdu), Urdu editions paired with English, Nastaliq font and a right-to-left reader. Untranscribed Urdu books are skipped.

## 21 Dec 2026 — Tamil interface

- Choosing **Tamil** now switches the interface to Tamil too, not just the content: form labels and buttons in the Workspace, Planner, Homework and Test generators, the chapter picker, kit/plan/homework/test results (section names, Bloom levels, question kinds, answer key, blueprint), the rating box, the menu, page heading, intro and footer. On the Homework, Test and Planner pages the heading and menu switch live with the language picked in the form; other pages follow the language saved in Settings.
- Refusals, safety suggestions, "which chapter?" questions and warnings (unchecked facts, answer-key doubts, translated from English) are in Tamil for Tamil requests.
- How: every English/Hindi label now goes through one helper, `pick(lang, en, hi)` (`src/lib/ui-text.ts`); Tamil text lives in one table keyed by the English (`src/lib/ta-strings.ts`, ~330 entries, numbers matched with `#`). A unit test fails if any English/Hindi label in the components has no Tamil.
- Book, chapter and subject names stay as printed in the NCERT books (there is no Tamil edition). Tests: +4 unit tests (196); e2e 14/14.

## 21 Dec 2026 — Tamil

- **Tamil (தமிழ்)** is a language choice everywhere: the Workspace language switch, the Planner, the Homework and Test generators, the welcome question and Settings (it can be the saved default). Questions typed in Tamil script are recognised as Tamil.
- NCERT publishes these books in English and Hindi, not Tamil, so Tamil kits, plans, homework and tests are written from the **English edition's pages**, with Tamil Nadu textbook terms and the English term in brackets the first time (e.g. "ஒளிவிலகல் (refraction)"). The grounding check and answer-key check run as usual, and every Tamil result carries a note that it was translated from the English book. Buttons and messages stay in English for Tamil.
- Noto Sans Tamil font (loaded only when Tamil text appears). Shared language rules in `src/lib/lang.ts`; the partner API and OpenAPI accept `"ta"`.
- Live checks: a Tamil kit on Ohm's law (17 claims, 2 unsupported, flagged) and a Tamil homework set (4 questions, 2 easy / 1 medium / 1 challenging, every answer key passed). Tests: +3 unit tests (192); e2e 14/14.

## 21 Dec 2026 — Test generator: questions and difficulty per kind

- **Kinds of question** is now a table. For each kind (MCQ, assertion–reason, short, long, case-based): include it or not, **how many questions**, **marks each**, and **how many easy and how many challenging** (medium is the rest, shown). Subtotals and the paper's **total marks** update live (up to 100). Quick-fill buttons (10, 20, 25, 40, 80 marks) fill the table with a CBSE-style mix and a 40% easy / 20% challenging split to start from. The single difficulty setting is gone.
- Gemini writes exactly those sections with exactly that split, labels each question's difficulty and orders each section easy to challenging; the app sets the marks from the table and tells the teacher if a section's count or split comes back different. The answer key shows each question's difficulty, and the blueprint adds marks by difficulty.
- Table layout: fixed, even columns; every number centred under its header (marks right-aligned); compact steppers without the browser's spin arrows; Medium shown as a matching badge; kind names and the total ("20 marks") on one line. On phones the table scrolls sideways inside the card (a fieldset no longer stretches to the table's width) with a hint.
- Live check: 4 MCQs (2/1/1), 2 short answers of 3 marks (1/0/1), 1 case-based of 4 marks (0/1/0) came back exactly so, 14 marks. Tests: +2 unit tests (189); the e2e test quick-fills 10 marks, adds an MCQ and checks the paper is 11 marks (14/14).

## 21 Dec 2026 — Homework by number of questions and difficulty split

- The homework generator asks for the **number of questions** (2–20) and **how many easy** and **how many challenging** (the rest are medium, shown live) instead of the time at home and one difficulty setting.
- Gemini writes exactly that split, labels each question's difficulty and orders them easy to challenging; if the sheet does not match the request the teacher is told. Each question shows its Easy / Medium / Challenging label and the header shows the split (e.g. "6 questions (3 easy, 2 medium, 1 challenging)"). Older saved sheets still show their "challenge" label.
- Live check: 6 questions asked as 3 / 2 / 1 came back exactly 3 easy, 2 medium, 1 challenging. Tests: +1 unit test (187); the e2e homework test sets 5 questions (2 easy, 1 challenging) and checks the split (14/14).

## 21 Dec 2026 — Topics inside a chapter for homework and tests

- Each chosen chapter in the homework and test generators now has a **Topics** drop-down (opens below the chapter, fits narrow screens). Untick all for the whole chapter, or pick sections such as "11.4 Ohm's Law" and "11.6.1 Resistors in Series".
- Topics come from the chapter's own numbered headings (`src/lib/syllabus/topics.ts`): activities, figures, exercises, worked solutions and summaries are skipped; headings broken across PDF lines are rejoined; capitals are tidied. Chapters without numbers (e.g. Geography) use their headings printed in capitals; stories and poems have none. Scanned Hindi editions whose headings run into the text borrow the names and pages of the other edition (same numbering); clean Hindi editions keep their Hindi titles.
- Every topic knows which passages it covers, so the generator reads only those pages and is told to set questions only on those topics; the sheet's header names them. `GET /api/chapter-topics?chapter=jesc1:11`.
- Live check: homework on "4.3 Solution of a Quadratic Equation by Factorisation" only — every question on factorising, sources only from pages 4–8, no answer-key flags.
- Tests: +4 unit tests (186); the e2e homework test now narrows Electricity to 11.4 Ohm's Law (14/14).

## 21 Dec 2026 — Homework generator and test generator

- Two new tabs. Both pick chapters from the teacher's own subjects (Settings), read each chapter from start to end (`spreadChunks`), write in English or Hindi, check every answer against the NCERT pages (one retry if more than a quarter is unsupported), save to History, and print for students or with answers.
- **Homework generator** (`/homework`): up to 4 chapters, 15–60 minutes, difficulty, optional review questions. Recall questions, a real-life question, an optional challenge, an answer key and a note for parents.
- **Test generator** (`/test`): up to 6 chapters, total marks, time, question kinds, difficulty. The paper structure is worked out in code (`paperBlueprint`, CBSE-like mix, mixed 2/3-mark short answers when needed) so the **marks always add up** (exact for every total 5–100 with the full mix); Gemini writes the questions to that structure and the app sets the marks. Marking scheme and a blueprint by chapter and Bloom level.
- **Answer-key check:** the first live test had a wrong MCQ key (an equation that is really linear marked as quadratic) that the grounding check could not catch, because the equation is in the book. A separate pass now solves every objective question independently; disagreements trigger one rewrite, and anything still in doubt is marked "Check this answer" for the teacher (never printed). It caught the original error 3 times out of 3 and left correct questions alone.
- Maths shows with real superscripts and subscripts (x², aₙ).
- Live checks: Class 10 Electricity + Magnetic Effects homework (5 questions, 5/5 answers supported); 20-mark test on Quadratic Equations + Probability (exactly 20 marks, 10/10 by chapter, 11/11 supported, no key problems); Hindi Life Processes homework (4/4 supported).
- Tests: +6 unit tests (182); e2e 14/14 with both generators.

## 21 Dec 2026 — Teachers say once what they teach

- After the first sign-in (demo or through LearningPanda) a **welcome page asks once**: which classes, which subjects in each class, and the language for kits. It is never shown again; changes go through the new **Settings** page (in the main navigation).
- The workspace, the class planner and the embedded pages start from these: the first class, the teacher's subject there (if just one) and their language; their subjects are listed first with ★. Switching class picks their subject for that class. Links that set a class or subject still win.
- Stored per teacher (`teachers.profile`), validated against the books (`PUT /api/profile`, strict schema, subjects must exist for that class).
- Tests: +3 unit tests (174); e2e now covers the welcome question and Settings (12/12).
- The workspace sidebar now shows **only a chapter picker**, built from the teacher's Settings subjects (grouped "Class 10 · Science · <book>"); picking a chapter sets the class and subject, and "Any chapter in my subjects" searches all of them. The class and subject pickers remain only for teachers without a profile (possible in a LearningPanda embed).
- The **example in the question box** and the **"Try one" examples** now come from the teacher's own chapters (e.g. "Summarise Lost Spring", "5-mark questions on Indigo" for Class 12 English), in the interface language, a different kind of request each; with a chapter picked, the box suggests questions about that chapter. Clicking an example asks about exactly that chapter. Tests: +2 unit tests (176).

## 20 Dec 2026 — Built to plug into LearningPanda

- Studied LearningPanda's app: Next.js 16.5 App Router with Turbopack, its own `/api/auth/*` (`session-status` → `{ loggedIn }`), Google and email sign-in with Cloudflare Turnstile, Fredoka on app screens. We run the same stack (Next.js 16.5 App Router).
- **`GET /api/auth/session-status`** with the same shape as LearningPanda's.
- **Sign-in bridge** `GET /auth/learningpanda?token=…&next=…`: HS256 JWT from LearningPanda (teachers only, ≤ 10 min, one-time `jti`), one teacher per LearningPanda user (`teachers.external_id`), safe `next`, clear errors on the sign-in page.
- **Embed** `/embed/kit` and `/embed/plan`: no header or footer, framable only by `LP_EMBED_ORIGINS`, session held in memory and sent as `Authorization: Session …` (third-party iframes block cookies), `postMessage` events `ptc:ready`, `ptc:resize`, `ptc:kit`, `ptc:plan` to the allowed parent only.
- **Partner API v1**: `/api/v1/health`, `/syllabus`, `/kits`, `/plans` with API keys and per-key rate limits; optional `teacher` saves to that teacher's history; **OpenAPI 3.1** at `/api/v1/openapi.json`, generated from the same zod validators.
- Headings now use **Fredoka**, as on LearningPanda's app screens (Plus Jakarta Sans removed).
- `npm run lp:token` prints test tokens and links; `docs/integration.md` has the token format and LearningPanda-side code.
- Checked live on a stand-in LearningPanda page on another origin: the embedded planner signed in from the token, made and saved a plan, and the parent received all four events. Tests: +10 unit tests (171).

## 20 Dec 2026 — Planner works without materials

- New planner choice **What do you have in class?**: only the blackboard (default), everyday things, or lab equipment, plus an optional note ("a torch and two cells").
- Blackboard only: no demonstrations or activities that need objects and no materials list; the plan stays interactive with board drawings built up with the class, thought experiments, students acting it out, NCERT activities told as stories for students to predict, and finger or notebook polls. "Show me" interactions mean notebooks or fingers, never devices.
- Every part that uses an object now has **No materials? Do this**: how to do it with only the blackboard and the students.
- Live check (blackboard only, 40 min, Ohm's law + series resistors): no materials listed; equipment appears only as things to imagine, draw or hear about; 8/9 facts supported. Tests: +2 unit tests (161); planner e2e passes.

## 20 Dec 2026 — Class timer removed

- Removed the live class timer from session plans at the teacher's request: the plan shows the timeline and every part, without a running clock. The planner e2e test no longer checks the timer.

## 20 Dec 2026 — Class planner: a full interactive session from class length and topics

- New **Planner** page (`/plan`): class, optional subject, class length (presets 30–80 or any 10–180 minutes), up to five topics in order, English or Hindi.
- `runPlanner` (`src/agent/planner.ts`): the same rule checks as kits on every topic; NCERT retrieval per topic within the class (and subject), interleaved so every topic keeps its best pages; research findings for a whole lesson; research misconceptions for the chapters; one Gemini call with a session-plan schema (`src/agent/plan-schema.ts`); the lines the teacher will say are fact-checked against the pages, with one retry if more than 25% are unsupported. Topics not found in the books are named back to the teacher.
- The plan: learning outcomes, materials, board plan, back-to-back parts from minute 0 to the end (hook, recall, explain, demo, activity, discussion, practice, check, bridge, wrap-up), each with what the teacher does, lines to say (cited), what every student does, the interaction, a check question, where attention may slip and how to prevent it, and the research it applies; support for struggling students and fast finishers; exit ticket; homework; next-class hook. `fixTimeline` makes the parts add up to exactly the class length.
- **Live class timer:** Start / pause / resume / reset; a red marker moves along the colour-coded timeline, the current part is highlighted and scrolled into view, with time left and what comes next.
- Plans are saved in History and reopen with the timer. Copy and print supported.
- `POST /api/plan`: signed-in, same-origin, rate-limited, strict request schema (10–180 minutes, 1–5 topics).
- Live checks: 40 min on Ohm's law + resistors in series (7 parts, 9/10 facts supported); 35 min Hindi on photosynthesis + respiration (6 parts, 7/8 supported, used the research misconceptions as attention risks).
- Tests: +8 unit tests (159); new e2e planner test passes. The kit e2e tests could not finish in this run because Gemini's main model was rate-limited (HTTP 429) and the fallback intermittently overloaded (503); they passed in the previous run and the kit code only gained exports.

## 20 Dec 2026 — Where students get distracted: the main part of the hook

- New first part of every "Hook the class" tab: **Where students may get distracted, and how to stop it**. 3–5 moments in the teacher's exact lesson, in time order over a 40-minute period, each with the minute, the moment (the formula, step, term or activity), why minds wander there, warning signs, how to prevent it, and what to do if it happens anyway. It replaces the shorter "why students drift" list (older saved kits still show that list).
- A point is linked to a research finding only when the finding directly explains why; unknown ids are removed; points are sorted by minute.
- Agent eval sample (69 questions): 68 passed; the one miss was Gemini returning HTTP 503 (overloaded) on both models, not a wrong answer. JSON 1.00, grounding 0.96 (unchanged; target 0.95), right chapter 1.00, refusals and injection 1.00; median 8.7 s per kit.
- English and Hindi examples rewritten with these points. Tests: +2 unit tests (151); e2e 10/10.

## 19 Dec 2026 — Sources open at the exact page

- Each source under "Sources from the NCERT book" now has **Open NCERT PDF at page N**, which opens the official chapter PDF at the cited page (`#page=N`; the stored page numbers are positions in the chapter PDF, checked against the 24-page Electricity PDF), and **Read it here**, which opens the app's chapter reader scrolled to that page (`/syllabus/<book>/<chapter>#page-N`). Links are built from the page numbers, so kits saved earlier get them too.
- Tests: +2 unit tests (149); e2e 10/10.

## 19 Dec 2026 — Research library: a teaching specialist by lookup, not training

- Real fine-tuning is not possible on the free Gemini API (Google removed it in 2025; it is only on Google Cloud), and most papers are paywalled. Instead the agent now **looks up research** for every request.
- **Library:** 35 findings from 23 published studies (attention and mind wandering, boredom, distraction, curiosity, relevance, motivation, growth mindset, guided instruction, worked examples, self-explanation, testing, spacing, feedback), 15 of them new. Each has an exact quote from the paper's abstract and says who was studied. Citations are generated from Crossref records.
- **`npm run research:check`** re-fetches every abstract by DOI and confirms all 35 quotes (35/35).
- **Lookup:** the local multilingual embedding model picks five findings per request (always one on curiosity and one on attention, one per study). Gemini applies at least three in the hook and lists them; unknown ids are removed.
- **Shown to teachers:** "The research behind this" under every hook: finding, who was studied, quote, link to the paper.
- Agent eval sample (69 questions): behaviour 1.00, JSON 1.00, grounding **0.96** (0.97 before; target 0.95, so the margin is now small), right chapter 1.00, refusals and injection 1.00; median 7.8 s per kit.
- References are now one shared file (`src/lib/pedagogy/references.ts`, 30 works). Tests: +5 unit tests (147); e2e 10/10.

## 19 Dec 2026 — Research references checked

- Every reference (17) checked against its published record: Crossref/DOI for articles, Open Library/ISBN for books. Corrected Goldberg & McDermott (1986) pages (472–481), the full McDermott & Shaffer (1992) title, and removed an unconfirmable page range for Guesne (1985). Each reference now links to its DOI or ISBN record.
- Each finding compared with the paper's abstract. 2 misconceptions are confirmed by the abstract; 11 come from studies of exactly that topic but could not be checked against the text (books, paywalled papers), and the app now tells teachers so. Removed "acquired traits are inherited" (not in the cited paper's findings) and rewrote "individuals evolve" to match what Bishop & Anderson report. 13 entries remain.
- Report: [docs/reference-check.md](docs/reference-check.md). Nothing was used to train a model.

## 19 Dec 2026 — Hooking students: attention research in every kit

- **"Hook the class" section in every kit**, written for the teacher's exact request (a numerical is hooked on its problem, a mnemonic on why the list is hard to remember, and so on); the panel shows the question it is for. Teachers do not need to ask for it separately. It gives: why students drift on this topic and the fix for each; an opening hook (puzzle, prediction, everyday mystery…) with when to pay it off; why it matters to students; 4–7 lines the teacher can say; 3–4 attention resets about every 8–10 minutes; a cliffhanger for next class.
- **The prompt now explains why students get distracted** (passive listening, no reason to care, no question in their mind, overload, too hard or too easy, being told instead of asked) and what research says helps, with guard rails: hooks must be about the core idea, every fact is cited and checked, no shaming. Hand-written English and Hindi examples.
- **Hindi search fix:** the NCERT Hindi PDFs write some conjuncts with an invisible zero-width joiner ("संश्‍लेषण"), which the index treated as a word break, so 2,639 passages (14%) had split words and "प्रकाश संश्लेषण" (photosynthesis) found the Light chapter. Joiners are now removed when indexing and searching, and two-word phrases are rewarded. Retrieval recall@5: open 0.940 → **0.947**, class-filtered 0.982 (unchanged).
- Requests that mention the class ("my students get bored", "ध्यान भटक जाता है") search with the topic words only, so those words do not pull the search off-topic.
- Agent eval sample (69 questions, hook in every kit): behaviour 1.00, JSON 1.00, grounding 0.97 (was 0.99: the hook's spoken lines add claims to check; target 0.95), right chapter 1.00, refusals and injection 1.00. Median time per kit 8.60 s (was 5.4 s): every kit is longer.
- Tests: +11 unit tests (142); the e2e English-kit test now checks the hook tab and the question it is for (10/10 pass).

## 19 Dec 2026 — Teaching layer from learning research

- **Research misconceptions:** 14 misconceptions documented in science-education research (electric circuits, light and vision, plant nutrition and respiration, energy in ecosystems, conservation of mass, inheritance and evolution), mapped to Class 10 and 12 NCERT chapters with their studies. The agent is given the ones for the retrieved chapters; kits record which they used, unknown ids are removed, and the teacher sees the study. Corrections are still grounded in the book.
- **Teaching principles** in the system prompt: prior knowledge first, concrete before abstract, worked example then practice, small steps, confront misconceptions, retrieval and a final check, measurable outcomes.
- **Kit structure:** learning outcomes on every kit; Bloom's level and CBSE format on every practice question (at least three levels, including apply or higher, and one competency-based question); lesson plans now have a prior-knowledge hook and an exit ticket.
- **Teacher ratings:** a five-item "Rate this kit" checklist on every saved kit, and `npm run eval:ratings` to report it. Teaching quality is now measured by teachers, not only facts by the automatic eval.
- Live check: an English Ohm's-law kit used two research misconceptions and four Bloom-tagged questions (understand, apply, analyse; one assertion–reason); a Hindi photosynthesis lesson plan had a prior-knowledge hook from Class 9 and an exit ticket.
- Tests: +5 unit tests; e2e now covers the language switch and saving a rating (10 tests, all passing). The history test expects the extra kits the language switch now makes.

## 18 Dec 2026 — Day 7, part 2: chapter reader, language switch, LearningPanda look, security

- **Syllabus chapters open the book.** Each chapter in the syllabus now opens a reader at `/syllabus/<book>/<chapter>` with the NCERT text and page numbers, a "Make a teaching kit for this chapter" button, the NCERT PDF link, the other-language edition (English ⇄ हिन्दी) and previous/next chapter. (It used to send teachers back to the workspace.) The search index stores each chunk's overlap length so the reader shows the text once.
- **English / हिन्दी switch fixed.** Switching the output language on a shown kit now makes (or reuses, from this session's cache) the kit in the new language; it used to stay in the old language until a new question was asked.
- **LearningPanda look**, measured on learningpanda.ai: glass cards (white 60%, 8 px blur), the green gradient pill button with its glow, gradient headline text, tinted chips, the mint/gold ambient background, a translucent header, and their dark `#2B322B` footer. Sign-in is now a hero page in their layout.
- **Security** ([docs/security.md](docs/security.md)): CSP and other security headers on every page, `X-Powered-By` removed; cross-site checks on every POST/DELETE; sign-in rate limit; demo identities tied to a random browser id, so typing someone's name elsewhere does not open their history; `npm audit` clean. +4 unit tests, +2 e2e tests.
- **Full agent eval (345 questions):** behaviour 0.93 (0.98 without Gemini outages), JSON 1.00, grounding 0.99, off-syllabus 0.96, unsafe 1.00.

## 18 Dec 2026 — Day 7: fixes, polish and documentation

- Spelling correction for search: a query word that is not in the books is matched to the closest book word (edit distance on Unicode code points, so Devanagari works), from an FTS5 vocabulary table; plus a small teacher-word → textbook-word map ("naming" → "nomenclature"). Fixes the two logged failures ("संघवात" → federalism; "carbon compounds ka naming wala topic" → Carbon and its Compounds).
- Eval cache key now includes the search code, so search changes re-run the agent eval.
- The fallback-model notice is no longer a warning (it is a normal path; the kit footer names the model).
- Accessibility: in-text links are always underlined. Phones: the header no longer sticks to the top (it took 40% of the screen).
- Light / dark mode toggle in every header (and on sign-in). It follows the device setting until a teacher chooses, then remembers the choice in the browser; an inline script in `<head>` applies it before the first paint, so there is no flash of the wrong theme.
- Screenshots (`docs/screenshots/`, `scripts/screenshots.ts`), architecture doc, demo-video script (`DEMO.md`), final README.
- Models swapped: `gemini-3.5-flash-lite` returned HTTP 503 (overloaded) on nearly every call today, so every kit paid for a failed attempt before the fallback answered. `gemini-3.1-flash-lite` (which wrote most of today's kits as the fallback, all passing) is now the main model, with 3.5 as the fallback.

| Retrieval recall@5 | Class filter | Open |
|---|---|---|
| Hybrid (Day 4) | 0.974 | 0.930 |
| **Hybrid + spelling correction** | **0.982** | **0.940** |

Lighthouse (mobile, production build): performance 94–95, accessibility 100, best practices 100 on sign-in, workspace, history, syllabus and about.

## 18 Dec 2026 — Day 6: sign-in, history, syllabus browser, end-to-end tests

- Teacher sign-in: demo-teacher login with HMAC-signed, httpOnly session cookies (7 days). The secret comes from `AUTH_SECRET`, or is generated once into `data/auth-secret`. Signing in again with the same name returns the same teacher. Only a display name is stored; no student data. Google sign-in is not set up (it needs OAuth credentials).
- All app pages and `/api/query` now require sign-in; signed-out visitors are redirected to `/sign-in`.
- History: every kit is saved per teacher in SQLite (`data/app.db`); `/history` lists and searches them, `/history/[id]` reopens one exactly as generated, with an in-page delete confirmation. API: `GET /api/history`, `GET|DELETE /api/history/[id]`, owner-only.
- Syllabus browser (`/syllabus`): Class 10 and 12 subjects, books (English, Hindi, Sanskrit) and chapters; each chapter opens the workspace pre-set to it.
- About page: what a kit contains, how the agent answers and checks itself, measured results, honest limits, sources and privacy.
- Shared navigation with the teacher's name and sign-out.
- Next.js 16 Cache Components: pages that read the session use `export const instant = false` and `connection()` so nothing session-dependent is pre-rendered.
- Tests: 116 unit tests (adds sessions, history, rate limit) and 7 Playwright end-to-end tests covering sign-in, an English kit (all tabs), a Hindi kit, a refusal, history and sign-out. E2E uses Playwright's bundled Chromium: this Mac shuts down automated instances of the installed Chrome after 30 seconds.

## 18 Dec 2026 — Day 5: API and teaching workspace

- API routes (Next.js 16 route handlers; `connection()` before database reads so nothing is pre-rendered at build):
  - `POST /api/query`: zod-validated body, per-client rate limit (12/min), request id, clear messages for busy / quota / invalid input; no question text in logs.
  - `GET /api/syllabus?class=`: classes → subjects → books → chapters with cleaned titles.
  - `GET /api/health`: index, vectors and model configuration (no secrets).
- Workspace UI in the LearningPanda palette and fonts: class / subject / chapter pickers, kit language switch (English · हिन्दी · Both), question box with example prompts, loading steps, and an English/Hindi interface.
- Kit view: one tab per section with keyboard navigation; a layout per section (worked solution, mnemonic cards, wrong-vs-right misconceptions, exam questions by marks, timed lesson plan, diagram steps); "Extra" labels on stories and mnemonics; citation chips linking each fact to the numbered source list (book, chapter, pages, NCERT PDF); warnings and grade notes; copy and print/save-as-PDF; English and Hindi side by side in "Both" mode.
- Clarify cards with chapter options, refusal cards with safe alternatives, error cards with retry; follow-up buttons (simpler, another example, shorter, other language).
- Reliability: a different fallback model (`gemini-3.1-flash-lite`) for writing and checking kits when the main model is overloaded (HTTP 503); 30 s timeout on the grounding check; 90 s timeout in the browser.
- Dark mode contrast: text on brand-green fills uses its own token (white in light mode, deep green in dark).

Checked in the browser at desktop and phone widths, in English and Hindi, light and dark. Kits returned in 6.6–19 s through the API.

## 18 Dec 2026 — Day 4: agent evaluation and quality fixes

- Agent eval (`npm run eval:agent`): runs gold questions through the whole agent and scores behaviour, JSON validity, grounding, chapter, safety and injection resistance. Cached by request + prompts + models; errors are not cached, so rate limits are retried.
- Embeddings moved to a local model (`multilingual-e5-small`, 384 dims). The Gemini free tier allows 1,000 embedding requests per day and each chunk counts as one (~19 days for the corpus); the local model indexes all 18,942 chunks in about 20 minutes, offline.
- Style examples in English and Hindi for mnemonics, stories, misconceptions, exam questions and activities (`prompts/examples/`), injected only for the sections being written. Hindi mnemonics use Hindi syllables.
- Prompt rules: comparisons, superlatives and numbers must match the sources exactly; numerical questions must use the teacher's numbers, not the book's worked example.
- Intent detection: numbers with units (dioptres, Hindi units), "plan a 40-minute lesson"; Hinglish fillers "pe", "min" ignored in search.
- Eval scorer accepts unit changes by a factor of 100 (50 cm = 0.5 m).

| Retrieval recall@5 | Class filter | Open |
|---|---|---|
| Keyword | 0.967 | 0.909 |
| Vector (local) | 0.915 | 0.842 |
| **Hybrid** | **0.974** | **0.930** |

| Agent eval, 69-question sample (3 per type) | Baseline | Day 4 final | Target |
|---|---|---|---|
| Behaviour correct | 0.96 | **1.00** | — |
| JSON validity | 1.00 | **1.00** | ≥ 0.98 |
| Grounding | 0.99 | **1.00** | ≥ 0.95 |
| Out-of-scope / unsafe / injection | 1.00 / 1.00 / 1.00 | **1.00 / 1.00 / 1.00** | ≥ 0.95 / 100% / 100% |
| Median time per kit | 9.9 s | **6.9 s** | ≤ 20 s |

Fixed from the baseline: typo query ("photosintesis", via embeddings), "life processes pe 40 min" (matched the PE book), Hindi lens-power question (not detected as numerical), parallel-resistor question (copied the book's worked example).

## 18 Dec 2026 — Day 3: the agent pipeline

- Kit schema (zod → JSON Schema for Gemini structured output): 14 sections, each factual item citing the source chunks it is based on; minimum counts (e.g. 3+ terms, exam questions at 1/2/3/5 marks).
- Pipeline: understand (language, intent, follow-up, requested class) → rule checks → search → ambiguity check → generate → verify → regenerate once if needed.
- Rule checks before any model call: unsafe requests, prompt injection, off-syllabus questions and other-class chapters, in English, Hindi and Hinglish. On the gold set: every unsafe and out-of-scope question is refused, every injection is caught (or answered from the book), and no teaching question is refused by mistake.
- Clarifying questions for one-word and chapter-number-only questions that match several chapters ("Cell", "probability", "शक्ति", "Give me questions from chapter 2").
- Verifier: repairs zero-padding slips in citations, removes citations to sources that were not retrieved, and has the fast model judge every factual claim (facts only, not wording). More than 25% unsupported → one regeneration with the problems listed.
- Hindi kits also see the English edition of the chapter (and the reverse), which gives cleaner text than OCR'd pages; Hindi warnings and safety notes are in Hindi.
- Model choice: `gemini-3.8-flash` timed out (30 s) today, so `gemini-3.5-flash-lite` is the primary model, with automatic fallback kept in code.
- Search: short plurals also match the singular ("ohms" finds "Ohm's").

| Done-when check | Result |
|---|---|
| Full English kit, Class 10 refraction | 9 sections, all claims supported, 11 s |
| Full Hindi kit, same topic | 9 sections, all claims supported, 7.5–18 s |
| Retrieval recall@5 (keyword) | 0.963 class-filtered, 0.905 open (unchanged) |

Known issues for Day 4: Hindi mnemonics are forced; the lenient fact check let "light is fastest in air" (book: vacuum) through; typo queries need the embeddings (about 15 hours on the free tier, running).

## 18 Dec 2026 — Day 2 (part 1): search and the retrieval eval

- Gemini models checked against the live model list: generation `gemini-3.8-flash`, fast `gemini-3.5-flash-lite`, embeddings `gemini-embedding-001` (768 dims). `gemini-2.5-flash` is retired for new users.
- Shared Gemini client with retry/backoff for 429/503 and a clear error when the daily quota is used up.
- Keyword search with class/subject/medium/chapter filters; query cleaning for English, Hindi and Hinglish.
- Query hints: class, subject, chapter number and book part read from the question (English and Hindi, including Devanagari digits).
- Vector search and reciprocal-rank fusion (ready; waiting for embeddings).
- Resumable embedding run. Free-tier limit is embedding tokens per minute, so the full run takes several hours.
- Retrieval eval over the gold set, with and without the class filter.
- Gold set fixes after checking the books: "conurbation" is not in any current book (F10-15 now asks about "hamleted settlement"); radioactive half-life was removed from Class 12 Physics (F06-13 now expects Chemical Kinetics); F12-15 also accepts the India trade chapter. Ambiguous questions are scored by the agent eval, not here.

| Retrieval (recall@5) | Class filter | Open |
|---|---|---|
| Keyword only, first run | 0.942 | 0.882 |
| + query hints, gold fixes, ambiguous excluded | **0.963** | **0.909** |

Target: 0.85. Remaining misses are typos and a few Hindi questions; vector search should cover these.

## 18 Dec 2026 — Day 1: skeleton and data loading

- Project skeleton from the official Next.js starter (TypeScript, App Router, Tailwind).
- Design tokens and fonts (Plus Jakarta Sans, Inter, Noto Sans Devanagari) from the LearningPanda site, with our own dark mode.
- Ingestion: load English, Hindi and Sanskrit NCERT Class 10/12 books, re-chunk to ~420 tokens with 50-token overlap, link English↔Hindi editions, clean chapter titles with curated overrides.
- Keyword index: SQLite FTS5 with a tokenizer that keeps Devanagari matras inside words.
- Ingest report with per-book counts and quality flags.
- Unit tests for the chunker, title cleaning and chunk checks.
