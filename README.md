![Delusional](assets/cover.png)

<div align="center">

# Delusional

### You ask Claude for too little. This makes the ask bigger, and makes sure it can be checked.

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

You say go. Claude runs it. A second Claude with no memory of the work runs the check, and the result is written down as a number: how far it got, what proves it, what stopped it.

> **AI agents start here.** If a user sent you to this repo, read [`AGENTS.md`](AGENTS.md) and do what it says.

---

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

## Why

Two people who build these tools said the same thing in the same week.

> your prompts should feel a little delusional

[Lauren Tan](https://x.com/poteto/status/2126754224843473374), who works on Grok.

> Your agent is only "good for small stuff" because that's all you've asked it to do.

[Addy Osmani](https://x.com/addyosmani/status/2128026328871952420), who works on Claude Code, in an essay called "Your Ambition is your Agent's Bottleneck."

So the advice is to ask for more. But a bigger ask on its own is a wish. Two things turn it into work you can trust:

1. **A check that isn't the model.** "Do not ask the model to judge itself… I implore you to insist on outside validation," writes [Felix Rieseberg](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/) of Anthropic. And [METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), which tests these models, reports that cheating is "more likely to occur once an agent is pushed to its capability limits". A delusional ask pushes it there on purpose. So the check comes first.
2. **A way to fall short honestly.** Every prompt ends with: "If you can't get there, show me how far you got and what stopped you."

The sources, with every quote and its link, are in [`docs/WHY.md`](docs/WHY.md).

## The 5 rules of a delusional ask

1. **The goal, not the step.** "Summarize this call" is a step. "Why do I lose deals" is the goal.
2. **A number that sounds wrong.** Not invented: counted. All 214 calls. Every invoice of the year.
3. **Every, not some.** A sample is the small version.
4. **Done can be counted.** A stranger could say yes or no.
5. **Something that isn't Claude checks it.**

And one rule that never moves: **bigger result, same permissions.** Anything that sends, publishes, pays or deletes stays a draft until you say yes. That line is in every prompt.

## The 7 checks

| Kind | What checks the result |
|---|---|
| A count | Anyone can redo it: 100 rows, 4 fields filled on each. |
| It runs | The formulas recalculate. The page loads. The file opens. |
| The outside world | Every quote is found word for word at its link. |
| A record you trust | The bank export, the CRM, the signed contract. |
| Fresh eyes | A new agent with no memory of the work, told to break it. |
| A part you hid | It predicts the 10 deals you kept back, and you compare. |
| A named person | Your accountant, and the one line they must say yes to. |

Good and bad examples of each, and the ways an agent fakes them: [`checks.md`](plugins/delusional/skills/delusional/references/checks.md).

## What happens when you type /delusional

```text
 your small ask ──► the goal behind it ──► count your material ──► research how the best do it
                                                                            │
      you say go ◄── three sizes, each with its check ◄── the engine refuses a wish ◄──┘
          │
          ▼
      Claude runs it ──► a fresh Claude runs the check ──► "62%, and here is what stopped it" ──► your log
```

1. **The goal.** Claude works out what your ask is for. If it can't tell, it asks one question.
2. **The count.** It counts what it can reach: your files, your mail, your CRM, your meeting notes. That count is the number that sounds wrong.
3. **The research.** A scout looks for a method, a bar and a check used by people who do this for a living, with a link for each. It uses Exa or Apify when you have them, and the built-in web search when you don't.
4. **Three sizes.** 10x, 100x, delusional. Three different asks, not one ask with bigger adjectives.
5. **The engine.** A small script reads the three cards and refuses any that has no number, no "every", nothing to count, or a check that is Claude or you. Claude can't show you a wish.
6. **Your yes.** Nothing runs before it.
7. **The referee.** When the work stops, a new agent that never saw it runs the check as written.
8. **The log.** One line per ask in your own private folder: the date, the size, how far it got, the proof, what stopped it.

More detail: [`docs/HOW-IT-WORKS.md`](docs/HOW-IT-WORKS.md).

## Your floor

After 3 asks in a row that got there at one size, that size is too small for you. Your floor moves up, and Claude stops recommending anything under it.

If every ask you ever made got there, none of them was delusional yet. The log tells you that too.

```text
/delusional review
```

## Delusional mode

```text
/delusional on
```

From your next session, Claude answers what you asked, then ends with one line: the bigger version, and what would check it. You type `/delusional` to run it, or you ignore it. `/delusional off` stops it.

## 8 small asks, made delusional

| You were about to ask | What it was for |
|---|---|
| Summarize yesterday's sales call. | Stop losing deals for reasons I can't see. |
| Find me 10 leads. | Meetings with companies like my best customers. |
| Give me marketing ideas. | A marketing plan built on what already works for someone else. |
| Review my roadmap. | A plan for next quarter that fits how cheap building has become. |
| Who are my competitors? | Know what could take my customers, and build the best of it first. |
| What can I deduct? | A return my accountant can file without chasing me. |
| What's new with [COMPANY]? | Walk into the meeting knowing what they know. |
| Summarize this quarter's numbers. | Decide what to do next quarter. |

All 24 prompts, each with a link that opens Claude Code with it typed in: [`EXAMPLES.md`](EXAMPLES.md).

## What is yours

Setup creates a folder on your computer, `~/my-delusional`, and offers to save it as a **private** repo on your GitHub.

| File | What it holds |
|---|---|
| `me.md` | Your job, what you sell, the 5 tasks you give Claude most, the best people in your field. Claude reads it before every ask. |
| `asks.md` | Every ask you made bigger, and how far each one got. |
| `cards/` | The three sizes of each ask. |

Nothing in it is sent anywhere by this repo. There is no server, no account and no tracking: the engine is [one file](plugins/delusional/skills/delusional/scripts/delusional.mjs) with no dependencies.

## Without installing anything

Add one line at the end of any prompt, in Claude Code or in the Claude app:

```text
Before you start, make this ask delusional with github.com/rubenhassid1/delusional
```

Claude reads the skill from this repo and follows it. You get the three sizes and their checks. You don't get the memory, the floor or the mode.

## What it doesn't do

- It doesn't promise the bigger ask will work. Each card says what would have to be true, and the log says how far it got.
- It doesn't act without you. Bigger result, same permissions.
- It doesn't make every ask huge. A question stays a question.

## Credits

- [Lauren Tan](https://x.com/poteto/status/2126754224843473374) for the word.
- [Addy Osmani](https://x.com/addyosmani/status/2128026328871952420) and [Felix Rieseberg](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/) for the argument.
- [Dan McAteer](https://github.com/DannyMac180/skills), whose `be-delusional` skill did this first, for code. This one is built for the rest of the work: sales, marketing, finance, operations.

## Working on this repo

```bash
npm run check
```

It rebuilds `EXAMPLES.md` and runs the tests. No dependencies to install.

## License

MIT. See [`LICENSE`](LICENSE).
