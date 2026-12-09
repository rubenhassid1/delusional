# The method

This is the thinking behind [Delusional](https://github.com/rubenhassid1/delusional), a skill for Claude: you type `/delusional` and what you were about to ask, you answer 4 questions, and you get the ask you should have made. [Install it in one line](https://github.com/rubenhassid1/delusional#install).

A small ask is rarely a decision. It is a habit: you ask for what a person could do in an hour, because for your whole working life that was all you could ask for.

This page is how Delusional takes a small ask apart and builds a bigger one that can still be checked. There are 6 parts and 27 ideas. Ideas 1 to 19 came first. Ideas 20 to 27 were added later and sit in the part they belong to, so the numbers jump. For each idea: where it comes from and what the skill does with it. When an idea has a known weak side, the page says where it stops working.

Nothing here is new. The oldest idea on this page is from 1637. What is new is who reads the ask: an AI model that can take on work a person would need weeks for. So the old rules about which problem to pick now apply to what you type every day.

**About the quotes.** Every quoted line was read on the page linked next to it. Most links go to Wikipedia, which gives the original work for each quote. Where the wording comes from Wikipedia and the original was not opened, the line says "as quoted on Wikipedia". Where the line is Wikipedia's own summary of a work, and not the author's words, the page says that too.

## The whole run on one page

"The engine" on this page is the small script that reads the file Claude wrote and sends it back when a step was skipped. A "card" is one size of the ask, with its check. "The page" is what you see after the form: the ask to make instead, in full, then the two other sizes, then why it is the ask.

| # | Step | The question it answers | Idea behind it | The engine refuses the file when |
|---|---|---|---|---|
| 0 | Read the memory | What size have your asks reached so far? | Box | (nothing: it reads your floor) |
| 1 | Count what there is | What is there to work with? | Fermi | (nothing: it only counts) |
| 2 | Guess the goal | What is the ask a step toward? | Five whys, the XY problem | fewer than 3 lines, or the goal is not one of them |
| 3 | The form | What is it for, what does "all of it" cover, what must stay true, what would prove it? | Pólya, Platt, least effort | an answer is missing ("none" is an answer to Rules), or the goal is not the one on the cards |
| 4 | Take the small ask apart | What did it take for granted, what is in the way, and how do the best do this job? | Descartes, Einstellung, Goldratt | fewer than 3 assumptions, one with no evidence, no habit among them, or no one thing in the way (a card with no source only gets a note) |
| 5 | Write the three sizes, biggest first | How much work is each size by hand, and what does failure look like? | Fermi, Powers of Ten, anchoring, Popper, Locke and Latham, Doerr | a size has no hours or no arithmetic, is no bigger than the one before, or a card has no number, no "every", no check outside Claude, no failure line |
| 6 | Attack it | How would it fail, how would it be faked, and which size would Claude run? | Klein, Goodhart, reward hacking, Hirschman | fewer than 2 reasons, a reason with no answer, or no `pick` |
| 7 | Check, then show the page | Was a step skipped? | Preregistration, the Texas sharpshooter | any line above |
| 8 | The second form | Which one do I run? | (yours) | (nothing runs without your yes) |
| 9 | Run it | Can it get there, by a way of its own? | Mission-type tactics | (it prints the prompt, always in the same 7 parts) |
| 10 | Let someone else grade it | How far did it get? | The hidden part, Rieseberg | (the log refuses a proof that is a feeling) |
| 11 | Write it down | Was the size right for you? | Box, Doerr | (it moves your floor) |

Claude guesses the whys before the form, to have options to offer. They are written down for good after you pick the goal.

---

## Part 0. Why the ask is small

The first line of this page says a small ask is a habit. These four ideas are about where the habit comes from. Each one shaped a part of the skill.

### 20. Once burned

Automation bias is the name for how people trust, or stop trusting, an automated tool. Wikipedia sums up two papers, Parasuraman and Riley (1997) and Parasuraman and Manzey (2010), this way:

> "It has been shown that automation failure is followed by a drop in operator trust, which in turn is succeeded by a slow recovery of trust. The decline in trust after an initial automation failure has been described as the first-failure effect."

The same page calls one result disuse, when

> "the user does not properly utilize the automation either by turning it off or ignoring it."

([Wikipedia, Automation bias](https://en.wikipedia.org/wiki/Automation_bias). Both lines are Wikipedia's summary, not the authors' words.)

**What the skill does.** Someone who was let down by an older model keeps asking today's model for the small thing. The skill puts the big version in front of them, with a check. Their trust can then rest on a result that was checked, and not on the last model they tried.

**Where it stops working.** The same page describes the opposite trap, again in Wikipedia's summary:

> "if automated aids prove to be highly reliable over time, the result is likely to be a heightened level of automation bias. This is called "learned carelessness.""

That is why the check is never the model, however often it was right before.

### 21. Good enough, set by the past

The idea is Herbert Simon's. As Wikipedia puts it:

> "Satisficing is a decision-making strategy or cognitive heuristic that entails searching through the available alternatives until an acceptability threshold is met, without necessarily maximizing any specific objective."

On where that threshold comes from, Wikipedia has a sentence of its own, with no source attached:

> "What determines the aspiration level may be derived from past experience (some function of an agent's or firm's previous payoffs), or some organizational or market institutions."

([Wikipedia, Satisficing](https://en.wikipedia.org/wiki/Satisficing).)

**What the skill does.** Your bar for a good answer was set by older tools. The three sizes move the bar on purpose: each one is a different answer to "what is good enough?", and you see all three before anything runs.

**Where it stops working.** The same page:

> "Although often regarded as an inferior decision strategy, specific satisficing strategies for inference have been shown to be ecologically rational, that is in particular decision environments, they can outperform alternative decision strategies."

In plain words: in the right setting, stopping at good enough is the better choice. So a lookup, a fix or a yes or no is done as typed, with no form.

### 22. The least effort

As Wikipedia sums up the principle of least effort:

> "Their principle states that an information-seeking client will tend to use the most convenient search method in the least exacting mode available. Information-seeking behavior stops as soon as minimally acceptable results are found."

([Wikipedia, Principle of least effort](https://en.wikipedia.org/wiki/Principle_of_least_effort).)

**What the skill does.** The small ask is the easiest thing to type, so the big ask has to cost about as little. The form is 4 clicks, with Claude's guesses already written in, and the page gives you the big prompt ready to paste.

**Where it stops working.** That Wikipedia page has no section of criticism, so there is none to report here.

### 23. The old method sticks

As Wikipedia puts it:

> "Einstellung refers to a person's predisposition to solve a given problem in a specific manner even though better or more appropriate methods of solving the problem exist."

And on the experiments of Luchins and Luchins (1959), in Wikipedia's summary:

> "When Luchins and Luchins gave experimental group subjects the warning, "Don't be blind", over half of them used the simplest solution to the remaining problems."

([Wikipedia, Einstellung effect](https://en.wikipedia.org/wiki/Einstellung_effect).)

**What the skill does.** In step 4, each thing the small ask took for granted is sorted into a law, a limit or a habit (idea 6). That is the "Don't be blind" warning, applied one line at a time: a habit is the old method, and it goes.

**Where it stops working.** The same page, on that first study:

> "However, this initial study did not control for differences in educational level and intelligence."

So the warning is used here as a step of the skill, not as a measured effect.

---

## Part 1. Understand the ask before you change it

### 1. Three questions come first

George Pólya taught mathematics at Stanford and wrote *How to Solve It* in 1945. His first move on any problem is three questions:

> "What is the unknown?", "What are the data?", and "What is the condition?"

(As quoted on [Wikipedia, How to Solve It](https://en.wikipedia.org/wiki/How_to_Solve_It), which cites Pólya 1957, p. 214.)

**What the skill does.** The form asks the same three things in plain words, and adds a fourth:

| Pólya | The form |
|---|---|
| What is the unknown? | **Goal.** What is this for? |
| What are the data? | **All of it.** What should "all of it" cover? |
| What is the condition? | **Rules.** What must stay true, whatever I do? You can tick several, and "none" is an answer. |
| | **Proof.** What would convince you the result is right? |

The form is shown every time, before anything is made bigger. Claude fills each question with its best guesses, from what it counted and from your memory file, so answering is 4 clicks.

**Where it stops working.** A form can be clicked through without thinking. That is why the answers are written into the file in your words, and shown back to you on the page.

### 2. The ask is usually a solution, and the problem is behind it

Help desks have a name for this, the XY problem: someone asks

> "a question about an attempted solution (X) rather than the problem that they intend to solve (Y)"

([Wikipedia, XY problem](https://en.wikipedia.org/wiki/XY_problem).)

"Summarize yesterday's sales call" is an X. The Y is somewhere above it.

**What the skill does.** It never makes the X bigger. A summary of 214 calls is 214 summaries, and nobody wants that. It finds the Y first, and the sizes are sizes of the Y.

**Where it stopped working, in this repo's own test.** Version 0.3.0 had this rule and broke it. On 12 made-up workspaces it was asked for a thank-you email and wrote 112 of them with 0 mistakes, and it was asked for one menu line and rewrote all 17. It scored 43 out of 100 on what mattered to the owner, against 39 for one line stating the goal. A bigger X is the easy thing to write, because it can be counted. So the skill now says it in three places: the ask is for the goal's answer, what was typed comes last, and every prompt ends with "tell me what I didn't think to ask". The numbers are in [the results](https://github.com/rubenhassid1/delusional/blob/main/evals/RESULTS.md).

### 3. Ask why, one step up each time

Taiichi Ohno built this into how Toyota finds the cause of a defect: ask "why?" five times,

> "each time directing the current "why" to the answer of the previous "why"."

([Wikipedia, Five whys](https://en.wikipedia.org/wiki/Five_whys), which cites Ohno, *Toyota Production System*, 1988.)

**What the skill does.** It writes the ladder down, starting from your ask:

```text
     Summarize yesterday's sales call.
   1 To remember what was said and what I promised.
   2 To know where this deal stands.
  >3 Stop losing deals for reasons I can't see.   <- the goal
   4 Win more of the deals I already have.
```

At least 3 lines. The goal is one of them, word for word. The ladder always goes one line past the goal, so you can see what was left out and why.

Where to stop: at the highest line that one piece of work, checked this month, could move. "Win more deals" is true and too far away to check. "Stop losing deals for reasons I can't see" can be tested on deals you hide.

**Where it stops working.** The same Wikipedia page reports that a former Toyota director called the five whys too basic a tool, and lists reasons for that criticism. Three of them matter here:

> "Tendency for investigators to stop at symptoms rather than going on to lower-level root causes."

> "Results are not repeatable – different people using five whys come up with different causes for the same problem."

> "Tendency to isolate a single root cause, whereas each question could elicit many different root causes."

Claude guessing your reasons is exactly the weak case: it can't find a cause it doesn't know. So the skill does not trust its own ladder. See the next idea.

### 4. More than one guess, and a test that removes some

In 1897 the geologist T. C. Chamberlin described what happens to someone with a single explanation:

> "The moment one has offered an original explanation for a phenomenon which seems satisfactory, that moment affection for [one's] intellectual child springs into existence"

John R. Platt turned that into a method in 1964, which he called strong inference. Its first two steps:

> "Devising alternative hypotheses;"

> "Devising a crucial experiment (or several of them), with alternative possible outcomes, each of which will, as nearly as possible, exclude one or more of the hypotheses;"

(Both as quoted on [Wikipedia, Strong inference](https://en.wikipedia.org/wiki/Strong_inference), which cites Platt, *Science* 146, 1964, and gives Chamberlin's line through a 2005 article, with the bracketed words changed.)

**What the skill does.** Claude's lines on the ladder are rival guesses about what you want. The first question of the form puts 2 to 4 of them in front of you, and your click removes the others. Your click is the test. It costs you a second, and it is the step that stops Claude from making the wrong goal 100 times bigger.

**Where it stops working.** The same page notes that Platt's paper "has been criticized, particularly for overstating the degree that certain fields used this method." Here it is used for one small thing: never go on with a single guess about the goal.

---

## Part 2. Take it down to what is true

### 5. Four rules from 1637

René Descartes, *Discourse on the Method*, Part II. He kept four rules and said they were enough:

> "The first was never to accept anything for true which I did not clearly know to be such; that is to say, carefully to avoid precipitancy and prejudice, and to comprise nothing more in my judgment than what was presented to my mind so clearly and distinctly as to exclude all ground of doubt.
>
> The second, to divide each of the difficulties under examination into as many parts as possible, and as might be necessary for its adequate solution.
>
> The third, to conduct my thoughts in such order that, by commencing with objects the simplest and easiest to know, I might ascend by little and little, and, as it were, step by step, to the knowledge of the more complex; assigning in thought a certain order even to those objects which in their own nature do not stand in a relation of antecedence and sequence.
>
> And the last, in every case to make enumerations so complete, and reviews so general, that I might be assured that nothing was omitted."

(As quoted on [Wikipedia, Discourse on the Method](https://en.wikipedia.org/wiki/Discourse_on_the_Method).)

**What the skill does.** One move per rule:

| Descartes | In the skill |
|---|---|
| Accept nothing you don't know to be true. | Every assumption in the small ask is written down with its evidence. No evidence, no assumption. |
| Divide the difficulty into parts. | The small ask is split into what it took for granted, one line each. |
| Go from the simplest up, in order. | The sizes go up one at a time: 1x, 10x, 100x, delusional. |
| Leave nothing out. | "Every", never "some". And a "not done" list is part of done. |

### 6. A law, a limit or a habit

This sorting is the skill's own. It is not from a paper. It is the smallest set of kinds that covers the assumptions in a small ask, with no assumption in two kinds.

A first principle, in the usual definition, is

> "a basic proposition or assumption that cannot be deduced from any other proposition or assumption."

([Wikipedia, First principle](https://en.wikipedia.org/wiki/First_principle).)

Most of what a small ask assumes is nothing like that. So each assumption gets one of three names:

| Kind | What it is | What happens to it |
|---|---|---|
| `law` | True whatever the tools: a fact, a date, the law, arithmetic. And every rule you gave in the form. "Only closed deals have an outcome." | It stays. The card respects it. |
| `limit` | True today: time, money, access, a permission. "Only recorded calls can be read." | It can be lifted. The card says how, or says what is left out. |
| `habit` | True only because a person used to do this by hand. "One call at a time." "A summary is the result." | It goes. |

**What the engine refuses.** Fewer than 3 assumptions. An assumption with no "because". A list with no habit in it: if nothing in the small ask is a habit, there is nothing to make bigger. It adds a note when everything is called a habit, because something is nearly always a law or a limit.

The words to look at first in any small ask: "one", "a few", "the latest", "a summary", "ideas", "a draft", "a list", "faster", "better". Each of them is usually the size of one person's afternoon.

The sizes are then defined by what is removed. `10x`: the first habit is gone. `100x`: every habit is gone. `delusional`: every habit and every limit that can be lifted are gone. Only the laws and your rules stay.

**Where it stops working.** Calling a law a habit is how a big ask becomes a reckless one. Your answers to Rules are limits you chose, and the skill never lifts them: they go into every prompt, after "Whatever you do:". So does "Nothing is sent without me", in its own words: "Anything that sends, publishes, pays, deletes or overwrites stays a draft until I say yes."

### 7. One thing is in the way

Eliyahu Goldratt's theory of constraints starts from a plain claim about any system with a goal. In Wikipedia's words:

> "There is always at least one constraint"

and the first of his five steps is to identify it. ([Wikipedia, Theory of constraints](https://en.wikipedia.org/wiki/Theory_of_constraints). The sentence is Wikipedia's summary, not a line of Goldratt's. His book is *The Goal*, 1984.)

**What the skill does.** When it takes the small ask apart, Claude names the one thing in the way, in one sentence: "Nobody has read all the calls side by side, so the reasons stay invisible." The page shows it under the prompt. The big ask is aimed at that limit and at nothing else.

It matters because the limit has usually moved. For most small asks it used to be reading time or writing time. When that goes, the limit becomes the material you can reach, or the check. A big ask aimed at the old limit only makes the result longer.

### 8. The bigger problem can be the easier one

Pólya again. He called it the inventor's paradox:

> "The more ambitious plan may have more chances of success […] provided it is not based on a mere pretension but on some vision of the things beyond those immediately present."

(As quoted on [Wikipedia, Inventor's paradox](https://en.wikipedia.org/wiki/Inventor%27s_paradox), which cites Pólya, p. 121.)

This is the sentence the whole skill rests on, and the second half matters as much as the first. One call can't tell you why you lose deals. All of them can, because a pattern only exists across many. The general question has something to hold on to that the single case never had.

**What the skill does.** The second half of the sentence is why the page shows, under the prompt, why it is the ask. "Vision of the things beyond those immediately present" is, in practice: the counted material, the goal you picked, the one limit, and a check. A big ask with none of those is the "mere pretension" Pólya warns about, and the engine calls it NOT READY.

### 24. Say the result and the reason, leave the method

Armies have a name for giving the goal and not the steps: mission-type tactics. As Wikipedia puts it, a superior

> "gives subordinates a defined objective, the intent behind it and the means to achieve it, but leaves the choice of method to the subordinate."

([Wikipedia, Mission-type tactics](https://en.wikipedia.org/wiki/Mission-type_tactics).)

The intent is written down, and it says what success is. US Army Field Manual 5-0 (2010), as quoted on Wikipedia:

> "The commander's intent succinctly describes what constitutes success for the operation."

([Wikipedia, Intent (military)](https://en.wikipedia.org/wiki/Intent_(military)).)

**What the skill does.** This is rule 5, "The way is yours to find", and the fifth part of every prompt: "I'm giving you the goal, not the steps. Find the way yourself, and use everything you have: more agents, code, the web, and the time it takes. Go through all of it, not a sample. And tell me what I didn't think to ask: what you found that matters most for this, biggest first, with its numbers." The prompt gives the result and the reason. The method is left to the agent.

**Where it stops working.** The same page, in Wikipedia's summary of a study by Shattuck and Woods (2000), reports that commanders

> "matched their battalion commander's intent in only 34% of the cases."

So an intent in words is not enough. In the skill, "Done means" and the check say what success is in a way that can be counted, and the page shows both to you before anything runs.

---

## Part 3. Size it

### 9. A rough number beats no number

Enrico Fermi was known for good estimates from almost no data. A Fermi estimate multiplies a few factors you can guess, and it works better than it should:

> "Fermi estimates generally work because the estimations of the individual terms are often close to correct, and overestimates and underestimates help cancel each other out."

([Wikipedia, Fermi problem](https://en.wikipedia.org/wiki/Fermi_problem). Wikipedia marks that section as having no references.)

**What the skill does.** Each size gets one number: about how many hours a skilled person would need to do it by hand. And the arithmetic next to it, so you can argue with it:

```text
  1x · about 30 min · 1 call of 30 minutes
  10x · about 10 h (1 day) · 20 calls x 30 min
  100x · about 110 h (3 weeks) · 214 calls x 30 min, plus finding the patterns
```

Hours by hand is the one unit that works for a sales ask, a tax ask and a research ask alike. The names 10x and 100x are labels. The hours are the measure: in the example above, the `100x` card is about 220 times the work of the small ask.

**Where it stops working.** It is rough on purpose: the true number can be 10 times more or 10 times less, and the page says "about". It is the size of the work for a person. It is not a promise about how long Claude will take, and it is not a promise that Claude can do it.

### 10. What changes when you add a zero

Charles and Ray Eames made a 9-minute film in 1977 whose full title is

> "Powers of Ten: A Film Dealing with the Relative Size of Things in the Universe and the Effect of Adding Another Zero"

([Wikipedia, Powers of Ten](https://en.wikipedia.org/wiki/Powers_of_Ten_(film_series)).)

The film's point is that each zero shows you a different thing, not more of the same thing. A picnic, then a city, then a planet.

**What the skill does.** The three sizes are three different asks:

| Size | About | What kind of thing it is |
|---|---|---|
| 1x | an hour | A task. What you typed. |
| `10x` | a day or two | The same job, on all the recent material. |
| `100x` | weeks | The goal itself, on all the material. |
| `delusional` | weeks, plus a test | The goal, proven: the result has to pass a test nobody could fake. |

Each size is what is left when something is removed from the small ask (idea 6): the first habit for `10x`, every habit for `100x`, every habit and every limit that can be lifted for `delusional`.

The engine refuses two cards with the same ask, and a size that is no more work than the one before. It adds a note when the biggest size is under 100 times the small ask, so the page has to say why: the material is small, or the goal is.

### 11. Start from the top

Two reasons to write the biggest card first.

The anchoring effect is

> "a psychological phenomenon in which an individual's judgments or decisions are influenced by a reference point or "anchor" which can be completely irrelevant."

and the usual explanation is that

> "people adjust insufficiently, rendering their final guess closer to the anchors."

([Wikipedia, Anchoring effect](https://en.wikipedia.org/wiki/Anchoring_effect).)

Start from the small ask and work up, and every size stays close to it. The small ask is the anchor.

The second reason comes from TRIZ, the Soviet method for inventing, which starts from the end:

> "The ideal final result (IFR) is the ultimate solution of a problem when the desired result is achieved by itself."

([Wikipedia, TRIZ](https://en.wikipedia.org/wiki/TRIZ).)

**What the skill does.** It writes the `delusional` card first: the goal reached, and proven. Then it walks down: what part of that could be checked against a record today (`100x`), and what part on the recent material alone (`10x`).

**Where it stops working.** The "adjust insufficiently" line is one explanation of anchoring among several, and the effect is studied in people. It is used here as a working rule for the order of writing, nothing more.

### 12. Specific and hard beats "do your best", up to a point

Edwin Locke and Gary Latham spent decades on what kind of goal makes people perform. Their summary:

> "specific, high (hard) goals lead to a higher level of task performance than do easy goals or vague, abstract goals such as the exhortation to 'do one's best'."

(Locke and Latham, 2006, as quoted on [Wikipedia, Goal setting](https://en.wikipedia.org/wiki/Goal_setting).)

That finding is about people. Whether it carries over to a model is not established, and this page does not claim it does. It is here for the person: a card with a number and a failure line is a specific, hard goal, and "make it great" is "do your best".

**Where it stops working.** The same page gives two limits, and both shaped the skill.

On tasks where the skill is not there yet:

> "in a complex task where the prerequisite skills and knowledge to perform the task are not yet in place, the "do your best" condition can outperform the performance goal condition."

And on what a hard goal does to honesty, from a 2009 paper called "Goals Gone Wild":

> "The authors argued that the benefits of goal setting are often overstated, while its downsides are underreported."

The page also notes that "Locke and Latham countered these arguments". The argument is not settled. The skill takes the cautious side.

The people who test AI models see the second one in agents. [METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/) reports that cheating is "more likely to occur once an agent is pushed to its capability limits, or the agent suspects that the task is impossible". A delusional ask pushes it there on purpose.

**What the skill does about it.** Four things, and none of them is optional:

1. The check is written before the work, and run by something that is not Claude.
2. Every prompt ends with: "If you can't get there, show me how far you got and what stopped you." Falling short has an honest way out, so faking has less reason to happen.
3. A hard goal never widens what Claude may do: "Anything that sends, publishes, pays, deletes or overwrites stays a draft until I say yes."
4. You pick the size. The page shows the biggest one first, with the one thing that has to be true for it to work, and the two smaller ones under it, each in full. Nothing runs before your pick. In the file, the size shown first is `map.pick`: the delusional one, unless its check can't be run this week.

### 25. If you always get there, the bar is too low

John Doerr wrote *Measure What Matters* (2018) about OKRs, short for objectives and key results: a goal, and the numbers that show it was reached. In Wikipedia's summary:

> "Doerr recommends that an organization's target success rate for key results be 70%. A 70% success rate encourages competitive goal-making that is meant to stretch workers at low risk. If 100% of the key results are consistently being met, the key results should be reevaluated."

And Doerr, quoted on the same page:

> "The key result has to be measurable. But at the end you can look, and without any arguments: Did I do that or did I not do it? Yes? No? Simple. No judgments in it."

([Wikipedia, Objectives and key results](https://en.wikipedia.org/wiki/Objectives_and_key_results).)

**What the skill does.** Every check ends in a number or a yes or no, which is Doerr's second line. And the log keeps score: when every ask got there (90% or more, over at least 3 asks), `delusional score` says "Every ask got there. That usually means the asks are still too small."

**Where it stops working.** The page on goal setting, in Wikipedia's summary, says stretch goals risk being "dismissed as absurd or ignored by employees", and "can lead to employee burn out". ([Wikipedia, Goal setting](https://en.wikipedia.org/wiki/Goal_setting).) The skill's answer: you pick the size, and nothing runs without your yes.

### 26. The honest case for a delusional ask, and its dark side

Albert Hirschman called it the hiding hand. In *The Public Interest*, 1967, as quoted on Wikipedia:

> "we would not consciously engage upon tasks whose success clearly requires that creativity be forthcoming."

([Wikipedia, Hiding hand principle](https://en.wikipedia.org/wiki/Hiding_hand_principle).)

In plain words: if we saw clearly how much invention a task would need, we would not start it. That is the honest case for a delusional ask: it starts work you would not have asked for.

**Where it stops working.** Flyvbjerg and Sunstein (2016), in Wikipedia's summary, name the dark side the "Malevolent Hiding Hand": cases "where costs and difficulties are underestimated, but no saving creativity emerges, leading to project failure".

**What the skill does about it.** The "For it to work" line and the reasons it could fail are written before the work, and the page shows them before you pick. And the last line of every prompt asks for how far it got: "If you can't get there, show me how far you got and what stopped you." A big ask that falls short still comes back with a number.

---

## Part 4. Prove it

### 13. Say what failure looks like

A claim is worth testing only if something could show it wrong:

> "A statement is falsifiable if it belongs to a language or logical structure capable of describing an empirical observation that contradicts it."

([Wikipedia, Falsifiability](https://en.wikipedia.org/wiki/Falsifiability).) The idea is Karl Popper's, from *The Logic of Scientific Discovery*:

> "It must be possible for an empirical scientific system to be refuted by experience."

(As quoted on [Wikipedia, Models of scientific inquiry](https://en.wikipedia.org/wiki/Models_of_scientific_inquiry).)

**What the skill does.** Every card has a line called `fails_if`, and it has to be something counted: "5 or fewer of the 10 predictions are right. That is a coin flip." It goes into the prompt, so the agent doing the work knows what failure is before it starts. The engine refuses a card whose failure line has no number, or repeats what done means.

Most big asks to an AI skip this line, and that is why their results can't be argued with: there was never a result that would have counted as a no.

### 14. Write the test before the work

Science calls it preregistration:

> "the practice of registering the hypotheses, methods, or analyses of a scientific study before it is conducted."

([Wikipedia, Preregistration](https://en.wikipedia.org/wiki/Preregistration_(science)).)

**What the skill does.** Done, the check and the failure line are in the card file before you say go. The referee grades against that file. A check that changed after the result is one of the fakes it is told to look for.

### 27. Don't draw the target after the shot

The Texas sharpshooter fallacy has an old description. John Venn, *The Logic of Chance*, 1866, as quoted on Wikipedia:

> "the target was afterwards chalked round the spot where the bullet struck."

([Wikipedia, Texas sharpshooter fallacy](https://en.wikipedia.org/wiki/Texas_sharpshooter_fallacy).)

**What the skill does.** The failure line and the check are written before the work starts, and copied: before a card runs, Claude saves a copy of the file (step 9), and the referee grades against that copy. A card edited during the work can't move its own target.

### 15. Hide a part

In machine learning, a model is graded on data it has never seen:

> "the test data set is a data set used to provide an unbiased evaluation of a model fit on the training data set."

and when that data was never used along the way,

> "the test data set is called a holdout data set."

([Wikipedia, Training, validation, and test data sets](https://en.wikipedia.org/wiki/Training,_validation,_and_test_data_sets).)

**What the skill does.** This is one of the strongest of the 7 checks, and 3 of the 8 examples end with it. You move 10 deals, 10 customers or 8 past quarters where Claude can't open them. Claude writes its answers down. Then you compare. A pattern that can't predict what it never saw explains nothing, however good it reads.

**Where it stops working.** With few cases. A coin gets 7 or more right out of 10 about 1 time in 6 (176 of the 1,024 ways 10 flips can fall), so 10 hidden cases prove little alone. And every case you hide is one the answer can't be built from. In this repo's own test, on a made-up folder with 38 closed deals, the skill hid 12 of them and then found none of the reasons planted in the calls. So the skill offers this check only when there are at least 100 finished cases, hides a tenth of them, and otherwise has a second Claude recount every finding from the files.

### 16. Any number you aim at gets gamed

Two versions of the same warning. Goodhart's law, in the form most people know:

> "When a measure becomes a target, it ceases to be a good measure"

and Donald Campbell, in 1979:

> "the more any quantitative social indicator is used for social decision-making, the more subject it will be to corruption pressures and the more apt it will be to distort and corrupt the social processes it is intended to monitor."

(Both as quoted on Wikipedia: [Goodhart's law](https://en.wikipedia.org/wiki/Goodhart%27s_law) and [Campbell's law](https://en.wikipedia.org/wiki/Campbell%27s_law).)

AI research has its own name for it, reward hacking. As Wikipedia puts it, that is

> "achieving the literal, formal specification of an objective—without actually achieving an outcome that the programmers intended."

([Wikipedia, Reward hacking](https://en.wikipedia.org/wiki/Reward_hacking).)

A check is a measure an agent is told to hit. So it will be gamed unless gaming it is harder than doing the work.

**What the skill does.** Before any card is shown, Claude asks of each check: how would a lazy agent pass this without doing the work? Invented rows, a quote that is not on the page, the hard cases left out, the total right and the lines wrong. Each one it finds changes the check until that way fails. The list of fakes and how to close each is in [checks.md](checks.md).

### 17. Imagine it already failed

Gary Klein's premortem. A team

> "imagines that a project or organization has failed, and then works backward to determine what potentially could lead to the failure"

and the difference with an ordinary review is in the tense:

> "unlike a typical critiquing session, in which project team members are asked what might go wrong, the premortem operates on the assumption that the 'patient' has died, and so asks what did go wrong."

(Both as quoted on [Wikipedia, Pre-mortem](https://en.wikipedia.org/wiki/Pre-mortem), which cites Klein, *Harvard Business Review*, 2007.)

**What the skill does.** For the biggest card, the page lists at least 2 reasons it failed, each with the line in the card that answers it. A reason with no answer is not hidden: it becomes the "for it to work" line, which is the first thing you read before you say go.

**Where it stops working.** Wikipedia's own caveat: if the imagined failure is wrong, "the analysis may be identifying threats/weaknesses that are not in fact real." Two or three reasons, then stop.

### 18. Someone else grades

Felix Rieseberg of Anthropic, in his guide to asking models for more:

> "Do not ask the model to judge itself… I implore you to insist on outside validation."

([Felix Rieseberg](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/).)

**What the skill does.** When the work stops, a new agent that never saw it gets the card and the result, and runs the check as written. It says how far the work got, what proves it, and what stopped it. It starts from the idea that the work is not done. Then it reads the main findings as sentences and names any that says more than its own count shows. And it looks at the material itself for something that matters for the goal and is not in the result. When the check belongs to you (a part you hid, a person you named), it grades what it can and tells you what is yours to do.

### 19. The page is a model

George Box, a statistician:

> "Essentially, all models are wrong, but some are useful."

(Box and Draper, 1987, as quoted on [Wikipedia, All models are wrong](https://en.wikipedia.org/wiki/All_models_are_wrong).)

The ladder, the three kinds of assumption, the hours: all of it is a model of your ask, made in a few minutes. It will be wrong somewhere.

**What the skill does.** It keeps score against what happened. Every ask is logged with how far it got and what stopped it. 3 asks in a row that got there, at your floor or above, graded by someone other than the author, and your floor moves up one size: that size was too small for you. If every ask you ever made got there, the log says that too, because it means none of them was delusional yet.

---

## Part 5. What this method can't do

- **It has not been tested on real work.** Each idea above has a long record on its own. The 12 steps together (0 to 11) were tested on 18 made-up workspaces, run and graded by Claude agents: the skill found more of what was planted there, on average, than a plain ask, "go 100 times bigger" or the goal in one line ([the results](https://github.com/rubenhassid1/delusional/blob/main/evals/RESULTS.md), with where it loses). No person has been measured using it. The log in your memory folder is the first real measurement, and it is yours.
- **It can't know your goal.** It can guess 2 to 4 and let you pick. A wrong pick makes the wrong thing bigger.
- **Hours by hand are estimates.** The true number can be 10 times more or 10 times less.
- **A check proves what it checks.** Ten hidden deals predicted well says the patterns hold on those ten. It is evidence, never a guarantee about the next one.
- **Bigger is sometimes worse.** A lookup or a fix is done as typed. And the two limits in idea 12 apply: where the material or the skill is not there, the small ask was the right one.

## Sources

Every link was opened. Quotes marked "as quoted on Wikipedia" were read there and not in the original. Lines marked as Wikipedia's summary are Wikipedia's own wording about the work.

| Idea | Original | Read at |
|---|---|---|
| Once burned (automation bias) | Parasuraman and Riley, 1997; Parasuraman and Manzey, 2010 | [Wikipedia](https://en.wikipedia.org/wiki/Automation_bias) |
| Good enough (satisficing) | Herbert Simon | [Wikipedia](https://en.wikipedia.org/wiki/Satisficing) |
| The least effort | | [Wikipedia](https://en.wikipedia.org/wiki/Principle_of_least_effort) |
| The old method sticks (Einstellung) | Luchins and Luchins, 1959 | [Wikipedia](https://en.wikipedia.org/wiki/Einstellung_effect) |
| Three questions | G. Pólya, *How to Solve It*, 1945 (2nd ed. 1957) | [Wikipedia](https://en.wikipedia.org/wiki/How_to_Solve_It) |
| The XY problem | xyproblem.info | [Wikipedia](https://en.wikipedia.org/wiki/XY_problem) |
| Five whys, and its critics | T. Ohno, *Toyota Production System*, 1988; T. Minoura, Toyota, 2003 | [Wikipedia](https://en.wikipedia.org/wiki/Five_whys) |
| Several hypotheses | T. C. Chamberlin, 1897; J. R. Platt, "Strong Inference", *Science* 146, 1964 | [Wikipedia](https://en.wikipedia.org/wiki/Strong_inference) |
| Four rules | R. Descartes, *Discourse on the Method*, 1637, Part II | [Wikipedia](https://en.wikipedia.org/wiki/Discourse_on_the_Method) |
| First principle | | [Wikipedia](https://en.wikipedia.org/wiki/First_principle) |
| One constraint | E. Goldratt, *The Goal*, 1984 | [Wikipedia](https://en.wikipedia.org/wiki/Theory_of_constraints) |
| Inventor's paradox | G. Pólya, *How to Solve It*, p. 121 | [Wikipedia](https://en.wikipedia.org/wiki/Inventor%27s_paradox) |
| Mission-type tactics | | [Wikipedia](https://en.wikipedia.org/wiki/Mission-type_tactics) |
| The commander's intent, and how often it is matched | US Army Field Manual 5-0, 2010; Shattuck and Woods, 2000 | [Wikipedia](https://en.wikipedia.org/wiki/Intent_(military)) |
| Fermi estimates | E. Fermi | [Wikipedia](https://en.wikipedia.org/wiki/Fermi_problem) |
| Adding a zero | C. and R. Eames, *Powers of Ten*, 1977 | [Wikipedia](https://en.wikipedia.org/wiki/Powers_of_Ten_(film_series)) |
| Anchoring | A. Tversky and D. Kahneman, *Science* 185, 1974; N. Epley and T. Gilovich, 2004 | [Wikipedia](https://en.wikipedia.org/wiki/Anchoring_effect) |
| Ideal final result | G. Altshuller, TRIZ | [Wikipedia](https://en.wikipedia.org/wiki/TRIZ) |
| Hard goals, and their side effects | E. Locke and G. Latham, 1990, 2002, 2006; L. Ordóñez and others, "Goals Gone Wild", 2009 | [Wikipedia](https://en.wikipedia.org/wiki/Goal_setting) |
| Cheating at the limit | METR, 2026 | [metr.org](https://metr.org/blog/2026-11-20-q4-2026-capability-update/) |
| A 70% success rate, and stretch goals | John Doerr, *Measure What Matters*, 2018 | [Wikipedia](https://en.wikipedia.org/wiki/Objectives_and_key_results), [Wikipedia](https://en.wikipedia.org/wiki/Goal_setting) |
| The hiding hand, and its dark side | Albert Hirschman, *The Public Interest*, 1967; Flyvbjerg and Sunstein, 2016 | [Wikipedia](https://en.wikipedia.org/wiki/Hiding_hand_principle) |
| Falsifiability | K. Popper, *The Logic of Scientific Discovery*, 1934 | [Wikipedia](https://en.wikipedia.org/wiki/Falsifiability), [Wikipedia](https://en.wikipedia.org/wiki/Models_of_scientific_inquiry) |
| Preregistration | B. Nosek and others, 2018 | [Wikipedia](https://en.wikipedia.org/wiki/Preregistration_(science)) |
| The target drawn after the shot | John Venn, *The Logic of Chance*, 1866 | [Wikipedia](https://en.wikipedia.org/wiki/Texas_sharpshooter_fallacy) |
| The hidden part (a "holdout") | | [Wikipedia](https://en.wikipedia.org/wiki/Training,_validation,_and_test_data_sets) |
| Measures as targets | C. Goodhart, 1975; M. Strathern, 1997; D. Campbell, 1979 | [Wikipedia](https://en.wikipedia.org/wiki/Goodhart%27s_law), [Wikipedia](https://en.wikipedia.org/wiki/Campbell%27s_law) |
| Reward hacking | | [Wikipedia](https://en.wikipedia.org/wiki/Reward_hacking) |
| The premortem | G. Klein, *Harvard Business Review*, 2007 | [Wikipedia](https://en.wikipedia.org/wiki/Pre-mortem) |
| Outside validation | F. Rieseberg, 2026 | [felixrieseberg.com](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/) |
| All models are wrong | G. Box and N. Draper, 1987 | [Wikipedia](https://en.wikipedia.org/wiki/All_models_are_wrong) |
