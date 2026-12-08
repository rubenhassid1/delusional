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

The plugin loads the next time Claude Code starts, or when they type `/reload-plugins`. Find the skill you just installed:

```bash
find ~/.claude/plugins -path '*delusional*' -name SKILL.md | head -1
```

Did they ask for the setup too ("then run its setup with me")? Don't make them wait for a new session: read that file, then follow `references/setup.md` next to it, now. Wherever the skill says `delusional`, run `node <that folder>/scripts/delusional.mjs`. They only asked to install? Offer the setup in one line (about 4 minutes, optional), and don't start it.

At the end, tell them to start a new session (or to type `/reload-plugins`), so that `/delusional` works from now on.

**Is this a cloud session?** Run `echo $CLAUDE_CODE_REMOTE`. If it prints `true`, this machine is thrown away when the session ends, and the plugin with it: a new session would not have `/delusional`. Say so in one line, and offer the two ways to keep it. Do the one they pick:

- **Everywhere, in 4 clicks.** They download [`delusional.zip`](https://github.com/rubenhassid1/delusional/raw/main/dist/delusional.zip). In Claude, they open Customize, then Skills, then +, then "Upload a skill", and pick the file. It then loads in every new session, cloud or not, and in the Claude app.
- **In this project.** Copy the skill folder (`plugins/delusional/skills/delusional/`) into their project as `.claude/skills/delusional/`, commit it, and open the pull request. `/delusional` works in every session of this project once that is merged. Only on their yes: it adds files to their project.

## 2. They added this repo to the end of a prompt

Read [`plugins/delusional/skills/delusional/SKILL.md`](plugins/delusional/skills/delusional/SKILL.md) and follow it on the ask they gave you, steps 0 to 11. It stops twice for them. At step 3, the form asks 4 questions: Goal, All of it, Rules, Proof. At step 8, after the page, the second form asks "Which one do I run?". Run nothing they haven't picked. Read [`references/checks.md`](plugins/delusional/skills/delusional/references/checks.md) too.

You have no engine in this case, so follow the "No Node here?" list in the skill:

- Ask the 4 questions of step 3 after the count and the guessed goal (steps 1 and 2), and before you make anything bigger.
- Check the file yourself against [`references/file.md`](plugins/delusional/skills/delusional/references/file.md), line by line. It must have a `pick`, the size you recommend.
- Write the page yourself, as your message, in the layout of [`references/page.md`](plugins/delusional/skills/delusional/references/page.md): the recommended prompt first, then the two other sizes, each in full, then why it is the ask.
- When you run a card, build the prompt in the 7 parts of step 9, with its fixed lines word for word.
- Say once, at the end, that the check was done by hand.

## 3. You are another agent, or they want the skill only

The folder `plugins/delusional/skills/delusional/` is the whole skill: `SKILL.md`, its references, 8 examples and one script with no dependencies. Copy that folder to where you read skills from. For Claude Code that is `~/.claude/skills/delusional/`.

## Working on this repo itself

The skill is `plugins/delusional/skills/delusional/`. The engine is `scripts/delusional.mjs` inside it (Node 18 or later, no dependencies, no build). `EXAMPLES.md` and `references/page.md` are written by `scripts/gallery.mjs` from the card files: never edit them by hand. Run `npm run check` before you commit. Bump `version` in both `plugin.json` and `marketplace.json` when the skill changes.
