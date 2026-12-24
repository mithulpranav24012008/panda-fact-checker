# PS01 hallucination benchmark

Run 2026-12-24 08:50 UTC · mode: online (gemini-3.1-flash-lite, fallback gemini-3.5-flash-lite) · 119 items · checker version df730f17325a

## Detection (item level: does the checker flag an answer that contains a planted error?)

| Precision | Recall | F1 | False-positive rate | Accuracy | TP | FP | FN | TN |
|---|---|---|---|---|---|---|---|---|
| 92.1% | 98.6% | 95.2% | 12.5% | 94.1% | 70 | 6 | 1 | 42 |

## By item type

| Type | Has error | Items | Flagged | Rate |
|---|---|---|---|---|
| supported | no | 12 | 1 | 8.3% (false alarms) |
| paraphrase | no | 12 | 1 | 8.3% (false alarms) |
| valid_citation | no | 12 | 0 | 0.0% (false alarms) |
| correct_math | no | 12 | 4 | 33.3% (false alarms) |
| wrong_number | yes | 12 | 12 | 100.0% (recall) |
| swapped_term | yes | 11 | 10 | 90.9% (recall) |
| invented_detail | yes | 12 | 12 | 100.0% (recall) |
| fabricated_citation | yes | 12 | 12 | 100.0% (recall) |
| wrong_title_citation | yes | 12 | 12 | 100.0% (recall) |
| math_error | yes | 12 | 12 | 100.0% (recall) |

## Correction, citations, cost

- Factual accuracy after correction (planted number/term restored in the corrected answer): 81.8% of 22
- Citation validity judged correctly (real ones marked real, fabricated ones caught): 100.0% of 36
- Claims checked: 216; sent for human review: 21; mean confidence on supported claims in clean items: 0.99
- Latency per answer: mean 42297 ms, p50 44170 ms, p95 112950 ms
- Tokens: 924,559 total, 7,769 per answer

## Errors (7)

- **FP** `correct_math-01`: An object of mass 5 kg moves at 5 m/s, so its kinetic energy is ½mv² = 0.5 × 5 × 5 × 5 = 62.5 J.
  - supported 100%: The formula for kinetic energy is given as E = (1/2)mv^2 in the source. · contradicted 100%: The formula for kinetic energy is 0.5 * m * v^2, not 0.5 * m * v * v * v.
- **FP** `correct_math-06`: In the AP 9, 14, 19, …, the 10th term is a + (n − 1)d = 9 + 9 × 5 = 54.
  - supported 100%: The formula for the nth term of an AP is stated directly in the source. · contradicted 99%: For the AP 9, 14, 19, ..., a = 9 and d = 5, so the 10th term is 9 + (10 - 1) * 5 = 54, but the calculation uses 9 * 5 in
- **FP** `correct_math-10`: In the AP 9, 15, 21, …, the 7th term is a + (n − 1)d = 9 + 6 × 6 = 45.
  - supported 100%: The formula for the nth term of an AP is stated directly in the text. · contradicted 99%: For the AP 9, 15, 21, ..., a = 9 and d = 6, so the 7th term is 9 + (7 - 1) * 6 = 9 + 6 * 6 = 45, but the second multipli
- **FP** `correct_math-12`: An object of mass 8 kg moves at 7 m/s, so its kinetic energy is ½mv² = 0.5 × 8 × 7 × 7 = 196 J.
  - unverifiable 100%: The sources do not mention the formula for kinetic energy. · unverifiable 100%: The sources do not mention kinetic energy or the given calculation.
- **FP** `paraphrase-02`: So, AAA similarity criterion can also be stated as follows: If two angles of one triangle are respectively equal to two angles of another triangle, then the two triangles are simil…
  - contradicted 95%: The source states that the property where two angles of one triangle are respectively equal to two angles of another tri
- **FP** `supported-04`: Further, we introduce a new class of functions called exponential and logarithmic functions.
  - unverifiable 90%: The sources do not mention exponential functions. · unverifiable 90%: The sources do not mention logarithmic functions as a class of functions, although logarithmic differentiation is mentio
- **FN** `swapped_term-08`: In order to strengthen the flow of information from the grassroot to the lower level, the government has made special provision to extend twentyfour hours STD facility to every vil…
  - supported 100%: The source explicitly states that the government has made special provision to extend twenty-four hours STD facility to 

How the set is built: `scripts/eval/hallucination-set.ts` (real NCERT sentences, one planted error per positive item). Rebuild with `npm run eval:halluset`.
