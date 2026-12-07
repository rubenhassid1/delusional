# Setup

Run this once, with the user. It takes about 10 minutes. Do one step at a time, and say in one line what each step is for before you do it.

## 1. The memory folder

First, check that the engine runs: `node --version`. If Node is missing, say so in one line (the checks will be done by a second agent, not by a script) and go on. Offer to install Node only if they ask.

If they already did this setup on another computer and saved it to GitHub, bring it back and skip to step 4:

```bash
gh repo clone my-delusional ~/my-delusional
```

Otherwise:

```bash
delusional init
```

It creates `~/my-delusional` with `me.md` (who they are), `asks.jsonl` (every ask and how far it got), `mode` and a short `README.md`.

In a cloud session the home folder doesn't last. There, create a `.delusional` folder in the project first (`mkdir .delusional`), then run `delusional init`: the engine uses that folder when it exists. Commit it with the project only if the project is private and theirs alone. Otherwise add `.delusional/` to the project's `.gitignore` and tell them it won't outlive the session. Skip step 3 in both cases.

## 2. Who they are

`me.md` has 6 headings. Fill what you can before you ask anything: read the `CLAUDE.md` files, the folder you are in, and the list of apps connected to this session.

Then ask only for what is still empty, one question at a time, with choices they can click where that is possible. 5 questions at most:

1. What is your job, in one line?
2. What do you sell, and to whom?
3. What are the 5 things you ask Claude for most often?
4. Who are the best people in your field? Names or companies.
5. When a result is great here, what does it look like? One example.

Write their answers in their own words. Show them `me.md` and ask if it is true.

## 3. Keep it private, and keep it

Ask: "Do you want this folder saved as a private repo on your GitHub, so it follows you to another computer?"

Only on yes, and only if `gh auth status` says they are signed in:

```bash
d="$(delusional home)" && [ -n "$d" ] && cd "$d" && git init -q && git add . && git commit -q -m "My delusional asks" && gh repo create my-delusional --private --source . --push
```

From then on, the skill commits and pushes this folder after every ask it logs.

Private, always. `me.md` and `asks.md` describe their work. If `gh` is missing or signed out, skip this and say the folder lives on this computer only.

## 4. The research tools

The skill works with the built-in web search. Two tools make the research better. Check which are already connected, then offer the missing ones. Install only on yes.

**Exa**, to find how the best do a job. It works with no key, with rate limits.

```bash
claude plugin install exa@claude-plugins-official
```

**Apify**, to read what the best in their field post, and what got the most reactions. It needs a free Apify account, and runs are billed to that account.

```text
/plugin marketplace add apify/apify-claude-code-plugin
/plugin install apify@apify
/reload-plugins
```

The three Apify lines are typed by the user, in Claude Code. A plugin installed from the shell loads the next time Claude Code starts, or after `/reload-plugins`.

In the Claude apps, both are also in Customize > Connectors.

Never ask for a key in the chat. If a tool wants one, it opens its own sign-in page.

## 5. Show it on one of their own asks

Take the first of "the 5 tasks I give Claude most" from `me.md`. Run the skill on it through the page in step 7: the form, then the page with its three sizes. Skip the second form, and stop. Don't run any of them. This is so they see their own work at three sizes.

## 6. The mode

Ask: "Do you want me to end every small ask with the bigger one? You can switch it off with /delusional off."

On yes: `delusional mode on`. It starts with their next session.

## Then say, in 3 lines

- Where the memory folder is, and whether it is on GitHub.
- Which research tools are connected.
- "Start a new session, then type /delusional and what you were about to ask." (A plugin installed during this session loads in the next one.)
