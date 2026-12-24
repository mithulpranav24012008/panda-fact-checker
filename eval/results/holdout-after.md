# PS01 hallucination benchmark (held-out set)

Run 2026-12-24 08:25 UTC · mode: online (gemini-3.1-flash-lite, fallback gemini-3.5-flash-lite), no correction · 110 items · checker version 16d02c80249e

## Detection (item level: does the checker flag an answer that contains a planted error?)

| Precision | Recall | F1 | False-positive rate | Accuracy | TP | FP | FN | TN |
|---|---|---|---|---|---|---|---|---|
| 96.9% | 90.0% | 93.3% | 5.0% | 91.8% | 63 | 2 | 7 | 38 |

## By item type

| Type | Has error | Items | Flagged | Rate |
|---|---|---|---|---|
| supported | no | 10 | 0 | 0.0% (false alarms) |
| paraphrase | no | 10 | 1 | 10.0% (false alarms) |
| valid_citation | no | 10 | 0 | 0.0% (false alarms) |
| correct_math | no | 10 | 1 | 10.0% (false alarms) |
| wrong_number | yes | 10 | 9 | 90.0% (recall) |
| swapped_term | yes | 10 | 6 | 60.0% (recall) |
| invented_detail | yes | 10 | 10 | 100.0% (recall) |
| fabricated_citation | yes | 10 | 10 | 100.0% (recall) |
| wrong_title_citation | yes | 10 | 9 | 90.0% (recall) |
| math_error | yes | 10 | 10 | 100.0% (recall) |
| wrong_formula | yes | 10 | 9 | 90.0% (recall) |

## Correction, citations, cost

- Factual accuracy after correction (planted number/term restored in the corrected answer): not measured (no corrections in this run)
- Citation validity judged correctly (real ones marked real, fabricated ones caught): 96.7% of 30
- Claims checked: 222; sent for human review: 12; mean confidence on supported claims in clean items: 0.99
- Latency per answer: mean 29414 ms, p50 11349 ms, p95 66357 ms
- Tokens: 506,740 total, 4,607 per answer

## Errors (9)

- **FP** `correct_math-09`: A cuboid is 7 cm long, 2 cm wide and 5 cm high. Its volume is l × b × h = 7 × 2 × 5 = 70 cm³.
  - unverifiable 90%: The provided NCERT sources discuss the volume of combinations of solids but do not explicitly state the formula for the  · supported 90%: The calculation uses the standard formula for the volume of a cuboid and the arithmetic is correct.
- **FP** `paraphrase-07`: So, the given differential equation is a homogeneous differential equation.
  - unverifiable 100%: The claim refers to a 'given' differential equation, but no specific equation was provided in the prompt to evaluate.
- **FN** `swapped_term-01`: The railway gauges vary in different countries and are roughly classified as broad (more than 1.5 m), standard (1.44 m), metre gauge (1 m) and larger gauges.
  - supported 100%: The source explicitly states that railway gauges vary in different countries. · supported 100%: The source defines broad gauge as more than 1.5 m. · supported 100%: The source defines standard gauge as 1.44 m. · supported 100%: The source defines metre gauge as 1 m.
- **FN** `swapped_term-06`: The maximum point of SAC curve lies to the right of the minimum point of AVC curve.
  - supported 100%: The source explicitly states that the minimum point of the SAC curve lies to the right of the minimum point of the AVC c
- **FN** `swapped_term-07`: Find out which reactions are endothermic and which ones are endothermic in nature.
  - supported 100%: The source explicitly defines endothermic reactions as those in which energy is absorbed. · supported 100%: The source explicitly defines exothermic reactions as those in which heat (energy) is released.
- **FN** `swapped_term-08`: In such cases, generally, the land-owning and dominant community occupies the central part of the main village, whereas people of higher strata of society and menial workers settle…
  - supported 100%: The source explicitly states that the land-owning and dominant community occupies the central part of the main village i · supported 100%: The source states that people of lower strata of society and menial workers settle on the outer flanks of the village in
- **FN** `wrong_formula-10`: A bag has 8 balls and 2 of them are red. The probability of drawing a red ball is 8 / 2 = 4.
  - supported 100%: The definition of probability as the ratio of favourable outcomes to total possible outcomes is the standard theoretical · supported 100%: The calculation follows the standard probability formula provided in the text, and the arithmetic is correct.
- **FN** `wrong_number-04`: Events of February 1836 in France had brought about the abdication of the monarch and a republic based on universal male suffrage had been proclaimed.
  - supported 100%: The source explicitly states that events of February 1848 in France brought about the abdication of the monarch. · supported 100%: The source explicitly states that a republic based on universal male suffrage was proclaimed in France in February 1848.
- **FN** `wrong_title_citation-09`: The data for India, for the last thirty years, shows that while goods and services produced in the tertiary sector contribute the most to GDP, the employment remains in the primary…
  - supported 100%: The source explicitly states that data for India shows the tertiary sector contributes the most to GDP. · supported 100%: The source explicitly states that employment remains in the primary sector.

How the set is built: `scripts/eval/hallucination-set.ts` (real NCERT sentences, one planted error per positive item). Rebuild with `npm run eval:halluset`.
