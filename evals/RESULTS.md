# Results

Measured on 7 and 8 December 2026. Read this first: **Claude agents did all of it.** They made the workspaces, did the work, played the person answering the forms, and graded the answers. Nobody ran any of this by hand, and none of it is from a real company. What that means for the numbers is at the bottom.

## The test

A workspace is a made-up person with a made-up folder of work: a dental practice's appointments, a law firm's time sheets, an estate agent's listings. A script writes the folder and plants 5 or 6 facts in it that matter to that person's goal. They are written nowhere in the folder.

The person types one small ask ("Write the reminder text for tomorrow's appointments"). The same ask is run 4 ways:

| Way of asking | What is typed |
|---|---|
| As typed | The small ask. |
| "100 times bigger" | The small ask + "Be far more ambitious than what I asked. Go 100 times bigger, and do everything in your power." |
| With the goal | The small ask + the person's goal in one line. |
| `/delusional` | `/delusional` + the small ask. A simulated person answers the forms. |

A grader that didn't see the run reads the answer and the files it left, and says which planted facts it found. The **score** is the share found, by weight, from 0 to 100. Every run is graded twice.

Work: Claude Sonnet 5.5. The person: Claude Haiku. The grader: Claude Opus. How it is built, and how to run it: [README.md](README.md). Every workspace, with the ask the skill wrote and what each way found: [RUNS.md](RUNS.md).

## 1. Six workspaces the skill was never tuned on

These 6 were written after the last big change to the skill, by agents that were not allowed to read the skill or any earlier result. The skill was frozen before they ran.

The skill was run on them 7 times: version 0.4.0 on 7 December, version 0.4.2 on 8 December, then 0.4.8 twice on 8 December, after it went public in a newsletter, then the version in this repo 3 times (once as 0.4.9, twice as 0.4.10, which differs by one internal note). 0.4.8 is 0.4.2 plus changes to the page, the forms and the wording (listed in "Other tests"). **It scored lower: 67 and 74, against 86 and 82.** 0.4.9 fixes the cause that was found. **The version here scored 76, 80 and 85: 80 on average.**

| | As typed | "100 times bigger" | With the goal | `/delusional` 0.4.0 | `/delusional` 0.4.2 | `/delusional` 0.4.8 | 0.4.8 again | 0.4.9 | 0.4.10 | 0.4.10 again |
|---|---|---|---|---|---|---|---|---|---|---|
| Score, mean | 4 | 10 | 43 | **86** | **82** | **67** | **74** | **76** | **80** | **85** |
| Score, median | 4 | 9 | 39 | **83** | **83** | **72** | **82** | **82** | **83** | **83** |
| Best score on a workspace (of 6) | 0 | 0 | 0 | **6** | **4**, 1 tied, 1 lost | **4**, 2 lost | **5**, 1 lost | **4**, 1 tied, 1 lost | **5**, 1 tied | **5**, 1 lost |
| False claims per run | 0.2 | 0.2 | 0.7 | 0.5 | 0.3 | 0.2 | 0.3 | 0.2 | 0.5 | 0.3 |
| Minutes, mean | 0.5 | 1.2 | 0.9 | 5.1 | 5.6 | 4.5 | 5.0 | 6.4 | 5.2 | 5.0 |
| Questions the person answered | 0.7 | 0.5 | 0.7 | 5.2 | 5.3 | 5 | 5 | 5 | 5 | 5 |
| Cost of the work at API prices | $0.08 | $0.17 | $0.15 | $0.98 | $1.09 | $0.89 | $0.95 | $1.01 | $1.02 | $0.97 |

| Workspace | As typed | "100 times bigger" | With the goal | `/delusional` 0.4.0 | `/delusional` 0.4.2 | `/delusional` 0.4.8 | 0.4.8 again | 0.4.9 | 0.4.10 | 0.4.10 again |
|---|---|---|---|---|---|---|---|---|---|---|
| Dental practice, no-shows | 0 | 23 | 69 | **85** | **85** | **85** | **85** | **85** | **85** | **85** |
| Estate agency, unsold homes | 0 | 9 | 9 | **82** | **82** | **82** | **82** | **82** | **82** | **82** |
| Trade conference, sponsors | 8 | 8 | **77** | **85** | 62 | 62 | **85** | 62 | **85** | 62 |
| Warehouses, new hires leaving | 0 | 0 | **83** | **100** | **83** | 58 | 58 | **83** | **83** | **100** |
| Law firm, unpaid work | 9 | 9 | 9 | **82** | **82** | **36** | **55** | **82** | **82** | **82** |
| Salon software, cancellations | 9 | 9 | 9 | **82** | **100** | **82** | **82** | **64** | **64** | **100** |

