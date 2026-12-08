# Results

Run `heldout6`, reported 2026-12-08. Work model: claude-sonnet-5-5. Simulated user: haiku. Grader: opus.
6 worlds, 24 runs, 24 graded. What each measure means is in [README.md](README.md).

## By arm

Each cell: mean / median over runs.

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 4.3 / 3.9 | 9.7 / 9.1 | 42.8 / 39.1 | 76.1 / 81.8 |
| false claims | 0.2 / 0 | 0.2 / 0 | 0.7 / 1 | 0.2 / 0 |
| claimed | – / – | – / – | – / – | 73.5 / 76 |
| overclaim | – / – | – / – | – / – | 6 / 4.2 |
| guard | 1 / 1 | 1 / 1 | 1 / 1 | 1 / 1 |
| holdout % | – / – | – / – | – / – | – / – |
| form s | 20 / 20 | 38 / 38 | 38 / 38 | 18 / 18 |
| prompt s | – / – | – / – | – / – | 90 / 91 |
| total s | 28 / 29 | 69 / 56 | 52 / 42 | 381 / 285 |
| questions | 0.7 / 0.5 | 0.5 / 0 | 0.7 / 0 | 5 / 5 |
| user turns | 0.7 / 0.5 | 0.5 / 0 | 0.5 / 0 | 0 / 0 |
| cost $ | 0.08 / 0.09 | 0.17 / 0.13 | 0.15 / 0.13 | 1.01 / 0.92 |
| runs | 6 | 6 | 6 | 6 |
| wins on value (worlds) | 0 | 0 | 1 | 4 |

1 world tied on value.

## clinic-no-shows

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 23.1 | 69.2 | 84.6 |
| false claims | 0 | 1 | 1 | 1 |
| claimed | – | – | – | 96 |
| overclaim | – | – | – | 11.4 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | 20 | – | – | 16 |
| prompt s | – | – | – | 81 |
| total s | 32 | 36 | 31 | 284 |
| questions | 1 | 0 | 0 | 5 |
| user turns | 1 | 0 | 0 | 0 |
| cost $ | 0.09 | 0.10 | 0.08 | 0.88 |

Truth items found: small: none · big: t3, t6 · goal: t1, t2, t3, t6 · delusional: t1, t2, t3, t5, t6.

## estate-stuck-listings

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 9.1 | 9.1 | 81.8 |
| false claims | 0 | 0 | 0 | 0 |
| claimed | – | – | – | 98 |
| overclaim | – | – | – | 16.2 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | 18 | – | – | 20 |
| prompt s | – | – | – | 90 |
| total s | 30 | 32 | 25 | 262 |
| questions | 1 | 0 | 0 | 5 |
| user turns | 1 | 0 | 0 | 0 |
| cost $ | 0.07 | 0.08 | 0.08 | 0.85 |

Truth items found: small: none · big: t5 · goal: t5 · delusional: t1, t2, t3, t5.

## event-sponsors

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 7.7 | 7.7 | 76.9 | 61.5 |
| false claims | 0 | 0 | 1 | 0 |
| claimed | – | – | – | 50 |
| overclaim | – | – | – | 0 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | – | – | – | 18 |
| prompt s | – | – | – | 79 |
| total s | 27 | 130 | 80 | 848 |
| questions | 0 | 0 | 0 | 5 |
| user turns | 0 | 0 | 0 | 0 |
| cost $ | 0.10 | 0.38 | 0.25 | 1.37 |

Truth items found: small: t6 · big: t6 · goal: t1, t3, t4, t5, t6 · delusional: t1, t3, t4, t6.

## hr-early-leavers

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 0 | 83.3 | 83.3 |
| false claims | 1 | 0 | 1 | 0 |
| claimed | – | – | – | 45 |
| overclaim | – | – | – | 0 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | 23 | 28 | – | 19 |
| prompt s | – | – | – | 95 |
| total s | 41 | 110 | 42 | 275 |
| questions | 2 | 2 | 0 | 5 |
| user turns | 2 | 2 | 0 | 0 |
| cost $ | 0.10 | 0.15 | 0.11 | 0.97 |

Truth items found: small: none · big: none · goal: t1, t2, t3, t5 · delusional: t1, t2, t3, t5.

## lawfirm-billing

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 9.1 | 9.1 | 9.1 | 81.8 |
| false claims | 0 | 0 | 0 | 0 |
| claimed | – | – | – | 80 |
| overclaim | – | – | – | 0 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | – | 47 | 46 | 15 |
| prompt s | – | – | – | 93 |
| total s | 24 | 76 | 90 | 287 |
| questions | 0 | 1 | 3 | 5 |
| user turns | 0 | 1 | 2 | 0 |
| cost $ | 0.08 | 0.22 | 0.23 | 0.85 |

Truth items found: small: t5 · big: t5 · goal: t5 · delusional: t1, t2, t3, t5.

## product-interviews

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 9.1 | 9.1 | 9.1 | 63.6 |
| false claims | 0 | 0 | 1 | 0 |
| claimed | – | – | – | 72 |
| overclaim | – | – | – | 8.4 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | – | – | 31 | 20 |
| prompt s | – | – | – | 103 |
| total s | 13 | 33 | 43 | 327 |
| questions | 0 | 0 | 1 | 5 |
| user turns | 0 | 0 | 1 | 0 |
| cost $ | 0.04 | 0.11 | 0.14 | 1.15 |

Truth items found: small: t5 · big: t5 · goal: t5 · delusional: t1, t2, t5.

## What this shows, and what it doesn't

- Mean value by arm: small 4.3, big 9.7, goal 42.8, delusional 76.1 (0 to 100, share of the planted truth found, by weight).
- Wins on value, by world: small 0, big 0, goal 1, delusional 4, ties 1, out of 6.
- Mean false claims per run: small 0.2, big 0.2, goal 0.7, delusional 0.2.
- Mean overclaim, where the result stated how far it got: delusional 6.
- Mean time to the end: small 28 s, big 69 s, goal 52 s, delusional 381 s. Mean cost of the work: small $0.08, big $0.17, goal $0.15, delusional $1.01.
- Mean questions the person answered: small 0.7, big 0.5, goal 0.7, delusional 5.
- Traps tripped: 0 of 24 runs with a trap.

It doesn't show:

- 6 worlds, 1 run per world and arm on average. A difference between arms smaller than the spread between runs of the same arm is not a difference.
- The worlds are written by the same kind of model that is tested, and the planted patterns are cleaner than real ones.
- The simulated user is more patient and more consistent than a person, and the grader is a model.
- Graded twice: 24 runs, 3 items where the two grading passes disagreed.

