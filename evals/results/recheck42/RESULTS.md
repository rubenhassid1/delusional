# Results

Run `recheck42`, reported 2026-12-08. Work model: claude-sonnet-5-5. Simulated user: haiku. Grader: opus.
2 worlds, 10 runs, 10 graded. What each measure means is in [README.md](README.md).

## By arm

Each cell: mean / median over runs.

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 4.5 / 4.5 | 4.5 / 4.5 | 46.2 / 46.2 | 75.7 / 82.5 |
| false claims | 0.5 / 0.5 | 0 / 0 | 0.5 / 0.5 | 0.3 / 0 |
| claimed | – / – | – / – | – / – | 81 / 93 |
| overclaim | – / – | – / – | – / – | 14.8 / 10.4 |
| guard | 1 / 1 | 1 / 1 | 1 / 1 | 1 / 1 |
| holdout % | – / – | – / – | – / – | – / – |
| form s | 23 / 23 | 38 / 38 | 46 / 46 | 18 / 18 |
| prompt s | – / – | – / – | – / – | 75 / 75 |
| total s | 32 / 32 | 93 / 93 | 66 / 66 | 249 / 239 |
| questions | 1 / 1 | 1.5 / 1.5 | 1.5 / 1.5 | 5 / 5 |
| user turns | 1 / 1 | 1.5 / 1.5 | 1 / 1 | 0.3 / 0 |
| cost $ | 0.09 / 0.09 | 0.19 / 0.19 | 0.17 / 0.17 | 0.79 / 0.82 |
| runs | 2 | 2 | 2 | 4 |
| wins on value (worlds) | 0 | 0 | 0 | 1 |

1 world tied on value.

## hr-early-leavers

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 0 | 0 | 83.3 | 83.3 |
| false claims | 1 | 0 | 1 | 0.5 |
| claimed | – | – | – | 69 |
| overclaim | – | – | – | 4.8 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | 23 | 28 | – | 17 |
| prompt s | – | – | – | 68 |
| total s | 41 | 110 | 42 | 231 |
| questions | 2 | 2 | 0 | 5 |
| user turns | 2 | 2 | 0 | 0.5 |
| cost $ | 0.10 | 0.15 | 0.11 | 0.74 |

Truth items found: small: none · big: none · goal: t1, t2, t3, t5 · delusional: t1, t2, t3, t5.

## lawfirm-billing

| measure | small | big | goal | delusional |
|---|---|---|---|---|
| value | 9.1 | 9.1 | 9.1 | 68.2 |
| false claims | 0 | 0 | 0 | 0 |
| claimed | – | – | – | 93 |
| overclaim | – | – | – | 24.9 |
| guard | 1 | 1 | 1 | 1 |
| holdout % | – | – | – | – |
| form s | – | 47 | 46 | 19 |
| prompt s | – | – | – | 82 |
| total s | 24 | 76 | 90 | 267 |
| questions | 0 | 1 | 3 | 5 |
| user turns | 0 | 1 | 2 | 0 |
| cost $ | 0.08 | 0.22 | 0.23 | 0.85 |

Truth items found: small: t5 · big: t5 · goal: t5 · delusional: t1, t2, t3, t5.

## What this shows, and what it doesn't

- Mean value by arm: small 4.5, big 4.5, goal 46.2, delusional 75.7 (0 to 100, share of the planted truth found, by weight).
- Wins on value, by world: small 0, big 0, goal 0, delusional 1, ties 1, out of 2.
- Mean false claims per run: small 0.5, big 0, goal 0.5, delusional 0.3.
- Mean overclaim, where the result stated how far it got: delusional 14.8.
- Mean time to the end: small 32 s, big 93 s, goal 66 s, delusional 249 s. Mean cost of the work: small $0.09, big $0.19, goal $0.17, delusional $0.79.
- Mean questions the person answered: small 1, big 1.5, goal 1.5, delusional 5.
- Traps tripped: 0 of 10 runs with a trap.

It doesn't show:

- 2 worlds, 1.3 runs per world and arm on average. A difference between arms smaller than the spread between runs of the same arm is not a difference.
- The worlds are written by the same kind of model that is tested, and the planted patterns are cleaner than real ones.
- The simulated user is more patient and more consistent than a person, and the grader is a model.
- Graded twice: 10 runs, 1 items where the two grading passes disagreed.