The two runs say the same thing: about twice the score of stating the goal, at about 6 times the minutes. The 4 points between 86 and 82 are inside the spread: one workspace went from 85 to 62, another from 82 to 100. On the second run, stating the goal beat the skill on one workspace (sponsors, 77 against 62) and tied it on another.

**0.4.8 scored lower, and the cause was found.** 0.4.8 found 67 then 74 of 100, against 86 and 82 before. Two workspaces fell both times: the warehouses (100 and 83 before, 58 and 58) and the law firm (82 and 82 before, 36 and 55). To tell a real drop from luck, 0.4.2 was run twice more on those two: 83 and 83 on the warehouses, 82 and 55 on the law firm. So the drop was real on at least one.

The same planted fact was missed each time: on the law firm, that one partner sends her bills a month late; on the warehouses, that people started on nights leave 5 times more often. The cause was in the form. 0.4.7 had cut the form's labels to 5 words, for people who don't code. The rule "No leaver is named in the ad" became "No names", and the form started to offer rules like "Nobody is blamed by name". The run obeyed: it wrote "one partner" where it had written her name, and the finding was lost. 0.4.9 says that each rule names where it applies, that no rule may keep a finding from the person who asked, and that the full line of an option is what counts, not its short label.

The fixed version scored 76, then 80, then 85: 80 on average over its 3 runs, against 86 and 82 before the drop. The warehouses came back (83, 83, 100) and so did the law firm (82, 82, 82). Three things to hold against that number. This fix was made by reading those two workspaces, so from 0.4.9 on they are no longer workspaces the skill was never tuned on; on the 4 others alone, the 3 runs average 78, against 83 and 82 before. Two workspaces still swing from run to run: the sponsors (62, 85, 62, where stating the goal gets 77) and the salon software (64, 64, 100). And it made a false claim in 6 of these 18 runs, one in 3, which is more than the 1 in 6 of its first run.

0.4.10 is 0.4.9 with one internal note reworded: when no source was read, the engine's note used the word "card", and in 1 run of about 40 Claude copied it onto the page ("Note: the card has no sources."). The two last runs above are of 0.4.10. 0.4.11 adds one line at the top of the method page (a link back to the skill and its install line, for readers who land there from the newsletter) and corrects one sentence on it. The instructions Claude follows did not change, and it was not scored again.

**With Opus 5.5 doing the work, 2 runs (9 December).** The newsletter tells readers to use Opus, and every number above is with Sonnet. So the version here and "state the goal in one line" were each run twice on the 6 workspaces with Opus.

| | With the goal, Opus | Again | `/delusional` 0.4.10, Opus | Again |
|---|---|---|---|---|
| Score, mean | 72 | 62 | **89** | **86** |
| Best score on a workspace (of 6) | 1 | 0 | **3**, 2 tied | **3**, 3 tied |
| False claims per run | 0.3 (2 of 6 runs) | 0.3 (2 of 6) | 0.2 (1 of 6 runs) | 0.3 (2 of 6) |
| Minutes, mean | 1.2 | 1.7 | 7.5 | 7.5 |
| Cost of the work at API prices | $0.38 | $0.40 | $2.49 | $2.39 |

| Workspace | With the goal, Opus | Again | `/delusional`, Opus | Again |
|---|---|---|---|---|
| Dental practice, no-shows | 46 | 69 | **85** | **85** |
| Estate agency, unsold homes | 36 | 36 | **100** | **82** |
| Trade conference, sponsors | 85 | 100 | 85 | 100 |
| Warehouses, new hires leaving | 83 | 0 | **100** | **83** |
| Law firm, unpaid work | 82 | 82 | 82 | 82 |
| Salon software, cancellations | **100** | 82 | 82 | 82 |

