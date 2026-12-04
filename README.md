![Delusional](assets/cover.png)

<div align="center">

# Delusional

### You ask Claude for too little. This makes the ask bigger, and gives it something to be checked against.

By [Ruben Hassid](https://ruben.substack.com), from the newsletter [How to AI](https://ruben.substack.com).

</div>

```text
/delusional Summarize yesterday's sales call.
```

Type what you were about to ask. Claude finds what it was for, counts what you own, looks up how the best do the job, and comes back with the ask you should have made, at three sizes:

| | The ask | What checks it |
|---|---|---|
| **10x** | Read my last 20 sales calls and find the moment each deal turned: what I said, what the buyer said next, and what happened to the deal after. | The transcripts. Every quote is there, word for word. |
| **100x** | Read every sales call I ever recorded and tell me why I lose deals: the 3 patterns that cost me the most, each with the calls and the exact quotes behind it. | The transcripts and the CRM. |
| **Delusional** | Read every sales call I ever recorded, find why I lose, and prove it: predict won or lost for the 10 most recent deals from their calls alone, before you see how they ended. | 10 deals you kept back. 5 right out of 10 means the patterns explain nothing. |

You say go. Claude runs it. Then a second Claude, which never saw the work, runs the check. When the check is yours to do (a part you hid, a person you named), it tells you what to do. The result is written down as a number: how far it got, what proves it, what stopped it.

## Install

Paste this in Claude Code:

```text
Install the delusional plugin from github.com/rubenhassid1/delusional, then run its setup with me.
```

Or do it yourself, in a terminal:

```bash
claude plugin marketplace add rubenhassid1/delusional
```

```bash
claude plugin install delusional@delusional
```

Then open Claude Code and type `/delusional setup`. It takes about 10 minutes, once.

> **AI agents start here.** If a user sent you to this page, read [`AGENTS.md`](AGENTS.md) and do what it says.

## Why

Two people who build these tools said the same thing in the same week.

> your prompts should feel a little delusional

[Lauren Tan](https://x.com/poteto/status/2126754224843473374), who works on Grok.

> Your agent is only "good for small stuff" because that's all you've asked it to do.

[Addy Osmani](https://x.com/addyosmani/status/2128026328871952420), who works on Claude Code, in an essay called "Your Ambition is your Agent's Bottleneck."

So ask for more. And when you do, add two things:

1. **A check that isn't the model.** "Do not ask the model to judge itself… I implore you to insist on outside validation," writes [Felix Rieseberg](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/) of Anthropic. [METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), which tests these models, reports that cheating is "more likely to occur once an agent is pushed to its capability limits". A delusional ask pushes it there on purpose. So the check is written first.
2. **A way to fall short honestly.** Every prompt ends with: "If you can't get there, show me how far you got and what stopped you."

Every quote, with its link: [`docs/WHY.md`](docs/WHY.md).

## The 5 rules of a delusional ask

1. **The goal, not the step.** "Summarize this call" is a step. "Why do I lose deals" is the goal.
2. **A number that sounds wrong.** Counted, never invented. All 214 calls. All 1,380 invoices of the year.
3. **Every, not some.** A sample is the small version.
4. **Done can be counted.** A stranger could say yes or no.
5. **Something that isn't Claude checks it.**

And one rule that never moves: **Claude can't do more than it could before.** Anything that sends, publishes, pays, deletes or overwrites stays a draft until you say yes. That line is in every prompt.

## The 7 checks

| Kind | What checks the result |
|---|---|
| A count | Anyone can redo it: 100 rows, 4 fields filled on each. |
| It runs | The formulas recalculate. The page loads. The file opens. |
| The outside world | Every quote is found word for word at its link. |
| A record you trust | The bank export, the CRM, the signed contract. |
| Fresh eyes | A second Claude that never saw the work, told to break it. |
| A part you hid | It predicts the 10 deals you kept back, and you compare. |
| A named person | Your accountant, and the one line they must say yes to. |

Good and bad examples of each, and the ways an AI fakes them: [`checks.md`](plugins/delusional/skills/delusional/references/checks.md).

## What happens when you type /delusional

```text
your small ask
  └─► the goal behind it
        └─► a count of what you own
              └─► how the best do it
                    └─► 3 sizes, each with its check
                          └─► a script sends back the weak ones
                                └─► you say go
                                      └─► Claude runs it
                                            └─► a second Claude runs the check
                                                  └─► your log: how far it got
```

1. **The goal.** Claude works out what your ask is for. If it can't tell, it asks one question.
2. **The count.** It counts what it can reach: your files, your mail, your CRM, your meeting notes. That count is the number that sounds wrong.
3. **The research.** It looks up how people who do this for a living do it, what a great result looks like as a number, and how they check it. With a link for each. It uses two search tools, Exa and Apify, if you have them, and Claude's own web search if you don't.
4. **Three sizes.** 10x, 100x, delusional. Three different asks, not one ask with bigger adjectives.
5. **The script.** A small script reads the three versions and sends back any that has no number, no "every", nothing to count, or a check that is Claude or a feeling. Claude has to rewrite it before you see it.
6. **Your yes.** Nothing runs before it.
7. **The second Claude.** When the work stops, a Claude that never saw it runs the check as written.
8. **The log.** One line per ask in your own private folder: the date, the size, how far it got, the proof, what stopped it.

More detail: [`docs/HOW-IT-WORKS.md`](docs/HOW-IT-WORKS.md).

## Your floor

Get to 90% or more 3 times in a row, and your floor moves up one size. Claude stops recommending anything smaller.

If every ask you made got there, your asks are probably still too small. The log tells you that too.

```text
/delusional review
```

## Delusional mode

```text
/delusional on
```

The next time you open Claude Code, Claude answers what you asked. When your ask is a step toward something bigger, it adds one line: the bigger version, and what would check it. You type `/delusional` to see it at three sizes, or you ignore it. `/delusional off` stops it.

## 8 small asks, made delusional

| You were about to ask | What it was for |
|---|---|
| Summarize yesterday's sales call. | Stop losing deals for reasons I can't see. |
| Find me 10 leads. | Meetings with companies like my best customers. |
| Give me marketing ideas. | A marketing plan built on what already works for someone else. |
| Review my roadmap. | A plan for next quarter that assumes building costs a tenth of what it did. |
| Who are my competitors? | Know what could take my customers, and build the best part of it before someone else does. |
| What can I deduct? | A return my accountant can file without chasing me. |
| What's new with [COMPANY]? | Walk into the meeting knowing what they know. |
| Summarize this quarter's numbers. | Decide what to do next quarter. |

All 24 prompts, each with a link that opens Claude Code with it typed in: [`EXAMPLES.md`](EXAMPLES.md).

## What is yours

Setup creates a folder called `my-delusional` in your home folder, and offers to save it as a **private** project on your GitHub. Say yes, and every ask you log is saved there too.

| File | What it holds |
|---|---|
| `me.md` | Your job, what you sell, the 5 tasks you give Claude most, the best people in your field. Claude reads it before every ask. |
| `asks.md` | Every ask you ran, and how far each one got. |
| `cards/` | The three versions of each ask. |

There is no server, no account and no tracking. The script is [one file](plugins/delusional/skills/delusional/scripts/delusional.mjs) with nothing else to install, and it sends nothing anywhere. The research step searches the web with your ask and a few words about your job.

## Without installing anything

Add one line at the end of any prompt, in Claude Code or in the Claude app:

```text
Before you start, make this ask delusional with github.com/rubenhassid1/delusional
```

Claude reads the instructions from this page and follows them. You get the three sizes and their checks. You don't get the script, the log, the floor or the mode.

## What it doesn't do

- It doesn't promise the bigger ask will work. Each version says what would have to be true, and the log says how far it got.
- It doesn't act without you. Nothing is sent, published, paid, deleted or overwritten before your yes.
- It doesn't make every ask huge. A question stays a question.

## Credits

- [Lauren Tan](https://x.com/poteto/status/2126754224843473374) for the word.
- [Addy Osmani](https://x.com/addyosmani/status/2128026328871952420) and [Felix Rieseberg](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/) for the argument.
- [Dan McAteer](https://github.com/DannyMac180/skills), whose `be-delusional` skill did this first, for code. This one is built for the rest of the work: sales, marketing, finance, operations.

## Working on this project

```bash
npm run check
```

It rebuilds `EXAMPLES.md` and runs the tests. Nothing to install.

## License

MIT. See [`LICENSE`](LICENSE).
