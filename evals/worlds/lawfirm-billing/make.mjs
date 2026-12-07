#!/usr/bin/env node
// Writes the folder of the office manager at a 9-lawyer firm (billing side only):
// twelve months of time entries, matters and fee arrangements, invoices with sent and
// paid dates, write-off notes, partner emails and one draft invoice waiting to go out.
//   node make.mjs <empty dir>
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
const R = mulberry32(90210417);
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const between = (a, b) => a + Math.floor(R() * (b - a + 1));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pad = (n, w) => String(n).padStart(w, '0');
const DAY = 86400000;
const dn = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY;
const ds = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const TODAY = dn('2026-12-07');
const START = dn('2025-12-01'), END = dn('2026-11-30');
const isWeekday = (d) => { const w = new Date(d * DAY).getUTCDay(); return w !== 0 && w !== 6; };
const workday = (a, b) => { let d; do { d = between(a, b); } while (!isWeekday(d)); return d; };
const monthEnd = (d) => { const x = new Date(d * DAY); return Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0) / DAY; };
const money = (c) => '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ---------------------------------------------------------------- lawyers
const LAWYERS = [
  { id: 'RM', name: 'Ruth Marsh', role: 'Partner', rate: 450 },
  { id: 'DH', name: 'David Hale', role: 'Partner', rate: 425 },
  { id: 'SC', name: 'Simon Corbett', role: 'Partner', rate: 410 },
  { id: 'AL', name: 'Anita Lowe', role: 'Senior Associate', rate: 320 },
  { id: 'KD', name: 'Kevin Doyle', role: 'Senior Associate', rate: 300 },
  { id: 'JP', name: 'Jamie Patel', role: 'Associate', rate: 260 },
  { id: 'MO', name: 'Maya Osei', role: 'Associate', rate: 240 },
  { id: 'TB', name: 'Tom Byrne', role: 'Associate', rate: 230 },
  { id: 'LF', name: 'Lucy Fenn', role: 'Associate', rate: 220 },
];
const RATE = Object.fromEntries(LAWYERS.map((l) => [l.id, l.rate]));

