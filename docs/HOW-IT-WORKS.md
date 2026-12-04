# How it works

## The parts

```text
plugins/delusional/
  .claude-plugin/plugin.json     the plugin
  hooks/                         delusional mode: one sh script, run when a session starts
  skills/delusional/
    SKILL.md                     what Claude follows
    references/setup.md          the first 10 minutes
    references/checks.md         the 7 checks, and how an agent fakes each
    references/scout.md          the brief for the research agent
    references/referee.md        the brief for the agent that grades the result
    examples/                    8 small asks, each at three sizes
    scripts/delusional.mjs       the engine: one file, no dependencies
```

The skill folder is self-contained. It works as a Claude Code plugin, or copied alone into a skills folder.

## Why there is an engine at all

A model asked "is this ask big enough and checkable?" will say yes to its own work. So that question is answered by a script.

```bash
node plugins/delusional/skills/delusional/scripts/delusional.mjs lint plugins/delusional/skills/delusional/examples/lost-deals.json
```

```text
10x         READY
100x        READY
delusional  READY
REWRITE READY
```

The skill doesn't show you the three asks until the last line says `REWRITE READY`.

## A card

Each size of an ask is a card:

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
  "true_if": "I lose for a few reasons that repeat, not for a new one each time.",
  "sources": [{ "url": "https://github.com/anthropics/knowledge-work-plugins", "why": "Anthropic's sales plugin, win-loss-review skill" }]
}
```

## What the engine refuses

| It refuses a card when | Because |
|---|---|
| `goal` is the small ask again | Nobody asked what it was for. |
| `ask` is over 90 words | The size is in the goal, not in the word count. |
| `ask` lists steps ("1.", "First,", "Then,") | Give the goal. Claude finds the way. |
| `number` has no number | "A lot" is not a number that sounds wrong. |
| `scope` has no "every", "all" or "each" | Some is the small version. |
| `done` can't be counted | A stranger must be able to say yes or no. |
| `check.kind` is not one of the 7 | See the 7 checks. |
| `check.by` is "you", "Claude", "a careful self-review", "double-check" | The model doesn't grade itself, and neither does a feeling. |
| `check.how` is under 5 words | A stranger must be able to run it. |
| `true_if` is missing | Every big ask rests on something. Say what. |
| two of the three cards have the same size or the same ask | Three sizes means three asks. |

A card with no `sources` passes, with a note: the rewrite comes from memory, not from research.

## The prompt

`render` turns a card into the prompt Claude runs. Always the same 5 parts:

```text
<the ask>

Done means: <done>

Check it with something that isn't you or me: <how>

I'm giving you the goal, not the steps. Find the way yourself. Anything that sends, publishes, pays or deletes stays a draft until I say yes.

If you can't get there, show me how far you got and what stopped you.
```

It also prints a link, `https://claude.ai/code?prompt=...`, that opens Claude Code with the prompt typed in. The link never sends it.

## The log, and the floor

```bash
delusional log cards.json --size 100x --reach 62 --proof "132 of 214 calls read, every quote found in its transcript" --stopped "82 calls have no transcript"
```

The engine refuses a log line with no proof, and one under 90% that doesn't say what stopped it.

`reach` is how far the work got, from 0 to 100, as measured by the check. 90 or more counts as "got there".

Your **floor** is the size Claude won't recommend under. It starts at 10x. 3 asks in a row that got there, at your floor or above, move it up one size. An ask that falls short breaks the row. The floor never moves down.

`score` also says two things nobody likes to hear:

- "Every ask got there. So none of them was delusional yet."
- "Your last 3 asks stopped early. Read what stopped them: it is usually the material or the check, not the size."

## Where the memory lives

The first that exists:

1. The folder in `DELUSIONAL_HOME`.
2. A `.delusional` folder in the project you are in. Use this in cloud sessions, where the home folder doesn't last.
3. `~/my-delusional`.

## Delusional mode

`delusional mode on` writes `on` in the `mode` file of the memory folder. When a Claude Code session starts, the plugin's hook reads that file. If it says `on`, it gives Claude 5 lines of instruction. If not, it prints nothing.

The hook is [20 lines of sh](../plugins/delusional/hooks/mode.sh). It reads one file and never writes.

## All the commands

```text
delusional lint <cards.json>      Is each rewrite a big ask that can be checked?
delusional render <cards.json> --size 100x
delusional log <cards.json> --size 100x --reach 62 --proof "..." --stopped "..."
delusional score                  Your asks so far, and your floor.
delusional checks                 The 7 kinds of outside check.
delusional init                   Create the memory folder.
delusional home                   Print the memory folder.
delusional mode on|off|status
```
