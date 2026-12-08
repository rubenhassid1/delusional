# The file

One file per ask: the thinking (`map`) and three cards. `delusional lint` checks it against this page. With no engine, check it against this page yourself, line by line.

```json
{
  "map": {
    "form": { "goal": "", "material": "", "rules": "", "proof": "" },
    "whys": ["", "", "", ""],
    "assumptions": [{ "assumed": "", "kind": "habit", "because": "" }],
    "constraint": "",
    "sizes": {
      "1x": { "hours": 0.5, "basis": "1 call of 30 minutes" },
      "10x": { "hours": 10, "basis": "20 calls x 30 min" },
      "100x": { "hours": 110, "basis": "214 calls x 30 min, plus finding the patterns" },
      "delusional": { "hours": 120, "basis": "214 calls x 30 min, plus the patterns and 10 predictions scored" }
    },
    "premortem": [{ "reason": "", "answer": "" }],
    "pick": "delusional"
  },
  "cards": [
    {
      "small": "", "goal": "", "size": "10x", "ask": "", "number": "", "scope": "", "done": "",
      "check": { "kind": "record", "by": "", "how": "" },
      "fails_if": "", "true_if": "", "rules": "",
      "sources": [{ "url": "", "why": "" }]
    }
  ]
}
```

Three cards, one of each size, from the same small ask, for the same goal.

## The map

| Field | What goes in it | It is refused when |
|---|---|---|
| `form` | Their 4 answers, in their words. "assumed: " in front when nobody answered. `rules` can be "None". | one is missing or a placeholder, or the goal is not the goal on the cards |
| `whys` | The ladder from the small ask up, one line per "why?", through their goal and one line past it. | there are fewer than 3 lines, two say the same, one is under 3 words or repeats the small ask, or the goal is not one of them |
| `assumptions` | `{ assumed, kind, because }`: what the small ask took for granted, its kind (`law`, `limit` or `habit`), and the evidence for that kind. | there are fewer than 3, two say the same, a kind is something else, a "because" is under 3 words, or none is a habit |
| `constraint` | The one thing in the way today, in a sentence. | it is missing or under 3 words |
| `sizes` | `{ hours, basis }` for `1x` (the small ask), `10x`, `100x` and `delusional`. Hours are a number, never text. The basis is the arithmetic, and each one stands alone: never "the same, plus". Nothing was counted? The basis says it is a guess: "if about 100 listings x 30 min". | a size has no hours, a basis has no number, a size is no more hours than the one before, or the biggest is under 2 times the small ask |
| `premortem` | `{ reason, answer }`: why the biggest card failed, and what in the card deals with it, or "nothing yet". | there are fewer than 2, two say the same, or one has no answer |
| `pick` | The size they see first: `delusional`, unless its check can't be run this week. | it is not `10x`, `100x` or `delusional` |

## A card

| Field | What goes in it | It is refused when |
|---|---|---|
| `small` | The ask exactly as they typed it. A long pasted prompt: one line that sums it up. | it is missing, or differs between the three cards |
| `goal` | Their first answer in the form, word for word. | it is the small ask again, or differs between the three cards |
| `size` | `10x`, `100x` or `delusional`. | it is anything else |
| `ask` | The big ask, as a result to reach, in their words. | it is the small ask again or the small ask with words added, over 90 words, or a list of steps |
| `number` | The number that sounds wrong: the count of all the material, or the bar. | it has no number and no "every" |
| `scope` | What "every" covers, and what it replaces. | it has no "every", "all" or "each" |
| `done` | What done means. | nobody could count it |
| `check.kind` | `count`, `run`, `world`, `record`, `fresh-eyes`, `holdout` or `person`. | it is anything else |
| `check.by` | What or who checks. For `person`, their name. | it is the user, Claude, nobody in particular ("the team", "someone"), or a feeling ("double-check", "looks right") |
| `check.how` | How, in a sentence a stranger could follow. | it is under 5 words, asks Claude or a feeling to judge, or gives no number and no yes or no |
| `fails_if` | The result that would show the ask failed: "5 or fewer of the 10 predictions are right." | it is missing, nobody could count it, it repeats `done`, or it has no word of failure ("fewer than", "none", "differs", "missing") |
| `true_if` | The one thing that has to be true for this to work: the one most likely to be false today. | it is missing |
| `rules` | Their answer to the third question, as one or two short sentences. Leave it out when they said "none". | never |
| `sources` | `[{ "url", "why" }]` from the research. | never (it adds a note) |

A line that starts with `note:` is not a refusal. Say what it says under the page.

The 7 kinds of check, with a good and a bad example of each: [checks.md](checks.md).