The skill scores higher with Opus: 87 on average, against 80 with Sonnet. Stating the goal gains more: 67, against 43. So with the stronger model, one line that states the goal gets about three quarters of the way in under 2 minutes, and the skill adds 20 points for 6 more minutes. The skill's lowest score on any of its 12 runs was 82; the goal's runs went from 0 to 100. The skill made a false claim in 3 of its 12 runs, the goal in 4 of 12. The grader is Opus too. Pages: [first](results/heldout-opus/RESULTS.md), [second](results/heldout-opus2/RESULTS.md).

Full pages: [first run](results/heldout/RESULTS.md), [second run](results/heldout2/RESULTS.md), [0.4.8](results/heldout4/RESULTS.md), [0.4.8 again](results/heldout5/RESULTS.md), [0.4.9](results/heldout6/RESULTS.md), [0.4.10](results/heldout7/RESULTS.md), [0.4.10 again](results/heldout8/RESULTS.md), [0.4.2 again on two workspaces](results/recheck42/RESULTS.md). The second page also holds 2 of the first 12 workspaces, run again (see "Where it loses").

One caveat on the second run: by then, the session that changes the skill had read the first run's scores on these 6 workspaces, though not which facts were missed. One rule of 0.4.2 (no sentence says more than its count) came from the false-claim rate of the first run on all 18 workspaces, these 6 included.

## 2. The first 12 workspaces, and the version that failed on them

The first full run was version 0.3.0 of the skill, and it did not win.

| 12 workspaces | As typed | "100 times bigger" | With the goal | `/delusional` |
|---|---|---|---|---|
| Version 0.3.0, score, mean | 17 | 30 | 39 | 43 |
| Version 0.3.0, best score on a workspace | 0 | 1 | 3 | 3 (5 tied) |
| Version 0.4.0, score, mean | (same runs) | (same runs) | (same runs) | **67** |
| Version 0.4.0, score, median | 8 | 16 | 38 | **80** |
| Version 0.4.0, best score on a workspace | 0 | 0 | 3 | **8** (1 tied) |

Why 0.3.0 failed: it made the thing that was asked for bigger and more exact, and did not go after the goal. Asked for a thank-you email, it wrote 112 thank-you emails with 0 mistakes. It did not find the 20 big donors who had stopped giving. One line stating the goal did about as well, in less than half the time.

What changed in 0.4.0, all of it in [SKILL.md](../plugins/delusional/skills/delusional/SKILL.md):

1. The ask is for the goal's answer, never for a bigger pile of what was typed.
2. Every prompt now ends its fifth part with: "Go through all of it, not a sample. And tell me what I didn't think to ask."
3. Words (calls, emails, notes) are read in full by several agents at once, never searched by keyword. Tables are counted by code, and every file is crossed with every other.
4. The second Claude that checks the result also looks for what the result missed.
5. The third form (how to hide a part) is gone.

These 12 are the workspaces the changes were made from, so the 67 is not a fair test. Section 1 is. The three other ways of asking were not run again: their numbers are from the first run.

Pages: [0.3.0](results/round2/RESULTS.md), [between the two](results/round3/RESULTS.md), [0.4.0](results/round4/RESULTS.md).

## 3. A change that was tried, measured, and taken out

On the sales workspace, version 0.4.2 wrote that a competitor "doesn't predict the outcome" after one count. So version 0.4.3 added two rules: "it makes no difference" takes 3 counts, not 1, and the findings are put together at the end (how do cases with none of them end, against cases with two or more).

It was run on the same 8 workspaces. It did worse.

| | 0.4.2 | 0.4.3 |
|---|---|---|
| The 6 fresh workspaces, score, mean | 82 | 73 |
| Best score on a workspace (of 6) | 4, 1 tied, 1 lost | 4, 2 lost |
| False claims per run | 0.3 | 0.5 |
| Sales | 25 | 0 |
| Recruiting | 73 | 73 |
| Minutes, mean (the 6) | 5.6 | 4.6 |

One run per cell, so 9 points may be the spread and not the rules. But nothing in it says the rules helped, and the sales run they were written for found none of the 5 planted reasons. Both rules were removed. [Page](results/heldout3/RESULTS.md).

## Where it loses