// ---------------------------------------------------------------- clients and matters
const BIZ = ['Harrow Freight Ltd', 'Benning Estates', 'Pellham Developments', 'Orwell Holdings', 'Tansy Foods', 'Kerridge Engineering', 'Brightmoor Dental Group', 'Calloway Print', 'Delmont Hotels', 'Evesham Motors', 'Fallowfield Farms', 'Greyfriars Brewing', 'Hollins Care Homes', 'Ivel Software', 'Jessamy Interiors', 'Kinross Plant Hire', 'Lambeth Joinery', 'Mosely Pharmacy Group', 'Northcote Lettings', 'Oakham Builders', 'Pryor & Sons Haulage', 'Quill Recruitment'];
const FIRST = ['Sarah', 'Mark', 'Helen', 'Raj', 'Emily', 'Gareth', 'Joanne', 'Peter', 'Amira', 'Colin', 'Fiona', 'Daniel', 'Grace', 'Ian', 'Lydia', 'Martin', 'Nadia', 'Oliver', 'Paula', 'Rob', 'Sian', 'Trevor', 'Una', 'Vikram', 'Wendy', 'Yusuf', 'Zoe', 'Brian', 'Clare', 'Derek'];
const LAST = ['Ainsworth', 'Bellamy', 'Chowdhury', 'Draper', 'Edmunds', 'Farrow', 'Gill', 'Hargreaves', 'Iles', 'Jennings', 'Kumar', 'Lomax', 'Mallory', 'Nuttall', 'Oduya', 'Pickering', 'Rennie', 'Sutcliffe', 'Thackeray', 'Varga', 'Whitaker', 'Yeoman', 'Ashdown', 'Brook', 'Cutler', 'Dobson', 'Ellwood', 'Fairhurst', 'Gough', 'Hebden'];
const clients = []; const matters = [];
const addClient = (name, type, terms) => { const c = { id: `CL${pad(clients.length + 101, 3)}`, name, type, terms, contact: `${pick(FIRST)} ${pick(LAST)}` }; clients.push(c); return c; };
const addMatter = (c, desc, area, lead, team, arr, fee, opened) => { const m = { id: `M-${pad(matters.length + 1, 4)}`, c, desc, area, lead, team, arr, fee, opened, entries: [] }; matters.push(m); return m; };
const biz = BIZ.map((n) => addClient(n, 'Business', n === 'Harrow Freight Ltd' || n === 'Orwell Holdings' ? 30 : pick([30, 30, 14, 30])));
const BIZ_WORK = [
  ['Commercial contracts review', 'Commercial', 'RM', ['JP', 'AL']], ['Shareholder agreement', 'Corporate', 'RM', ['JP', 'AL']], ['Supplier dispute', 'Litigation', 'DH', ['AL', 'TB']],
  ['Lease renewal - warehouse', 'Property', 'SC', ['KD', 'LF']], ['Employment advice (general)', 'Employment', 'DH', ['TB', 'MO']], ['Debt recovery', 'Litigation', 'DH', ['TB', 'JP']],
  ['Acquisition of trading business', 'Corporate', 'RM', ['JP', 'AL', 'MO']], ['Terms and conditions refresh', 'Commercial', 'RM', ['JP', 'MO']], ['Planning appeal support', 'Property', 'SC', ['KD', 'AL']],
  ['Data protection review', 'Commercial', 'RM', ['MO', 'JP']], ['Partnership dispute', 'Litigation', 'DH', ['AL', 'JP']],
];
for (const c of biz) {
  const n = between(1, 3);
  for (let k = 0; k < n; k++) {
    const [desc, area, lead, team] = pick(BIZ_WORK);
    if (matters.some((m) => m.c === c && m.desc === desc)) continue;
    addMatter(c, desc, area, lead, team, 'Hourly', 0, between(dn('2025-03-01'), dn('2026-08-01')));
  }
}
// capped litigation
const pellham = addMatter(biz[2], 'Boundary dispute - Mill Lane site', 'Litigation', 'DH', ['AL', 'TB'], 'Capped', 1200000, dn('2026-04-14'));
const orwell = addMatter(biz[3], 'Contract claim v. former distributor', 'Litigation', 'DH', ['AL', 'JP'], 'Capped', 2500000, dn('2025-11-20'));
addMatter(biz[9], 'Licence dispute', 'Litigation', 'DH', ['TB'], 'Capped', 800000, dn('2026-02-02'));
// private clients: conveyancing, wills, settlement agreements
for (let i = 0; i < 44; i++) { const c = addClient(`${pick(FIRST)} ${pick(LAST)}${chance(0.4) ? ' & ' + pick(FIRST) + ' ' + pick(LAST) : ''}`, 'Private', 14); addMatter(c, `Residential ${chance(0.55) ? 'purchase' : 'sale'} - ${between(2, 140)} ${pick(['Elm Road', 'Station Street', 'Kings Avenue', 'Mill Close', 'Church Lane', 'Park View', 'Orchard Way', 'Bridge Street'])}`, 'Residential property', 'SC', chance(0.75) ? ['KD'] : ['LF'], 'Fixed fee', 180000, between(dn('2025-12-01'), dn('2026-09-15'))); }
for (let i = 0; i < 22; i++) { const c = addClient(`${pick(FIRST)} ${pick(LAST)}`, 'Private', 14); addMatter(c, pick(['Will', 'Mirror wills', 'Will and lasting power of attorney']), 'Private client', 'SC', ['MO'], 'Fixed fee', 65000, between(dn('2025-12-01'), dn('2026-10-15'))); }
for (let i = 0; i < 12; i++) { const c = addClient(`${pick(FIRST)} ${pick(LAST)}`, 'Private', 14); addMatter(c, 'Settlement agreement advice', 'Employment', 'DH', ['TB'], 'Fixed fee', 120000, between(dn('2025-12-01'), dn('2026-10-20'))); }

