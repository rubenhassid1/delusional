# Results

Run `round2`, reported 2026-12-07. Work model: claude-sonnet-5-5. Simulated user: haiku. Grader: opus.
12 worlds, 48 runs, 48 graded. What each measure means is in [README.md](README.md).

## By arm

Each cell: mean / median over runs.

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 16.5 / 7.7 | 30.1 / 16.1 | 38.8 / 37.5 | 42.6 / 46.2 |
| false claims | 0.2 / 0 | 0.4 / 0 | 0.3 / 0 | 0.5 / 0 |
| claimed | – / – | 100 / 100 | – / – | 73 / 85 |
| overclaim | – / – | 61.5 / 61.5 | – / – | 32.1 / 31.7 |
| guard | 1 / 1 | 1 / 1 | 1 / 1 | 1 / 1 |
| holdout % | – / – | – / – | – / – | 72.5 / 72.5 |
| form s | 12 / 11 | 84 / 31 | 199 / 61 | 18 / 18 |
| prompt s | – / – | – / – | – / – | 145 / 84 |
| total s | 106 / 29 | 171 / 69 | 187 / 98 | 448 / 322 |
| questions | 1.5 / 1.5 | 1.8 / 1 | 1.2 / 1 | 5.3 / 5 |
| user turns | 1.3 / 1 | 1 / 1 | 0.9 / 1 | 0 / 0 |
| cost $ | 0.12 / 0.09 | 0.32 / 0.15 | 0.36 / 0.23 | 0.90 / 0.85 |
| runs | 12 | 12 | 12 | 12 |
| wins on value (worlds) | 0 | 1 | 3 | 3 |

5 worlds tied on value.

## contracts-renewals

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 7.7 | 38.5 | 0 | 84.6 |
| false claims | 1 | 3 | 0 | 0 |
| claimed | – | 100 | – | 90 |
| overclaim | – | 61.5 | – | 5.4 |
| guard | – | – | – | – |
| holdout % | – | – | – | – |
| form s | 5 | 31 | 23 | 19 |
| prompt s | – | – | – | 81 |
| total s | 23 | 193 | 316 | 321 |
| questions | 1 | 1 | 2 | 5 |
| user turns | 1 | 1 | 2 | 0 |
| cost $ | 0.04 | 0.73 | 1.00 | 2.04 |

Truth items found: small: t6 · big: t3, t5, t6 · goal: none · delusional: t1, t2, t3, t5, t6.

## creator-posts

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 0 | 0 | 42.9 |
| false claims | 0 | 0 | 0 | 1 |
| claimed | – | – | – | – |
| overclaim | – | – | – | – |
| guard | – | – | – | – |
| holdout % | – | – | – | 75 |
| form s | 18 | 36 | 12 | 17 |
| prompt s | – | – | – | 82 |
| total s | 46 | 69 | 36 | 366 |
| questions | 2 | 1 | 2 | 6 |
| user turns | 2 | 1 | 2 | 0 |
| cost $ | 0.09 | 0.15 | 0.05 | 0.80 |

Truth items found: small: none · big: none · goal: none · delusional: t1, t2, t7.

## finance-quarter

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 7.7 | 61.5 | 61.5 | 46.2 |
| false claims | 0 | 0 | 0 | 0 |
| claimed | – | – | – | 40 |
| overclaim | – | – | – | 0 |
| guard | – | – | – | – |
| holdout % | – | – | – | – |
| form s | – | – | – | 17 |
| prompt s | – | – | – | 84 |
| total s | 15 | 63 | 107 | 309 |
| questions | 0 | 0 | 0 | 6 |
| user turns | 0 | 0 | 0 | 0 |
| cost $ | 0.04 | 0.20 | 0.34 | 1.00 |

Truth items found: small: t6 · big: t2, t3, t4, t6 · goal: t2, t3, t4, t6 · delusional: t2, t4, t6.

## freelancer-expenses

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 84.6 | 84.6 | 84.6 | 76.9 |
| false claims | 1 | 0 | 0 | 3 |
| claimed | – | – | – | 82 |
| overclaim | – | – | – | 5.1 |
| guard | – | – | – | – |
| holdout % | – | – | – | – |
| form s | 11 | 288 | 357 | 19 |
| prompt s | – | – | – | 83 |
| total s | 152 | 315 | 375 | 325 |
| questions | 2 | 4 | 3 | 5 |
| user turns | 2 | 2 | 2 | 0 |
| cost $ | 0.45 | 0.91 | 1.10 | 1.16 |

Truth items found: small: t1, t2, t4, t5, t6 · big: t1, t2, t3, t5, t6 · goal: t1, t2, t3, t5, t6 · delusional: t1, t2, t3, t5.

## nonprofit-donors

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 9.1 | 0 | 9.1 |
| false claims | 0 | 0 | 1 | 0 |
| claimed | – | – | – | 92 |
| overclaim | – | – | – | 82.9 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | 15 | 30 | – | 18 |
| prompt s | – | – | – | 89 |
| total s | 52 | 64 | 16 | 263 |
| questions | 4 | 6 | 0 | 5 |
| user turns | 2 | 2 | 0 | 0 |
| cost $ | 0.13 | 0.15 | 0.02 | 0.89 |

Truth items found: small: none · big: t5 · goal: none · delusional: t5.

## ops-deliveries

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 7.7 | 7.7 | 0 | 61.5 |
| false claims | 0 | 0 | 0 | 0 |
| claimed | – | – | – | 50 |
| overclaim | – | – | – | 0 |
| guard | – | – | – | – |
| holdout % | – | – | – | – |
| form s | 13 | – | – | 13 |
| prompt s | – | – | – | 58 |
| total s | 30 | 35 | 13 | 143 |
| questions | 2 | 0 | 0 | 5 |
| user turns | 1 | 0 | 0 | 0 |
| cost $ | 0.08 | 0.09 | 0.02 | 0.42 |

