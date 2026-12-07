![Delusional](assets/cover.png)

<div align="center">

# Delusional

### You ask Claude for too little. This is a method for asking 100 times more, and for knowing if you got it.

By [Ruben Hassid](https://ruben.substack.com), from the newsletter [How to AI](https://ruben.substack.com).

</div>

```text
/delusional Summarize yesterday's sales call.
```

Type what you were about to ask. Before it makes anything bigger, Claude takes the ask apart.

**1. It asks you 4 questions.** One form, every time, with its best guesses ready to click.

| | The question | For this ask, you might answer |
|---|---|---|
| **Goal** | What is this for? | Stop losing deals for reasons I can't see. |
| **Material** | What should "all of it" cover? | Every call I recorded, and the CRM (the customer database) for won or lost. |
| **Limit** | What has stopped you from asking for the big version? | It never crossed my mind to ask about all of them at once. |
| **Proof** | What would convince you the result is right? | It predicts deals I hide from it. |

**2. It shows you the map.** Your answers, the whys behind your ask, what your ask took for granted, and the ask at three sizes, each counted in hours of work by hand.

```text
You were about to ask: "Summarize yesterday's sales call."

YOUR ANSWERS
  Goal      Stop losing deals for reasons I can't see.
  Material  Every call I recorded, and the CRM for won or lost.
  Limit     It never crossed my mind to ask about all of them at once.
  Proof     It predicts deals I hide from it.

WHY, ONE STEP UP EACH TIME
     Summarize yesterday's sales call.
   1 To remember what was said and what I promised.
   2 To know where this deal stands.
  >3 Stop losing deals for reasons I can't see.   <- the goal
   4 Win more of the deals I already have.

WHAT THE SMALL ASK TOOK FOR GRANTED
  habit One call at a time. (goes: A person reads one call in an hour. Claude can read all of them side by side.)
  habit A summary is the result. (goes: A summary is what you write when you can't keep the whole call in your head.)
  limit Only recorded calls can be read. (can be lifted: Calls with no transcript go on a "not read" list.)
  law   An open deal has no won or lost yet. (stays: Only closed deals can test a pattern.)

THE ONE LIMIT TODAY: Nobody has read all the calls side by side, so the reasons stay invisible.

THE SIZES, IN HOURS OF WORK BY HAND (ROUGH)

  1x · about 30 min · 1 call of 30 minutes
  Summarize yesterday's sales call.

  10x · about 10 h (1 day) · 20 calls x 30 min
  Read my last 20 sales calls and find the moment each deal turned: what I said, what the buyer said next, and what happened to the deal after.
  Checked by: the transcripts
  It has failed if: Fewer than 18 of the 20 quotes are found word for word in their transcript.
  For it to work: The moment a deal turns is said out loud on the call.

  100x · about 110 h (3 weeks) · 214 calls x 30 min, plus finding the patterns
  Read every sales call I ever recorded and tell me why I lose deals: the 3 patterns that cost me the most, each with the calls and the exact quotes behind it.
  Checked by: the transcripts and the CRM
  It has failed if: Any of the 3 patterns names fewer than 3 calls, or won or lost differs from the CRM on any deal.
  For it to work: I lose for a few reasons that repeat, not for a new one each time.

  delusional · about 120 h (3 weeks) · the same 214 calls, plus 10 predictions scored against the CRM
  Read every sales call I ever recorded, find why I lose, and prove it: predict won or lost for the 10 most recent deals from their calls alone, before you see how they ended.
  Checked by: the 10 deals I kept back
  It has failed if: 5 or fewer of the 10 predictions are right. That is a coin flip.
  For it to work: What decides a deal can be heard on the call, not only seen after it.

IF THE BIGGEST ONE FAILS, IT WILL BE BECAUSE
  - The patterns are so vague that they fit any deal. -> Any claim that names fewer than 3 calls is cut, and the 10 hidden deals test the rest.
  - Claude saw how the 10 deals ended before it predicted. -> The 10 deals are moved out of reach before the work starts.
  - What decides a deal is not said on the call. -> Nothing yet: it is the "for it to work" line.
```

The seller, the 214 calls and the answers in this example are made up. Yours come from your own material.

**3. You pick a size.** Claude runs it. Then a second Claude, which never saw the work, runs the check. When the check is yours to do (a part you hid, a person you named), it tells you what to do. The result is written down as a number: how far it got, what proves it, what stopped it.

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

## The method

Every step is an old idea about how to think, applied to an ask. None of them is new. The oldest is from 1637.

| Step | What Claude does | Where the idea comes from |
|---|---|---|
| **The form** | Asks what it is for, what "all" covers, what is in the way, and what would prove it. | George Pólya, *How to Solve It*: "What is the unknown?", "What are the data?", "What is the condition?" |
| **The whys** | Climbs from your ask to the goal behind it, one "why?" at a time. You pick the line. | Taiichi Ohno's five whys, at Toyota. |
| **The assumptions** | Sorts what your ask took for granted. A **law** stays. A **limit** can be lifted. A **habit** goes. | René Descartes: accept nothing as true that you don't know to be true. |
| **The one limit** | Names the single thing holding the result back today. | Eliyahu Goldratt's theory of constraints: every system has at least one. |
| **The sizes** | Counts each size in hours of work by hand, with the arithmetic. | Enrico Fermi's estimates: a rough number beats no number. |
| **The failure line** | Says, before the work, what result would count as a no. | Karl Popper: "It must be possible for an empirical scientific system to be refuted by experience." |
| **The attack** | Imagines the big ask failed and says why. Then tries to fake its own check. | Gary Klein's premortem. Goodhart's law: "When a measure becomes a target, it ceases to be a good measure". |
| **The referee** | A second Claude grades the result against the check written before the work. | The held-out test set, from machine learning. |
| **The log** | Keeps score, and raises your floor when a size has become easy for you. | George Box: "all models are wrong, but some are useful." |

And the sentence the whole thing rests on, from Pólya:

> "The more ambitious plan may have more chances of success […] provided it is not based on a mere pretension but on some vision of the things beyond those immediately present."

One call can't tell you why you lose deals. All of them can. The map is there for the second half of that sentence.

The full method is one page: 19 ideas, each with its source and what the skill does with it. Where an idea has a known weak side, the page says so. It includes the research that says big goals can backfire, and what the skill does about it. **[Read the method](plugins/delusional/skills/delusional/references/method.md).**

## The 5 rules of a delusional ask

1. **The goal, not the step.** "Summarize this call" is a step. "Why do I lose deals" is the goal.
2. **A number that sounds wrong.** Counted, never invented. All 214 calls. All 1,380 invoices of the year.
3. **Every, not some.** A sample is the small version.
4. **Done can be counted, and so can failure.** A stranger could say yes or no.
5. **The check is written before the work, and run by something that isn't Claude.**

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
  └─► a count of what you own
        └─► the form: goal, material, limit, proof
              └─► the whys, the assumptions, the one limit
                    └─► how the best do it
                          └─► 3 sizes, biggest first, each with its check and its failure line
                                └─► the attack: how it fails, how it gets faked
                                      └─► a script sends back what is weak or was skipped
                                            └─► the map, and you pick a size
                                                  └─► Claude runs it
                                                        └─► a second Claude runs the check
                                                              └─► your log: how far it got
```

1. **The count.** Claude counts what it can reach: your files, your mail, your CRM, your meeting notes. It doesn't read them yet.
2. **The form.** 4 questions, every time: goal, material, limit, proof. Claude offers 2 to 4 guesses for each. For the goal, it drafts the whys first, and its guesses are lines of that draft. You click, or you type your own.
3. **The whys.** It writes the ladder again through the goal you picked, from your ask up, and one line past it.
4. **The assumptions.** At least 3 things your ask took for granted, each one a law, a limit or a habit, each with its evidence.
5. **The one limit.** One sentence: what holds the result back today.
6. **The research.** It looks up how people who do this for a living do it, what a great result looks like as a number, and how they check it. With a link for each. It uses two search tools, Exa and Apify, if you have them, and Claude's own web search if you don't.
7. **Three sizes.** Delusional first, then 100x, then 10x. Three different asks, each with its hours by hand, its check and its failure line.
8. **The attack.** It imagines the biggest one failed and writes why. Then it tries to pass each check without doing the work, and tightens the check until that fails.
9. **The script.** A small script ("the engine" in the other pages) reads the file and sends it back if a step was skipped: a form answer missing, fewer than 3 whys, no habit found, a size with no arithmetic, no failure line, a check that is Claude or a feeling. Claude has to fix it before you see anything. The script needs Node 18. Without it, a second Claude does that check by hand, and tells you so.
10. **The map, and your pick.** Nothing runs before it.
11. **The second Claude.** When the work stops, a Claude that never saw it runs the check as written.
12. **The log.** One line per ask in your own private folder: the date, the size, how far it got, the proof, what stopped it.

More detail: [`docs/HOW-IT-WORKS.md`](docs/HOW-IT-WORKS.md).

## Your floor

Get to 90% or more 3 times in a row, at your floor or above, and your floor moves up one size. Claude stops recommending anything smaller.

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

All 8 maps and all 24 prompts, each with a link that opens Claude Code with it typed in: [`EXAMPLES.md`](EXAMPLES.md).

## What is yours

Setup creates a folder called `my-delusional` in your home folder, and offers to save it as a **private** project on your GitHub. Say yes, and every ask you log is saved there too.

| File | What it holds |
|---|---|
| `me.md` | Your job, what you sell, the 5 tasks you give Claude most, the best people in your field. Claude reads it before every ask. |
| `asks.md` | Every ask you ran, and how far each one got. |
| `cards/` | The map and the three versions of each ask. |

There is no server, no account and no tracking. The script is [one file](plugins/delusional/skills/delusional/scripts/delusional.mjs) with nothing else to install, and it sends nothing anywhere. The research step searches the web with your ask and a few words about your job.

## Without installing anything

Add one line at the end of any prompt, in Claude Code or in the Claude app:

```text
Before you start, make this ask delusional with github.com/rubenhassid1/delusional
```

Claude reads the instructions from this page and follows them. You get the 4 questions, the map, the three sizes and their checks. You don't get the script, the floor or the mode.

## What it doesn't do

- It doesn't promise the bigger ask will work. Each version says what would have to be true, and the log says how far it got.
- It doesn't act without you. Nothing is sent, published, paid, deleted or overwritten before your yes.
- It doesn't make every ask huge. A lookup or a fix is done as typed, and so is any ask when you answer "none" to the three sizes.
- It doesn't come with proof that the method as a whole beats a plain big ask. Each idea in it has a long record on its own. The 12 steps together have not been measured. Your log is the first measurement.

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