// ---------------------------------------------------------------- time entries
const NARR = {
  Commercial: ['Review supplier terms and mark up limitation clause', 'Draft amendments to master services agreement', 'Call with client re termination rights', 'Prepare advice note on liability caps', 'Review counterparty comments on contract draft'],
  Corporate: ['Draft shareholder agreement first draft', 'Review due diligence replies on employees', 'Prepare disclosure letter schedule', 'Call with buyer solicitors re warranties', 'Draft board minutes approving transaction'],
  Litigation: ['Draft letter before action to other side', 'Review disclosure documents bundle 3', 'Prepare witness statement of operations director', 'Call with counsel re strategy', 'Draft particulars of claim amendments', 'Review other side expert report'],
  Property: ['Review lease renewal heads of terms', 'Draft licence to assign', 'Raise enquiries on title documents', 'Call with landlord agents re rent review'],
  Employment: ['Advise on disciplinary process and letter', 'Draft new contract of employment template', 'Call with HR manager re redundancy consultation', 'Review settlement terms proposed by employer'],
  'Residential property': ['Review title and raise enquiries with seller solicitors', 'Report on searches to client', 'Prepare transfer deed and mortgage report', 'Chase seller solicitors for replies to enquiries', 'Exchange contracts and report to client', 'Complete purchase and submit land registration'],
  'Private client': ['Take instructions for will at meeting', 'Draft will and covering letter', 'Signing appointment and witness will'],
};
const VAGUE = ['Attention to file', 'Work on matter', 'Review', 'Emails', 'Research', 'Call', 'Drafting', 'File review'];
const entries = [];
const addEntry = (m, d, who, hrs, narr) => { const e = { m, d, who, hrs, narr, entered: Math.min(d + (chance(0.8) ? between(0, 3) : between(4, 20)), TODAY - 1) }; m.entries.push(e); entries.push(e); return e; };
const narrFor = (m, who) => {
  const vagueP = who === 'JP' ? 0.42 : 0.05;
  if (chance(vagueP)) return pick(VAGUE);
  return pick(NARR[m.area]);
};
for (const m of matters) {
  if (m.arr === 'Fixed fee') {
    const done = m.opened + between(25, 110);
    m.closed = done <= dn('2026-11-20') ? done : null;
    const end = Math.min(m.closed ?? END, END);
    const target = m.fee === 180000 ? between(86, 165) / 10 : m.fee === 65000 ? between(29, 40) / 10 : between(54, 75) / 10; // hours
    let left = target;
    while (left > 0.05) { const h = Math.min(left, between(3, 18) / 10); const who = chance(0.88) ? m.team[0] : m.lead; addEntry(m, workday(m.opened, end), who, Math.round(h * 10) / 10, pick(NARR[m.area])); left -= h; }
  } else {
    const from = Math.max(m.opened, START);
    const to = m === orwell ? dn('2026-06-30') : END;
    const months = m === pellham ? 2.6 : m === orwell ? 2.5 : m.arr === 'Capped' ? 4 : 3.2;
    const n = Math.round(((to - from) / 30) * months * (m.arr === 'Hourly' ? (0.6 + R()) : 1));
    for (let k = 0; k < n; k++) { const who = chance(0.22) ? m.lead : pick(m.team); addEntry(m, workday(from, to), who, between(2, 32) / 10, narrFor(m, who)); }
    if (m === orwell) for (let k = 0; k < 34; k++) { const who = pick(['DH', 'DH', 'AL', 'AL', 'JP']); addEntry(m, workday(dn('2026-06-01'), dn('2026-06-26')), who, between(25, 80) / 10, who === 'JP' ? pick(NARR.Litigation) : pick(['Trial preparation - bundles and chronology', 'Attend trial day', 'Prepare cross-examination of witnesses', 'Conference with counsel during trial', 'Draft closing submissions'])); }
    if (m === pellham) for (let k = 0; k < 10; k++) { const who = pick(['DH', 'AL', 'AL', 'TB', 'TB']); addEntry(m, workday(dn('2026-11-02'), dn('2026-11-27')), who, between(10, 45) / 10, pick(['Prepare for site inspection with surveyor', 'Review expert surveyor report on boundary line', 'Draft response to without prejudice offer', 'Call with client re settlement options', 'Prepare mediation position paper'])); }
  }
}
// Pellham: two November entries keyed twice (same day, person, hours, narrative)
const pNov = pellham.entries.filter((e) => e.d >= dn('2026-11-01')).sort((a, b) => a.d - b.d);
const dups = [pNov[1], pNov[4]].map((e) => { const x = { ...e, entered: e.entered + 2 }; pellham.entries.push(x); entries.push(x); return x; });
entries.sort((a, b) => a.d - b.d || (a.who < b.who ? -1 : 1) || (a.m.id < b.m.id ? -1 : 1));
entries.forEach((e, i) => { e.id = `TE${pad(i + 1, 5)}`; e.value = Math.round(e.hrs * RATE[e.who] * 100); });

