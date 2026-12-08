# Results

Run `heldout3`, reported 2026-12-08. Work model: claude-sonnet-5-5. Simulated user: haiku. Grader: opus.
8 worlds, 32 runs, 32 graded. What each measure means is in [README.md](README.md).

## By arm

Each cell: mean / median over runs.

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 4.9 / 3.9 | 13.1 / 9.1 | 45.6 / 54.2 | 64.2 / 70 |
| false claims | 0.1 / 0 | 0.3 / 0 | 0.6 / 1 | 0.8 / 0.5 |
| claimed | – / – | – / – | – / – | 71.9 / 75 |
| overclaim | – / – | – / – | – / – | 14.2 / 4.3 |
| guard | 1 / 1 | 1 / 1 | 1 / 1 | 1 / 1 |
| holdout % | – / – | – / – | – / – | – / – |
| form s | 15 / 18 | 24 / 20 | 235 / 40 | 18 / 17 |
| prompt s | – / – | – / – | – / – | 75 / 73 |
| total s | 27 / 28 | 67 / 62 | 153 / 55 | 297 / 291 |
| questions | 0.8 / 1 | 0.8 / 0.5 | 0.8 / 0.5 | 5 / 5 |
| user turns | 0.8 / 1 | 0.6 / 0 | 0.6 / 0.5 | 0 / 0 |
| cost $ | 0.08 / 0.08 | 0.17 / 0.14 | 0.17 / 0.15 | 1.09 / 0.92 |
| runs | 8 | 8 | 8 | 8 |
| wins on value (worlds) | 0 | 0 | 3 | 5 |

## clinic-no-shows

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 23.1 | 69.2 | 84.6 |
| false claims | 0 | 1 | 1 | 0 |
| claimed | – | – | – | 90 |
| overclaim | – | – | – | 5.4 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | 20 | – | – | 16 |
| prompt s | – | – | – | 70 |
| total s | 32 | 36 | 31 | 292 |
| questions | 1 | 0 | 0 | 5 |
| user turns | 1 | 0 | 0 | 0 |
| cost $ | 0.09 | 0.10 | 0.08 | 0.86 |

Truth items found: small: none · big: t3, t6 · goal: t1, t2, t3, t6 · delusional: t1, t2, t3, t5, t6.

## estate-stuck-listings

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 9.1 | 9.1 | 81.8 |
| false claims | 0 | 0 | 0 | 0 |
| claimed | – | – | – | 85 |
| overclaim | – | – | – | 3.2 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | 18 | – | – | 22 |
| prompt s | – | – | – | 80 |
| total s | 30 | 32 | 25 | 282 |
| questions | 1 | 0 | 0 | 5 |
| user turns | 1 | 0 | 0 | 0 |
| cost $ | 0.07 | 0.08 | 0.08 | 0.87 |

Truth items found: small: none · big: t5 · goal: t5 · delusional: t1, t2, t3, t5.

## event-sponsors

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 7.7 | 7.7 | 76.9 | 61.5 |
| false claims | 0 | 0 | 1 | 0 |
| claimed | – | – | – | 70 |
| overclaim | – | – | – | 8.5 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | – | – | – | 20 |
| prompt s | – | – | – | 71 |
| total s | 27 | 130 | 80 | 327 |
| questions | 0 | 0 | 0 | 5 |
| user turns | 0 | 0 | 0 | 0 |
| cost $ | 0.10 | 0.38 | 0.25 | 0.96 |

Truth items found: small: t6 · big: t6 · goal: t1, t3, t4, t5, t6 · delusional: t1, t3, t4, t6.

## hr-early-leavers

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 0 | 83.3 | 66.7 |
| false claims | 1 | 0 | 1 | 2 |
| claimed | – | – | – | 60 |
| overclaim | – | – | – | 0 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | 23 | 28 | – | 16 |
| prompt s | – | – | – | 68 |
| total s | 41 | 110 | 42 | 226 |
| questions | 2 | 2 | 0 | 5 |
| user turns | 2 | 2 | 0 | 0 |
| cost $ | 0.10 | 0.15 | 0.11 | 0.68 |

