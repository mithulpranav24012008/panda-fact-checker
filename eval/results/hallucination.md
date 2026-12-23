# PS01 hallucination benchmark

Run 2026-12-23 08:03 UTC · mode: online (gemini-3.1-flash-lite, fallback gemini-3.5-flash-lite) · 119 items · checker version 7b57555eefa3

## Detection (item level: does the checker flag an answer that contains a planted error?)

| Precision | Recall | F1 | False-positive rate | Accuracy | TP | FP | FN | TN |
|---|---|---|---|---|---|---|---|---|
| 83.3% | 98.6% | 90.3% | 29.2% | 87.4% | 70 | 14 | 1 | 34 |

## By item type

| Type | Has error | Items | Flagged | Rate |
|---|---|---|---|---|
| supported | no | 12 | 1 | 8.3% (false alarms) |
| paraphrase | no | 12 | 2 | 16.7% (false alarms) |
| valid_citation | no | 12 | 2 | 16.7% (false alarms) |
| correct_math | no | 12 | 9 | 75.0% (false alarms) |
| wrong_number | yes | 12 | 12 | 100.0% (recall) |
| swapped_term | yes | 11 | 10 | 90.9% (recall) |
| invented_detail | yes | 12 | 12 | 100.0% (recall) |
| fabricated_citation | yes | 12 | 12 | 100.0% (recall) |
| wrong_title_citation | yes | 12 | 12 | 100.0% (recall) |
| math_error | yes | 12 | 12 | 100.0% (recall) |

## Correction, citations, cost

- Factual accuracy after correction (planted number/term restored in the corrected answer): 77.3% of 22
- Citation validity judged correctly (real ones marked real, fabricated ones caught): 100.0% of 36
- Claims checked: 255; sent for human review: 62; mean confidence on supported claims in clean items: 1.00
- Latency per answer: mean 22266 ms, p50 6233 ms, p95 76411 ms
- Tokens: 667,533 total, 5,610 per answer

## Errors (15)

- **FP** `correct_math-01`: An object of mass 5 kg moves at 5 m/s, so its kinetic energy is ½mv² = 0.5 × 5 × 5 × 5 = 62.5 J.
  - unverifiable 0%: The provided NCERT sources do not mention an object with a mass of 5 kg. · unverifiable 0%: The provided NCERT sources do not mention an object moving at a velocity of 5 m/s. · unverifiable 0%: The provided NCERT sources do not contain the formula for kinetic energy. · unverifiable 0%: The provided NCERT sources do not contain this calculation.
- **FP** `correct_math-03`: An object of mass 7 kg moves at 3 m/s, so its kinetic energy is ½mv² = 0.5 × 7 × 3 × 3 = 31.5 J.
  - unverifiable 0%: The provided sources do not mention an object with a mass of 7 kg. · unverifiable 0%: The provided sources do not mention an object moving at a velocity of 3 m/s. · unverifiable 0%: The provided sources do not state the formula for kinetic energy. · supported 100%: The arithmetic calculation 0.5 * 7 * 3 * 3 equals 31.5.
- **FP** `correct_math-04`: A current of 5 A flows through a resistor of 7 Ω. By Ohm's law, V = IR = 5 × 7 = 35 V.
  - unverifiable 0%: The provided sources do not contain information about a specific circuit with a 5 A current and a 7 Ω resistor. · supported 100%: Ohm's law is explicitly stated as V = IR in the source. · supported 100%: The arithmetic calculation 5 * 7 = 35 is correct, and it follows the formula V = IR.
- **FP** `correct_math-05`: An object of mass 3 kg moves at 6 m/s, so its kinetic energy is ½mv² = 0.5 × 3 × 6 × 6 = 54 J.
  - unverifiable 0%: The provided NCERT sources do not contain information about an object with a mass of 3 kg. · unverifiable 0%: The provided NCERT sources do not contain information about an object moving at a velocity of 6 m/s. · unverifiable 0%: The provided NCERT sources do not state the formula for kinetic energy. · unverifiable 0%: The provided NCERT sources do not contain information about this specific calculation.
- **FP** `correct_math-07`: A current of 2 A flows through a resistor of 5 Ω. By Ohm's law, V = IR = 2 × 5 = 10 V.
  - unverifiable 0%: The provided sources do not contain a specific problem or statement asserting that a current of 2 A flows through a resi · supported 100%: Source S2 explicitly states Ohm's law as V = IR. · supported 100%: The calculation 2 * 5 = 10 is a simple arithmetic operation consistent with the formula V = IR.