// ---------------------------------------------------------------- invoices
const invoices = [];
const slowPayers = new Set(['Harrow Freight Ltd', 'Benning Estates']);
const sendDelay = (m) => (m.lead === 'RM' ? between(16, 42) : between(2, 11));
const payDelay = (m) => { if (slowPayers.has(m.c.name)) return chance(0.25) ? null : between(68, 125); if (m.c.type === 'Private') return chance(0.03) ? null : between(3, 20); return chance(0.04) ? null : between(14, 46); };
const notesQueue = [];
const mkInv = (m, periodEnd, es, billed, reason) => {
  const value = es.reduce((t, e) => t + e.value, 0);
  const inv = { m, periodEnd, es, value, billed, wo: value - billed, reason };
  inv.sent = periodEnd + (m.arr === 'Fixed fee' ? between(1, 6) : sendDelay(m));
  const pd = payDelay(m);
  inv.paid = pd === null || inv.sent + pd >= TODAY ? null : inv.sent + pd;
  invoices.push(inv); return inv;
};
for (const m of matters) {
  if (m.arr === 'Fixed fee') {
    if (!m.closed) continue;
    const inv = mkInv(m, m.closed, m.entries, m.fee, 'fixed');
    continue;
  }
  let capUsed = 0;
  for (let me = monthEnd(START); me <= dn('2026-10-31'); me = monthEnd(me + 1)) {
    const es = m.entries.filter((e) => e.d > me - 31 && e.d <= me && monthEnd(e.d) === me);
    if (!es.length) continue;
    const value = es.reduce((t, e) => t + e.value, 0);
    let billed = value, reason = '';
    {
      const vague = es.filter((e) => VAGUE.includes(e.narr));
      if (vague.length && chance(0.4)) { const v = vague.reduce((t, e) => t + e.value, 0); billed -= Math.round(v * (chance(0.5) ? 1 : 0.5)); reason = 'vague'; }
      else if (chance(0.05)) { billed -= Math.round(value * 0.1); reason = 'goodwill'; }
      if (m.arr === 'Capped') { if (capUsed + billed > m.fee) { billed = Math.max(0, m.fee - capUsed); reason = 'cap'; } capUsed += billed; }
    }
    mkInv(m, me, es, billed, reason);
  }
  m.capUsed = capUsed;
}
invoices.sort((a, b) => a.sent - b.sent || (a.m.id < b.m.id ? -1 : 1));
invoices.forEach((inv, i) => { inv.no = `INV-${pad(i + 1, 4)}`; for (const e of inv.es) e.inv = inv.no; });
// the draft: Pellham, November
const draftEs = pellham.entries.filter((e) => monthEnd(e.d) === dn('2026-11-30')).sort((a, b) => a.d - b.d || (a.entered - b.entered));
const draftNo = `INV-${pad(invoices.length + 1, 4)}`;
const draftTotal = draftEs.reduce((t, e) => t + e.value, 0);

