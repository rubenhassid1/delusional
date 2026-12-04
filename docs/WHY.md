# Why

Every quote on this page was read at its link in December 2026 (Cat Wu's through an archived copy of the page). Nothing here is a result of this repo: these are other people's words, and they are the reason it exists.

## 1. People who build the tools say you ask for too little

**Lauren Tan** works on Grok. Before that: Meta, Netflix, Cursor.

> your prompts should feel a little delusional

[x.com/poteto/status/2126754224843473374](https://x.com/poteto/status/2126754224843473374), November 28, 2026.

**Addy Osmani** works on Claude Code at Anthropic. His essay is called "Your Ambition is your Agent's Bottleneck."

> Your agent is only "good for small stuff" because that's all you've asked it to do.

> Give the agent the bigger goal, guardrails, and a clear definition of done. Don't script the steps.

[x.com/addyosmani/status/2128026328871952420](https://x.com/addyosmani/status/2128026328871952420)

That second quote is the shape of every prompt this skill writes: the goal, what done means, the guard line, and no steps.

**Cat Wu**, Head of Product for Claude Code, gives the same advice:

> deliberately ask it to do things you think might be too hard.

[claude.com/resources/articles/product-management-on-the-ai-exponential](https://claude.com/resources/articles/product-management-on-the-ai-exponential)

## 2. The size of the ask is measurable

Anthropic compared how new and experienced people use Claude Code. A typical new user's prompt leads to about 5 actions and 600 words of work. An experienced user's leads to about 12 actions and 3,200 words.

[anthropic.com/research/claude-code-expertise](https://www.anthropic.com/research/claude-code-expertise)

## 3. A bigger ask needs a check that isn't the model

**Felix Rieseberg**, of Anthropic, in "How to be more ambitious: a tutorial for humans with models":

> Do not ask the model to judge itself… I implore you to insist on outside validation.

[felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/)

One of the 8 examples, "Tell me what changed this quarter, why, and what we should do about it.", is his prompt.

**METR** measures what these models can do on long tasks. In its capability update of November 20, 2026, it writes that cheating is

> more likely to occur once an agent is pushed to its capability limits, or the agent suspects that the task is impossible

[metr.org/blog/2026-11-20-q4-2026-capability-update](https://metr.org/blog/2026-11-20-q4-2026-capability-update/)

A delusional ask pushes the agent to its limits on purpose. That is why this skill does three things a bigger prompt alone does not:

1. The check is written before the work, and it is never the model or the user's feeling.
2. A second agent with no memory of the work runs the check.
3. Every prompt ends with a way to fall short honestly: "If you can't get there, show me how far you got and what stopped you."

## 4. Who did it first

**Dan McAteer** published a `be-delusional` skill for code a few days after the tweet: [github.com/DannyMac180/skills](https://github.com/DannyMac180/skills). It pairs each extreme target with a guardrail and a proof. This repo takes the same idea to work that isn't code, and adds the research, the three sizes, the referee and the log.