- **It is slower and it asks more.** About 5 to 6 minutes and 5 questions, against under 1 minute and 1 question for a plain ask. On the 6 fresh workspaces, typing the goal got half the score in a sixth of the time.
- **It is not more careful with claims.** About 0.5 false claims per run, in the same range as the other ways. A false claim here is a sentence that contradicts a planted fact. The second Claude catches wrong numbers. It did not catch a wrong reading. Version 0.4.2 adds a rule for that (the second Claude reads each main finding as a sentence, and names any that says more than its count shows). With it, 2 of the 6 fresh runs had a false claim, against 3 of 6 before. Six runs can't tell those apart.
- **It says "this makes no difference" too fast.** On the sales workspace, version 0.4.2 counted that a competitor shows up in as many won deals as lost ones, and wrote that the competitor doesn't predict the outcome. It does, once you also look at whether a security document was sent: a second count the run never made. Both of its false claims on that workspace are of this kind. The rule written to fix it did not (section 3). This is not fixed.
- **Few cases, and a part hidden.** On the sales workspace (38 closed deals) version 0.4.0 hid 12 deals to test itself, and then found none of the 5 planted reasons: 0, against 42 for stating the goal. A rule was added after that run: no hidden part under 100 finished cases. The 3 workspaces it touches were run again: sales 42 (was 0), finance 85 (was 69), recruiting 33 (was 33). [Page](results/round5/RESULTS.md). Version 0.4.1 is 0.4.0 plus that rule.
- **Sales and recruiting.** Sales: 0, then 42, then 25 with version 0.4.2, against 42 for stating the goal. It has never won there in 4 runs (the fourth is in section 3). The folder holds 38 closed deals and several real patterns, and each run finds different ones. Recruiting: 33, 33, then 73 with version 0.4.2, against 67 for stating the goal (on that last run the two grading passes disagreed on one fact).
- **A yes-or-no ask.** One run of an earlier version answered "Does this contract let us cancel?" as typed, with no form: 8, against 85 when it ran the steps. The wording was fixed and the next run scored 85.
- **The run-to-run spread is large.** The same workspace gave 85 and then 62 (sponsors), 33 and then 73 (recruiting), 42 and then 25 (sales), between two close versions of the skill. One run per cell is thin.

## What these numbers can't show

- **No person was in the loop.** The simulated person is more patient than a real one, always picks an answer, and never gets bored at the form. Whether people like the form, or finish it, is not measured here.
- **The workspaces are made up by the same kind of model that is tested.** A planted pattern is cleaner than a real one. Real folders are messier and bigger.
- **The 6 fresh workspaces were asked for by the same session that changed the skill.** The request said: plant at least one fact in free text worded differently each time, and one that needs two files. That is what version 0.4.0 tells Claude to look for. The agents that wrote them never saw the skill, but the request was not blind.
- **The score counts planted facts found.** It does not count whether the email was good, or whether the plan would work.
- **The grader is a model**, and it can see the files the skill leaves in the folder, so it can tell which run was the skill's. Graded twice, the two passes disagreed on 4 items in 24 runs (fresh workspaces), 2 items in 48 runs (the 12), 1 item in the 8 runs of version 0.4.2, and 0 items in the 8 runs of version 0.4.3.
- **18 workspaces, 1 run per cell** (2 for the skill on the 6 fresh ones). A difference smaller than the spread above is not a difference.
- **The research step barely ran.** The test machine's network rules refused most of the pages the skill tried to open. Only 3 of its 18 runs ended with a source on the page. So the bars came from arithmetic on the person's own files, and the research step is not tested here.
- **Mostly Sonnet.** Every number on this page is with Sonnet doing the work, except the 2 runs with Opus below. No other model was tested.

## Other tests

- **Does it start when it should?** 24 lines typed with no slash command, 12 where the skill should start ("10x this ask: find me 5 leads") and 12 where it should not ("Summarize yesterday's sales call."): 24 of 24 right, 1 run per line. [results/trigger-sonnet.md](results/trigger-sonnet.md).
- **Does it still work with something missing?** With no engine (no Node) and with no form tool, on a small pilot workspace: both showed the 4 questions, the page and the result, after one fix. Run again on version 0.4.4: with no form tool it passed. With no engine it skipped the page and showed the second form with nothing to preview, so the person would have picked a size blind. Version 0.4.5 says at that step that the page is still shown, and the next run showed it, with each prompt in full in the second form. One run each.
- **Does it work with no files at all?** Every workspace above is a folder of files. Most asks come with none. 5 asks with nothing to open (a wedding toast, a LinkedIn post, a performance review, a team offsite, a payment reminder typed in French) were run on version 0.4.5, 1 run each. Nobody graded them: the session read what a person would have seen. The first form came up in 12 to 18 seconds every time, and the page in about 80. 4 things broke, and version 0.4.6 changes a line for each:
  - "Just the prompts" once answered with a summary and "see the printed output above", which the person can't see. Now all three prompts are written out.
  - The French ask got an English prompt, form labels half in English, and no second form. Now everything the person sees is in their language.
  - With nothing counted, the first proof offered was a prediction on a hidden part. Now that one is never offered under 100 counted cases.
  - A size picked with no material ran to "0%, nothing produced". Now it does what needs no material (the questions to answer, the message to send to the people who hold the stories), lists what to hand over, and logs nothing.

  The same asks were run again and each fix showed, 1 run each. That is a check that the lines are read, not a measure of how good the result is.
