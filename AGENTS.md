# For AI agents

A user sent you here. They want their asks made bigger, with a check on each. Do the first case that fits.

## 1. They asked you to install it, and you are Claude Code

Run these two commands in the shell:

```bash
claude plugin marketplace add rubenhassid1/delusional
```

```bash
claude plugin install delusional@delusional
```

The plugin loads the next time Claude Code starts, or when they type `/reload-plugins`. Don't make them wait for that. Find the skill you just installed and follow its setup now:

```bash
find ~/.claude/plugins -path '*delusional*' -name SKILL.md | head -1
```

Read that file, then follow `references/setup.md` next to it. Wherever the skill says `delusional`, run `node <that folder>/scripts/delusional.mjs`.

At the end, tell them to start a new session (or to type `/reload-plugins`), so that `/delusional` works from now on.

## 2. They added this repo to the end of a prompt

Read [`plugins/delusional/skills/delusional/SKILL.md`](plugins/delusional/skills/delusional/SKILL.md) and follow it on the ask they gave you: steps 0 to 10, then stop for their pick, then steps 11 to 13. Read [`references/checks.md`](plugins/delusional/skills/delusional/references/checks.md) too.

You have no engine in this case, so follow the "No Node here?" list in the skill: ask the 4 questions of step 3 after the count and the ladder (steps 1 and 2) and before you make anything bigger, check the file against the two tables in step 7, and when you run a card, build the prompt in the 6 parts of step 11, with its last two lines word for word. Say once that the check was done by hand.

## 3. You are another agent, or they want the skill only

The folder `plugins/delusional/skills/delusional/` is the whole skill: `SKILL.md`, its references, 8 examples and one script with no dependencies. Copy that folder to where you read skills from. For Claude Code that is `~/.claude/skills/delusional/`.

## Working on this repo itself

The skill is `plugins/delusional/skills/delusional/`. The engine is `scripts/delusional.mjs` inside it (Node 18 or later, no dependencies, no build). `EXAMPLES.md` is written by `scripts/gallery.mjs` from the card files: never edit it by hand. Run `npm run check` before you commit. Bump `version` in both `plugin.json` and `marketplace.json` when the skill changes.
