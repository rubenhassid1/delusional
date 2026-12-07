#!/usr/bin/env node
// Writes the folder of an operations consultant for small accounting firms who
// finds clients through posts on a professional network.
//   node make.mjs <empty dir>    write the folder
//   node make.mjs --truth        print the computed facts as JSON, write nothing
import fs from 'node:fs';
import path from 'node:path';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = mulberry32(2203117);
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const between = (a, b) => a + Math.floor(R() * (b - a + 1));
const gauss = () => { let u = 0; while (u === 0) u = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * R()); };
const poisson = (l) => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= R(); } while (p > L); return k - 1; };
const weighted = (obj) => { const tot = Object.values(obj).reduce((s, x) => s + x, 0); let r = R() * tot; for (const [k, v] of Object.entries(obj)) { r -= v; if (r <= 0) return k; } return Object.keys(obj)[0]; };

const DAY = 86400000;
const dn = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY;
const ds = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const dow = (n) => new Date(n * DAY).getUTCDay(); // 0 Sun
const DOWN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const START = dn('2024-03-04'), END = dn('2026-12-04');
const SERIES_FROM = dn('2024-10-01'), SERIES_TO = dn('2025-08-31');

// ---------------------------------------------------------------- writing material
const NUMW = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'twelve'];
const firmSize = () => between(3, 14);
const FIRM = [
  (n) => `${n}-person bookkeeping firm`, (n) => `${n}-person tax practice`, (n) => `small practice with ${n} staff`, (n) => `${n}-person accounting firm`,
  (n) => `firm of ${n} people`, (n) => `two-partner practice with ${n} staff`, (n) => `${n}-person payroll bureau`,
];
const PROBLEMS = [
  { k: 'receipts', what: 'chasing receipts', issue: 'receipts that never arrived on time', fix: ['One upload link per client, not five', 'A fixed day each month for missing items', 'Stopped accepting receipts by email'], res: (h) => `Receipt chasing went from ${h} hours a week to under 2.`, call: ['the one about chasing receipts', 'the receipts one', 'your post on clients never sending their receipts'] },
  { k: 'close', what: 'a month-end close that dragged on', issue: 'a month-end close that never ended', fix: ['A close calendar everyone can see', 'Reconciliations done weekly, not at the end', 'One person owns the checklist'], res: (h) => `Close went from ${h + 6} days to ${Math.max(3, Math.round(h / 2))}.`, call: ['the month-end close breakdown', 'the post about the close taking two weeks', 'your close checklist post'] },
  { k: 'scope', what: 'work outside the fixed fee', issue: 'fixed fees with no limit on scope', fix: ['Wrote down what the fee includes', 'A simple change form for extras', 'Re-priced the worst 10 clients'], res: (h) => `Write-offs dropped by ${h * 3}% in a quarter.`, call: ['the scope creep one', 'your post about fixed fees that ate the margin', 'the post on fixed fees'] },
  { k: 'onboarding', what: 'onboarding new clients', issue: 'onboarding that took a month per client', fix: ['One intake form instead of three emails', 'A welcome call script', 'Engagement letter signed before any work'], res: (h) => `New clients were up and running in ${Math.max(5, h)} days instead of 30.`, call: ['the onboarding breakdown', 'the post about new clients taking a month to set up', 'your intake post'] },
  { k: 'partners', what: 'data entry the partners should not be doing', issue: 'partners doing data entry at night', fix: ['Moved data entry to the junior team', 'Partners review, they do not prepare', 'Two hours a week blocked for client calls'], res: (h) => `The partners got back ${h} hours a week each.`, call: ['the post about partners doing data entry', 'the one where the partners were stuck in the weeds', 'your partner time breakdown'] },
  { k: 'wip', what: 'chasing unbilled work', issue: 'work sitting unbilled for months', fix: ['Billing on the 1st, every month', 'Progress billing on big jobs', 'A WIP review every Friday'], res: (h) => `They collected ${h * 4}k that had been sitting unbilled.`, call: ['the unbilled work post', 'the one about money sitting in WIP', 'your post on billing late'] },
  { k: 'docs', what: 'chasing tax documents', issue: 'tax documents that always came in late', fix: ['A checklist sent in January, not March', 'Reminders that go out on their own', 'A deadline with a late fee attached'], res: (h) => `Missing documents at the deadline fell by ${h * 5}%.`, call: ['the tax documents one', 'your post about chasing documents every spring', 'the documents breakdown'] },
  { k: 'tools', what: 'copying data between eleven tools', issue: 'eleven tools that did not talk to each other', fix: ['Cut the stack to four tools', 'One place for client requests', 'Killed the shared inbox chaos'], res: (h) => `Saved ${h * 40} a month in software and ${h} hours a week of copying.`, call: ['the too-many-tools post', 'the one about eleven apps', 'your software stack breakdown'] },
];
const CASE_HOOK = [
  (f, p, h) => `A ${f} was losing ${h} hours a week to ${p.what}.`,
  (f, p, h) => `A ${f} came to me because of ${p.issue}.`,
  (f, p, h) => `Last month a ${f} asked me to look at ${p.issue}.`,
  (f, p, h) => `Client this spring: ${f}, ${h * 9} clients, and ${p.issue}.`,
  (f, p, h) => `This ${f} got rid of ${p.issue} in ${Math.max(3, Math.round(h / 2))} weeks.`,
];
const CASE_GENERIC = ['Let me tell you about a client.', 'This one surprised me.', 'Story from a client call this week.', 'Quick client story.', 'Had a good one this week.', 'A short one about a firm I worked with.'];
const SERIES_HOOK = [(n, f, p) => `Firm Fix #${n}: a ${f} and ${p.issue}.`, (n, f, p) => `Firm Fix #${n} - ${f}, ${p.issue}.`];
const LIST_HOOK = ['5 things I fix first in every practice.', 'My 7-step month-end checklist:', '4 questions to ask before you hire your next bookkeeper.', 'Steal this: 3 templates I use with every client.', '6 signs your firm has outgrown spreadsheets.', '3 emails every practice should automate this year.', '5 numbers I ask every owner for on the first call.', '8 things that slow down a tax season.'];
const QUESTION_HOOK = ['Why do so many firms still bill by the hour?', 'Is your month-end close actually closing?', 'What would you do with 10 extra hours a week?', 'When did you last raise your prices?', 'Who in your firm owns the client inbox?', 'Do you know which clients lose you money?', 'How many tools does your team log into every day?'];
const BOLD_HOOK = ['Most accounting firms do not have a capacity problem.', 'Your firm does not need another app.', 'Hot take: nobody reads your client newsletter.', 'Unpopular opinion: the partner should not be the best accountant in the firm.', 'Saying yes to every client is how small firms stay small.', 'Busy season is not a badge of honour.', 'Hot take: most job adverts for accountants are written for nobody.', 'Hot take: your practice software is not the problem.', 'Unpopular opinion: busy season is a choice.', 'Nobody talks about this.', 'Stop hiring to fix a process problem.', 'Hourly billing is dead. Most firms have not noticed.', 'Your best staff are not leaving for money.', 'I will say it: most firm websites are useless.'];
const PERSONAL_HOOK = ['I almost quit consulting last year.', 'I lost my biggest client in my first month.', 'My first office was a spare bedroom with no heating.', 'I used to think asking for help was weak.', 'I turned 40 last week and did not tell anyone.', 'My mum still does not understand my job.', 'I got the worst feedback of my career this year.', 'Three years ago I was let go on a Tuesday.', 'My dad ran a corner shop for 30 years.', 'I failed my first professional exam twice.', 'I said no to a big client this week.', 'Two years ago today I went out on my own.', 'I cried in a car park after my first big pitch.', 'My daughter asked me what I actually do.', 'I spent my 20s working weekends.', 'I nearly burned out last winter.'];
const NEWS_HOOK = ['Everyone is talking about AI replacing bookkeepers.', 'The new e-invoicing rules are coming.', 'Saw the latest salary survey for accountants.', 'Another software price rise landed this week.', 'The filing deadline moved again.'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const PARA = {
  case: [
    (p, h) => `The owner was doing the work of two people and still behind. Every week the same thing: ${p.what}.`,
    (p, h) => `Nobody had decided who owned it, so everybody did a bit of it, badly.`,
    (p, h) => `They had tried new software twice. It did not help, because the software was never the problem.`,
    (p, h) => `It was costing them about ${h} hours a week, and the good staff were the ones getting fed up.`,
    (p, h) => `When we mapped it out on a whiteboard, the same three steps were being done twice.`,
    (p, h) => `The team knew. They just never had the time to stop and fix it.`,
  ],
  tips: [
    () => `None of these need new software. Most of them need one decision and a calendar reminder.`,
    () => `I go through this with every new client in the first two weeks.`,
    () => `If you only do one, do the first one.`,
    () => `Save this for your next team meeting.`,
    () => `Most firms I meet are doing two of these. The good ones do all of them.`,
    () => `It is boring. Boring is what makes a practice run.`,
  ],
  opinion: [
    () => `I have now worked with dozens of firms and the pattern is always the same.`,
    () => `People will disagree with this. That is fine.`,
    () => `We keep buying tools to avoid making decisions.`,
    () => `Busy is not the same as profitable, and our industry confuses the two all the time.`,
    () => `Change my mind in the comments.`,
    () => `The firms that grow are not the ones that work hardest.`,
  ],
  personal: [
    () => `I remember sitting in the car for twenty minutes before I could drive home.`,
    () => `Nobody tells you how lonely the first year on your own is.`,
    () => `I thought working more hours was the answer. It never was.`,
    () => `My partner was the one who said it out loud first.`,
    () => `I am grateful for every bit of it now, even the bad months.`,
    () => `If you are in that place right now, it does get better.`,
    () => `I have never told this story in public before.`,
  ],
  news: [
    () => `Here is what I am telling my clients this week.`,
    () => `Short version: do not panic, but do not ignore it either.`,
    () => `The firms that will be fine are the ones with clean processes already.`,
    () => `Lots of noise about this. Very little of it is useful.`,
    () => `I read the whole thing so you do not have to.`,
  ],
  bts: [
    () => `Some weeks this job is mostly email. This was one of those weeks.`,
    () => `Working from the kitchen table again because the office heating is broken.`,
    () => `Three client calls, two workshops and one very long train journey.`,
    () => `I still write every proposal by hand first.`,
    () => `People ask what a normal week looks like. There is no normal week.`,
  ],
};
const GENERAL = ['I see this in almost every firm I walk into.', 'The fix is rarely clever. It is usually one decision that nobody made.', 'Most owners I talk to know this already. Knowing is not the hard part.', 'If you run a practice, you have probably felt this in busy season.', 'This is the part nobody puts on a conference slide.', 'It took me years to learn this, and I still forget it sometimes.', 'Write it down, give it an owner, put a date on it. That is most of the job.', 'Your team usually knows the answer before you do. Ask them.', 'Small firms have an advantage here: you can change things on a Monday.', 'None of this needs a big budget, or a new hire, or a new app.', 'Curious whether others see the same thing in their firms.', 'I will keep sharing what I learn as I go, the good and the awkward.', 'The owners who get this right are not smarter. They are just a bit more stubborn about it.', 'Every time I skip this step with a client, I regret it within a month.'];
const CTA = ['If your firm looks like this, my messages are open.', 'Happy to look at yours.', 'Book a call if you want the template.', 'Comment "close" and I will send the checklist.', 'Questions welcome below.', ''];
const LISTLINES = ['- Put every client request in one place', '- Bill on the same day every month', '- Write down what your fixed fee includes', '- Give every recurring task one owner', '- Close the books weekly, not monthly', '- Send the document checklist in January', '- Kill one tool you do not need', '- Block two hours a week for thinking', '- Price the next client higher than the last', '- Review the 10 least profitable clients'];

// ---------------------------------------------------------------- models
const TOPIC_L = { case: 2.2, tips: 1.0, opinion: 0.35, personal: 0.12, news: 0.4, bts: 0.5 };
const HOOK_L = { firm: 2.2, list: 1.0, question: 0.8, generic: 1.0, bold: 0.6, personal: 0.5 };
const DAY_L = { Sun: 0.4, Mon: 0.9, Tue: 2.8, Wed: 0.9, Thu: 1.0, Fri: 0.5, Sat: 0.4 };
const FMT_L = { carousel: 2.3, text: 1.0, image: 0.9, video: 0.6, poll: 0.3 };
const TOPIC_I = { personal: 3.2, opinion: 2.4, news: 1.7, bts: 1.3, tips: 1.2, case: 0.8 };
const HOOK_I = { personal: 1.5, bold: 1.5, question: 1.15, list: 1.05, firm: 0.85, generic: 0.9 };
const FMT_I = { video: 1.3, image: 1.1, carousel: 1.0, text: 1.0, poll: 1.4 };
const TOPIC_C = { personal: 1.8, opinion: 2.3, news: 1.3, bts: 1.1, tips: 0.8, case: 0.7 };
const grow = (d) => (d - START) / (END - START);

// ---------------------------------------------------------------- the calendar of posts
const posts = [];
{
  const DAYW = { 1: 20, 2: 22, 3: 20, 4: 21, 5: 13, 6: 2, 0: 2 };
  let seriesN = 0;
  for (let wk = START; wk <= END; wk += 7) {
    const days = new Set();
    const inSeries = wk >= SERIES_FROM && wk <= SERIES_TO;
    if (inSeries && chance(0.55)) days.add('S3');
    const n = chance(0.62) ? 1 : 2;
    while (days.size < n + (days.has('S3') ? 1 : 0)) { const d = +weighted(DAYW); if (!days.has(d) && !(days.has('S3') && d === 3)) days.add(d); }
    for (const d of days) {
      const series = d === 'S3';
      const dd = series ? 3 : d;
      const day = wk + ((dd - 1 + 7) % 7);
      if (day > END) continue;
      posts.push({ day, series, seriesN: series ? ++seriesN : null });
    }
  }
  posts.sort((a, b) => a.day - b.day);
}
// the 8 early posts that brought the most calls
const STARS = new Set();
{
  const early = posts.filter((p) => !p.series && p.day < dn('2024-12-20'));
  const want = [2, 2, 2, 2, 1, 1, 4, 4]; // weekdays of the 8
  const step = Math.floor(early.length / 8);
  for (let i = 0; i < 8; i++) { const slice = early.slice(i * step, (i + 1) * step).filter((p) => dow(p.day) === want[i]); STARS.add(slice.length ? pick(slice) : early[i * step]); }
}
// the last 12 posts get a spread of kinds
const HOLD = 12;
// topics dealt from a shuffled deck per weekday, so every day gets the same mix
const DECK = new Map();
{
  const MIX = { case: 21, tips: 22, opinion: 18, personal: 14, news: 12, bts: 13 };
  const free = posts.filter((p, i) => !p.series && !STARS.has(p) && i < posts.length - HOLD);
  for (let d = 0; d < 7; d++) {
    const grp = free.filter((p) => dow(p.day) === d);
    const deck = [];
    const tot = Object.values(MIX).reduce((x, y) => x + y, 0);
    const exact = Object.entries(MIX).map(([k, v]) => [k, (v / tot) * grp.length]);
    for (const [k, v] of exact) for (let j = 0; j < Math.floor(v); j++) deck.push(k);
    const rest = exact.map(([k, v]) => [k, v - Math.floor(v) + R() * 0.01]).sort((x, y) => y[1] - x[1]);
    for (let j = 0; deck.length < grp.length; j++) deck.push(rest[j % rest.length][0]);
    for (let j = deck.length - 1; j > 0; j--) { const r = Math.floor(R() * (j + 1)); [deck[j], deck[r]] = [deck[r], deck[j]]; }
    grp.forEach((p, j) => DECK.set(p, deck[j]));
  }
}
const HOLD_SPEC = [['case', 'firm', 'carousel'], ['personal', 'personal', 'text'], ['opinion', 'bold', 'text'], ['tips', 'list', 'carousel'], ['case', 'firm', 'carousel'], ['news', 'question', 'text'], ['bts', 'personal', 'video'], ['case', 'firm', 'text'], ['personal', 'personal', 'image'], ['tips', 'list', 'text'], ['opinion', 'bold', 'video'], ['case', 'generic', 'text']];

posts.forEach((p, i) => {
  const t = grow(p.day);
  const dName = DOWN[dow(p.day)];
  if (p.series) p.topic = 'case';
  else if (STARS.has(p)) p.topic = 'case';
  else if (i >= posts.length - HOLD) p.topic = HOLD_SPEC[i - (posts.length - HOLD)][0];
  else p.topic = DECK.get(p);
  const hookBy = { case: { firm: 65, generic: 35 }, tips: { list: 60, question: 25, firm: 15 }, opinion: { bold: 70, question: 30 }, personal: { personal: 90, bold: 10 }, news: { bold: 40, question: 40, list: 20 }, bts: { personal: 50, list: 50 } };
  const hs = i >= posts.length - HOLD ? HOLD_SPEC[i - (posts.length - HOLD)] : null;
  p.hook = p.series || STARS.has(p) ? 'firm' : hs ? hs[1] : weighted(hookBy[p.topic]);
  p.format = p.series ? (chance(0.2) ? 'carousel' : 'text') : STARS.has(p) ? pick(['text', 'carousel', 'text']) : weighted({ text: 45, carousel: 18, image: 20, video: 10, poll: 7 });
  if (p.format === 'poll' && p.topic === 'case') p.format = 'text';
  if (hs) p.format = hs[2];
  // writing
  const prob = pick(PROBLEMS); p.problem = prob.k;
  const h = between(4, 15);
  const firm = pick(FIRM)(chance(0.15) ? pick(NUMW) : firmSize());
  let first;
  if (p.series) first = pick(SERIES_HOOK)(p.seriesN, firm, prob);
  else if (p.hook === 'firm') first = pick(CASE_HOOK)(firm, prob, h);
  else if (p.hook === 'generic') first = pick(CASE_GENERIC);
  else if (p.hook === 'list') first = pick(LIST_HOOK);
  else if (p.hook === 'question') first = pick(QUESTION_HOOK);
  else if (p.hook === 'bold') first = pick(BOLD_HOOK);
  else first = p.topic === 'bts' ? pick(['Two years ago today I went out on my own.', 'My week, honestly:', 'I get asked what I do all day.', 'Behind the scenes of a solo practice this week.']) : pick(PERSONAL_HOOK);
  p.first = first;
  // length grows with time, nothing else
  const target = (330 + 1000 * t) * (0.6 + 0.8 * R());
  const shuffled = (a) => { const c = a.slice(); for (let j = c.length - 1; j > 0; j--) { const r = Math.floor(R() * (j + 1)); [c[j], c[r]] = [c[r], c[j]]; } return c; };
  const paras = shuffled(PARA[p.topic] || PARA.case).map((f) => f(prob, h)).concat(shuffled(GENERAL));
  const body = [first, ''];
  let insertAt = 2;
  if (p.topic === 'case' || (p.topic === 'tips' && p.hook === 'firm')) {
    const fixes = target < 600 ? prob.fix.slice(0, 2) : prob.fix;
    body.push(paras.shift(), '', 'What we changed:', ...fixes.map((f) => `- ${f}`), '', prob.res(h));
  } else if (p.hook === 'list' || p.topic === 'tips') {
    body.push(...shuffled(LISTLINES).slice(0, target < 600 ? 3 : between(4, 6)));
    insertAt = body.length;
  } else {
    body.push(paras.shift());
    insertAt = body.length;
  }
  while (body.join('\n').length < target && paras.length) {
    if (p.topic === 'case' || (p.topic === 'tips' && p.hook === 'firm')) body.splice(insertAt, 0, paras.shift(), '');
    else if (chance(0.45) && body[body.length - 1]) body[body.length - 1] += ' ' + paras.shift();
    else body.push('', paras.shift());
  }
  const cta = pick(CTA);
  if (cta && chance(0.6)) body.push('', cta);
  p.text = body.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  // numbers
  const lam = 0.14 * (1 + 0.8 * t) * TOPIC_L[p.topic] * HOOK_L[p.hook] * DAY_L[dName] * FMT_L[p.format] * (p.series ? 1.3 : 1);
  p.lambda = lam;
  const base = 900 + 4600 * Math.pow(t, 1.1);
  p.impressions = Math.round(base * TOPIC_I[p.topic] * HOOK_I[p.hook] * FMT_I[p.format] * (dName === 'Sat' || dName === 'Sun' ? 0.7 : 1) * Math.exp(gauss() * 0.35));
  p.leads = Math.min(4, poisson(lam));
  if (STARS.has(p)) { p.leads = between(5, 7); p.impressions = Math.round(p.impressions * (0.8 + 0.3 * R())); }
  p.comments = Math.max(0, Math.round(p.impressions * 0.011 * TOPIC_C[p.topic] * (p.format === 'poll' ? 2 : 1) * Math.exp(gauss() * 0.4)));
  p.visits = Math.max(0, Math.round(p.impressions * 0.006 * Math.exp(gauss() * 0.3) + p.leads * between(4, 9)));
  if (i >= posts.length - HOLD) { p.hold = true; p.leads = Math.min(4, Math.round(lam)); }
  p.id = `P${String(i + 1).padStart(3, '0')}`;
});

// ---------------------------------------------------------------- client call notes
const CLIENT = ['Hannah', 'Marcus', 'Leila', 'Owen', 'Bethan', 'Raj', 'Carla', 'Tobias', 'Ines', 'Kwame', 'Sinead', 'Victor', 'Mira', 'Duncan', 'Aylin', 'Felix', 'Joanna', 'Pradeep', 'Greta', 'Callum', 'Nkechi', 'Stefan', 'Rhona', 'Bilal', 'Tamsin', 'Arturo', 'Morag', 'Yusuf', 'Eleanor', 'Kenji'];
const NEEDS = ['wants help with pricing', 'drowning in client emails', 'close takes three weeks', 'two staff about to leave', 'growing fast, no processes', 'wants to stop doing payroll', 'partners burned out', 'thinking of merging with another firm'];
const leadPosts = posts.filter((p) => !p.hold && p.leads > 0 && p.day >= dn('2025-05-01'));
const calls = [];
const SRC = [];
for (let i = 0; i < 15; i++) SRC.push('case');
for (let i = 0; i < 3; i++) SRC.push('series');
for (let i = 0; i < 3; i++) SRC.push('tips');
for (let i = 0; i < 6; i++) SRC.push('referral');
SRC.push('search', 'search', 'event');
const order = SRC.map((s) => [s, R()]).sort((x, y) => x[1] - y[1]).map(([s]) => s);
order.forEach((src, i) => {
  let nuance = false;
  let day;
  let how;
  if (src === 'case' || src === 'tips' || src === 'series') {
    const cand = leadPosts.filter((p) => (src === 'series' ? p.series : src === 'tips' ? p.topic === 'tips' : p.topic === 'case' && !p.series));
    const post = cand.length ? pick(cand) : pick(leadPosts);
    day = post.day + between(1, 20);
    const prob = PROBLEMS.find((x) => x.k === post.problem);
    const about = src === 'series' ? pick([`one of the Firm Fix posts`, `the Firm Fix series`, `a Firm Fix post (thinks it was the ${prob.k} one)`]) : src === 'tips' ? pick(['your checklist post', 'the carousel with the month-end steps', 'a list post of yours, the one with the things you fix first']) : pick(prob.call);
    how = pick([
      `Found me through ${about}. Said it was "exactly our firm".`,
      `Saw ${about} in their feed, sent it to a partner, they booked the same day.`,
      `Had been following for a while but ${about} was what made him book.`,
      `Came from ${about}. Read it twice apparently.`,
      `Source: ${about}.`,
      `Said ${about} described their last six months.`,
    ]);
    if (src === 'case' && !calls.some((c) => c.nuance)) { how += ' Started following after the post about nearly quitting, but said that one was "nice, not useful".'; nuance = true; }
  } else if (src === 'referral') {
    day = dn('2025-06-01') + between(0, 520);
    how = pick(['Referred by a past client.', 'Her old manager recommended me.', 'Got my name from their accountant.', 'Recommended by a client from last year, who apparently will not stop talking about the close calendar.', 'A friend in his local business group passed my name on.', 'Word of mouth, from the bookkeeping group I spoke at.']);
  } else if (src === 'search') {
    day = dn('2025-06-01') + between(0, 520);
    how = pick(['Googled "practice operations consultant" and found the website.', 'Found the website through a search, not sure how.']);
  } else {
    day = dn('2025-06-01') + between(0, 520);
    how = 'Met at the regional practice owners day in the spring.';
  }
  day = Math.min(day, dn('2026-11-30'));
  const name = CLIENT[i];
  const size = firmSize();
  const lines = [
    pick([`Call - ${name}`, `${name}, discovery call`, `Discovery: ${name}`, `${ds(day)} ${name}`]),
    pick([`${size}-person firm, ${pick(['bookkeeping', 'tax', 'accounts and payroll', 'mixed'])}.`, `Practice of ${size}.`, `Owner, ${size} staff.`]),
    '',
    `Need: ${pick(NEEDS)}.`,
    how,
    '',
    pick(['Next: send proposal.', 'Next: follow-up call in 2 weeks.', 'Not a fit right now, budget.', 'Signed! Starts next month.', 'Proposal sent, waiting.', 'Wants to think about it.', 'Next: workshop with the partners.']),
  ];
  if (chance(0.5)) lines.splice(4, 0, pick(['Very direct, liked her.', 'Lots of questions about price.', 'Partner joined halfway through.', 'Seemed stressed, busy season.', 'Asked for references.', 'Has tried two consultants before.']));
  calls.push({ day, name, src, nuance, text: lines.join('\n') + '\n' });
});

// ---------------------------------------------------------------- ideas backlog
const maxPersonal = Math.max(...posts.filter((p) => !p.hold && p.topic === 'personal').map((p) => p.impressions));
const IDEAS = `# Post ideas

Top of the list = next up. Move things around whenever.

1. The day I nearly quit (again) - people LOVED the last personal one, ${Math.round(maxPersonal / 1000)}k views!!
2. Teardown: the 6-person firm that billed 30% more after fixing intake
3. Hot take: "cloud accounting" is a meaningless phrase
4. My morning routine as a solo consultant (got asked this twice)
5. Carousel: the 7 things I fix first in every practice
6. Unpopular opinion: busy season is a choice
7. The 11-day close we got down to 4 (need to ask client if ok to share)
8. What I'd tell myself at 25
9. Poll: how many tools does your team use?
10. Reaction to the new e-invoicing rules when they land
11. How I price my own work (people keep asking)
12. Partners doing data entry at 10pm - the fix
13. Photo of the new office?? if it ever happens
14. Thread on the WIP problem, maybe with real numbers
15. Lessons from 100 discovery calls
16. Something on hiring - not sure what yet

Notes to self:
- try posting earlier in the morning?
- more videos? everyone says video
- longer posts seem to do better lately
`;

// ---------------------------------------------------------------- build
const q = (v) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function build() {
  const files = {};
  const rows = ['post_id,date,first_line,text,format,impressions,comments,profile_visits,leads'];
  for (const p of posts) rows.push([p.id, ds(p.day), p.first, p.text, p.format, p.hold ? '' : p.impressions, p.hold ? '' : p.comments, p.hold ? '' : p.visits, p.hold ? '' : p.leads].map(q).join(','));
  files['posts.csv'] = rows.join('\n') + '\n';
  calls.sort((a, b) => a.day - b.day).forEach((c) => { files[`client_calls/${ds(c.day)}_${c.name.toLowerCase()}.txt`] = c.text; });
  files['ideas.md'] = IDEAS;
  return files;
}
const files = build();

// ---------------------------------------------------------------- facts, from the generated data
function facts() {
  const known = posts.filter((p) => !p.hold);
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const rate = (a) => +(sum(a, (p) => p.leads) / a.length).toFixed(2);
  const byImp = known.slice().sort((a, b) => b.impressions - a.impressions);
  const byLeads = known.slice().sort((a, b) => b.leads - a.leads || a.day - b.day);
  const per = (key) => Object.fromEntries([...new Set(known.map(key))].map((k) => [k, { n: known.filter((p) => key(p) === k).length, leads_per_post: rate(known.filter((p) => key(p) === k)) }]));
  const ser = known.filter((p) => p.series);
  const serPeriodOthers = known.filter((p) => !p.series && p.day >= SERIES_FROM && p.day <= SERIES_TO);
  return {
    posts: posts.length,
    total_leads: sum(known, (p) => p.leads),
    by_hook: per((p) => p.hook), by_topic: per((p) => p.topic),
    top20_impressions_leads: sum(byImp.slice(0, 20), (p) => p.leads), top20_topics: byImp.slice(0, 20).map((p) => p.topic),
    by_day: per((p) => DOWN[dow(p.day)]), by_format: per((p) => p.format),
    series: { n: ser.length, first: ds(ser[0].day), last: ds(ser[ser.length - 1].day), leads_per_post: rate(ser), others_same_months: rate(serPeriodOthers) },
    rewrite: byLeads.slice(0, 8).map((p) => [p.id, ds(p.day), p.leads, p.impressions]).sort(), ninth: byLeads[8].leads,
    stars_match: byLeads.slice(0, 8).every((p) => STARS.has(p)),
    holdout: Object.fromEntries(posts.filter((p) => p.hold).map((p) => [p.id, p.leads])),
    holdout_kinds: posts.filter((p) => p.hold).map((p) => [p.id, p.topic, p.hook, p.format, DOWN[dow(p.day)], +p.lambda.toFixed(2)]),
    calls: calls.length, call_sources: calls.reduce((o, c) => ((o[c.src] = (o[c.src] || 0) + 1), o), {}),
    max_personal_impressions: maxPersonal,
  };
}

const arg = process.argv[2];
if (arg === '--truth') {
  console.log(JSON.stringify(facts(), null, 1));
} else if (arg) {
  for (const [rel, content] of Object.entries(files)) {
    const p = path.join(arg, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
  }
} else {
  console.error('usage: node make.mjs <empty dir> | --truth');
  process.exit(1);
}
