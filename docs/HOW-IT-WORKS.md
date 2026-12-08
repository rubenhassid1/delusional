# How it works

## The parts

```text
plugins/delusional/
  .claude-plugin/plugin.json     the plugin
  hooks/                         delusional mode: one sh script, run when a session starts
  skills/delusional/
    SKILL.md                     what Claude follows
    references/method.md         the method: 27 ideas, where each comes from, what the skill does with it
    references/file.md           every field of the file, and what the engine refuses
    references/page.md           the page the person sees, for one example
    references/setup.md          the first 10 minutes
    references/checks.md         the 7 checks, and how an agent fakes each
    references/scout.md          the brief for the research agent
    references/referee.md        the brief for the agent that grades the result
    examples/                    8 small asks, each with its thinking and three sizes
    scripts/delusional.mjs       the engine: one file, no dependencies
```

The skill folder is self-contained. It works as a Claude Code plugin, or copied alone into a skills folder.

## What the person sees

Four things, in this order:

1. **A form**, within seconds of their ask. 4 questions, with Claude's guesses to click.
2. **One page.** The ask to make instead, in full, ready to paste. Under it, the two other sizes, in full too. Under them, why it is the ask.
3. **A second form.** Which one to run, or just the prompts.
4. **The result.** What matters most for their goal, with what they didn't ask on top. Then how far it got, what proves it, what stopped it.

The 4 questions of the first form, always in this order:

| Header | The question | What it becomes |
|---|---|---|
| Goal | What is this for? | The `goal` of all three cards, word for word. |
| All of it | What should "all of it" cover? | The `number` and `scope` of the two biggest cards. |
| Rules | What must stay true, whatever I do? Several answers are allowed, and "none" is fine. | The `rules` line of every card. |
| Proof | What would convince you the result is right? | The check of the `delusional` card. |

## The steps

These are the steps in [SKILL.md](../plugins/delusional/skills/delusional/SKILL.md), by number:

```text
0   Read the memory               who they are, their asks so far, their floor
1   Count what there is           files and apps Claude can reach, counted
2   Guess the goal                ask "why?" of the small ask, 3 to 5 times
3   The form                      the 4 questions above. Claude stops until they answer
4   Take the small ask apart      what it took for granted, the one thing in the way, the research
5   Write the three sizes         biggest first, each with its hours, failure line and "for it to work" line
6   Attack it                     how it would fail, how it would be faked, and which size Claude would run
7   Check, then show the page     delusional lint, then delusional show
8   The second form               delusional form: "Which one do I run?"
9   Run it                        the prompt in 7 parts, run here
10  Let someone else grade it     a new agent runs the check
11  Write it down                 delusional log
```

The sizes are defined by what is removed from the small ask. `10x`: the first habit is gone. `100x`: every habit is gone. `delusional`: every habit and every limit that can be lifted are gone. Only the laws and the person's rules stay.

## Why there is an engine at all

A model asked "did you think this through, and is the ask big enough and checkable?" will say yes to its own work. So that question is answered by a script, the engine.

```bash
node plugins/delusional/skills/delusional/scripts/delusional.mjs lint plugins/delusional/skills/delusional/examples/lost-deals.json
```

```text
10x         READY
100x        READY
delusional  READY
REWRITE READY
```

The skill shows you no page until the last line says `REWRITE READY`.

With no Node on the computer, the skill works without the engine. Claude checks the file against [references/file.md](../plugins/delusional/skills/delusional/references/file.md) by hand, line by line, or gives it to a separate agent that has seen nothing else. It writes the page itself, in the layout of [references/page.md](../plugins/delusional/skills/delusional/references/page.md), and says once, at the end, that the check was done by hand.

## A file: the thinking and three cards

```json
{ "map": { ... }, "cards": [ { "size": "10x" }, { "size": "100x" }, { "size": "delusional" } ] }
```

`map` is the field name for the thinking. The person never sees the file. They see the page that `delusional show` prints from it.

## The thinking (`map`)

The thinking is written down so it can be checked and shown. Three cards with no `map` are refused: the thinking was skipped.

```json
{
  "form": {
    "goal": "Stop losing deals for reasons I can't see.",
    "material": "Every call I recorded, and the CRM for won or lost.",
    "rules": "Nothing leaves this folder. No customer is contacted.",
    "proof": "It predicts deals I hide from it."
  },
  "whys": [
    "To remember what was said and what I promised.",
    "To know where this deal stands.",
    "Stop losing deals for reasons I can't see.",
    "Win more of the deals I already have."
  ],
  "assumptions": [
    { "assumed": "One call at a time.", "kind": "habit", "because": "A person reads one call in an hour. Claude can read all of them side by side." },
    { "assumed": "Only recorded calls can be read.", "kind": "limit", "because": "Calls with no transcript go on a \"not read\" list." },
    { "assumed": "An open deal has no won or lost yet.", "kind": "law", "because": "Only closed deals can test a pattern." }
  ],
  "constraint": "Nobody has read all the calls side by side, so the reasons stay invisible.",
  "sizes": {
    "1x": { "hours": 0.5, "basis": "1 call of 30 minutes" },
    "10x": { "hours": 10, "basis": "20 calls x 30 min" },
    "100x": { "hours": 110, "basis": "214 calls x 30 min, plus finding the patterns" },
    "delusional": { "hours": 120, "basis": "the same 214 calls, plus 10 predictions scored against the CRM" }
  },
  "premortem": [
    { "reason": "The patterns are so vague that they fit any deal.", "answer": "Any claim that names fewer than 3 calls is cut, and the 10 hidden deals test the rest." },
    { "reason": "What decides a deal is not said on the call.", "answer": "Nothing yet: it is the \"for it to work\" line." }
  ],
  "pick": "delusional"
}
```

