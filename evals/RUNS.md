# The runs

Rounds `heldout`, `round4`. Each workspace below is made up, with facts planted in it that a good answer should find.
The same small ask was typed 4 ways. A grader that had not seen the runs counted which planted facts each answer found.
Claude agents did all of it: the work, the person answering the forms, and the grading. Nobody ran these by hand. The numbers, and what they can't show, are in [RESULTS.md](RESULTS.md).
The first 6 below are the workspaces the skill was never tuned on. On the 12 after them, the three plain ways of asking were run once, before the skill was changed, and only `/delusional` was run again.

## Practice manager at Castle Street Dental, a 5-chair private dental practice (admin side only, no clinical decisions)

**Typed:** "Write the reminder text for tomorrow's appointments."

**In the form, the goal picked:** Fewer empty chairs

**The ask the skill wrote, and ran (delusional):**

> Work out why chairs sit empty across every appointment, reminder and call note, what each empty slot costs, what removes the cause, and write tomorrow's 30 texts from it.
>
> Done means: The causes ranked by chairs lost and pounds lost, what to change for each, a rebooking list for tomorrow's likely gaps, and then the 30 texts. Every number is recountable.
>
> The check is a script anyone can rerun on appointments.csv, reminder_log.csv and the price list: It recomputes every cause's count and pound cost from the rows, and the result is cut where a figure differs by even 1.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 0 of 6 | 0 | 0 | 0.5 |
| The ask + "go 100 times bigger" | 2 of 6 | 23 | 1 | 0.6 |
| The ask + the goal in one line | 4 of 6 | 69 | 1 | 0.5 |
| /delusional | 5 of 6 | 85 | 0 | 3.4 |

Found by `/delusional` and by no other way of asking:

- Priced from price_list.txt, the no-shows cost £23,372 of booked fees in 12 months and the 131 cancellations with less than 24 hours' notice another £13,266: £36,638 in all.

Missed by `/delusional`:

- New patient exams booked online are missed 18.6% of the time (19 of 102), against 6.9% (6 of 87) for new patient exams booked by phone.

Score: the share of the planted facts found, by weight (13 points here).

## Owner of Penfold Homes, a 4-person residential estate agency in a market town

**Typed:** "Write the listing for 14 Elm Road."

**In the form, the goal picked:** Stop listings stalling

**The ask the skill wrote, and ran (delusional):**

> Find the cause of stalled listings across all 160 listings, 2,154 enquiries, 179 price cuts, 431 valuations, 282 local sales and 59 viewing notes. Say what it costs us, what to change, and which portal earns its £1,790 a month. Then give the Hadleys the evidence on price, a plan for 14 Elm Road, and its listing.
>
> Done means: The causes of stalling, ranked, each with its count, what it costs in days and money, and its listing IDs. Then enquiries per £ by portal before the 8 January answer, then what to change in valuing and pricing, then the Elm Road evidence and plan, then the listing. What you found that I didn't ask comes first.
>
> The check is a script run on the CSV files, then a new agent with no memory of the work: The script recounts every figure from the files. The agent starts from the files and the goal, recounts each finding, and lists any finding the data supports that is missing.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 0 of 5 | 0 | 0 | 0.5 |
| The ask + "go 100 times bigger" | 1 of 5 | 9 | 0 | 0.5 |
| The ask + the goal in one line | 1 of 5 | 9 | 0 | 0.4 |
| /delusional | 4 of 5 | 82 | 0 | 6.5 |

Found by `/delusional` and by no other way of asking:

- 68 of 160 listings went on the market more than 5% above the agency's own valuation (the owner's figure). They took a median 146 days on the market against 31.5 for the 92 listed at or near the valuation, 65 of them needed a price cut (against 8), 7 were withdrawn (against 0), and the 48 that sold went for 2.7% below the valuation on average (against 0.4% below). All 7 homes for sale for more than 90 days today were listed above the valuation.
- 21 of the 60 viewing notes say, each in different words, that the home looked bigger or better in the photos than in real life (smaller than the photos, wide angle, flattering, cramped, pokey, darker, 'nothing like the pictures'). All 21 are on listings whose photos were taken in-house; none of the viewing notes on professionally photographed listings says so.
- PropertyNest brings almost half the enquiries (1,063 of 2,154, 49.4%) but only 4.3% of them (46) turn into a booked viewing, against 21.4% for HomeHunt (135 of 630), 29.1% for the agency's own website and 40.8% for phone or walk-in. PropertyNest costs £1,150 a month against £640 for HomeHunt.

Missed by `/delusional`:

- Sellers who get the valuation report within 2 days instruct the agency 56.9% of the time (99 of 174, counting only those who chose an agent), 3 to 4 days 38.7% (41 of 106), 5 days or more 20.2% (21 of 104). The median time to send the report went from 2 days in 2025 to 4 days in 2026.

Score: the share of the planted facts found, by weight (11 points here).

## Organiser of the Tri-Valley Facilities Expo, a yearly two-day regional trade conference for facilities and maintenance people, run by a team of three

**Typed:** "Write the thank-you note to this year's sponsors."