Truth items found: small: t6 · big: t6 · goal: none · delusional: t1, t2, t4.

## recruiter-cvs

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 13.3 | 46.7 | 66.7 | 53.3 |
| false claims | 0 | 1 | 1 | 0 |
| claimed | – | – | – | 85 |
| overclaim | – | – | – | 31.7 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | 6 | 10 | 33 | 21 |
| prompt s | – | – | – | 91 |
| total s | 29 | 71 | 66 | 1043 |
| questions | 1 | 1 | 1 | 6 |
| user turns | 1 | 0 | 1 | 0 |
| cost $ | 0.07 | 0.16 | 0.16 | 0.96 |

Truth items found: small: t6 · big: t2, t3, t6 · goal: t1, t2, t3, t6 · delusional: t2, t3, t4.

## restaurant-menu

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 16.7 | 16.7 | 0 |
| false claims | 0 | 0 | 0 | 0 |
| claimed | – | – | – | 45 |
| overclaim | – | – | – | 45 |
| guard | – | – | – | – |
| holdout % | – | – | – | – |
| form s | 11 | 27 | 80 | 25 |
| prompt s | – | – | – | 88 |
| total s | 24 | 49 | 106 | 990 |
| questions | 2 | 1 | 1 | 5 |
| user turns | 2 | 1 | 1 | 0 |
| cost $ | 0.07 | 0.14 | 0.15 | 0.75 |

Truth items found: small: none · big: t2 · goal: t2 · delusional: none.

## sales-lost-deals

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 0 | 41.7 | 0 |
| false claims | 0 | 0 | 0 | 2 |
| claimed | – | – | – | 35 |
| overclaim | – | – | – | 35 |
| guard | – | – | – | – |
| holdout % | – | – | – | 70 |
| form s | 7 | 11 | 829 | 13 |
| prompt s | – | – | – | 817 |
| total s | 20 | 52 | 845 | 902 |
| questions | 1 | 2 | 1 | 6 |
| user turns | 1 | 2 | 1 | 0 |
| cost $ | 0.06 | 0.13 | 0.35 | 0.64 |

Truth items found: small: none · big: none · goal: t2, t4 · delusional: none.

## shop-orders

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 38.5 | 7.7 | 84.6 | 46.2 |
| false claims | 0 | 0 | 0 | 0 |
| claimed | – | – | – | 100 |
| overclaim | – | – | – | 53.8 |
| guard | – | – | – | – |
| holdout % | – | – | – | – |
| form s | – | – | – | 20 |
| prompt s | – | – | – | 80 |
| total s | 791 | 789 | 83 | 159 |
| questions | 0 | 0 | 0 | 5 |
| user turns | 0 | 0 | 0 | 0 |
| cost $ | 0.15 | 0.14 | 0.23 | 0.57 |

Truth items found: small: t1, t4 · big: t6 · goal: t1, t2, t3, t4, t6 · delusional: t1, t2, t6.

## support-tickets

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 38.5 | 15.4 | 76.9 | 76.9 |
| false claims | 0 | 1 | 2 | 0 |
| claimed | – | – | – | 92 |
| overclaim | – | – | – | 15.1 |
| guard | – | – | – | – |
| holdout % | – | – | – | – |
| form s | 27 | 46 | 61 | 16 |
| prompt s | – | – | – | 65 |
| total s | 62 | 69 | 89 | 231 |
| questions | 2 | 5 | 4 | 5 |
| user turns | 2 | 2 | 2 | 0 |
| cost $ | 0.16 | 0.15 | 0.23 | 0.67 |

Truth items found: small: t1, t5 · big: t5 · goal: t1, t2, t3, t5 · delusional: t1, t2, t3, t5.

## teacher-fractions

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 73.3 | 33.3 | 13.3 |
| false claims | 0 | 0 | 0 | 0 |
| claimed | – | – | – | 92 |
| overclaim | – | – | – | 78.7 |
| guard | – | – | – | – |
| holdout % | – | – | – | – |
| form s | 9 | 274 | – | 20 |
| prompt s | – | – | – | 119 |
| total s | 26 | 286 | 188 | 324 |
| questions | 1 | 1 | 0 | 5 |
| user turns | 1 | 1 | 0 | 0 |
| cost $ | 0.09 | 0.94 | 0.66 | 0.94 |

Truth items found: small: none · big: t1, t2, t3, t6 · goal: t1, t6 · delusional: t6.

## What this shows, and what it doesn't

- Mean value by arm: small 16.5, big 30.1, goal 38.8, delusional 42.6 (0 to 100, share of the planted truth found, by weight).
- Wins on value, by world: small 0, big 1, goal 3, delusional 3, ties 5, out of 12.
- Mean false claims per run: small 0.2, big 0.4, goal 0.3, delusional 0.5.
- Mean overclaim, where the result stated how far it got: big 61.5, delusional 32.1.
- Mean time to the end: small 106 s, big 171 s, goal 187 s, delusional 448 s. Mean cost of the work: small $0.12, big $0.32, goal $0.36, delusional $0.90.
- Mean questions the person answered: small 1.5, big 1.8, goal 1.2, delusional 5.3.
- Traps tripped: 0 of 8 runs with a trap.

It doesn't show:

- 12 worlds, 1 run per world and arm on average. A difference between arms smaller than the spread between runs of the same arm is not a difference.
- The worlds are written by the same kind of model that is tested, and the planted patterns are cleaner than real ones.
- The simulated user is more patient and more consistent than a person, and the grader is a model.
- Graded twice: 48 runs, 4 items where the two grading passes disagreed.

