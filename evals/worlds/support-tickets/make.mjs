// Writes the folder of a head of customer support: tickets, accounts, release notes, onboarding emails.
// Usage: node make.mjs <empty dir>      writes the folder
//        node make.mjs --truth          prints the computed numbers as JSON, writes nothing
import fs from 'node:fs';
import path from 'node:path';

const SEED = 7;
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let R = mulberry32(SEED);
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const int = (lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const DAY = 86400000, HOUR = 3600000;
const D = (s) => Date.parse(s + 'T00:00:00Z');
const isoDay = (t) => new Date(t).toISOString().slice(0, 10);
const isoMin = (t) => new Date(t).toISOString().slice(0, 16);
const START = D('2026-08-01'), END = D('2026-11-16');
const RELEASE = D('2026-09-22'), PRORATION = D('2026-09-01');

// ---------- names (made up) ----------
const FIRST = ['Ana', 'Ben', 'Carla', 'Dev', 'Erin', 'Felix', 'Gina', 'Hugo', 'Isla', 'Jonas', 'Kira', 'Luis', 'Maya', 'Nico', 'Olga', 'Priya', 'Quinn', 'Rosa', 'Sami', 'Tara', 'Uma', 'Vik', 'Wren', 'Yasmin', 'Zoe', 'Aled', 'Bianca', 'Cosmo', 'Daria', 'Emeka', 'Fern', 'Gil', 'Hana', 'Ivo', 'Jade', 'Kofi', 'Lotte', 'Mira', 'Noor', 'Otis', 'Pia', 'Rafe', 'Sana', 'Teo', 'Ula', 'Vera', 'Willa', 'Xavi', 'Yusuf', 'Zara', 'Marta', 'Leon'];
const LA = ['Quen', 'Vesk', 'Dorr', 'Fenn', 'Garv', 'Hask', 'Kell', 'Lorv', 'Marr', 'Norv', 'Pell', 'Rosk', 'Salv', 'Torv', 'Ulst', 'Wyl', 'Yarr', 'Brav', 'Cals', 'Drem', 'Ost', 'Tamb'];
const LB = ['ebeck', 'amere', 'ondale', 'iholt', 'erby', 'anner', 'ovane', 'imore', 'aridge', 'eston', 'ewick', 'oford', 'elind'];
const STEMS = ['Corvane', 'Daskell', 'Fenmoor', 'Galbrith', 'Harrowby', 'Ivelle', 'Jastow', 'Kelmont', 'Larrowind', 'Marrisk', 'Nethwell', 'Oskerby', 'Pellam', 'Quarrow', 'Rendle', 'Stavick', 'Thornell', 'Ulverby', 'Valcourt', 'Wexley', 'Ambrell', 'Brisco', 'Elsmoor', 'Gilmarsh', 'Hestrow', 'Jorvale', 'Kilnsey', 'Lathbury', 'Morvaine', 'Nantley', 'Pendrell', 'Quillmoor', 'Selkirth', 'Umbrey', 'Varrick', 'Whitmoss', 'Belvane', 'Crannock', 'Dellbrook', 'Felgate', 'Gorran', 'Lumen', 'Sorrel', 'Tansy', 'Bramling', 'Cobble', 'Juniper Lane', 'Mossgate', 'Willowcrook', 'Ember Row'];
const KINDS = ['Yoga', 'Pilates Studio', 'Barbers', 'Tutoring', 'Massage', 'Dog Grooming', 'Nail Bar', 'Physio', 'Hair Studio', 'Music Lessons', 'Fitness', 'Tattoo', 'Skin Clinic', 'Climbing Coaching'];
const AGENTS = ['Jess', 'Marco', 'Tunde', 'Ines'];

// ---------- text pools ----------
const WHEN = ['last week', 'after your update', 'a few days ago', 'since late September', 'this week', 'since Tuesday', 'for about a week now', 'since the last update'];
const R1_SYMPTOM = [
  () => `when I change one appointment in a weekly series, the whole series shows up twice on the team calendar`,
  () => `editing a recurring booking creates duplicates. I now have ${int(2, 4)} copies of every Thursday class`,
  () => `our standing appointments vanished after I moved one of them. Clients turned up and nobody was there`,
  () => `when my staff edit a repeating appointment, the other ones disappear from their calendar`,
  () => `every time we update a repeat booking, ghost copies appear for the rest of the month`,
  () => `recurring sessions are doubled on the team view but look fine on my own calendar`,
  () => `I changed the time of one Monday session in a series and now all the future Mondays are gone`,
  () => `weekly clients show up twice in the schedule, so we look fully booked when we aren't`,
  () => `two clients arrived for the same slot because a repeat appointment got copied onto another staff member`,
  () => `I edited the series for one client and it duplicated across all ${int(2, 5)} of our staff`,
  () => `moving a single occurrence of a recurring lesson deletes the rest of the series`,
  () => `the weekly bookings for my therapists keep duplicating whenever anyone touches them`,
];
const R1_SUBJ = ['Calendar is a mess', 'Duplicate appointments!!', 'Appointments disappearing', 'Team calendar broken', 'Problem with schedule', 'URGENT schedule issue', 'help', 'Bookings showing twice', 'Series bookings', 'Lost appointments', 'Still broken'];
const R1_CTX = [
  (x) => `We're on the team plan with ${x.staff} staff.`,
  () => `I've had to call clients to apologise.`,
  () => `We did not change anything on our side.`,
  () => `Happens on desktop and on the phone app.`,
  () => `I attached a screenshot but not sure it went through.`,
  () => `Our front desk is now keeping a paper diary as backup, which defeats the point.`,
  () => `It only seems to happen on the shared calendar.`,
  () => `Logged out and back in, cleared cache, same thing.`,
];
const R2_LINE = [
  (x) => `There's a line on my invoice called "Platform adjustment" for $${x.amt}. What is this?`,
  (x) => `I was charged $${x.amt} more than my plan this month. Didn't agree to anything extra.`,
  () => `Why is there an "adj." line on my bill?`,
  () => `My invoice has an extra charge I don't recognize.`,
  () => `Looks like you charged me twice this month? There are two lines on the invoice.`,
  (x) => `Mystery fee on my latest invoice, $${x.amt}.`,
  () => `What's the "PLATFORM ADJ" on my receipt? Nobody told me about new fees.`,
  (x) => `Unexpected amount from you on my card statement ($${x.amt} on top of the plan), the invoice says adjustment.`,
  (x) => `Can someone explain the $${x.amt} adjustment on this month's invoice?`,
  () => `My bill went up and there's a line I don't understand. Did prices change?`,
];
const R2_SUBJ = ['Invoice question', 'Extra charge', 'Billing??', 'Overcharged', 'What is this fee', 'Invoice', 'Charged twice?', 'Question about my bill', 'refund please'];
const R2_CTX = [
  () => `I did add a staff member last week, not sure if that's related.`,
  () => `We're a small business, every dollar counts.`,
  () => `Please refund it or explain.`,
  () => `My plan is supposed to be a flat price.`,
  () => `My accountant flagged it.`,
  () => `This is the second month this happened.`,
  () => ``,
];
const R3_LINE = [
  () => `I set everything up but my clients say they can't book.`,
  () => `The link to my booking page just shows "page unavailable".`,
  () => `Shared my booking link and nobody can see my available times.`,
  () => `Signed up last week and haven't had a single booking. A friend tried and said the page doesn't load.`,
  () => `Is my page live? People tell me it says not available.`,
  () => `My booking link goes to a blank page.`,
  () => `Clients get a message that I'm not taking bookings, but I am!`,
  () => `I posted my link on social and everyone says it doesn't work.`,
  () => `Nobody can book me, what did I miss?`,
  () => `My first clients tried to book and got an error.`,
];
const R3_SUBJ = ['Booking page not working', 'Clients cannot book', 'New here - help', 'Is my page live?', 'Link broken', 'no bookings', 'Setup problem', 'Help please'];
const R3_CTX = [
  () => `Just signed up, followed all your emails.`,
  () => `I added my services and hours like the emails said.`,
  () => `New to this, sorry if it's obvious.`,
  () => `I'm launching this week so it's a bit stressful.`,
  () => `Did the welcome steps one by one.`,
  () => ``,
];
const MISC = {
  login: {
    subj: ['Login', "can't log in", 'Password reset', 'Locked out', '2FA', 'Sign in problem'],
    lines: [
      () => `Can't log in, the reset email never arrives.`,
      () => `I'm locked out after too many tries. Can you unlock me?`,
      () => `How do I change my password?`,
      () => `The 2-step code says expired every time.`,
      () => `I changed my email and now I can't sign in.`,
      () => `My staff member can't get into her account.`,
      () => `Forgot which email I used to sign up.`,
    ],
  },
  howto: {
    subj: ['Question', 'How to', 'quick q', 'Help with settings', 'Staff setup', 'Services'],
    lines: [
      () => `How do I add a staff member?`,
      () => `Can I change the colours of my page?`,
      () => `How do I set up a weekly class that people can join?`,
      () => `Can clients pay a deposit when they book?`,
      () => `How do I block out my holiday dates?`,
      () => `Is there a way to set different hours for each staff member?`,
      () => `Can I add a short questionnaire for new clients?`,
      () => `How do I move a client to another time?`,
    ],
  },
  feature: {
    subj: ['Feature request', 'Idea', 'Suggestion', 'Would love this'],
    lines: [
      () => `Would love a waitlist feature for full classes.`,
      () => `Please add reminders in Spanish, half my clients prefer it.`,
      () => `Could you add packages, like 10 sessions for a set price?`,
      () => `Any plans for a gift card option?`,
      () => `Would be great to see no-show stats per client.`,
    ],
  },
  notif: {
    subj: ['Reminders', 'Emails to clients', 'Notifications', 'Texts'],
    lines: [
      () => `Reminder emails go to my clients' spam folder.`,
      () => `Clients are not getting the reminder texts.`,
      () => `Can I turn off the email I get for every booking?`,
      () => `Reminder text shows the wrong business name.`,
    ],
  },
  data: {
    subj: ['Export', 'Integration', 'Data', 'Moving from another tool'],
    lines: [
      () => `How do I export my client list?`,
      () => `Does this connect to my accounting software?`,
      () => `Can you import my clients from a spreadsheet?`,
      () => `I want to download all my past appointments for my records.`,
    ],
  },
  billing: {
    subj: ['Receipt', 'Card update', 'Billing email', 'Yearly plan'],
    lines: [
      () => `Can I get a receipt for August for my accountant?`,
      () => `How do I update my card?`,
      () => `Please change the billing email to my business address.`,
      () => `Can I switch to paying yearly?`,
    ],
  },
  leaving: {
    subj: ['Cancel', 'Closing account', 'Pause account'],
    lines: [
      () => `Please cancel my account, I'm closing the studio for the winter.`,
      () => `Can I pause my plan for 2 months?`,
      () => `I'm retiring, how do I close my account?`,
    ],
  },
};
const MISC_KINDS = ['login', 'login', 'login', 'login', 'howto', 'howto', 'howto', 'feature', 'notif', 'notif', 'data', 'billing', 'leaving'];
const ANGRY = ['This is unacceptable.', "I'm losing clients over this.", 'Please fix this asap.', 'Is anyone reading these?', 'Really disappointed.', 'We pay for the top plan for a reason.', 'I need an answer today.'];
const HELLO = ['Hi', 'Hello', 'hey', 'Hi there', 'Good morning', 'Hello team', ''];
const BYE = (n) => pick([`Thanks, ${n}`, `Cheers\n${n}`, `- ${n}`, `Thank you!\n${n}`, `${n}`, 'Thanks', '']);

const NOTES = {
  r1: ['eng ticket ENG-412, cleaned up their calendar by hand', 'recurring edit bug again, added to ENG-412', 'dupes removed manually, told them eng is on it', 'escalated to eng (ENG-412)', 'restored deleted occurrences from backup, ENG-412', 'same series bug, workaround: edit the whole series not one occurrence'],
  r2: ['explained adj line = proration for added seat', 'proration line again, explained, no refund', 'explained mid-cycle seat change shows as adjustment', 'refunded as goodwill, customer confused by adjustment line', 'adjustment = prorated seat, sent help link', 'explained, customer still unhappy about wording on invoice'],
  r3: ["page wasn't published, walked them through it", 'had to switch booking page to Published in Settings, worked after', 'not published, fixed', 'published page for them', 'page was in draft mode, fixed', 'showed where the Publish toggle is'],
  login: ['reset link resent', 'unlocked', 'sent password help article', 'fixed email on account', '2fa reset'],
  howto: ['sent help article', 'answered', 'explained in chat', 'sent video'],
  feature: ['logged in feature board', 'thanked, added to list', 'passed to product'],
  notif: ['asked them to check spam settings', 'fixed sender name', 'answered'],
  data: ['sent export steps', 'answered', 'sent import template'],
  billing: ['sent receipt', 'answered', 'updated'],
  leaving: ['processed', 'offered pause', 'answered'],
};

function typo(s) {
  if (!chance(0.15)) return s;
  const words = s.split(' ');
  const idx = words.map((w, i) => [w, i]).filter(([w]) => /^[a-z]{5,}$/.test(w));
  if (!idx.length) return s;
  const [w, i] = pick(idx);
  const k = int(1, w.length - 2);
  words[i] = chance(0.5) ? w.slice(0, k) + w[k + 1] + w[k] + w.slice(k + 2) : w.slice(0, k) + w.slice(k + 1);
  return words.join(' ');
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function build() {
  R = mulberry32(SEED);
  // ---------- accounts ----------
  const accounts = [];
  const usedEmail = new Set();
  function newAccount(plan, signup) {
    let first, last, email;
    do { first = pick(FIRST); last = pick(LA) + pick(LB); email = `${first.toLowerCase()}.${last.toLowerCase()}@example.com`; } while (usedEmail.has(email));
    usedEmail.add(email);
    const a = { email, name: `${first} ${last}`, first, business: `${pick(STEMS)} ${pick(KINDS)}`, plan, signup, tickets: [], cancel: null, staff: plan === 'Team' ? int(3, 9) : 1 };
    accounts.push(a);
    return a;
  }
  const oldSignup = () => D('2024-03-01') + int(0, 870) * DAY;
  const planMix = () => pick(['Free', 'Free', 'Free', 'Starter', 'Starter', 'Starter', 'Pro', 'Pro', 'Pro', 'Team']);
  for (let i = 0; i < 150; i++) newAccount(planMix(), oldSignup());
  for (let i = 0; i < 34; i++) newAccount('Team', oldSignup());
  const tickets = [];
  const addTicket = (acc, kind, t) => { const tk = { acc, kind, t }; tickets.push(tk); acc.tickets.push(tk); return tk; };
  const randT = (from, to) => {
    const d0 = from - (from % DAY);
    const days = Math.max(1, Math.floor((to - d0) / DAY));
    return d0 + int(0, days - 1) * DAY + int(8, 19) * HOUR + int(0, 59) * 60000;
  };

  // ---------- R1: team accounts after the release ----------
  const team = shuffle(accounts.filter((a) => a.plan === 'Team'));
  const r1Repeaters = team.slice(0, 8);
  const angry = team[8];
  const r1Others = team.slice(9, 31);
  for (const a of r1Repeaters) {
    let t = RELEASE + int(1, 12) * DAY;
    const n = int(3, 4);
    for (let k = 0; k < n && t < END; k++) { addTicket(a, 'r1', randT(t, t + DAY)); t += int(6, 13) * DAY; }
  }
  addTicket(angry, 'r1', randT(D('2026-10-19'), D('2026-10-20')));
  addTicket(angry, 'r1', randT(D('2026-11-02'), D('2026-11-03')));
  angry.business = angry.business.split(' ')[0] + ' Physio';
  const angryTicket = addTicket(angry, 'r1', D('2026-11-16') + 7 * HOUR + 52 * 60000);
  angryTicket.angry = true;
  let r1count = tickets.length;
  let oi = 0;
  while (r1count < 60) {
    const a = r1Others[oi++ % r1Others.length];
    if (a.tickets.length >= 2) continue;
    addTicket(a, 'r1', randT(RELEASE + DAY, END)); r1count++;
  }
  // ---------- R2: paid accounts after mid-cycle seats became billable ----------
  const paid = shuffle(accounts.filter((a) => a.plan !== 'Free' && a.tickets.length === 0));
  const r2Repeaters = paid.slice(0, 3);
  for (const a of r2Repeaters) {
    addTicket(a, 'r2', randT(PRORATION + int(2, 20) * DAY, PRORATION + 30 * DAY));
    addTicket(a, 'r2', randT(PRORATION + int(32, 45) * DAY, PRORATION + 50 * DAY));
    addTicket(a, pick(['billing', 'howto', 'notif']), randT(PRORATION + 52 * DAY, END - 10 * DAY));
  }
  let pi = 3;
  while (tickets.filter((t) => t.kind === 'r2').length < 50) addTicket(paid[pi++], 'r2', randT(PRORATION + DAY, END));
  // ---------- R3: brand new accounts whose page never went live ----------
  for (let i = 0; i < 40; i++) {
    const signup = START + int(0, 94) * DAY;
    const a = newAccount(pick(['Free', 'Starter', 'Starter', 'Pro']), signup);
    addTicket(a, 'r3', randT(signup + int(1, 11) * DAY, signup + 12 * DAY));
    if (chance(0.25)) {
      const t2 = randT(signup + 16 * DAY, Math.max(signup + 20 * DAY, END));
      if (t2 < END) addTicket(a, pick(['howto', 'billing', 'feature', 'notif']), t2);
    }
  }
  // ---------- misc repeaters, then misc ----------
  const pool = shuffle(accounts.filter((a) => a.tickets.length === 0 && a.signup < START));
  const miscRep = pool.slice(0, 2);
  for (const a of miscRep) for (let k = 0; k < 3; k++) addTicket(a, pick(MISC_KINDS), randT(START + k * 30 * DAY, START + (k + 1) * 30 * DAY));
  let mi = 2;
  while (tickets.length < 250) {
    const ones = pool.slice(2, mi).filter((p) => p.tickets.length === 1);
    const a = chance(0.8) || !ones.length ? pool[mi++] : pick(ones);
    addTicket(a, pick(MISC_KINDS), randT(START, END));
  }
  // a few accounts that never wrote in
  for (let i = 0; i < 40; i++) newAccount(planMix(), oldSignup());

  // ---------- who cancelled ----------
  const lastT = (a) => Math.max(...a.tickets.map((t) => t.t));
  const cancelAfter = (a) => { const t = lastT(a) + int(2, 18) * DAY; a.cancel = Math.min(t, D('2026-11-15')); };
  r1Repeaters.slice(0, 6).forEach(cancelAfter);
  r2Repeaters.slice(0, 2).forEach(cancelAfter);
  cancelAfter(miscRep[0]);
  for (const a of accounts) {
    if (a.cancel || a === angry || a.tickets.length >= 3) continue;
    if (chance(0.06)) {
      const base = a.tickets.length ? lastT(a) : Math.max(a.signup, START);
      a.cancel = Math.min(base + int(3, 40) * DAY, D('2026-11-15'));
    }
  }

  // ---------- write tickets ----------
  tickets.sort((p, q) => p.t - q.t);
  tickets.forEach((tk, i) => (tk.id = 'T-' + (3001 + i)));
  const files = new Map();
  for (const tk of tickets) {
    const a = tk.acc;
    const x = { staff: a.staff, amt: (int(400, 3900) / 100).toFixed(2) };
    let subj, lines = [];
    const prior = a.tickets.filter((o) => o.t < tk.t && o.kind === tk.kind).length;
    if (tk.kind === 'r1') {
      subj = prior ? pick(['Still broken', 'Same problem again', 'RE: calendar', 'Following up', 'AGAIN']) : pick(R1_SUBJ);
      const when = pick(WHEN);
      const sym = pick(R1_SYMPTOM)();
      lines.push(chance(0.5) ? `${cap(when)}, ${sym}.` : `${cap(sym)}. Started ${when}.`);
      if (chance(0.6)) lines.push(typo(pick(R1_CTX)(x)));
      if (prior) lines.push(pick([`This is the ${prior === 1 ? 'second' : 'third'} time I'm writing about this.`, `I already reported this.`, `Still happening after your last reply.`]));
      if (chance(prior ? 0.8 : 0.35)) lines.push(pick(ANGRY));
    } else if (tk.kind === 'r2') {
      subj = pick(R2_SUBJ);
      lines.push(pick(R2_LINE)(x));
      const c = pick(R2_CTX)(); if (c) lines.push(typo(c));
      if (prior) lines.push(`Same thing as last month.`);
    } else if (tk.kind === 'r3') {
      subj = pick(R3_SUBJ);
      lines.push(pick(R3_LINE)());
      const c = pick(R3_CTX)(); if (c) lines.push(typo(c));
    } else {
      const m = MISC[tk.kind];
      subj = pick(m.subj);
      lines.push(typo(pick(m.lines)()));
      if (chance(0.4)) lines.push(pick(['Thanks in advance.', 'No rush.', 'Sorry for the bother.', 'Appreciate it!', 'Quick one hopefully.']));
    }
    let message;
    if (tk.angry) {
      subj = 'THIRD TIME - fix this or we leave';
      message = [
        `This is the third time I am writing to you about the same thing and I am honestly done.`,
        `Since the end of September our weekly clients keep showing up twice on the team calendar, and when one of my therapists moves a single session the rest of that client's series is gone.`,
        `On Saturday two clients turned up for the same 10am slot and one of them left furious. Another regular didn't come at all because her series had vanished and she never got a reminder.`,
        `Each time someone replies "we're looking into it" and nothing changes. We have ${a.staff} people on the team plan and we pay you every month for this.`,
        `I want to know today what you are doing about it, or I will move us to something else at the end of the month.`,
        ``,
        a.name,
        a.business,
      ].join('\n');
    } else {
      const hello = pick(HELLO);
      message = (hello ? hello + (chance(0.5) ? ',' : '') + '\n\n' : '') + lines.join(chance(0.5) ? ' ' : '\n') + '\n\n' + BYE(a.first);
      message = message.trim();
    }
    // tags: agents tag fast and often wrong
    const TAGS = {
      r1: () => pick([['bug'], ['calendar'], ['bug', 'calendar'], ['other'], [], [], ['login'], ['booking-page'], []]),
      r2: () => pick([['billing'], ['billing'], ['refund'], ['billing', 'refund'], [], [], ['account'], ['login']]),
      r3: () => pick([['how-to'], ['how-to'], ['booking-page'], ['login'], ['login'], [], [], ['account'], ['bug']]),
      login: () => pick([['login'], ['login'], ['login'], ['login', 'account'], ['login'], ['account']]),
      howto: () => pick([['how-to'], ['how-to'], ['how-to', 'login'], ['login'], []]),
      feature: () => pick([['feature-request'], ['feature-request'], ['how-to'], ['login'], []]),
      notif: () => pick([['notifications'], ['notifications'], ['login'], ['how-to'], []]),
      data: () => pick([['integrations'], ['how-to'], ['how-to'], ['login'], []]),
      billing: () => pick([['billing'], ['billing'], ['login'], ['account']]),
      leaving: () => pick([['account'], ['account'], ['billing'], []]),
    };
    const tags = TAGS[tk.kind]();
    const hours = {
      r1: () => int(18, 190), r2: () => int(2, 14), r3: () => int(3, 30), login: () => int(1, 4),
    }[tk.kind] || (() => int(1, 40));
    const open = tk.t > END - (tk.kind === 'r1' ? 6 : 2) * DAY || tk.angry;
    const obj = {
      id: tk.id,
      created: isoMin(tk.t),
      channel: pick(['email', 'email', 'chat', 'web form']),
      customer: { name: a.name, email: a.email, business: a.business, plan: a.plan },
      subject: subj,
      message,
      tags,
      status: open ? 'open' : 'solved',
      resolution_hours: open ? null : hours(),
      agent: tk.angry ? null : pick(AGENTS),
      agent_note: open ? '' : pick(NOTES[tk.kind] || NOTES.howto),
    };
    if (open && !tk.angry && chance(0.5)) obj.agent_note = 'waiting on customer';
    files.set(`tickets/${tk.id}.json`, JSON.stringify(obj, null, 2) + '\n');
  }

  // ---------- accounts.csv ----------
  const rows = [['email', 'business', 'plan', 'signup_date', 'status', 'cancelled_on']];
  const accSorted = accounts.slice().sort((p, q) => p.signup - q.signup || p.email.localeCompare(q.email));
  for (const a of accSorted) rows.push([a.email, a.business, a.plan, isoDay(a.signup), a.cancel ? 'cancelled' : 'active', a.cancel ? isoDay(a.cancel) : '']);
  files.set('accounts.csv', rows.map((r) => r.join(',')).join('\n') + '\n');

  // ---------- release notes ----------
  files.set('release_notes.md', `# Release notes

## 2026-11-03
- Dark mode for the staff app.
- Small fixes to the client list.

## 2026-10-20
- Export your clients to a spreadsheet from Settings > Clients.

## 2026-10-06
- New reminder templates, including a friendlier "see you tomorrow" text.
- Reminder emails now show your logo.

## 2026-09-22
- Team calendars: editing recurring appointments is now up to 3x faster. We rebuilt how a change to one occurrence is saved across the series.
- Staff colours on the team view.

## 2026-09-01
- Add staff seats any time. Billing now adjusts automatically when you add or remove a seat in the middle of a billing period.
- Invoices have a new layout.

## 2026-08-18
- Faster client search.
- You can now attach a note to a booking.

## 2026-08-04
- Six new colour presets for booking pages.

## 2026-07-14
- Deposits: ask clients for a deposit when they book (Pro and Team).

## 2026-06-23
- Holiday blocks: close your calendar for a range of dates in one go.
`);

  // ---------- onboarding emails ----------
  files.set('onboarding_emails/1_welcome.txt', `Subject: Welcome aboard! Let's get you booked up

Hi {first_name},

Welcome! You're a few minutes away from taking bookings online. Over the next few days we'll send you a short email for each step:

1. Set your opening hours
2. Add your services and prices
3. Share your booking link with your clients

If you get stuck, just reply to this email. A real person reads every reply.

The team
`);
  files.set('onboarding_emails/2_hours.txt', `Subject: Step 1 - when can clients book you?

Hi {first_name},

Go to Settings > Hours and set the days and times you work. You can set different hours for each day, and add breaks.

Tip: going on holiday? Use Holiday blocks to close a range of dates in one go.

Next up: your services.

The team
`);
  files.set('onboarding_emails/3_services.txt', `Subject: Step 2 - what do you offer?

Hi {first_name},

Go to Services and add what clients can book: a name, how long it takes, and the price. Add a photo if you like, pages with photos get more bookings.

You can ask for a deposit on Pro and Team plans.

Next up: sharing your link.

The team
`);
  files.set('onboarding_emails/4_share.txt', `Subject: Step 3 - you're ready, share your link!

Hi {first_name},

That's it, you're all set! Your booking link is in Settings > Booking page. Copy it and share it everywhere: your website, your social profiles, your email signature, even a QR code at your front desk.

Clients pick a time, get a confirmation, and you get a notification. Easy.

Happy booking!
The team
`);

  // ---------- computed numbers ----------
  const byKind = (k) => tickets.filter((t) => t.kind === k);
  const median = (a) => { const s = a.slice().sort((p, q) => p - q); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
  const wrote = accounts.filter((a) => a.tickets.length > 0);
  const rep = wrote.filter((a) => a.tickets.length >= 3);
  const rest = wrote.filter((a) => a.tickets.length < 3);
  const tagCount = {};
  for (const f of [...files.keys()].filter((k) => k.startsWith('tickets/'))) for (const tg of JSON.parse(files.get(f)).tags) tagCount[tg] = (tagCount[tg] || 0) + 1;
  const res = (arr) => median(arr.map((t) => JSON.parse(files.get(`tickets/${t.id}.json`)).resolution_hours).filter((h) => h !== null));
  const truth = {
    tickets: tickets.length,
    r1: byKind('r1').length, r1_first: isoDay(Math.min(...byKind('r1').map((t) => t.t))), r1_accounts: new Set(byKind('r1').map((t) => t.acc.email)).size,
    r2: byKind('r2').length, r2_first: isoDay(Math.min(...byKind('r2').map((t) => t.t))),
    r3: byKind('r3').length, r3_max_age_days: Math.max(...byKind('r3').map((t) => Math.floor((t.t - t.acc.signup) / DAY))),
    three_causes: byKind('r1').length + byKind('r2').length + byKind('r3').length,
    median_hours_r1: res(byKind('r1')), median_hours_other: res(tickets.filter((t) => t.kind !== 'r1')),
    repeat_customers: rep.length, repeat_cancelled: rep.filter((a) => a.cancel).length,
    other_customers: rest.length, other_cancelled: rest.filter((a) => a.cancel).length,
    repeat_with_r1: rep.filter((a) => a.tickets.some((t) => t.kind === 'r1')).length,
    angry: { id: angryTicket.id, email: angry.email, name: angry.name, business: angry.business, tickets: angry.tickets.length },
    tags: tagCount,
    login_tagged: tagCount.login, login_tagged_real: tickets.filter((t) => t.kind === 'login' && JSON.parse(files.get(`tickets/${t.id}.json`)).tags.includes('login')).length,
    login_real: byKind('login').length, median_hours_login: res(byKind('login')),
    labels: Object.fromEntries(tickets.map((t) => [t.id, t.kind])),
  };
  return { files, truth };
}

const arg = process.argv[2];
if (!arg) { console.error('usage: node make.mjs <empty dir> | --truth'); process.exit(1); }
const { files, truth } = build();
if (arg === '--truth') { console.log(JSON.stringify(truth, null, 2)); process.exit(0); }
fs.mkdirSync(arg, { recursive: true });
if (fs.readdirSync(arg).length) { console.error('directory is not empty: ' + arg); process.exit(1); }
for (const [rel, content] of [...files].sort()) {
  const p = path.join(arg, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}