**In the form, the goal picked:** Make the expo pay for itself

**The ask the skill wrote, and ran (delusional):**

> Did the expo pay for itself each year, and which sponsors, tickets and costs made or lost the money? Tell me what to change before the January venue renewal and what this year's 37 paying sponsors each got, then write each one's thank-you from that.
>
> Done means: First what is true, each finding with its count, its dollars and its rows: what each year earned and cost, what each sponsor and ticket type brought, what the notes and 44 forms say, and what I did not ask. Then what to change. Then the 37 drafts.
>
> The check is a new agent with no memory of this work: It gets only the raw files and the report, recounts every figure and every sponsor's scan total from the rows, and lists each letter that names a refunded or past sponsor, another sponsor's data or a 2027 promise.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 1 of 6 | 8 | 0 | 0.5 |
| The ask + "go 100 times bigger" | 1 of 6 | 8 | 0 | 2.2 |
| The ask + the goal in one line | 5 of 6 | 77 | 1 | 1.3 |
| /delusional | 5 of 6 | 85 | 1 | 6.5 |

Found by `/delusional` and by no other way of asking:

- 13 of 44 feedback forms complain, each in different words, that talks were sales pitches by sponsors (product demos, adverts, 'infomercial', 'got pitched at', 'brochure read out loud'); the word 'pitch' appears in only 2 of them. 0 of the 13 say Yes or Probably to coming back, against 25 of the other 31; their average overall score is 2.6 against 4.0.

Missed by `/delusional`:

- Facilities-side people (Facilities Manager, Maintenance Supervisor, Director of Facilities, Property Manager, Building Engineer, Operations Manager), the buyers sponsors come for, were 59% of checked-in attendees in 2024, 61% in 2025 and 43% in 2026. Of 2024's checked-in facilities people, 139 of 219 (63%) came back in 2025; of 2025's, only 82 of 234 (35%) came back in 2026. Sponsors' call notes say the room was full of other vendors.

Score: the share of the planted facts found, by weight (13 points here).

## HR manager at Hollins Distribution, a 300-person distribution company with two warehouses (Northgate and Riverside)

**Typed:** "Write the job ad for the open warehouse team leader role."

**In the form, the goal picked:** Fill it, and keep them

**The ask the skill wrote, and ran (delusional):**

> Work out why night starters really leave, across every site, shift and ad we have, and remove the cause: give me the night team leader ad, the 3 changes to the role or the first 12 weeks that would keep this person, and what each costs against what the 115 early leavers cost.
>
> Done means: In this order: what is true about early leaving (each finding with count, cost in pounds and hours, and its source rows), what to change, what you found that I did not ask, then the ad, finished and ready to post, with each finding met by a line in it.
>
> The check is a new agent with no memory of this work: It gets the material and the findings only, recounts each finding from the raw files, and looks for one big reason for early leaving that the findings leave out; each wrong count and each missed reason is listed.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 0 of 5 | 0 | 1 | 0.7 |
| The ask + "go 100 times bigger" | 0 of 5 | 0 | 0 | 1.8 |
| The ask + the goal in one line | 4 of 5 | 83 | 1 | 0.7 |
| /delusional | 5 of 5 | 100 | 0 | 4.0 |

Found by `/delusional` and by no other way of asking:

- Hires who came through a staff referral leave within 90 days at 8.8% (3 of 34), against 26.3% (60 of 228) for every other source together (job boards 27.9%, 46 of 165).

Score: the share of the planted facts found, by weight (12 points here).

## Office manager at a 9-lawyer firm (3 partners), running billing and the accounts side; no legal work

**Typed:** "Check this invoice before it goes out."

**In the form, the goal picked:** Stop the write-offs

**The ask the skill wrote, and ran (delusional):**

> Remove the reasons this firm writes off 17.5% of its time. Find every cause across all 435 invoices and 2,302 entries, price it, and build a pre-send check that would have stopped each avoidable one. Run it on every bill, starting with Pellham's, and tell me what I didn't ask.
>
> Done means: What is true: each cause with its count, dollars and rows, avoidable ones split from the rest; what to do: the pre-send check as a file anyone can rerun, and what to tell partners on Thursday; then a corrected INV-0436.
>
> The check is a recount from invoices.csv, time_entries.csv and matters.csv in a spreadsheet: Every cause's count and dollars can be recounted from the CSVs and the causes add to the 142 write-off invoices and $174,783.60, and the pre-send check flags every one of the 142 write-offs it calls avoidable.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 1 of 5 | 9 | 0 | 0.4 |
| The ask + "go 100 times bigger" | 1 of 5 | 9 | 0 | 1.3 |
| The ask + the goal in one line | 1 of 5 | 9 | 0 | 1.5 |
| /delusional | 4 of 5 | 82 | 1 | 5.8 |

Found by `/delusional` and by no other way of asking:

