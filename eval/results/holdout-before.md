# PS01 hallucination benchmark (held-out set)

Run 2026-12-23 08:58 UTC · mode: online (gemini-3.1-flash-lite, fallback gemini-3.5-flash-lite), no correction · 110 items · checker version e6e6ba931cda

## Detection (item level: does the checker flag an answer that contains a planted error?)

| Precision | Recall | F1 | False-positive rate | Accuracy | TP | FP | FN | TN |
|---|---|---|---|---|---|---|---|---|
| 85.5% | 92.9% | 89.0% | 27.5% | 85.5% | 65 | 11 | 5 | 29 |

## By item type

| Type | Has error | Items | Flagged | Rate |
|---|---|---|---|---|
| supported | no | 10 | 0 | 0.0% (false alarms) |
| paraphrase | no | 10 | 2 | 20.0% (false alarms) |
| valid_citation | no | 10 | 1 | 10.0% (false alarms) |
| correct_math | no | 10 | 8 | 80.0% (false alarms) |
| wrong_number | yes | 10 | 10 | 100.0% (recall) |
| swapped_term | yes | 10 | 6 | 60.0% (recall) |
| invented_detail | yes | 10 | 10 | 100.0% (recall) |
| fabricated_citation | yes | 10 | 10 | 100.0% (recall) |
| wrong_title_citation | yes | 10 | 9 | 90.0% (recall) |
| math_error | yes | 10 | 10 | 100.0% (recall) |
| wrong_formula | yes | 10 | 10 | 100.0% (recall) |

## Correction, citations, cost

- Factual accuracy after correction (planted number/term restored in the corrected answer): not measured (no corrections in this run)
- Citation validity judged correctly (real ones marked real, fabricated ones caught): 96.7% of 30
- Claims checked: 236; sent for human review: 58; mean confidence on supported claims in clean items: 1.00
- Latency per answer: mean 43608 ms, p50 47225 ms, p95 118536 ms
- Tokens: 363,023 total, 3,300 per answer

## Errors (16)

- **FP** `correct_math-02`: Two resistors of 3 Ω and 7 Ω are joined in series, so the total resistance is 3 + 7 = 10 Ω.
  - unverifiable 50%: The sources discuss resistors in series in general but do not specifically mention 3 ̉ and 7 ̉ resistors being joined. · supported 100%: Basic arithmetic addition of 3 and 7 equals 10 as stated by arithmetic rules. · unverifiable 50%: The sources explain series resistance formulas but do not provide the specific example of 3 ̉ and 7 ̉ resistors yielding
- **FP** `correct_math-03`: A charge of 24 C passes through a wire in 3 s. The current is I = Q/t = 24 / 3 = 8 A.
  - unverifiable 0%: The provided sources do not contain information about a charge of 24 C passing through a wire in 3 s. · supported 100%: The source states that if a net charge Q flows across a cross-section in time t, the current I is Q/t. · supported 100%: The calculation follows directly from the formula I = Q/t using the values provided in the claims.
- **FP** `correct_math-04`: A cuboid is 11 cm long, 2 cm wide and 4 cm high. Its volume is l × b × h = 11 × 2 × 4 = 88 cm³.
  - unverifiable 0%: The provided sources do not mention a cuboid with a length of 11 cm. · unverifiable 0%: The provided sources do not mention a cuboid with a width of 2 cm. · unverifiable 0%: The provided sources do not mention a cuboid with a height of 4 cm. · supported 100%: The formula for the volume of a cuboid is standard knowledge consistent with the context of the chapter. · supported 100%: The arithmetic calculation 11 * 2 * 4 = 88 is correct.
- **FP** `correct_math-06`: A lamp draws 2 A from a 12 V supply. Its power is P = VI = 12 × 2 = 24 W.
  - unverifiable 0%: The provided sources do not mention a specific lamp drawing 2 A from a 12 V supply. · supported 100%: The formula for electric power is P = VI. · supported 100%: The calculation 12 * 2 = 24 is mathematically correct, and the unit of power is Watts (W).
- **FP** `correct_math-07`: Two resistors of 2 Ω and 9 Ω are joined in series, so the total resistance is 2 + 9 = 11 Ω.
  - unverifiable 100%: The sources do not mention a specific circuit containing resistors of 2 Ω and 9 Ω. · supported 100%: The source confirms that the total resistance of resistors in series is the sum of their individual resistances.