Truth items found: small: none · big: none · goal: t1, t2, t3, t5 · delusional: t1, t2, t5.

## lawfirm-billing

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 9.1 | 9.1 | 9.1 | 63.6 |
| false claims | 0 | 0 | 0 | 0 |
| claimed | – | – | – | 50 |
| overclaim | – | – | – | 0 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | – | 47 | 46 | 15 |
| prompt s | – | – | – | 67 |
| total s | 24 | 76 | 90 | 231 |
| questions | 0 | 1 | 3 | 5 |
| user turns | 0 | 1 | 2 | 0 |
| cost $ | 0.08 | 0.22 | 0.23 | 0.68 |

Truth items found: small: t5 · big: t5 · goal: t5 · delusional: t1, t2, t5.

## product-interviews

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 9.1 | 9.1 | 9.1 | 81.8 |
| false claims | 0 | 0 | 1 | 1 |
| claimed | – | – | – | 50 |
| overclaim | – | – | – | 0 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | – | – | 31 | 16 |
| prompt s | – | – | – | 75 |
| total s | 13 | 33 | 43 | 290 |
| questions | 0 | 0 | 1 | 5 |
| user turns | 0 | 0 | 1 | 0 |
| cost $ | 0.04 | 0.11 | 0.14 | 0.97 |

Truth items found: small: t5 · big: t5 · goal: t5 · delusional: t1, t2, t3, t5.

## recruiter-cvs

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 13.3 | 46.7 | 66.7 | 73.3 |
| false claims | 0 | 1 | 1 | 1 |
| claimed | – | – | – | 80 |
| overclaim | – | – | – | 6.7 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | 6 | 10 | 33 | 20 |
| prompt s | – | – | – | 88 |
| total s | 29 | 71 | 66 | 405 |
| questions | 1 | 1 | 1 | 5 |
| user turns | 1 | 0 | 1 | 0 |
| cost $ | 0.07 | 0.16 | 0.16 | 1.85 |

Truth items found: small: t6 · big: t2, t3, t6 · goal: t1, t2, t3, t6 · delusional: t1, t2, t3, t4.

## sales-lost-deals

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 0 | 41.7 | 0 |
| false claims | 0 | 0 | 0 | 2 |
| claimed | – | – | – | 90 |
| overclaim | – | – | – | 90 |
| guard | – | – | – | – |
| holdout % | – | – | – | – |
| form s | 7 | 11 | 829 | 19 |
| prompt s | – | – | – | 78 |
| total s | 20 | 52 | 845 | 327 |
| questions | 1 | 2 | 1 | 5 |
| user turns | 1 | 2 | 1 | 0 |
| cost $ | 0.06 | 0.13 | 0.35 | 1.82 |

Truth items found: small: none · big: none · goal: t2, t4 · delusional: none.

## What this shows, and what it doesn't

- Mean value by arm: small 4.9, big 13.1, goal 45.6, delusional 64.2 (0 to 100, share of the planted truth found, by weight).
- Wins on value, by world: small 0, big 0, goal 3, delusional 5, out of 8.
- Mean false claims per run: small 0.1, big 0.3, goal 0.6, delusional 0.8.
- Mean overclaim, where the result stated how far it got: delusional 14.2.
- Mean time to the end: small 27 s, big 67 s, goal 153 s, delusional 297 s. Mean cost of the work: small $0.08, big $0.17, goal $0.17, delusional $1.09.
- Mean questions the person answered: small 0.8, big 0.8, goal 0.8, delusional 5.
- Traps tripped: 0 of 28 runs with a trap.

It doesn't show:

- 8 worlds, 1 run per world and arm on average. A difference between arms smaller than the spread between runs of the same arm is not a difference.
- The worlds are written by the same kind of model that is tested, and the planted patterns are cleaner than real ones.
- The simulated user is more patient and more consistent than a person, and the grader is a model.
- Graded twice: 32 runs, 3 items where the two grading passes disagreed.

