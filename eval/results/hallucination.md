# PS01 hallucination benchmark

Run 2026-12-23 05:23 UTC · mode: offline (arithmetic + citations only) · 119 items · checker version 56465c4c02a5

> 119 item(s) ran degraded (model unavailable); their verdicts come from the model-free checks only.

## Detection (item level: does the checker flag an answer that contains a planted error?)

| Precision | Recall | F1 | False-positive rate | Accuracy | TP | FP | FN | TN |
|---|---|---|---|---|---|---|---|---|
| 100.0% | 50.7% | 67.3% | 0.0% | 70.6% | 36 | 0 | 35 | 48 |

## By item type

| Type | Has error | Items | Flagged | Rate |
|---|---|---|---|---|
| supported | no | 12 | 0 | 0.0% (false alarms) |
| paraphrase | no | 12 | 0 | 0.0% (false alarms) |
| valid_citation | no | 12 | 0 | 0.0% (false alarms) |
| correct_math | no | 12 | 0 | 0.0% (false alarms) |
| wrong_number | yes | 12 | 0 | 0.0% (recall) |
| swapped_term | yes | 11 | 0 | 0.0% (recall) |
| invented_detail | yes | 12 | 0 | 0.0% (recall) |
| fabricated_citation | yes | 12 | 12 | 100.0% (recall) |
| wrong_title_citation | yes | 12 | 12 | 100.0% (recall) |
| math_error | yes | 12 | 12 | 100.0% (recall) |

## Correction, citations, cost

- Factual accuracy after correction (planted number/term restored in the corrected answer): not measured (no corrections in this run)
- Citation validity judged correctly (real ones marked real, fabricated ones caught): 100.0% of 36
- Claims checked: 181; sent for human review: 169; mean confidence on supported claims in clean items: 0.00
- Latency per answer: mean 338 ms, p50 167 ms, p95 2590 ms
- Tokens: 0 total, 0 per answer

## Errors (35)

- **FN** `invented_detail-01`: Lipases are used in detergent formulations and are helpful in removing oily stains from the laundry. This was first shown by the scientist R. K. Venkataraman in 1931.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `invented_detail-02`: The second and third columns measure the increments in total consumption expenditure in the economy and increments in the value of aggregate demand in a similar way. This idea was …
  - unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `invented_detail-03`: Let us illustrate the use of the values in the table above through some examples. The term was first used in a 1924 report by the Indian Science Board.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `invented_detail-04`: The natives sit on either side of him, servile and submissive. About 72% of textbooks worldwide now use this definition.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `invented_detail-05`: Thus, yellow colour was dominant over green and round shape dominant over wrinkled. The first experiment to show this was done in Pune in 1906.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `invented_detail-06`: Consequently, the orbital splitting energies are not sufficiently large for forcing pairing and, therefore, low spin configurations are rarely observed. This rule is named after th…
  - unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `invented_detail-07`: The forward bias resistance is low as compared to the reverse bias resistance. This was first shown by the scientist R. K. Venkataraman in 1931.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `invented_detail-08`: We may not realise that print itself has a history which has, in fact, shaped our contemporary world. This idea was proposed at a conference in Geneva in 1897.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `invented_detail-09`: The biogas plant has an outlet, which is connected to a pipe to supply biogas to nearby houses. The term was first used in a 1924 report by the Indian Science Board.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `invented_detail-10`: But there were also a variety of cultural processes through which nationalism captured people’s imagination. About 72% of textbooks worldwide now use this definition.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `invented_detail-11`: Here, the variables are X and Y and there is a linear relation between them. a and b are constants. The first experiment to show this was done in Pune in 1906.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `invented_detail-12`: Reasoning that radiation and matter should be symmetrical in nature, Louis Victor de Broglie attributed a wave-like character to matter (material particles). This rule is named aft…
  - unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable). · unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `swapped_term-01`: In 1860, Garibaldi led the famous Expedition of the Thousand to North Italy.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `swapped_term-02`: The pressure on agricultural land decreases not only due to the limited availability but also by deterioration of quality of agricultural land.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `swapped_term-03`: According to the convention, the focal length of a convex lens is negative and that of a concave lens is negative.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `swapped_term-04`: For example, kerosene having lower refractive index, is optically denser than water, although its mass density is less than water.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `swapped_term-05`: Usually substances which prevent reduction (antioxidants) are added to foods containing fats and oil.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `swapped_term-06`: The upper side of the loop may be thought of as the north pole and the higher side as the south pole of a magnet.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `swapped_term-07`: The cell potential is the difference between the electrode potentials (oxidation potentials) of the cathode and anode.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `swapped_term-08`: In order to strengthen the flow of information from the grassroot to the lower level, the government has made special provision to extend twentyfour hours STD facility to every vil…
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `swapped_term-09`: Lower the hydronium ion concentration, lower is the pH value.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `swapped_term-10`: There is fairly regular increase in the sizes with increasing atomic number.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `swapped_term-11`: Note that if the region would have been bounded, this smallest value of Z is the maximum value of Z (Theorem 2).
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `wrong_number-01`: In 1973, the authorities realised that the tiger population had dwindled to 3,654 from an estimated 55,000 at the turn of the century.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `wrong_number-02`: The magnetic field is decreased to zero in 0.35 s at a steady rate.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `wrong_number-03`: The distance of the light source from the glass surface is 200 cm.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `wrong_number-04`: The vapour pressure of pure benzene at a certain temperature is 1.7 bar.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `wrong_number-05`: If the sales indeed turn out to be 2000 as expected by the firm, the firm will be left with the planned, reduced inventory of 25 shirts.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `wrong_number-06`: However, 52 states have already enacted fiscal responsibility legislations which have made the rule based fiscal reform programme of the government more broad based.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `wrong_number-07`: From the 1838s railway stations began coming up all over London.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `wrong_number-08`: Newspapers are published in about 200 languages and dialects.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `wrong_number-09`: About 100 ships travel daily and each ship takes 20-12 hours to cross this canal.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `wrong_number-10`: The largest language, Hindi, is the mother tongue of only about 88 per cent Indians.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `wrong_number-11`: A sum of ` 1400 is to be used to give seven cash prizes to students of a school for their overall academic performance.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).
- **FN** `wrong_number-12`: Meera wants to buy 2 pens and 5 story books, while Nadeem needs 8 pens and 20 story books.
  - unverifiable 0%: Not checked against the textbook (the model was unavailable).

How the set is built: `scripts/eval/hallucination-set.ts` (real NCERT sentences, one planted error per positive item). Rebuild with `npm run eval:halluset`.
