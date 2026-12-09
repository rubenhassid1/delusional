![Delusional](assets/cover.png)

<div align="center">

# Delusional

### You ask Claude for too little. Type what you were about to ask, answer 4 questions, and get the ask you should have made.

By [Ruben Hassid](https://ruben.substack.com), from the newsletter [How to AI](https://ruben.substack.com).

</div>

```text
/delusional Summarize yesterday's sales call.
```

You type what you were about to ask. You answer 4 questions by clicking. You get the ask you should have made, written out and ready to run, with a way to check the result that isn't Claude's own opinion.

## Install

| Where you use Claude | What to do |
|---|---|
| **Claude Code** (terminal, desktop app or web) | Paste this in Claude Code: `Install the delusional plugin from github.com/rubenhassid1/delusional` |
| **The Claude app** (claude.ai and the desktop chat) | Download [`delusional.zip`](https://github.com/rubenhassid1/delusional/raw/main/dist/delusional.zip). In Claude, open Customize, then Skills, then +, then "Upload a skill", and pick the file. |
| **Codex, Cursor, Gemini CLI and other agents** | `npx skills add rubenhassid1/delusional -g` |

Then type `/delusional` and what you were about to ask. That is all you need.

Use Opus 5.5 if you have it. In the tests below it scored 87 of 100 with Opus and 80 with Sonnet.

<details><summary>Claude Code, by hand</summary>

```bash
claude plugin marketplace add rubenhassid1/delusional
```

```bash
claude plugin install delusional@delusional
```

</details>

`/delusional setup` is optional. It takes about 4 minutes, once: Claude learns your job, creates a private folder that remembers your asks, and offers two search tools for the research step (one of them, Apify, needs an account and bills what it runs: it never runs without your yes).

**In a cloud session** (Claude Code on the web, or a cloud environment in the desktop app), a plugin installed in one session is gone in the next. Use the second line of the table there: a skill you upload in Customize loads in every session.

> **AI agents start here.** If a user sent you to this page, read [`AGENTS.md`](AGENTS.md) and do what it says.

## What you see

**1. A form, within seconds.** 4 questions, every time, with Claude's best guesses ready to click. You can always type your own answer.

| | The question | For this ask, you might answer |
|---|---|---|
| **Goal** | What is this for? | Stop losing deals for reasons I can't see. |
| **All of it** | What should "all of it" cover? | Every call I recorded, and the CRM (the customer database) for won or lost. |
| **Rules** | What must stay true, whatever I do? | Nothing leaves this folder. No customer is contacted. |
| **Proof** | What would convince you the result is right? | It predicts deals I hide from it. |

**2. One page.** The ask to make instead comes first, in full, ready to copy. Under it, the two other sizes, in full too. Under them, why it is the ask.

<!-- page:start -->
> **You were about to ask:** Summarize yesterday's sales call.
> That is about 30 min of work by hand: 1 call of 30 minutes.
>
> ### Ask this instead
>
> **Delusional** · about 120 h (3 weeks) of work by hand (214 calls x 30 min, plus the patterns and 10 predictions scored against the CRM) · about 240 times your ask
>
> ```text
> Read every sales call I ever recorded, find why I lose, and prove it: predict won or lost for
> the 10 most recent deals from their calls alone, before you see how they ended.
>
> Done means: The patterns, each with its calls and quotes, and 10 predictions written down before
> the outcomes are shown.
>
> The check is the 10 deals I kept back, never your opinion or mine: You write won or lost for
> each of the 10 from the transcript alone. Then I open the CRM. The score is how many of the 10
> you got right, and 5 of 10 means the patterns explain nothing.
>
> It has failed if: 5 or fewer of the 10 predictions are right. That is a coin flip.
>
> I'm giving you the goal, not the steps. Find the way yourself, and use everything you have: more
> agents, code, the web, and the time it takes. Go through all of it, not a sample. And tell me
> what I didn't think to ask: what you found that matters most for this, biggest first, with its
> numbers.
>
> Whatever you do: Nothing leaves this folder. No customer is contacted. Anything that sends,
> publishes, pays, deletes or overwrites stays a draft until I say yes.
>
> If you can't get there, show me how far you got and what stopped you.
> ```
>
> **For it to work:** What decides a deal can be heard on the call, not only seen after it.
>
> ### The other sizes
>
> **100x** · about 110 h (3 weeks) of work by hand (214 calls x 30 min, plus finding the patterns)
>
> ```text
> Read every sales call I ever recorded and tell me why I lose deals: the 3 patterns that cost me
> the most, each with the calls and the exact quotes behind it.
>
> Done means: A table of every call, and a one-page answer to "why do I lose?" where every claim
> names its calls. Every call with no transcript is on a "not read" list.
>
> The check is the transcripts and the CRM, never your opinion or mine: Every quote is in its
> transcript word for word. Won or lost matches the CRM for every deal. Any claim that names fewer
> than 3 calls is cut.
>
> It has failed if: Any of the 3 patterns names fewer than 3 calls, or won or lost differs from
> the CRM on any deal.
>
> I'm giving you the goal, not the steps. Find the way yourself, and use everything you have: more
> agents, code, the web, and the time it takes. Go through all of it, not a sample. And tell me
> what I didn't think to ask: what you found that matters most for this, biggest first, with its
> numbers.
>
> Whatever you do: Nothing leaves this folder. No customer is contacted. Anything that sends,
> publishes, pays, deletes or overwrites stays a draft until I say yes.
>
> If you can't get there, show me how far you got and what stopped you.
> ```
>
> **10x** · about 10 h (1 day) of work by hand (20 calls x 30 min)
>
> ```text
> Read my last 20 sales calls and find the moment each deal turned: what I said, what the buyer
> said next, and what happened to the deal after.
>
> Done means: A table of 20 calls: the date, the buyer, won or lost, the moment it turned, the
> quote.
>
> The check is the transcripts, never your opinion or mine: Every quote in the table is in its
> transcript word for word, and I can find it from the call and the minute you give.
>
> It has failed if: Fewer than 18 of the 20 quotes are found word for word in their transcript.
>
> I'm giving you the goal, not the steps. Find the way yourself, and use everything you have: more
> agents, code, the web, and the time it takes. Go through all of it, not a sample. And tell me
> what I didn't think to ask: what you found that matters most for this, biggest first, with its
> numbers.
>
> Whatever you do: Nothing leaves this folder. No customer is contacted. Anything that sends,
> publishes, pays, deletes or overwrites stays a draft until I say yes.
>
> If you can't get there, show me how far you got and what stopped you.
> ```
>
> ### Why this is the ask
>
> **What your ask is for.** Each line is the reason for the one before it.
>
> 1. To remember what was said and what I promised.
> 2. To know where this deal stands.
> 3. **Stop losing deals for reasons I can't see.** ← your goal
> 4. Win more of the deals I already have. *(left for later)*
>
> **What your ask took for granted.**
>
> | | Your ask assumed | What happens to it |
> |---|---|---|
> | Habit | One call at a time. | It goes. A person reads one call in an hour. Claude can read all of them side by side. |
> | Habit | A summary is the result. | It goes. A summary is what you write when you can't keep the whole call in your head. |
> | Limit | Only recorded calls can be read. | It can be lifted. Calls with no transcript go on a "not read" list. |
> | Law | An open deal has no won or lost yet. | It stays. Only closed deals can test a pattern. |
>
> **The one thing in the way today.** Nobody has read all the calls side by side, so the reasons stay invisible.
>
> **If it fails, it will be because:**
>
> - The patterns are so vague that they fit any deal. → Any claim that names fewer than 3 calls is cut, and the 10 hidden deals test the rest.
> - Claude saw how the 10 deals ended before it predicted. → The 10 deals are moved out of reach before the work starts.
> - What decides a deal is not said on the call. → Nothing yet: it is the "for it to work" line.
<!-- page:end -->

The seller, the 214 calls and the answers in this example are made up. Yours come from your own material.

**3. A second form.** "Which one do I run?" The size Claude recommends comes first, then the two others, then "Just the prompts" if you would rather paste them in a new chat yourself.

**4. The result.** Claude runs the size you picked, and starts its answer with what matters most for your goal, including what you didn't ask. Then a second Claude, which never saw the work, runs the check. When the check is yours to do (a part you hid, a person you named), it tells you what to do. The result is written down as a number: how far it got, what proves it, what stopped it.

<!-- results:start -->
## Does it work?

It was tested on 18 made-up workspaces: a dental practice's appointments, a law firm's time sheets, an estate agent's listings. Each folder has 5 to 7 facts planted in it that matter to its owner. The owner types one small ask, 4 different ways, and a grader counts the planted facts each answer found.

**Claude agents did all of it**: they made the folders, did the work, answered the forms and graded. No person ran these, and no real company is in them.

On 6 workspaces the skill was never tuned on (until its last version: see below):

| Asked as | Planted facts found, of 100 | Minutes |
|---|---|---|
| The small ask, as typed | 4 | 0.5 |
| + "Go 100 times bigger, and do everything in your power." | 10 | 1.2 |
| + the goal, in one line | 43 | 0.9 |
| `/delusional` + the small ask, first run | **86** | 5.1 |
| `/delusional` + the small ask, second run | **82** | 5.6 |
| `/delusional`, version 0.4.8, 2 runs | **67** and **74** | 4.5 and 5.0 |
| `/delusional`, the version here, 3 runs | **76**, **80** and **85** | 6.4, 5.2 and 5.0 |

Those are with Sonnet doing the work. With Opus 5.5, on 2 runs: **89** and **86** for the skill in 7.5 minutes, 72 and 62 for the goal in one line in under 2 minutes.

One of the 6. An estate agent types "Write the listing for 14 Elm Road." The plain ask writes the listing. The skill asks 4 questions, then writes and runs this:

> Find the cause of stalled listings across all 160 listings, 2,154 enquiries, 179 price cuts, 431 valuations, 282 local sales and 59 viewing notes. Say what it costs us, what to change, and which portal earns its £1,790 a month. Then give the Hadleys the evidence on price, a plan for 14 Elm Road, and its listing.

It came back with the listing, and with what nobody asked for. 68 of the 160 homes went on more than 5% above the agency's own valuation, and took a median of 146 days to sell against 31.5. 21 viewing notes said the home looked bigger online, all of them on homes photographed in-house. One portal brings half the enquiries, but 4.3% of them turn into a viewing, against 21.4% on the other, and it costs £1,150 a month against £640. The second Claude that checked the work found one more thing it had missed (valuation reports sent late lose the seller). The ask had said that a missing finding is a failure, so the run was scored 50%, and said so.

Where it loses, in short:

- It takes 5 to 6 minutes with Sonnet, 7 to 8 with Opus, and 5 answers. A plain ask takes under 2 minutes.
- The first version tested (0.3.0) barely beat "state your goal in one line": 43 against 39, and each was best on 3 workspaces. It made the thing asked for bigger, and missed the goal. The skill was rewritten from that result.
- It makes more false claims than a plain ask, and about as many as stating the goal. Per run here: 0.2 for the plain ask, 0.7 for the goal, 0.5 then 0.3 for the skill (3 of its 6 runs had one, then 2 of 6; 0.4.8: 1 of 6, then 2 of 6; the version here: 1 of 6, 3 of 6, then 2 of 6, so one run in 3).
- **With Opus, stating the goal gets three quarters of the way.** On the 2 runs with Opus 5.5, the goal in one line scored 72 and 62 (43 with Sonnet) and the skill 89 and 86. Of 12 pairs, the skill was ahead on 6, tied on 5 and behind on 1.
- It doesn't win every time. On the second run, stating the goal beat it on 1 of the 6 workspaces and tied it on another. On the two runs of 0.4.8, stating the goal beat it on 2, then on 1. On the 3 runs of the version here, stating the goal beat it on 1 workspace twice (the sponsors) and tied it on 1 twice.
- On 3 of the first 12 workspaces, stating the goal did better. On one of them (a sales team's lost deals), it has lost or tied 4 times out of 4.
- It writes "this makes no difference" too fast. Two changes made to stop that scored worse and were taken out (the second one, on 9 December: 55 against 60, and more false claims, not fewer). That weakness is still there.
- **A change made for readability cost 10 to 15 points, and it shipped for a day.** Version 0.4.8 scored 67 and 74, against 86 and 82. Shorter labels in the form had turned "No leaver is named in the ad" into "No names", and the answer then hid who was behind a finding. 0.4.9 fixes that: the version here scored 76, 80 and 85 on 3 runs, 80 on average. That fix was made by reading 2 of the 6 workspaces, so they no longer count as never tuned on; on the 4 others alone it averages 78, against 83 and 82 before.

All of it, with every run and what these numbers can't show: **[RESULTS.md](evals/RESULTS.md)** · **[the 18 runs](evals/RUNS.md)** · [how the test is built](evals/README.md).
<!-- results:end -->

## Why

Two people who build these tools said the same thing in the same week.

> your prompts should feel a little delusional

[Lauren Tan](https://x.com/poteto/status/2126754224843473374), who works on Grok.

> Your agent is only "good for small stuff" because that's all you've asked it to do.

[Addy Osmani](https://x.com/addyosmani/status/2128026328871952420), who works on Claude Code, in an essay called "Your Ambition is your Agent's Bottleneck."

So ask for more. And when you do, add three things:

1. **A check that isn't the model.** "Do not ask the model to judge itself… I implore you to insist on outside validation," writes [Felix Rieseberg](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/) of Anthropic. [METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), which tests these models, reports that cheating is "more likely to occur once an agent is pushed to its capability limits". A delusional ask pushes it there on purpose. So the check is written first.
2. **The goal, and no steps.** "Give the agent the bigger goal, guardrails, and a clear definition of done. Don't script the steps," writes Osmani. Every prompt says it: "Find the way yourself, and use everything you have."
3. **A way to fall short honestly.** Every prompt ends with: "If you can't get there, show me how far you got and what stopped you."

Every quote, with its link: [`docs/WHY.md`](docs/WHY.md).

## The method

Every step is an old idea about how to think, applied to an ask. None of them is new. The oldest is from 1637.

| Step | What Claude does | Where the idea comes from |
|---|---|---|
| **The form** | Asks what it is for, what "all" covers, what must stay true, and what would prove it. | George Pólya, *How to Solve It*: "What is the unknown?", "What are the data?", "What is the condition?" |
| **The whys** | Climbs from your ask to the goal behind it, one "why?" at a time. You pick the line. | Taiichi Ohno's five whys, at Toyota. |
| **The assumptions** | Sorts what your ask took for granted. A **law** stays. A **limit** can be lifted. A **habit** goes. | René Descartes: accept nothing as true that you don't know to be true. |
| **The one thing in the way** | Names the single thing holding the result back today. | Eliyahu Goldratt's theory of constraints: every system has at least one. |
| **The sizes** | Counts each size in hours of work by hand, with the arithmetic. | Enrico Fermi's estimates: a rough number beats no number. |
| **The way** | Gives the goal and the check, and leaves the method to Claude. | Mission command: say the result and the reason, leave the choice of method. |
| **The failure line** | Says, before the work, what result would count as a no. | Karl Popper: "It must be possible for an empirical scientific system to be refuted by experience." |
| **The attack** | Imagines the big ask failed and says why. Then tries to fake its own check. | Gary Klein's premortem. Goodhart's law: "When a measure becomes a target, it ceases to be a good measure". |
| **The referee** | A second Claude grades the result against the check written before the work. | The held-out test set, from machine learning. |
| **The log** | Keeps score, and raises your floor when a size has become easy for you. | George Box: "all models are wrong, but some are useful." |

And the sentence the whole thing rests on, from Pólya:

> "The more ambitious plan may have more chances of success […] provided it is not based on a mere pretension but on some vision of the things beyond those immediately present."

One call can't tell you why you lose deals. All of them can. The page is there for the second half of that sentence.

The full method is one page: 27 ideas, each with its source and what the skill does with it. Where an idea has a known weak side, the page says so. It includes the research that says big goals can backfire, and what the skill does about it. **[Read the method](plugins/delusional/skills/delusional/references/method.md).**

## The 5 rules of a delusional ask

1. **The goal, not the step.** "Summarize this call" is a step. "Summarize all 214 calls" is the same step, 214 times. "Why do I lose deals" is the goal, and the ask is for its answer.
2. **Every, not some.** Counted, never invented: all 214 calls, all 1,380 invoices of the year. A sample is the small version.
3. **A bar that sounds wrong.** The result at the level of the best there is, as a number: "every page loads in under 1 second", "9 of 10 predictions right". It comes from research or from arithmetic, never from thin air.
4. **Proof, not opinion.** Done can be counted, and so can failure. The check is written before the work, and run by something that isn't Claude.
5. **The way is Claude's to find.** The prompt gives the goal and the check, never the steps. It says: use everything you have, go through all of it, and tell me what I didn't think to ask.

And one rule that never moves: **Claude can't do more than it could before.** Anything that sends, publishes, pays, deletes or overwrites stays a draft until you say yes. That line is in every prompt.

Every prompt has the same 7 parts:

```text
<the ask>

Done means: <what done looks like, counted>

The check is <what or who checks>, never your opinion or mine: <how>

It has failed if: <the result that would be a no>

I'm giving you the goal, not the steps. Find the way yourself, and use everything you have: more agents, code, the web, and the time it takes. Go through all of it, not a sample. And tell me what I didn't think to ask: what you found that matters most for this, biggest first, with its numbers.

Whatever you do: <your rules>. Anything that sends, publishes, pays, deletes or overwrites stays a draft until I say yes.

If you can't get there, show me how far you got and what stopped you.
```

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

What you see is in bold. The rest happens between, and you never have to read it.

| | What Claude does |
|---|---|
| 1 | **Counts** what it can reach: your files, your mail, your CRM, your meeting notes. It counts files and rows. It doesn't read how things ended, so that a part can still be hidden from it later. |
| 2 | **Guesses the goal**: asks "why?" of your ask, 3 to 5 times. |
| 3 | **Shows the form.** Goal, all of it, rules, proof. Its guesses are the options. |
| 4 | **Takes your ask apart.** What it took for granted, each one a law (it stays), a limit (it can be lifted) or a habit (it goes). The one thing in the way today. And research: how the best do this job, what a great result looks like as a number, and how they check it, with a link for each. |
| 5 | **Writes three sizes, biggest first.** Delusional: every habit and every liftable limit gone. 100x: every habit gone. 10x: the first habit gone. Each asks for the goal's answer, never for a bigger pile of what you typed. Each has its hours by hand, its check and its failure line. |
| 6 | **Attacks it.** It imagines the biggest one failed and writes why. Then it tries to pass each check without doing the work, and tightens the check until that fails. |
| 7 | **Runs a script on its own work**, then **shows the page.** The script ("the engine" in the other pages) sends the file back when a step was skipped: a form answer missing, fewer than 3 whys, no habit found, a size with no arithmetic, no failure line, a check that is Claude or a feeling. |
| 8 | **Shows the second form.** Nothing runs before your pick. |
| 9 | **Runs it**, with everything it has. Words (calls, emails, notes) are read in full by several agents at once, never searched by keyword. Tables are counted by code, and every file is crossed with every other. Before it stops, it lists what matters for your goal that you didn't ask about. |
| 10 | **Hands the result to a second Claude** that never saw the work. It runs the check as written, names any sentence that says more than its count shows, then looks for what the result missed. |
| 11 | **Writes it down.** One line per ask in your own private folder: the date, the size, how far it got, the proof, what stopped it. |

The script needs Node 18, a free program many computers don't have. Without it the skill works the same: Claude checks its own file against [the same list](plugins/delusional/skills/delusional/references/file.md) by hand, and tells you so.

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

All 8 pages and all 24 prompts, each with a link that opens Claude Code with it typed in: [`EXAMPLES.md`](EXAMPLES.md).

## What is yours

Setup creates a folder called `my-delusional` in your home folder, and offers to save it as a **private** project on your GitHub. Say yes, and every ask you log is saved there too.

| File | What it holds |
|---|---|
| `me.md` | Your job, what you sell, the 5 tasks you give Claude most, the best people in your field. Claude reads it before every ask. |
| `asks.md` | Every ask you ran, and how far each one got. |
| `cards/` | The thinking and the three sizes of each ask. |

There is no server, no account and no tracking. The script is [one file](plugins/delusional/skills/delusional/scripts/delusional.mjs) with nothing else to install, and it sends nothing anywhere. The research step searches the web with your ask and a few words about your job.

## Without installing anything

Add one line at the end of any prompt, in Claude Code or in the Claude app:

```text
Before you start, make this ask delusional with github.com/rubenhassid1/delusional
```

Claude reads the instructions from this page and follows them. You get the 4 questions, the page, the three sizes and their checks. You don't get the script, the floor or the mode.

## What it doesn't do

- It doesn't promise the bigger ask will work. Each version says what would have to be true, and the log says how far it got.
- It doesn't act without you. Nothing is sent, published, paid, deleted or overwritten before your yes.
- It doesn't make every ask huge. A lookup or a fix is done as typed, and so is any ask when you type "none" at the second form.
- It doesn't come with proof on real work. On the 6 made-up workspaces it was never tuned on, it found more than a plain ask, "go 100 times bigger" and "here is my goal", in runs made and graded by Claude agents ([results](evals/RESULTS.md)). No person has been measured using it. Your log is the first real measurement.
- It isn't quick. About 5 minutes and 5 answers before you hold a result. When you can state your goal in one line and the folder is small, type the goal: in the test that got half the way in a sixth of the time.

## Credits

- [Lauren Tan](https://x.com/poteto/status/2126754224843473374) for the word.
- [Addy Osmani](https://x.com/addyosmani/status/2128026328871952420) and [Felix Rieseberg](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/) for the argument.
- [Dan McAteer](https://github.com/DannyMac180/skills), whose `be-delusional` skill did this first, for code. This one is built for the rest of the work: sales, marketing, finance, operations.

## Working on this project

```bash
npm run check
```

It rebuilds `EXAMPLES.md`, the example page and `dist/delusional.zip`, and runs the tests. Nothing to install.

## License

MIT. See [`LICENSE`](LICENSE).