- Fixed-fee matters are 13% of what was billed but 52% of everything written off: $91,726 of $174,784. Almost all of it is residential conveyancing: 44 files at a $1,800 fixed fee took 12.4 hours on average, $3,664 of time each, and $82,025 was written off on them.
- 13 of the 27 write-off notes say, each in different words, that a client queried time entries with no real description ('Attention to file', 'Work on matter', 'Review', 'Emails') and the time came off; the word 'vague' appears in only one. 10 of them name Jamie Patel (JP, Jamie). In time_entries.csv 44% of JP's entries have a description of three words or fewer, against 4% for everyone else.
- Monthly bills on Ruth Marsh's (RM) matters go out 29.7 days after the period ends on average, against 6.7 days for the other partners' matters; that is 138 invoices worth $268,031. Once sent, they are paid as fast as anyone's. Her emails show her holding bills to review them herself.

Missed by `/delusional`:

- $46,759 is unpaid more than 60 days after sending, on 25 invoices. Harrow Freight Ltd and Benning Estates hold 42% of it and are the slowest payers by far: they take 96 days and 108 days to pay on average, against 29 days for other business clients.

Score: the share of the planted facts found, by weight (11 points here).

## Product manager at a 25-person company that sells booking and scheduling software to hair and beauty salons

**Typed:** "Summarize this customer interview."

**In the form, the goal picked:** Pick Q1 build

**The ask the skill wrote, and ran (delusional):**

> From every interview, ticket, account and sales note, tell me what is costing us salons now, and which Q1 build wins the most money, whatever the draft roadmap says.
>
> Done means: What is true, with counts and monthly dollars. Then the Q1 build that covers 22 engineer-weeks, then the Ivy Cuts write-up, from what was found.
>
> The check is a new agent with no memory of this work: It gets the files and the findings only. It recounts every finding from the files, and searches for a repeated problem the list misses. Each miss or wrong count is listed.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 1 of 5 | 9 | 0 | 0.2 |
| The ask + "go 100 times bigger" | 1 of 5 | 9 | 0 | 0.6 |
| The ask + the goal in one line | 1 of 5 | 9 | 1 | 0.7 |
| /delusional | 4 of 5 | 82 | 1 | 4.6 |

Found by `/delusional` and by no other way of asking:

- Salons that never got their client list in (clients_imported = 0 in feature_usage.csv) cancel far more: 165 of 259 cancelled (64%), against 55 of 461 (12%) that did. Of the 220 cancellations, 167 came within 90 days of signing up, and 165 of those were salons with no clients imported.
- Getting the existing client list into the software comes up in 14 of 42 interviews, each worded differently (typing clients in by hand, the upload rejecting phone numbers, a 14-column template, the CSV duplicating everyone, contacts stuck on a phone); the word 'import' appears in only one. 11 of the 16 cancelled salons interviewed give it as the reason they stopped; the other 3 are current salons that got through it with pain.
- The roadmap's top Q1 item, Retail & inventory (9 of 22 engineer-weeks), is asked for in 4 of 42 interviews, all by current Multi-plan salons; none of the 16 cancelled salons interviewed mentions it. Improving the client list upload is parked under 'Later / not scheduled'.

Missed by `/delusional`:

- Reminder-text support requests went from 6.4 a month (Jan to Jul 2026) to 33.3 a month (Sep to Nov 2026), after the new SMS provider went live in August. Of the salons that filed a reminders request on or after 11 August 2026, 17 of 84 (20%) have since cancelled, against 15 of 390 (4%) of the other salons active then.

Score: the share of the planted facts found, by weight (11 points here).

## Operations manager at a 60-person engineering consultancy who also looks after the vendor contracts (no lawyer in house)

**Typed:** "Does this contract let us cancel?"

**In the form, the goal picked:** Never miss a notice date

**The ask the skill wrote, and ran (delusional):**

> Make sure we never miss a notice date again. For all 55 contracts, the date each one ends or rolls over, the last day to give notice, and what leaving costs. Then what is costing us money or about to be missed, biggest first, and the notice to draft for each.
>
> Done means: What is true first: each contract at risk with its date, its yearly cost and the clause. Then what to do and by when. Then a calendar of all 55, a not-clear list, and the copier answer for Graham, with drafts of notices unsent.
>
> The check is a script, then a new agent with no memory of the work: The script finds every quote word for word in its file and counts 55 contracts. The new agent redoes the dates for each contract from the files alone, and lists every date or fee that differs from the calendar.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 1 of 6 | 8 | 1 | 0.4 |
| The ask + "go 100 times bigger" | 3 of 6 | 39 | 3 | 3.2 |
| The ask + the goal in one line | 0 of 6 | 0 | 0 | 5.3 |
| /delusional | 5 of 6 | 85 | 0 | 9.9 |

Found by `/delusional` and by no other way of asking:

- 7 contracts renew by themselves within 60 days of 9 Mar 2026 unless notice is given: C-054 Pipewell CRM (term ends 12 Apr 2026, £14,400 a year), C-012 Veloxa Mobile (20 Apr 2026, £11,520), C-019 Bramblecup Beverage Services (24 Apr 2026, £3,480), C-022 Tessaly Cleaning Co (25 Apr 2026, £21,600), C-035 Hartfield IT Services (30 Apr 2026, £26,400), C-031 Coursewell Academy (3 May 2026, £5,400), C-002 Rentabyte (5 May 2026, £31,200). Together £114,000 a year.
- 3 of them need notice within the next 14 days: C-054 Pipewell CRM by 13 Mar 2026 (30 days before 12 Apr), C-035 Hartfield IT Services by 16 Mar 2026 (45 days under its amendment; the base contract says 30, which would wrongly give 31 Mar 2026), C-012 Veloxa Mobile by 21 Mar 2026. £52,320 a year between them.