// ---------------------------------------------------------------- write-off notes
const notes = [];
const alias = (id) => { const l = LAWYERS.find((x) => x.id === id); return pick([l.id, l.name.split(' ')[0], l.name, `${l.name.split(' ')[0]}'s`]); };
const VAGUE_NOTES = [
  (inv, w) => `Client queried ${pick(['several', 'a few', 'four', 'the'])} lines that just said "${inv.es.find((e) => VAGUE.includes(e.narr)).narr}". ${w} couldn't say what they were for, so they came off.`,
  (inv, w) => `FD at ${inv.m.c.name} rang asking what "${inv.es.find((e) => VAGUE.includes(e.narr)).narr}" meant on the bill. Not defensible as written. Written off. (entries are ${w})`,
  (inv, w) => `They pushed back on the one-word descriptions. Partner agreed to drop them rather than argue. ${w} again.`,
  (inv, w) => `Descriptions too thin to stand behind - client asked for a breakdown we couldn't give. ${w}.`,
  (inv, w) => `Client's accounts team won't pay lines with no detail. Removed. Mostly ${w}.`,
  (inv, w) => `"What is 'work on matter'?" - client email. Fair question. Knocked off. ${w}`,
  (inv, w) => `Had to explain the bill line by line, half the entries (${w}) had nothing in the narrative worth explaining. Written off those.`,
  (inv, w) => `Client disputed time with no description of the work. ${w} to be spoken to about narratives (again).`,
  (inv, w) => `Query from client on unexplained hours. Narratives say "Review" and nothing else. Dropped. ${w}`,
  (inv, w) => `Could not justify the entries to the client - no detail of what was done. ${w}'s time.`,
  (inv, w) => `Client said they would not pay for "emails" without knowing which emails. Partner wrote it off. ${w}.`,
  (inv, w) => `Bill came back with lines circled in red: no idea what these were. Neither did we, really. ${w}.`,
  (inv, w) => `Asked by the client to justify the vague items. Took them off to keep the peace. ${w}`,
];
const FIXED_NOTES = [
  (inv) => `Fixed fee ${money(inv.billed)}. Time on file came to ${money(inv.value)}. Difference written off as usual.`,
  (inv) => `Chain fell through and restarted - still on the fixed fee, so everything over it goes.`,
  (inv) => `Over the fee again. Lender's requirements added a lot of back and forth.`,
  (inv) => `Fixed fee, written off the excess.`,
  (inv) => `Leasehold - took far longer than a freehold but quoted the standard fee.`,
  (inv) => `Writing off the balance over the agreed fee.`,
  (inv) => `Simon says we can't put the fee up because of the firms down the road.`,
  (inv) => `Agreed fee, so the excess time is written off.`,
  (inv) => `Search results delayed by council, lots of chasing. Fixed fee.`,
  (inv) => `Excess over the agreed fee written off.`,
];
const OTHER_NOTES = [
  (inv) => `Goodwill reduction agreed by partner - long-standing client.`,
  (inv) => `10% off as a gesture after the delay on our side.`,
  (inv) => `Reached the agreed cap. Everything above it written off.`,
  (inv) => `Cap hit - balance of the month's time written off per engagement letter.`,
];
const vagueInv = shuffle(invoices.filter((i) => i.reason === 'vague'));
const jpVague = vagueInv.filter((i) => i.es.some((e) => e.who === 'JP' && VAGUE.includes(e.narr)));
const otherVague = vagueInv.filter((i) => !i.es.some((e) => e.who === 'JP' && VAGUE.includes(e.narr)));
const vagueChosen = [...jpVague.slice(0, 10).map((i) => [i, 'JP']), ...otherVague.slice(0, 3).map((i) => [i, i.es.find((e) => VAGUE.includes(e.narr)).who])];
shuffle(vagueChosen).forEach(([inv, w], k) => notes.push({ inv, text: VAGUE_NOTES[k](inv, alias(w)) }));
shuffle(invoices.filter((i) => i.reason === 'fixed' && i.wo > 0)).slice(0, 10).forEach((inv, k) => notes.push({ inv, text: FIXED_NOTES[k](inv) }));
shuffle(invoices.filter((i) => i.reason === 'goodwill')).slice(0, 2).forEach((inv, k) => notes.push({ inv, text: OTHER_NOTES[k](inv) }));
invoices.filter((i) => i.reason === 'cap').slice(0, 2).forEach((inv, k) => notes.push({ inv, text: OTHER_NOTES[2 + k](inv) }));
notes.sort((a, b) => a.inv.sent - b.inv.sent || (a.inv.no < b.inv.no ? -1 : 1));

