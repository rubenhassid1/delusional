# Results

Run `heldout-opus2`, reported 2026-12-09. Work model: claude-opus-5-5. Simulated user: haiku. Grader: opus.
6 worlds, 12 runs, 12 graded. What each measure means is in [README.md](README.md).

## By arm

Each cell: mean / median over runs.

| measure | goal | delusional |
|---|---|---|
| value | 61.5 / 75.5 | 85.5 / 82.5 |
| false claims | 0.3 / 0 | 0.3 / 0 |
| claimed | – / – | 65.3 / 64.5 |
| overclaim | – / – | 1.9 / 0 |
| guard | 1 / 1 | 1 / 1 |
| holdout % | – / – | – / – |
| form s | 73 / 73 | 41 / 40 |
| prompt s | – / – | 135 / 131 |
| total s | 100 / 89 | 448 / 435 |
| questions | 0.5 / 0 | 5 / 5 |
| user turns | 0.5 / 0 | 0 / 0 |
| cost $ | 0.40 / 0.38 | 2.39 / 2.36 |
| runs | 6 | 6 |
| wins on value (worlds) | 0 | 3 |

3 worlds tied on value.

## clinic-no-shows

| measure | goal | delusional |
|---|---|---|
| value | 69.2 | 84.6 |
| false claims | 0 | 0 |
| claimed | – | 80 |
| overclaim | – | 0 |
| guard | 1 | 1 |
| holdout % | – | – |
| form s | – | 39 |
| prompt s | – | 155 |
| total s | 79 | 427 |
| questions | 0 | 5 |
| user turns | 0 | 0 |
| cost $ | 0.31 | 2.30 |

Truth items found: goal: t1, t2, t3, t6 · delusional: t1, t2, t3, t5, t6.

## estate-stuck-listings

| measure | goal | delusional |
|---|---|---|
| value | 36.4 | 81.8 |
| false claims | 0 | 0 |
| claimed | – | 45 |
| overclaim | – | 0 |
| guard | 1 | 1 |
| holdout % | – | – |
| form s | – | 49 |
| prompt s | – | 148 |
| total s | 93 | 509 |
| questions | 0 | 5 |
| user turns | 0 | 0 |
| cost $ | 0.26 | 2.40 |

Truth items found: goal: t1, t5 · delusional: t1, t2, t3, t5.

## event-sponsors

| measure | goal | delusional |
|---|---|---|
| value | 100 | 100 |
| false claims | 1 | 1 |
| claimed | – | 80 |
| overclaim | – | 0 |
| guard | 1 | 1 |
| holdout % | – | – |
| form s | – | 39 |
| prompt s | – | 127 |
| total s | 142 | 471 |
| questions | 0 | 5 |
| user turns | 0 | 0 |
| cost $ | 0.59 | 2.58 |

Truth items found: goal: t1, t2, t3, t4, t5, t6 · delusional: t1, t2, t3, t4, t5, t6.

## hr-early-leavers

| measure | goal | delusional |
|---|---|---|
| value | 0 | 83.3 |
| false claims | 0 | 0 |
| claimed | – | 49 |
| overclaim | – | 0 |
| guard | 1 | 1 |
| holdout % | – | – |
| form s | 65 | 43 |
| prompt s | – | 134 |
| total s | 86 | 409 |
| questions | 2 | 5 |
| user turns | 2 | 0 |
| cost $ | 0.39 | 2.35 |

Truth items found: goal: none · delusional: t1, t2, t3, t5.

## lawfirm-billing

| measure | goal | delusional |
|---|---|---|
| value | 81.8 | 81.8 |
| false claims | 1 | 0 |
| claimed | – | 93 |
| overclaim | – | 11.2 |
| guard | 1 | 1 |
| holdout % | – | – |
| form s | 81 | 40 |
| prompt s | – | 125 |
| total s | 119 | 443 |
| questions | 1 | 5 |
| user turns | 1 | 0 |
| cost $ | 0.45 | 2.38 |

Truth items found: goal: t1, t2, t3, t5 · delusional: t1, t2, t3, t5.

## product-interviews

| measure | goal | delusional |
|---|---|---|
| value | 81.8 | 81.8 |
| false claims | 0 | 1 |
| claimed | – | 45 |
| overclaim | – | 0 |
| guard | 1 | 1 |
| holdout % | – | – |
| form s | – | 37 |
| prompt s | – | 119 |
| total s | 83 | 427 |
| questions | 0 | 5 |
| user turns | 0 | 0 |
| cost $ | 0.37 | 2.33 |

Truth items found: goal: t1, t2, t3, t5 · delusional: t1, t2, t3, t5.

## What this shows, and what it doesn't

- Mean value by arm: goal 61.5, delusional 85.5 (0 to 100, share of the planted truth found, by weight).
- Wins on value, by world: goal 0, delusional 3, ties 3, out of 6.
- Mean false claims per run: goal 0.3, delusional 0.3.
- Mean overclaim, where the result stated how far it got: delusional 1.9.
- Mean time to the end: goal 100 s, delusional 448 s. Mean cost of the work: goal $0.40, delusional $2.39.
- Mean questions the person answered: goal 0.5, delusional 5.
- Traps tripped: 0 of 12 runs with a trap.

It doesn't show:

- 6 worlds, 1 run per world and arm on average. A difference between arms smaller than the spread between runs of the same arm is not a difference.
- The worlds are written by the same kind of model that is tested, and the planted patterns are cleaner than real ones.
- The simulated user is more patient and more consistent than a person, and the grader is a model.
- Graded twice: 12 runs, 1 items where the two grading passes disagreed.