`form.material` holds the answer to "All of it". `pick` is the size the page shows first: the delusional one, unless its check can't be run this week, and never under the person's floor.

| It refuses the thinking when | Because |
|---|---|
| one of the form's 4 answers is missing or a placeholder, or the goal there is not the goal on the cards ("none" is a full answer to Rules) | The form is shown every time. Each answer is in the file in the person's words, or marked "assumed: " when they skipped the form. That mark goes in `map.form` only. |
| `whys` has fewer than 3 lines, two that say the same, one under 3 words, or one that repeats the small ask | Each "why?" has to go one step up. |
| the `goal` on the cards is not one of the `whys` | The goal is the line the person picked, word for word. |
| there are fewer than 3 `assumptions`, two that say the same, a kind is not `law`, `limit` or `habit`, or a "because" is under 3 words | Nothing is taken for granted without its evidence. |
| no assumption is a `habit` | Then nothing in the small ask can go, and there is nothing to make bigger. |
| `constraint` is missing | A big ask is aimed at the one thing in the way. |
| a size has no `hours` (a number, from 0.05 to 20,000), a `basis` has no number, a size is no more hours than the one before, or the biggest is under 2 times the small ask | The sizes are measured, and they go up. |
| `premortem` has fewer than 2 reasons, two that say the same, or a reason with no answer ("nothing yet" is an answer) | It has to be attacked before it is shown. |
| `pick` is not `10x`, `100x` or `delusional` | The page shows the recommended size first, so there has to be one. |

It adds a note, and lets the file pass, when every assumption is called a habit, when the whys stop at the goal, and when the biggest size is under 100 times the small ask in hours.

A file with one card and no `map` is checked as a card (`CARD READY`). `REWRITE READY` is only said of a whole file: the thinking and three cards. `show`, `form`, `render` and `log` refuse a file that isn't ready.

## The page

`delusional show <file>` prints the page. It is Markdown (plain text with simple marks for headings and tables), and Claude writes it out as its own message, because the person can't see what a command prints. In this order:

1. **Ask this instead.** The size in `pick`, with its hours by hand, and its full prompt in a block that can be copied. Then its "For it to work" line.
2. **Why this is the ask.** The whys, with the goal marked. A table of what the small ask took for granted, and what happens to each. The one thing in the way today. How it would fail, and what in the card answers each reason. What the person said in the form.
3. **The other sizes.** The two other prompts, each in full and ready to copy, biggest first, with their hours by hand. They come right after the first prompt, before the reasons.

`delusional map <file>` still works, as another name for `show`. A full example is in [references/page.md](../plugins/delusional/skills/delusional/references/page.md), and more are in [`EXAMPLES.md`](../EXAMPLES.md). The reasons for each part are in [the method](../plugins/delusional/skills/delusional/references/method.md).

Right after the page comes the second form, "Which one do I run?". `delusional form <file>` writes it, so Claude only has to pass it on. Its options: the size shown first on the page, then the two others, then "Just the prompts". Each size shows the 4 parts that differ as a preview. Nothing runs until the person picks.

## A card

Each size of the ask is a card:

```json
{
  "small": "Summarize yesterday's sales call.",
  "goal": "Stop losing deals for reasons I can't see.",
  "size": "100x",
  "ask": "Read every sales call I ever recorded and tell me why I lose deals: the 3 patterns that cost me the most, each with the calls and the exact quotes behind it.",
  "number": "every call, and the 3 patterns that cost the most",
  "scope": "every call, not a sample",
  "done": "A table of every call, and a one-page answer to \"why do I lose?\" where every claim names its calls. Every call with no transcript is on a \"not read\" list.",
  "check": {
    "kind": "record",
    "by": "the transcripts and the CRM",
    "how": "Every quote is in its transcript word for word. Won or lost matches the CRM for every deal. Any claim that names fewer than 3 calls is cut."
  },
  "fails_if": "Any of the 3 patterns names fewer than 3 calls, or won or lost differs from the CRM on any deal.",
  "true_if": "I lose for a few reasons that repeat, not for a new one each time.",
  "rules": "Nothing leaves this folder. No customer is contacted.",
  "sources": [{ "url": "https://github.com/anthropics/knowledge-work-plugins", "why": "Anthropic's sales plugin, win-loss-review skill" }]
}
```

`rules` is the person's answer to the third question. Leave it out when they said "none".

## What the engine refuses in a card

