# Demo video script (2 minutes)

Record the real app at 1920×1080 with `GEMINI_API_KEY` set. A check takes 10–30 s on the free tier: keep the wait in the video with the progress line visible, or cut it and say so in a caption. Do not fake output.

| Time | On screen | Say (example) |
|---|---|---|
| 0:00–0:10 | Title card: Panda Fact Checker · PS01 · Team Render Nest | "AI answers sound right and are often wrong. We built an agent that checks them against the NCERT textbooks, claim by claim." |
| 0:10–0:25 | Sign in as demo teacher → pick class and subject → Fact check → *Try a sample with mistakes* | "This answer about electricity has four planted mistakes: a wrong unit, a wrong rule, a wrong sum and a made-up chapter." |
| 0:25–1:00 | **Check facts** → summary tiles → claim cards: Supported / Contradicted / Can't verify chips, confidence bars, evidence links (open one: the NCERT PDF at that page), the correct version | "Each claim gets a verdict, how sure the checker is, and the textbook page that decides it. The judge is told not to use its own knowledge." |
| 1:00–1:15 | Textbook references (Fabricated: "Electricity" is chapter 11 of Science (Class 10), not chapter 15) and Calculations (3 + 6 = 8 ✗) | "References and sums are checked without any AI: the chapter list and the arithmetic." |
| 1:15–1:30 | Corrected answer with [S1] citations → What changed | "It writes a corrected answer that cites its sources." |
| 1:30–1:45 | Review page → an uncertain claim → choose a verdict | "Claims it can't settle go to a person. The page tracks how often the teacher agrees with the checker." |
| 1:45–2:00 | `eval/results/hallucination.md` (precision, recall, F1, false-positive rate) and the GitHub link | "We measure it on a 119-answer benchmark with planted errors. Everything is in the repository." |
