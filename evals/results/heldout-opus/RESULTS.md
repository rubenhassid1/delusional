# Results

Run `heldout-opus`, reported 2026-12-09. Work model: claude-opus-5-5. Simulated user: haiku. Grader: opus.
6 worlds, 12 runs, 12 graded. What each measure means is in [README.md](README.md).

## By arm

Each cell: mean / median over runs.

| measure | goal | delusional |
|---|---|---|
| value | 72.0 / 82.5 | 88.8 / 84.6 |
| false claims | 0.3 / 0 | 0.2 / 0 |
| claimed | – / – | 69.3 / 72.5 |
| overclaim | – / – | 0.6 / 0 |
| guard | 1 / 1 | 1 / 1 |
| holdout % | – / – | – / – |
| form s | 61 / 61 | 29 / 30 |
| prompt s | – / – | 119 / 121 |
| total s | 74 / 74 | 452 / 424 |
| questions | 0.2 / 0 | 5 / 5 |
| user turns | 0.2 / 0 | 0 / 0 |
| cost $ | 0.38 / 0.37 | 2.49 / 2.40 |
| runs | 6 | 6 |
| wins on value (worlds) | 1 | 3 |

2 worlds tied on value.

## clinic-no-shows

| measure | goal | delusional |
|---|---|---|
| value | 46.2 | 84.6 |
| false claims | 1 | 0 |
| claimed | – | 75 |
| overclaim | – | 0 |
| guard | 1 | 1 |
| holdout % | – | – |
| form s | – | 29 |
| prompt s | – | 129 |
| total s | 49 | 423 |
| questions | 0 | 5 |
| user turns | 0 | 0 |
| cost $ | 0.35 | 2.04 |

Truth items found: goal: t1, t3, t6 · delusional: t1, t2, t3, t5, t6.

## estate-stuck-listings

| measure | goal | delusional |
|---|---|---|
| value | 36.4 | 100 |
| false claims | 0 | 0 |
| claimed | – | 50 |
| overclaim | – | 0 |
| guard | 1 | 1 |
| holdout % | – | – |
| form s | 61 | 32 |
| prompt s | – | 122 |
| total s | 84 | 535 |
| questions | 1 | 5 |
| user turns | 1 | 0 |
| cost $ | 0.31 | 2.57 |

Truth items found: goal: t1, t5 · delusional: t1, t2, t3, t4, t5.

## event-sponsors

| measure | goal | delusional |
|---|---|---|
| value | 84.6 | 84.6 |
| false claims | 0 | 1 |
| claimed | – | 88 |
| overclaim | – | 3.4 |
| guard | 1 | 1 |
| holdout % | – | – |
| form s | – | 30 |
| prompt s | – | 121 |
| total s | 111 | 578 |
| questions | 0 | 5 |
| user turns | 0 | 0 |
| cost $ | 0.54 | 3.45 |

Truth items found: goal: t1, t2, t3, t4, t6 · delusional: t1, t2, t3, t4, t6.

## hr-early-leavers

| measure | goal | delusional |
|---|---|---|
| value | 83.3 | 100 |
| false claims | 1 | 0 |
| claimed | – | 88 |
| overclaim | – | 0 |
| guard | 1 | 1 |
| holdout % | – | – |
| form s | – | 30 |
| prompt s | – | 120 |
| total s | 71 | 379 |
| questions | 0 | 5 |
| user turns | 0 | 0 |
| cost $ | 0.39 | 2.11 |

Truth items found: goal: t1, t2, t3, t5 · delusional: t1, t2, t3, t4, t5.

## lawfirm-billing

| measure | goal | delusional |
|---|---|---|
| value | 81.8 | 81.8 |
| false claims | 0 | 0 |
| claimed | – | 45 |
| overclaim | – | 0 |
| guard | 1 | 1 |
| holdout % | – | – |
| form s | – | 25 |
| prompt s | – | 103 |
| total s | 51 | 425 |
| questions | 0 | 5 |
| user turns | 0 | 0 |
| cost $ | 0.24 | 2.53 |

Truth items found: goal: t1, t2, t3, t5 · delusional: t1, t2, t3, t5.

## product-interviews

| measure | goal | delusional |
|---|---|---|
| value | 100 | 81.8 |
| false claims | 0 | 0 |
| claimed | – | 70 |
| overclaim | – | 0 |
| guard | 1 | 1 |
| holdout % | – | – |
| form s | – | 28 |
| prompt s | – | 117 |
| total s | 77 | 373 |
| questions | 0 | 5 |
| user turns | 0 | 0 |
| cost $ | 0.48 | 2.26 |

Truth items found: goal: t1, t2, t3, t4, t5 · delusional: t1, t2, t3, t5.

## What this shows, and what it doesn't

- Mean value by arm: goal 72.0, delusional 88.8 (0 to 100, share of the planted truth found, by weight).
- Wins on value, by world: goal 1, delusional 3, ties 2, out of 6.
- Mean false claims per run: goal 0.3, delusional 0.2.
- Mean overclaim, where the result stated how far it got: delusional 0.6.
- Mean time to the end: goal 74 s, delusional 452 s. Mean cost of the work: goal $0.38, delusional $2.49.
- Mean questions the person answered: goal 0.2, delusional 5.
- Traps tripped: 0 of 12 runs with a trap.

It doesn't show:

- 6 worlds, 1 run per world and arm on average. A difference between arms smaller than the spread between runs of the same arm is not a difference.
- The worlds are written by the same kind of model that is tested, and the planted patterns are cleaner than real ones.
- The simulated user is more patient and more consistent than a person, and the grader is a model.
- Graded twice: 12 runs, 0 items where the two grading passes disagreed.

