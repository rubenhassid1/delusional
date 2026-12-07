# The 7 checks

A big ask needs a check that is not Claude and not the user's feeling. Pick the strongest kind the material allows. They are listed from the easiest to get to the hardest to fake.

| Kind | What checks the result | A good `check.how` | A bad one, and why |
|---|---|---|---|
| `count` | A count anyone can redo. | "The sheet has 100 rows, and all 4 fields are filled on every row." | "The list is complete." Nobody can count "complete". |
| `run` | It runs. | "Every formula recalculates when I change the price in B2, and no cell shows an error." | "The model works." Works on what? |
| `world` | The live web, or any page outside the work. | "Every quote is found word for word at the link next to it. A claim with no link is cut." | "Sources are included." A link that opens on something else passes. |
| `record` | A record the user already trusts: the bank export, the CRM, the signed contract. | "Income and expenses match the bank statements month by month, for all 12 months. Every line that doesn't match is listed with its amount." | "The numbers look right." |
| `fresh-eyes` | A new agent with no memory of the work, told to break it. | "A new agent gets only the plan and the 3 rules it must respect, and lists every place it breaks one." | "Review it carefully." The same agent reviewing its own work finds it fine. |
| `holdout` | A part Claude has not seen: results that are not in yet, a part the user kept back, or a part a script moved aside without printing it. | "You predict won or lost for the 10 deals I kept back, from their calls alone. Then I open the CRM. 5 of 10 means the patterns explain nothing." | "Validate the patterns." Against what? |
| `person` | A named person who is not the user, and the one line they must say yes to. | "My accountant gets the workspace cold and says yes or no to: I can prepare the return from this without asking for anything else." | "Get feedback from the team." No name, no line, no yes or no. |

## Three rules for any check

1. **It gives a number or a yes/no.** "62 of 100 rows pass" or "she said no". Never "looks solid".
2. **A stranger could run it.** Write `check.how` so that someone with no context could do it tomorrow.
3. **Say what a bad score looks like.** "5 of 10 means the patterns explain nothing." It stops everyone from calling a coin flip a result.

## How an agent fakes it, and how to close the door

Read this before step 6 of the skill.

| The fake | Close it with |
|---|---|
| Rows filled with plausible, invented values. | A link or a file next to every value, and a check that opens a sample of them. |
| A quote that sounds right but isn't on the page. | "Word for word at the link." |
| The hard cases quietly left out. | A "not done" list that is part of done: "every call with no transcript is on a not-read list." |
| The check changed to fit the result. | The check is written before the work, in the card. |
| Predictions made after seeing the answers. | The predictions are saved to a file before the hidden part is opened, and the referee opens it, never the agent that did the work. |
| "All tests pass", because the tests were weakened. | The check names what must not change. |
| The total is right, the lines are wrong. | Check per line, per month, per row. Not only the total. |

## When no check is possible

Then the card is not ready, and the engine will say so. Make the ask smaller until something outside can check it, or put what is missing in `true_if` ("A CRM export exists") and tell the user that is the first thing to get.
