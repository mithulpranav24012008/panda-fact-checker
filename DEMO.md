# Demo video

<p align="center"><a href="https://panda-fact-checker.vercel.app/demo.mp4"><img src="docs/demo/thumbnail.jpg" alt="Can you trust this AI answer? Panda Fact Checker checks it against the NCERT textbooks. PS01 demo, 2 minutes." width="100%" /></a></p>

**[Watch the demo](https://panda-fact-checker.vercel.app/demo.mp4)** · 2 minutes · 1080p · English narration with subtitles

The file is [`public/demo.mp4`](public/demo.mp4), so the live site serves it. The subtitles are part of the picture and are also in [`docs/demo/subtitles.srt`](docs/demo/subtitles.srt).

## What it shows

| Time | On screen |
|---|---|
| 0:00 | An AI answer about electricity with four mistakes |
| 0:09 | **The problem (PS01):** wrong facts, invented references and faulty sums that sound right |
| 0:16 | **The task:** an agent that finds the errors, shows the evidence and corrects the answer |
| 0:22 | Checking every line by hand, or switching on the Panda Fact Checker |
| 0:33 | Pasting an answer and pressing **Check facts** |
| 0:37 | How it works: split, search, judge, correct |
| 0:54 | The result: seven claims, with three supported, three wrong and one that can't be confirmed |
| 1:01 | A supported claim, with the page it came from |
| 1:05 | The four mistakes: wrong unit, wrong rule, wrong sum, made-up reference |
| 1:25 | The corrected answer, with its sources |
| 1:29 | A claim that isn't in the textbook goes to a teacher |
| 1:34 | Benchmark: 63 of 70 planted errors caught, 2 of 40 correct answers wrongly flagged |
| 1:45 | The weakest spot: swapped opposites, 6 of 10 caught |
| 1:51 | Where to try it |

## How it was made

- The result cards are captures of a real check on the live site. It took 19.3 seconds, and the video says that the wait is cut.
- The numbers come from the [held-out benchmark](eval/results/holdout-after.md).
- The narration is a computer voice (macOS text to speech). See [docs/ai-tools.md](docs/ai-tools.md).

## Show it live

1. Open [panda-fact-checker.vercel.app](https://panda-fact-checker.vercel.app) and choose **Continue as demo teacher**.
2. Pick **Class 10** and **Science**.
3. Press **Try a sample with mistakes**, then **Check facts**. It usually takes 10 to 30 seconds.
4. Open an evidence link, then the **Review** page.