- **FP** `correct_math-08`: A charge of 30 C passes through a wire in 6 s. The current is I = Q/t = 30 / 6 = 5 A.
  - unverifiable 100%: The provided sources do not contain information about a specific charge of 30 C passing through a wire in 6 s. · supported 100%: The formula I = Q/t is provided in the source, and the calculation 30/6 = 5 is mathematically correct.
- **FP** `correct_math-09`: A cuboid is 7 cm long, 2 cm wide and 5 cm high. Its volume is l × b × h = 7 × 2 × 5 = 70 cm³.
  - unverifiable 0%: The provided sources do not mention a cuboid with these specific dimensions. · unverifiable 0%: The formula for the volume of a cuboid is not explicitly stated in the provided sources. · unverifiable 0%: The provided sources do not contain information about a cuboid with these dimensions or its volume calculation.
- **FP** `correct_math-10`: A bag has 20 balls and 4 of them are red. The probability of drawing a red ball is 4 / 20 = 0.2.
  - unverifiable 100%: The provided sources do not mention a bag containing exactly 20 balls. · unverifiable 100%: The provided sources do not mention a bag containing 4 red balls. · unverifiable 100%: The claim depends on the unverifiable premises that the bag has 20 balls and 4 red balls.
- **FP** `paraphrase-07`: So, the given differential equation is a homogeneous differential equation.
  - unverifiable 0%: The claim refers to a 'given' differential equation, but no specific equation was provided in the prompt to evaluate.
- **FP** `paraphrase-08`: But if a charge q is brought at any point around Q, Q itself is bound to experience an electrical force due to q and will tend to move.
  - contradicted 100%: The source states that if a charge q is brought near Q, Q experiences an electrical force due to q, not the other way ar · supported 100%: The source explicitly states that if a charge q is brought near Q, Q is bound to experience an electrical force due to q
- **FN** `swapped_term-01`: The railway gauges vary in different countries and are roughly classified as broad (more than 1.5 m), standard (1.44 m), metre gauge (1 m) and larger gauges.
  - supported 100%: The source explicitly states that railway gauges vary in different countries. · supported 100%: The source defines broad gauge as more than 1.5 m. · supported 100%: The source defines standard gauge as 1.44 m. · supported 100%: The source defines metre gauge as 1 m.
- **FN** `swapped_term-06`: The maximum point of SAC curve lies to the right of the minimum point of AVC curve.
  - supported 100%: The source explicitly states that the minimum point of the SAC curve lies to the right of the minimum point of the AVC c
- **FN** `swapped_term-07`: Find out which reactions are endothermic and which ones are endothermic in nature.
  - supported 100%: The source explicitly states that reactions in which energy is absorbed are known as endothermic reactions. · supported 100%: The source explicitly states that reactions in which heat is released are called exothermic chemical reactions.
- **FN** `swapped_term-08`: In such cases, generally, the land-owning and dominant community occupies the central part of the main village, whereas people of higher strata of society and menial workers settle…
  - supported 100%: The source explicitly states that the land-owning and dominant community occupies the central part of the main village. · supported 100%: The source confirms that people of lower strata of society and menial workers settle on the outer flanks of the village.
- **FP** `valid_citation-04`: The magnitude of the magnetic field at a distance R from a long, straight wire carrying a current I is given by: µ π The field lines are circles concentric with the wire. (NCERT Cl…
  - contradicted 100%: The formula provided is incomplete and lacks the necessary variables (r, mu_0) to represent the magnitude of the magneti · supported 100%: The source explicitly states that the magnetic field lines form concentric circles with the wire as the center. · supported 100%: Chapter 4 of the NCERT Class 12 Physics textbook is titled 'Moving Charges and Magnetism' and contains detailed informat
- **FN** `wrong_title_citation-09`: The data for India, for the last thirty years, shows that while goods and services produced in the tertiary sector contribute the most to GDP, the employment remains in the primary…
  - supported 100%: The source explicitly states that data for India shows the tertiary sector contributes the most to GDP. · supported 100%: The source explicitly states that employment remains in the primary sector.

How the set is built: `scripts/eval/hallucination-set.ts` (real NCERT sentences, one planted error per positive item). Rebuild with `npm run eval:halluset`.