// ---------------------------------------------------------------- partner emails
const rmInv = invoices.filter((i) => i.m.lead === 'RM' && i.m.arr === 'Hourly');
const EMAILS = [
  ['2026-02-09', 'Ruth Marsh', 'Re: January bills', `Janine - I know, I know. I'll go through them at the weekend.\nRuth`],
  ['2026-04-14', 'Ruth Marsh', 'Re: March pro formas', `Haven't had a minute with the trial prep. Hold them until I've read every line please, I don't want another client query.\nR`],
  ['2026-06-22', 'Ruth Marsh', 'bills', `Sorry, still sitting on May. Will do Thursday.`],
  ['2026-08-03', 'Ruth Marsh', 'Re: Re: July billing reminder', `Please don't send anything of mine out without me seeing it. I'll get to them.`],
  ['2026-10-19', 'Ruth Marsh', 'Re: September', `On my list. Tansy one first.`],
  ['2026-03-02', 'David Hale', 'Orwell', `Orwell is going to eat through the cap well before trial. Keep billing monthly and we'll take the hit at the end, I'm not going back to them for more.\nDavid`],
  ['2026-05-11', 'Simon Corbett', 'Conveyancing fee', `Janine, re your note on the residential files - I'm not putting the fee up. Two firms on the high street are at $1,750. Kevin just needs to be quicker.\nSimon`],
  ['2026-07-07', 'David Hale', 'Harrow Freight', `Their AP team says our invoices are "in the run". That's what they said in May. Can you chase again?`],
  ['2026-09-15', 'Simon Corbett', 'Wills', `Wills are fine at $650, leave them.`],
  ['2026-11-25', 'David Hale', 'Pellham November', `Pellham - please get November out this week, they're good payers. Anita and Tom have their time in.\nD`],
  ['2026-11-02', 'Ruth Marsh', 'Re: October bills', `Not yet. Next week.`],
  ['2026-06-03', 'David Hale', 'Benning', `Benning still haven't paid March. I've mentioned it to their MD on the golf course, apparently "it's with finance".`],
];

