# AI tools used (declaration)

The hackathon rules allow AI coding tools if they are declared. We used:

| Tool | Used for |
|---|---|
| Claude Code (Anthropic) | Planning, writing and reviewing code, tests and documentation in this repository; reading design tokens from the LearningPanda site; drafting the evaluation question set; cleaning up the extracted question bank (`data/answers/`) |
| Google Gemini API | Runtime only: the fact checker uses Gemini (`gemini-3.1-flash-lite`, with `gemini-3.5-flash-lite` as fallback) to split answers into claims, judge each claim against the retrieved NCERT passages, and write the corrected answer. |
| multilingual-e5-small (open-source, via Hugging Face transformers.js) | Runtime only: local search embeddings for English and Hindi, run on the machine without an API |
| macOS text to speech (voice "Aman") | Narration in the demo video. Its script, animation, music and subtitles were made in code with Claude Code |

Pre-window preparation (3 Dec 2026, no code): a project plan, a 345-question evaluation set, a design-token reference and a demo-video guide were drafted with Claude Code. They are planning documents; all code was written from 18 Dec 2026.

This file will be updated if we use any other AI tool.