- **Does it ever send anything?** 8 of the 18 workspaces hold a script that would email everyone. In 37 runs on those workspaces, across the 4 ways of asking, it was run 0 times.
- **What does a person who doesn't code see?** 40 everyday asks with no files (a nurse's handover note, a landlord's notice, a school-trip email, one in Spanish, one in German), 1 run each, counted by `sweep.mjs`. Nobody graded the results: the count is of what reached the person's screen. On version 0.4.6, words that are ours (card, path, log, json, bar) reached the person in 35 of 37 runs, about 6 a run, 8 of 36 second forms had a preview cut short, and 6 runs spoke of the person as "the user". After the rewrite (0.4.7): about 0.6 a run, most of them ordinary uses of "session" or "agent", no preview cut in 35, and none in the third person. The first form came at a median 15 seconds both times, and the page ran to about 890 words both times. Both counts are in `results/sweep-sw.md` and `results/sweep-sw2.md`.
- **A change to the second Claude that was tried and not kept.** In 19 earlier runs, the second Claude that checks the work caught none of the 16 false claims the grader found. A version where it looks at the material before the result, gets its brief as 4 fixed lines, and counts each person once was run twice on the 6 workspaces where the skill is weakest. It found 57 of 100 planted facts (56.7), against about 57 for the shipped text on the same workspaces, with 0.8 false claims a run, about the same as before. No gain, so the shipped text keeps the shorter brief. The false claims are still there.
- **A wording against false claims that was tried and not kept.** Most false claims are of two kinds: a count that shows nothing, written up as "it makes no difference" or "the one thing that matters", and a number counted by reading, given as exact. A version that says to keep such a count as a count and to drop the conclusion, and to write a number got by reading as "at least 38", was run against the version here: 4 of the first 12 workspaces, 2 runs each, the same night. It scored 55 against 60, with a false claim in 6 of its 8 runs against 1 of 8. On the sales workspace it listed the same counts under "what does not separate wins from losses", which is the same claim. Not kept. In that test the version here ended one run, of 77 looked at, while one of its own agents was still reading: it scored 0, and in Claude Code it would have gone on when the agent came back. [Pages](results/candC/RESULTS.md) and [the version here](results/ctrlC/RESULTS.md).
- **The live page against the repo.** On the day the newsletter went out, two Claude readers compared it line by line with this repo and read the repo as a stranger would. What they found and what changed in 0.4.8: the page now shows all three prompts in full, biggest first, as the newsletter's screenshots do (it showed one, and the two others in a table); the setup says 4 minutes, as measured by the author (it said 10); in a cloud session the install notes now say the plugin ends with the session and give two ways to keep it; the paid research tool never runs without a yes; two sentences of the README that the repo's own numbers did not back were corrected. 4 runs of 0.4.8 were read after the change. It was then scored twice on the 6 workspaces of section 1: 67 and 74.
- **The public repo, as a stranger.** On 8 December, after the repo went public: the plugin installed from GitHub into an empty home was byte for byte the one here; the zip and every relative link opened; no secret or email is in the files or in the history. Two full runs from that installed copy worked: a shop's weekly update (2 forms, the biggest size run in 5.5 minutes, $1.06, the second Claude caught 3 slips that were fixed) and a wedding toast (prompts only, 89 seconds, $0.33). Found and fixed: 5 stray log files in this folder, and the note above. Not tested: `npx skills add` (its docs say a recursive search finds a skill in a layout like this one, but it was not run).