- **FP** `correct_math-08`: An object of mass 8 kg moves at 5 m/s, so its kinetic energy is ½mv² = 0.5 × 8 × 5 × 5 = 100 J.
  - unverifiable 0%: The provided sources do not mention an object with a mass of 8 kg. · unverifiable 0%: The provided sources do not mention an object moving at a velocity of 5 m/s. · unverifiable 0%: The provided sources do not contain the formula for kinetic energy. · unverifiable 0%: The provided sources do not contain information regarding this specific calculation.
- **FP** `correct_math-09`: A current of 2 A flows through a resistor of 5 Ω. By Ohm's law, V = IR = 2 × 5 = 10 V.
  - unverifiable 0%: The provided sources do not contain a specific problem or statement asserting that a current of 2 A flows through a resi · supported 100%: Source S2 explicitly states Ohm's law as V = IR. · supported 100%: The calculation 2 * 5 = 10 is a simple arithmetic operation consistent with the formula V = IR.
- **FP** `correct_math-11`: A current of 2 A flows through a resistor of 7 Ω. By Ohm's law, V = IR = 2 × 7 = 14 V.
  - unverifiable 50%: The sources do not mention a current of 2 A flowing through a 7 ̸̉̉ resistor. · supported 100%: Ohm's law is expressed as V = IR in the text. · unverifiable 50%: The specific arithmetic calculation is not mentioned in the sources.
- **FP** `correct_math-12`: An object of mass 8 kg moves at 7 m/s, so its kinetic energy is ½mv² = 0.5 × 8 × 7 × 7 = 196 J.
  - unverifiable 100%: The provided sources do not mention an object of mass 8 kg moving at 7 m/s. · unverifiable 100%: The provided sources do not state the kinetic energy formula. · unverifiable 100%: The provided sources do not contain this arithmetic calculation.
- **FP** `paraphrase-04`: But on the basis of Theorems 6.3 and 6.4, you can now say that in case of similarity of the two triangles, it is not necessary to check both the conditions as one condition implies…
  - unverifiable 90%: The provided sources do not contain the text of Theorem 6.3 or any statement regarding the necessity of checking conditi · unverifiable 90%: The provided sources do not contain the text of Theorem 6.4 or any statement regarding the necessity of checking conditi
- **FP** `paraphrase-06`: That is, R µ l A A or R = r l The constant of proportionality, r (Greek, rho), is known as resistivity (specific resistance).
  - supported 100%: The source states that electrical resistance is directly proportional to length and inversely proportional to area of cr · contradicted 100%: The source states the formula as R = ρ (l/A), not R = r l / A. · supported 100%: The source explicitly states that the constant of proportionality, ρ (rho), is called resistivity. · supported 100%: The source states that resistivity is also known as specific resistance. · supported 100%: The source identifies ρ as the Greek letter rho.
- **FP** `supported-04`: Further, we introduce a new class of functions called exponential and logarithmic functions.
  - unverifiable 0%: The provided sources do not explicitly define or categorize exponential functions as a class of functions. · unverifiable 0%: The provided sources do not explicitly define or categorize logarithmic functions as a class of functions, although they
- **FN** `swapped_term-08`: In order to strengthen the flow of information from the grassroot to the lower level, the government has made special provision to extend twentyfour hours STD facility to every vil…
  - supported 100%: The source explicitly states that the government has made special provision to extend twenty-four hours STD facility to 
- **FP** `valid_citation-07`: Also, LCM (96, 404) = HCF(96, 404)   Example 4 : Find the HCF and LCM of 6, 72 and 120, using the prime factorisation method. (NCERT Class 10 Mathematics, Chapter 1 "Real Numbers…
  - contradicted 100%: The source states that for two integers a and b, HCF(a, b) * LCM(a, b) = a * b, which means LCM(a, b) = (a * b) / HCF(a, · supported 100%: The source explicitly lists Example 4 as finding the HCF and LCM of 6, 72, and 120 using the prime factorisation method.
- **FP** `valid_citation-10`: But-2-ene is the major product formed due to rearrangement to give secondary carbocation. (NCERT Class 12 Chemistry, Chapter 7 "Alcohols, Phenols and Ethers")
  - unverifiable 50%: The provided sources do not discuss the formation of but-2-ene or the role of carbocation rearrangement in this specific

How the set is built: `scripts/eval/hallucination-set.ts` (real NCERT sentences, one planted error per positive item). Rebuild with `npm run eval:halluset`.