| It refuses a card when | Because |
|---|---|
| `goal` is the small ask again | Nobody asked what it was for. |
| `ask` is the small ask again, or the small ask with words added | Nothing got bigger. |
| `ask` is over 90 words | The size is in the goal, not in the word count. |
| `ask` lists steps ("1.", "First… Then…") | Give the goal. Claude finds the way. |
| `number` has no number and no "every" | "A lot" is not a number that sounds wrong. |
| `scope` has no "every", "all" or "each" | Some is the small version. |
| `done` can't be counted | A stranger must be able to say yes or no. |
| `check.kind` is not one of the 7 | See the 7 checks. |
| `check.by` is "you", "Claude", "the team", "someone", "the team's gut feeling", "double-check" | The model doesn't grade itself, and neither does a feeling. A different agent that never saw the work is fine. |
| `check.how` is under 5 words, asks Claude or a feeling to judge, or gives no number and no yes or no | A stranger must be able to run it and get an answer. |
| `fails_if` is missing, can't be counted, or repeats `done` | If no result would count as a no, the result can't be trusted as a yes. |
| `true_if` is missing | Every big ask rests on something. Say what. |
| the file holds 2 cards, two cards of one size, the same ask twice, two different small asks or two different goals | Three sizes means three asks, from one small ask, for one goal. |

A card with no `sources` passes, with a note: the rewrite comes from memory, not from research.

The engine reads English. It matches words, so it can be fooled by someone who tries. It is there to stop a model from showing you a wish by accident, and the second agent in step 10 is there for the rest.

## The prompt

`render` turns a card into the prompt Claude runs. Always the same 7 parts:

```text
<the ask>

Done means: <done>

The check is <who or what checks>, never your opinion or mine: <how>

It has failed if: <fails_if>

I'm giving you the goal, not the steps. Find the way yourself, and use everything you have: more agents, code, the web, and the time it takes. Go through all of it, not a sample. And tell me what I didn't think to ask: what you found that matters most for this, biggest first, with its numbers.

Whatever you do: <rules>. Anything that sends, publishes, pays, deletes or overwrites stays a draft until I say yes.

If you can't get there, show me how far you got and what stopped you.
```

When a card has no `rules`, the sixth part starts at "Anything that sends". It also prints a link, `https://claude.ai/code?prompt=...`, that opens Claude Code with the prompt typed in. The link never sends it. With no `--size`, `render` prints all three prompts.

## The log, and the floor

The second agent answers in 5 lines: how far, what proves it, what stopped it, `WRONG` (a sentence its own count doesn't support) and `MISSED` (something that matters for the goal and is not in the result). Claude then fixes each `WRONG` sentence and goes to get what was `MISSED`. The lines are saved to a file as they came, and the engine reads the file:

```text
REACH: 62
PROOF: 132 of 214 calls read, every quote found in its transcript
STOPPED: 82 calls have no transcript
```

```bash
delusional log cards.json --size 100x --result result.txt
```

The engine refuses a log line for a card that fails `lint`, one with no proof, one under 90% that doesn't say what stopped it, and the same ask twice on the same day (unless you add `--again`).

`reach` is how far the work got, from 0 to 100, as measured by the check. 90 or more counts as "got there".

Your **floor** is the size Claude won't recommend under. It starts at 10x. 3 asks in a row that got there, at your floor or above, move it up one size. An ask that falls short breaks the row. An ask smaller than your floor, or one graded by the same agent that did the work ("not refereed"), doesn't count either way. The floor never moves down.

`score` also says two things nobody likes to hear:

- "Every ask got there. That usually means the asks are still too small."
- "Your last 3 asks stopped early. Read what stopped them: it is usually the material or the check, not the size."

`asks.md` is written from `asks.jsonl` at every log. Edit `asks.jsonl`, never `asks.md`. A line the engine can't read is left out and counted, never deleted.

## Where the memory lives

In this order:

1. The folder in `DELUSIONAL_HOME`, if it is set.
2. The nearest `.delusional` folder, from the folder you are in up to the top. Use this in cloud sessions, where the home folder doesn't last.
3. `~/my-delusional`.

## Delusional mode

`delusional mode on` writes `on` in the `mode` file of the memory folder. When a Claude Code session starts, the plugin's hook (a small script Claude Code runs on its own) reads that file. If it says `on`, it gives Claude 5 lines of instruction. If not, it prints nothing.

The hook is [one short sh script](../plugins/delusional/hooks/mode.sh). It reads one file and never writes.

## All the commands

```text
delusional lint <file.json>       Was the thinking done, and can each ask be checked?
delusional show <file.json>       The page: the ask to make instead, the other sizes, why. (map is another name for it.)
delusional form <file.json>       The second form, ready to pass to the form tool.
delusional render <file.json> --size 100x
delusional log <file.json> --size 100x --result result.txt
delusional score                  Your asks so far, and your floor.
delusional checks                 The 7 kinds of outside check.
delusional assumed                The 3 kinds of thing a small ask takes for granted.
delusional init                   Create the memory folder.
delusional home                   Print the memory folder.
delusional mode on|off|status
```
