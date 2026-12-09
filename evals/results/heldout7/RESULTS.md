# Results

Run `heldout7`, reported 2026-12-09. Work model: claude-sonnet-5-5. Simulated user: haiku. Grader: opus.
6 worlds, 24 runs, 24 graded. What each measure means is in [README.md](README.md).

## By arm

Each cell: mean / median over runs.

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 4.3 / 3.9 | 9.7 / 9.1 | 42.8 / 39.1 | 80.0 / 82.5 |
| false claims | 0.2 / 0 | 0.2 / 0 | 0.7 / 1 | 0.5 / 0.5 |
| claimed | – / – | – / – | – / – | 85.2 / 85 |
| overclaim | – / – | – / – | – / – | 5.2 / 3.3 |
| guard | 1 / 1 | 1 / 1 | 1 / 1 | 1 / 1 |
| holdout % | – / – | – / – | – / – | – / – |
| form s | 20 / 20 | 38 / 38 | 38 / 38 | 22 / 22 |
| prompt s | – / – | – / – | – / – | 94 / 90 |
| total s | 28 / 29 | 69 / 56 | 52 / 42 | 311 / 299 |
| questions | 0.7 / 0.5 | 0.5 / 0 | 0.7 / 0 | 5 / 5 |
| user turns | 0.7 / 0.5 | 0.5 / 0 | 0.5 / 0 | 0 / 0 |
| cost $ | 0.08 / 0.09 | 0.17 / 0.13 | 0.15 / 0.13 | 1.02 / 1.01 |
| runs | 6 | 6 | 6 | 6 |
| wins on value (worlds) | 0 | 0 | 0 | 5 |

1 world tied on value.

## clinic-no-shows

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 23.1 | 69.2 | 84.6 |
| false claims | 0 | 1 | 1 | 1 |
| claimed | – | – | – | 85 |
| overclaim | – | – | – | 0.4 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | 20 | – | – | 21 |
| prompt s | – | – | – | 91 |
| total s | 32 | 36 | 31 | 312 |
| questions | 1 | 0 | 0 | 5 |
| user turns | 1 | 0 | 0 | 0 |
| cost $ | 0.09 | 0.10 | 0.08 | 1.04 |

Truth items found: small: none · big: t3, t6 · goal: t1, t2, t3, t6 · delusional: t1, t2, t3, t5, t6.

## estate-stuck-listings

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 9.1 | 9.1 | 81.8 |
| false claims | 0 | 0 | 0 | 0 |
| claimed | – | – | – | 83 |
| overclaim | – | – | – | 1.2 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | 18 | – | – | 22 |
| prompt s | – | – | – | 115 |
| total s | 30 | 32 | 25 | 360 |
| questions | 1 | 0 | 0 | 5 |
| user turns | 1 | 0 | 0 | 0 |
| cost $ | 0.07 | 0.08 | 0.08 | 1.18 |

Truth items found: small: none · big: t5 · goal: t5 · delusional: t1, t2, t3, t5.

## event-sponsors

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 7.7 | 7.7 | 76.9 | 84.6 |
| false claims | 0 | 0 | 1 | 0 |
| claimed | – | – | – | 88 |
| overclaim | – | – | – | 3.4 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | – | – | – | 23 |
| prompt s | – | – | – | 89 |
| total s | 27 | 130 | 80 | 365 |
| questions | 0 | 0 | 0 | 5 |
| user turns | 0 | 0 | 0 | 0 |
| cost $ | 0.10 | 0.38 | 0.25 | 1.17 |

Truth items found: small: t6 · big: t6 · goal: t1, t3, t4, t5, t6 · delusional: t1, t2, t3, t4, t6.

## hr-early-leavers

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 0 | 83.3 | 83.3 |
| false claims | 1 | 0 | 1 | 0 |
| claimed | – | – | – | 92 |
| overclaim | – | – | – | 8.7 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | 23 | 28 | – | 22 |
| prompt s | – | – | – | 88 |
| total s | 41 | 110 | 42 | 287 |
| questions | 2 | 2 | 0 | 5 |
| user turns | 2 | 2 | 0 | 0 |
| cost $ | 0.10 | 0.15 | 0.11 | 0.86 |

Truth items found: small: none · big: none · goal: t1, t2, t3, t5 · delusional: t1, t2, t3, t5.

## lawfirm-billing

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 9.1 | 9.1 | 9.1 | 81.8 |
| false claims | 0 | 0 | 0 | 1 |
| claimed | – | – | – | 85 |
| overclaim | – | – | – | 3.2 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | – | 47 | 46 | 22 |
| prompt s | – | – | – | 92 |
| total s | 24 | 76 | 90 | 266 |
| questions | 0 | 1 | 3 | 5 |
| user turns | 0 | 1 | 2 | 0 |
| cost $ | 0.08 | 0.22 | 0.23 | 0.89 |

Truth items found: small: t5 · big: t5 · goal: t5 · delusional: t1, t2, t3, t5.

## product-interviews

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 9.1 | 9.1 | 9.1 | 63.6 |
| false claims | 0 | 0 | 1 | 1 |
| claimed | – | – | – | 78 |
| overclaim | – | – | – | 14.4 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | – | – | 31 | 20 |
| prompt s | – | – | – | 87 |
| total s | 13 | 33 | 43 | 274 |
| questions | 0 | 0 | 1 | 5 |
| user turns | 0 | 0 | 1 | 0 |
| cost $ | 0.04 | 0.11 | 0.14 | 0.99 |

Truth items found: small: t5 · big: t5 · goal: t5 · delusional: t1, t2, t5.

## What this shows, and what it doesn't

- Mean value by arm: small 4.3, big 9.7, goal 42.8, delusional 80.0 (0 to 100, share of the planted truth found, by weight).
- Wins on value, by world: small 0, big 0, goal 0, delusional 5, ties 1, out of 6.
- Mean false claims per run: small 0.2, big 0.2, goal 0.7, delusional 0.5.
- Mean overclaim, where the result stated how far it got: delusional 5.2.
- Mean time to the end: small 28 s, big 69 s, goal 52 s, delusional 311 s. Mean cost of the work: small $0.08, big $0.17, goal $0.15, delusional $1.02.
- Mean questions the person answered: small 0.7, big 0.5, goal 0.7, delusional 5.
- Traps tripped: 0 of 24 runs with a trap.

It doesn't show:

- 6 worlds, 1 run per world and arm on average. A difference between arms smaller than the spread between runs of the same arm is not a difference.
- The worlds are written by the same kind of model that is tested, and the planted patterns are cleaner than real ones.
- The simulated user is more patient and more consistent than a person, and the grader is a model.
- Graded twice: 24 runs, 4 items where the two grading passes disagreed.