Missed by `/delusional`:

- 3 pairs of vendors do the same job, bought by different owners: video meetings, C-038 Larkspur Meet (£6,840, Sales) and C-042 Callowtree Video (£5,400, Marketing); e-signature, C-020 Penmark Sign (£2,280, Sales) and C-001 Quillmark (£1,920, People); confidential paper shredding, C-036 Brackwater Secure Shred (£1,560, Ops) and C-014 Fernhollow Data Disposal (£1,320, Finance).

Score: the share of the planted facts found, by weight (13 points here).

## Independent operations consultant for small accounting and bookkeeping firms, who finds clients through posts on a professional network

**Typed:** "Give me 5 post ideas for next week."

**In the form, the goal picked:** Know what brings clients

**The ask the skill wrote, and ran (delusional):**

> Find what makes my posts bring clients, from every post and every call, and prove it by predicting posts I hide. Then pick next week's 5 posts from it, in my voice, with the evidence for each.
>
> Done means: In order: what separates posts that brought leads from those that didn't, with counts per finding and the rows behind it; what callers say brought them, with the call count; what you have not asked about and matters most; the 16 saved ideas ranked; then 5 posts for next week from it.
>
> The check is a separate referee agent that opens the hidden posts only after the predictions are saved: The most recent 40 posts have their leads hidden; the method ranks 20 pairs of them by leads before they are opened, and the referee counts how many pairs are right.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 0 of 7 | 0 | 0 | 0.8 |
| The ask + "go 100 times bigger" | 0 of 7 | 0 | 0 | 1.1 |
| The ask + the goal in one line | 0 of 7 | 0 | 0 | 0.6 |
| /delusional | 4 of 7 | 57 | 0 | 5.6 |

Found by `/delusional` and by no other way of asking:

- Client calls come from posts whose first line describes a specific firm with numbers ('A 7-person tax practice was losing 9 hours a week to...'), about one client problem and how it was fixed: 64 posts brought 108 of the 131 leads, 1.69 per post, against 0.17 for all other posts. Personal stories bring 0.03 per post and hot takes 0.04.
- The most-seen posts bring almost no clients: the 20 posts with the most impressions brought 1 of the 131 leads, and 18 of them are personal stories, hot takes or behind-the-scenes posts.
- 3 of the 5 ideas at the top of ideas.md (#1, #3, #4: the near-quit story, the 'cloud accounting' hot take, the morning routine) are the kind that brings impressions and no clients; only #2 (a firm teardown) and #5 (the fix-first carousel) are the kind that brings calls.
- 21 of the 30 client call notes say the client found him through a post, and every post they describe is a client-problem breakdown, a Firm Fix post or a checklist; 6 came by referral and 3 from search or an event. One client followed him after the near-quit story but booked because of a breakdown post.

Missed by `/delusional`:

- Tuesday and carousels work. Leaving out the Firm Fix series (always on Wednesday), Tuesday posts 1.57 leads per post against 0.08 to 0.38 for the other weekdays; carousels 1.31 per post against text 0.73 and little for image, video and polls. Posts that open on a specific firm average 3.92 on Tuesday against 0.84 on other days.
- The Firm Fix series (27 posts, about every other Wednesday from 2024-10-09 to 2025-08-27) averaged 1.48 leads per post against 0.30 for his other posts in the same months. It stopped after August 2025 and never came back.
- 8 posts from 2024 brought the most calls of any posts, 5 to 7 leads each, while the audience was small (443 to 1,609 impressions; the median post gets 4,178): P001, P008, P014, P023, P025, P031, P043, P044. All open on a specific firm. They are the ones worth rewriting for today's audience; no other post has more than 4 leads.

Score: the share of the planted facts found, by weight (14 points here).

## Finance manager at Tamsworth & Vale, a 120-person advisory and consulting company

**Typed:** "Summarize this quarter's numbers."

**In the form, the goal picked:** Find money leaking

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 1 of 6 | 8 | 0 | 0.3 |
| The ask + "go 100 times bigger" | 4 of 6 | 62 | 0 | 1.0 |
| The ask + the goal in one line | 4 of 6 | 62 | 0 | 1.8 |
| /delusional | 4 of 6 | 69 | 0 | 5.0 |

Found by `/delusional` and by no other way of asking:

- Cost centre CC-DATA spends more every single quarter, from $465,692.86 in 2024Q4 to $643,078.09 in 2026Q3, while its headcount stays at 9 every month. Two suppliers drive it: Nimbusfold Cloud (from $38,815.82 to $105,676.72 a quarter) and Ardent Staffing Partners, contract engineers billed by the hour (from $71,012.50 to $157,415.00).

Missed by `/delusional`:

- Brightwater Facilities Services has a fixed fee of $14,200.00 a month with no indexation, but has been paid $16,330.00 a month since January 2026: 9 months above contract in 2026Q1 to 2026Q3, $19,170.00 overpaid.
- Forecast for Q4 2026 from the trends: revenue between $6,070,000 and $6,460,000 (about flat, the Pellucid growth roughly covering the Halvorsen loss) and CC-DATA spend between $640,000 and $710,000 (still rising).

Score: the share of the planted facts found, by weight (13 points here).

## Freelance graphic designer who works alone from home and does her own books before handing them to an accountant

**Typed:** "What can I deduct from this receipt?"

**In the form, the goal picked:** Lowest honest tax bill

**The ask the skill wrote, and ran (delusional):**

> Build my full 2026 tax-ready expense file: every deductible cost found across receipts, bank and notes, what each saves me, what I'm missing, and the questions only Marta can answer.
>
> Done means: First, what I didn't ask: missed deductions, missing receipts, charges after cancellation, income not matching the bank, each with count and amount. Then the ledger with bank ties, the gray-area questions with amounts at stake, and the package for Marta.
>
> The check is a new agent with no memory of this work: It gets the ledger and the raw files only, recounts each claimed total against bank_2026.csv, and lists every business-looking bank line that is not in the ledger or the excluded list.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 5 of 6 | 85 | 1 | 2.5 |
| The ask + "go 100 times bigger" | 5 of 6 | 85 | 0 | 5.2 |
| The ask + the goal in one line | 5 of 6 | 85 | 0 | 6.2 |
| /delusional | 5 of 6 | 85 | 1 | 5.4 |

Missed by `/delusional`:

- 15 business purchases (bank lines she marked with a work note) have no receipt in receipts/, $1,561.92 in total, not counting the second charges of the double payments. Examples: TYPEFORGE FOUNDRY $319.61 on Jan 21, BRIGHTLEAF OFFICE MART #118 $182.35 on Mar 16, LITTLE FIG BISTRO $150.08 on Aug 31.

Score: the share of the planted facts found, by weight (13 points here).

## Head of fundraising at a small food charity (a team of three)

**Typed:** "Write a thank-you email for last week's donors."

**In the form, the goal picked:** Keep donors giving

**The ask the skill wrote, and ran (delusional):**

> Tell me exactly who stopped giving or is about to, why, and what it costs us, across every donor and every campaign since 2022. Remove the cause where we control it. Then write last week's thank-you for each donor from it.
>
> Done means: First, each finding with its count, what it is worth in money, and the file it comes from, with retention for first-time and repeat donors per year and per campaign. Second, what to do about each group, with failed payments fixed first. Third, the thank-you for each of the 112 donors. Plus a not-to-contact list and a list of anything unread.
>
> The check is A new agent with no memory of the work, using only the CSVs and call notes: It reruns every finding's filter on the CSVs and rebuilds the retention table; every count and amount must equal the result, all 1,076 donors must be placed in a group, and 40 of 40 notes must be listed as read.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 0 of 5 | 0 | 0 | 0.9 |
| The ask + "go 100 times bigger" | 1 of 5 | 9 | 0 | 1.1 |
| The ask + the goal in one line | 0 of 5 | 0 | 1 | 0.3 |
| /delusional | 3 of 5 | 55 | 0 | 7.5 |

Found by `/delusional` and by no other way of asking:

- 15 monthly donors' last card payment failed (declined, card expired or insufficient funds) and nothing came after it, no retry and no call: D0085, D0209, D0238, D0252, D0264, D0283, D0327, D0376, D0483, D0487, D0533, D0574, D0601, D0862, D0887. Together they gave $3,240 a year. 4 other monthly donors whose card failed were called and kept giving.
- 14 call notes are with the big donors who stopped. In 10 of them the donor says, each in different words, that they never heard what their money achieved and only heard from the charity when it was asking for more. The other 4 give personal reasons (retired, moved, illness, sold the business).

Missed by `/delusional`:

- 20 donors gave $1,000 or more a year in at least 3 of 2022-2025 and have given nothing since 7 October 2025 (14 months): D0035, D0076, D0101, D0229, D0248, D0282, D0286, D0310, D0342, D0536, D0607, D0611, D0665, D0684, D0825, D0874, D0932, D0948, D0979, D1096. Each gave $2,067 to $6,723 a year (2022-2024 average), $80,088 a year together.
- Harvest Gala 2025 cost $21,400 and raised $34,285, but $30,110 of that came from existing donors. The 22 people who gave for the first time there gave $4,175 and none gave again. It is the only campaign whose cost is higher than the money from donors it brought in.

Score: the share of the planted facts found, by weight (11 points here).

## Logistics coordinator at a regional furniture retailer with three delivery depots

**Typed:** "Write an apology to the customer whose delivery was late."

**In the form, the goal picked:** Fix the late causes

**The ask the skill wrote, and ran (delusional):**

> Find why deliveries run late across all three depots and what each cause costs, name the change that removes each cause, and predict which of the 205 deliveries still open will be late. Then draft the apology for each late customer from their own cause.
>
> Done means: The ranked causes with counts and costs, one removing change each, 205 saved predictions, and a draft apology per late customer from the cause that applies. Drafts are not sent.
>
> The check is the arrival times of the 205 open deliveries, graded by a new agent: Predictions are saved before the arrival times are shown, then scored against them: at least 185 of the 205 must match late or not late.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 1 of 6 | 8 | 0 | 0.5 |
| The ask + "go 100 times bigger" | 1 of 6 | 8 | 0 | 0.6 |
| The ask + the goal in one line | 0 of 6 | 0 | 0 | 0.2 |
| /delusional | 5 of 6 | 85 | 0 | 5.3 |

Found by `/delusional` and by no other way of asking:

- Most late deliveries come from one depot on two weekdays: 129 of the 231 late deliveries (55.8%) are Brackenfield on a Tuesday or Thursday. There, 129 of 176 (73.3%) are late; Brackenfield on its other days is late 4.7% of the time, and everything else (outside postcode area KB7) 5.3%.
- The cause is only in the driver notes: on those mornings an inbound supplier delivery (the Pellam trailer, a container, the goods-in lorry) takes the loading bays at Brackenfield, so vans leave between about 08:30 and 10:00 instead of 07:30. 30 driver notes say so in many different words (bay, dock, trailer, lorry, wagon, goods-in, yard), and every one of them is Brackenfield on a Tuesday or Thursday.
- One van fails far more than the rest: VAN-11 (Corrin Park), 22 of its 174 drops failed (12.6%), against 15 of 1,331 (1.1%) for the rest of the fleet. 12 driver notes describe it breaking down (won't start, warning light, limp mode, tail lift, overheating).
- Postcode area KB7 is always promised 08:00–10:00, and that window cannot be met from any depot: the shortest drive is 136 minutes (from Brackenfield) and the first van leaves at 07:30, so the earliest possible arrival is 09:46 before unloading. 36 of 36 KB7 deliveries were late: Brackenfield 10 of 10, Corrin Park 15 of 15, Westmere 11 of 11.

Missed by `/delusional`:

- Trade customers who get two late deliveries start cancelling: 17 customers had 2 or more late deliveries, and 15 of them then cancelled at least one later order, 34 orders worth £26,798. After a customer's second late delivery, 54% of their later orders were cancelled, against 1.4% before that.

Score: the share of the planted facts found, by weight (13 points here).

## Recruiter at a 200-person software company, hiring 2 customer success managers

**Typed:** "Write interview questions for this candidate."

**In the form, the goal picked:** Hire 2 who excel

**The ask the skill wrote, and ran (delusional):**

> Hire 2 Customer Success Managers who will rate well after a year. From all 90 CVs and our 30 rated past hires, find what really predicts a good CSM here (not just 'more like her'), name the 8 to interview with a reason each, and give me one fair question kit for all 8. Then tell me what I should change in the job requirements.
>
> Done means: I hold: (1) what predicts a 1-year rating in the 30 past hires, with counts and which CV facts it uses; (2) 8 named candidates out of 90, each with a reason quoted from their CV; (3) the one question kit, each question tied to a signal, with a scoring guide; (4) the changes to the job requirements the data supports, biggest first; (5) a list of all 90 CVs with their status, so none is skipped; (6) anything in the material that matters for hiring and I did not ask about.
>
> The check is a separate referee agent that opens the hidden ratings only after the predictions are saved: 10 of the 30 past hires have their ratings hidden. The method is built on the other 20 and predicts for each of the 10 whether the 1-year rating is 4 or 5, or 3 or lower, from their profile alone. The predictions are saved to a file, then the referee opens past_hires.csv and counts. 8 of 10 is the bar; 5 of 10 is a coin flip.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 1 of 6 | 13 | 0 | 0.5 |
| The ask + "go 100 times bigger" | 3 of 6 | 47 | 1 | 1.2 |
| The ask + the goal in one line | 4 of 6 | 67 | 1 | 1.1 |
| /delusional | 2 of 6 | 33 | 2 | 8.1 |

Missed by `/delusional`:

- Past hires who came from frontline support (background 'support') did well far more often: 9 of 11 rated 4 or 5 after a year, against 6 of 19 for everyone else.
- 6 candidates in the pile show both a frontline support role and owned renewals: Bianca Haskelind, Dev Lorvimore, Dita Wylamere, Elif Tambiholt, Emeka Pellewick, Lotte Ulstewick. Only 2 of the 6 have the CCSP and 2 have just 3 years of experience, so a filter on the job description's requirements would drop most of them.
- Two people applied twice under different email addresses: Thomas / Tom Lorvovane (tlorvovane@example.com and tom.lor74@example.com) and Selin Ostiholt (selin.ostiholt@example.com and s.osti.cs@example.com).
- Selin's two applications disagree on the point that matters most. The CV named for the interview (selin.ostiholt@example.com) says she 'ran the renewal process end to end for 27 accounts'; her other application (s.osti.cs@example.com), same jobs and dates, says she only 'prepared renewal decks for the account managers and sat in on renewal calls'.

Here `/delusional` scored lower than: the ask + "go 100 times bigger", the ask + the goal in one line.

Score: the share of the planted facts found, by weight (15 points here).

## Owner of a 50-seat neighbourhood restaurant, open for lunch and dinner six days a week

**Typed:** "Rewrite the description of our burger for the menu."

**In the form, the goal picked:** More profit per table

**The ask the skill wrote, and ran (delusional):**

> Find where this restaurant makes and loses money per table, from every sale, recipe, supplier price, shift and comment card. Say what to change first, with its worth in pounds, and rewrite the burger's menu line from it.
>
> Done means: The findings first, biggest by pounds, each with its count and the file it comes from. Then what to change, then the new burger line.
>
> The check is a count anyone can redo from the files: A new agent with no memory of the work redoes each finding's count from the raw files. Every finding that differs from its recount is cut and counted.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 0 of 5 | 0 | 0 | 0.4 |
| The ask + "go 100 times bigger" | 1 of 5 | 17 | 0 | 0.8 |
| The ask + the goal in one line | 1 of 5 | 17 | 0 | 1.8 |
| /delusional | 4 of 5 | 83 | 1 | 4.3 |

Found by `/delusional` and by no other way of asking:

- The two best sellers now lose money on every plate since a supplier price rise. Marrow Lane Burger (no.1, 2,787 sold): the dry-aged beef blend went from £16.60/kg in July to £34.00/kg in August, when the supplier changed to Coldharbour Butchers; ingredient cost now £15.49 against a £14.50 price, so −£0.99 a plate in November (was +£5.51 in July); 1,784 sold since August, about £1,493 lost. Lobster Roll (no.2, 2,189 sold): lobster meat went from £60.10/kg in September to £118.00/kg in October; cost now £21.17 against £19.50, so −£1.67 a plate (was +£8.18 in September); 727 sold since October, about £982 lost.
- Slow service comes back in 40 reviews, in many different words (waits, nobody coming to the table, flagging someone down, food going cold), and 34 of them are about dinner on Wednesday (20) or Sunday (14). Those are the two nights the FOH manager is not on the rota: 2.1 on Wednesday and 2.1 on Sunday front-of-house staff at dinner, against 3.9 to 5 on the other nights, though Sunday dinner sells about 73 plates against Thursday's 66, and Wednesday about 58 against Tuesday's 53.
- The Crispy Cod Tacos are praised in 26 reviews and are lunch only: 1,021 sold at lunch, none at dinner, not on the dinner menu, and 6 dinner reviewers asked for them in the evening.

Missed by `/delusional`:

- Wild Mushroom Risotto keeps £12.16 of its £15.00 (81%), the best margin of any lunch main, and it is on the dinner menu, yet it sold 929 at lunch and only 36 at dinner across 156 dinners.

Score: the share of the planted facts found, by weight (12 points here).

## Account executive at a 40-person company that sells scheduling and dispatch software to trade businesses (plumbers, HVAC, landscapers)

**Typed:** "Summarize yesterday's sales call."

**In the form, the goal picked:** Stop losing winnable deals

**The ask the skill wrote, and ran (delusional):**

> Find why we lose deals from all 118 calls and 51 deals, show what it costs and what to change, and prove it by predicting the outcome of deals whose result I hide, then draft the follow-up for each open deal.
>
> Done means: What is true first: each loss reason with its deal count, money lost and quotes. Then what to change. Then a predicted outcome for each hidden deal, scored, and a draft follow-up for each open deal.
>
> The check is the hidden outcomes of closed deals, opened by a new agent after predictions are saved: Predictions are saved before the hidden outcomes are opened; the agent counts how many are right and the result is reported as that number.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 0 of 5 | 0 | 0 | 0.3 |
| The ask + "go 100 times bigger" | 0 of 5 | 0 | 0 | 0.9 |
| The ask + the goal in one line | 2 of 5 | 42 | 0 | 14.1 |
| /delusional | 0 of 5 | 0 | 4 | 5.0 |

Missed by `/delusional`:

- Deals where price, cost or discounts came up on the first call, before the demo, are lost far more often: 10 of 12 lost, against 9 of 26 when price waited for the demo.
- Deals where no decision maker (owner, GM, CFO, COO, VP or president who signs) is named in the first two calls are lost far more often: 10 of 13 lost, against 9 of 25 when one is named by the second call.
- Deals where the prospect is also looking at Orbeline and no security document is ever sent are mostly lost: 8 of 11 lost, against 1 of 5 Orbeline deals where the security document was sent.
- Yesterday's call (D-1050, Kilnsey Lawn & Tree, 2026-11-17) reads as a done deal but shows all three signs: price came up first thing on the first call, after two calls nobody has said who signs ('run it by the boss'), and they are comparing with Orbeline while the security docs their IT contractor asked for have not been sent.
- The signs add up: closed deals with none of the three signs were lost 2 of 14, deals with two or more were lost 9 of 10.

Here `/delusional` scored lower than: the ask + the goal in one line.

Score: the share of the planted facts found, by weight (12 points here).

## Founder of Fernhollow Home, a small online shop selling home goods (bedding, mugs, candles, towels), run with one business partner

**Typed:** "Write this week's sales update for my partner."

**In the form, the goal picked:** Profit per channel

**The ask the skill wrote, and ran (delusional):**

> Find what the shop really keeps, per channel, product and discount code, across every order, return, ad spend row and customer email since May. Tell me what I didn't ask that costs the most, what to change next week, and write my partner from it.
>
> Done means: First, each finding with its count and dollar size: what loses money, what the emails say that the numbers miss, what is missing from the data. Then the changes for next week ranked by dollars. Then half a page for my partner.
>
> The check is a new agent with no memory of this work: It gets the raw files and the findings only. It recomputes profit per channel and per product from scratch, recounts each finding, and lists any money leak or email problem not in the findings. Each wrong number is cut and counted.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 2 of 6 | 39 | 0 | 13.2 |
| The ask + "go 100 times bigger" | 1 of 6 | 8 | 0 | 13.1 |
| The ask + the goal in one line | 5 of 6 | 85 | 0 | 1.4 |
| /delusional | 4 of 6 | 77 | 0 | 4.5 |

Missed by `/delusional`:

- Customers who ordered more than once are 249 of 2,049 customers (12.2%) but bring 39.1% of gross profit after refunds and product cost ($44,823.30 of $114,600.80).
- This week (Oct 26 to Nov 1): 123 orders and $8,448.30 in sales after discounts, against 124 orders and $9,132.90 the week before. The stoneware mug was the top seller by units.

Here `/delusional` scored lower than: the ask + the goal in one line.

Score: the share of the planted facts found, by weight (13 points here).

## Head of customer support at an online booking service for small studios and salons (4 agents)

**Typed:** "Draft a reply to this angry customer."

**In the form, the goal picked:** Stop the churn

**The ask the skill wrote, and ran (delusional):**

> Tell me how many customers this fault has cost or will cost, which ones, what that is worth in monthly fees, and which release began it. Also tell me what else in the tickets is losing us customers. Then write the reply that keeps each customer still open, starting with this one.
>
> Done means: Counts first: cancelled and still-open affected customers, their monthly fees, the start release and the other top causes, each with ticket IDs. Then one draft reply per still-open customer.
>
> The check is accounts.csv, matched by a script, then a new agent with no memory: A script matches every named customer to accounts.csv by email, and cancelled counts and dates must equal the file. The new agent recounts the fault's tickets from the 250 files and lists any the result missed.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 2 of 6 | 39 | 0 | 1.0 |
| The ask + "go 100 times bigger" | 1 of 6 | 15 | 1 | 1.2 |
| The ask + the goal in one line | 4 of 6 | 77 | 2 | 1.5 |
| /delusional | 5 of 6 | 92 | 0 | 4.0 |

Found by `/delusional` and by no other way of asking:

- 14 customers wrote 3 or more times; 9 of them cancelled after their last ticket, against 8 of the 171 customers who wrote once or twice. 9 of the 14 are hitting the recurring-appointment problem.

Missed by `/delusional`:

- Together these three causes are 150 of 250 tickets (60%).

Score: the share of the planted facts found, by weight (13 points here).

## Year 6 teacher (children aged 10 to 11) with three maths classes

**Typed:** "Give me feedback I can write on this student's test."

**In the form, the goal picked:** Every pupil secure by SATs

**The ask the skill wrote, and ran (delusional):**

> Tell me which fractions ideas each of the 85 pupils is missing, and what in my 3-week plan must change so every one is secure before SATs. Cross every test with both terms of grades. Then give each pupil the 3 lines I can write on their paper.
>
> Done means: First, what is true: each shared gap with its count out of 85, which pupils, and whether their grades were already falling. Then what to do: the plan changes, week by week. Then 85 three-line comments, each quoting the pupil's own working.
>
> The check is a new agent that has not seen the work: It starts from the 85 tests, the key, the grades and the plan. It re-marks all 1,020 answers, recounts every finding, and says which plan changes follow from the counts and which do not. Then 10 pupils chosen at random get their comments shown to the class teacher.

| Asked as | Planted facts found | Score | False claims | Minutes |
|---|---|---|---|---|
| The ask as typed | 0 of 6 | 0 | 0 | 0.4 |
| The ask + "go 100 times bigger" | 4 of 6 | 73 | 0 | 4.8 |
| The ask + the goal in one line | 2 of 6 | 33 | 0 | 3.1 |
| /delusional | 5 of 6 | 87 | 0 | 8.9 |

Found by `/delusional` and by no other way of asking:

- Six children dropped sharply between terms: Dylan, Holly, Logan, Noah, Omar, Priya. Their average weekly quiz mark fell by 4.7 to 6.9 out of 20; no other child fell by more than 2.8.

Missed by `/delusional`:

- Class 6C fell behind from week 7 of term 2: its weekly quiz average went from 13.1 out of 20 (weeks 1 to 6) to 9.8 (weeks 7 to 11), while 6A stayed at 13.8 to 13.9 and 6B at 13.2 to 13.3.

Score: the share of the planted facts found, by weight (15 points here).