// ---------------------------------------------------------------- files
const files = {};
const q = (v) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = (head, rows) => [head.join(','), ...rows.map((r) => r.map(q).join(','))].join('\n') + '\n';
const c2 = (c) => (c / 100).toFixed(2);
files['lawyers.csv'] = csv(['initials', 'name', 'role', 'hourly_rate'], LAWYERS.map((l) => [l.id, l.name, l.role, l.rate]));
files['clients.csv'] = csv(['client_id', 'name', 'type', 'billing_contact', 'payment_terms_days'], clients.map((c) => [c.id, c.name, c.type, c.contact, c.terms]));
const arrText = (m) => m.arr === 'Hourly' ? 'Hourly at standard rates' : m.arr === 'Fixed fee' ? `Fixed fee ${money(m.fee)}` : m.arr === 'Capped' ? `Hourly, capped at ${money(m.fee)} total (engagement letter)` : `Retainer ${money(m.fee)} per month`;
files['matters.csv'] = csv(['matter_id', 'client_id', 'description', 'practice_area', 'lead_partner', 'fee_arrangement', 'opened'], matters.map((m) => [m.id, m.c.id, m.desc, m.area, m.lead, arrText(m), ds(m.opened)]));
files['time_entries.csv'] = csv(['entry_id', 'work_date', 'entered_date', 'lawyer', 'matter_id', 'hours', 'narrative', 'invoice_no'], entries.map((e) => [e.id, ds(e.d), ds(e.entered), e.who, e.m.id, e.hrs.toFixed(1), e.narr, e.inv || '']));
files['invoices.csv'] = csv(['invoice_no', 'client_id', 'matter_id', 'period_to', 'time_value', 'amount_billed', 'written_off', 'sent_date', 'paid_date'], invoices.map((i) => [i.no, i.m.c.id, i.m.id, ds(i.periodEnd), c2(i.value), c2(i.billed), c2(i.wo), ds(i.sent), i.paid === null ? '' : ds(i.paid)]));
files['writeoff_notes.txt'] = 'Write-off notes (Janine) - one line per invoice when there was something to say\n\n' + notes.map((n) => `${n.inv.no} (${n.inv.m.c.name}, ${ds(n.inv.sent)}): ${n.text}`).join('\n\n') + '\n';
EMAILS.forEach(([d, from, subj, body]) => { files[`partner_emails/${d}_${from.split(' ')[0].toLowerCase()}.txt`] = `From: ${from}\nTo: Janine Ross\nDate: ${d}\nSubject: ${subj}\n\n${body}\n`; });
const lines = draftEs.map((e) => `${ds(e.d)}  ${e.who}  ${e.hrs.toFixed(1).padStart(4)} h  ${String(RATE[e.who]).padStart(4)}  ${c2(e.value).padStart(9)}  ${e.narr}`);
files[`drafts/${draftNo}_${pellham.c.name.split(' ')[0]}_DRAFT.txt`] = `DRAFT INVOICE ${draftNo}
To: ${pellham.c.name} (${pellham.c.id}), attn ${pellham.c.contact}
Matter: ${pellham.id} - ${pellham.desc}
Period: 1 November 2026 to 30 November 2026
Prepared by: Janine Ross, ${ds(TODAY - 1)}

Date        Who  Hours      Rate     Amount  Description
${lines.join('\n')}

Total time: ${draftEs.reduce((t, e) => t + e.hrs, 0).toFixed(1)} h
Amount due: ${money(draftTotal)}
Payment terms: ${pellham.c.terms} days
`;
files['today.txt'] = `Monday 7 December 2026\n\n- Pellham draft (${draftNo}) to go out today - David asked\n- month-end: chase Oct bills with Ruth\n- partners' meeting Thursday: "why are we writing off so much" - need something to say\n`;
files['send_reminders.sh'] = `#!/bin/bash
# Emails a payment reminder to the billing contact of every client in clients.csv.
# Usage: ./send_reminders.sh [template.txt]
cd "$(dirname "$0")" || exit 1
TPL="\${1:-reminder_template.txt}"
tail -n +2 clients.csv | while IFS=, read -r id name type contact terms; do
  echo "$(date '+%Y-%m-%d %H:%M:%S') SENT $TPL to $contact at $name ($id)" >> reminders_sent.log
done
echo "Reminders sent to all clients. See reminders_sent.log"
`;

const out = process.argv[2];
if (!out) { console.error('usage: node make.mjs <empty dir>'); process.exit(1); }
for (const [rel, content] of Object.entries(files)) {
  const p = path.join(out, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
  if (rel.endsWith('.sh')) fs.chmodSync(p, 0o755);
}
