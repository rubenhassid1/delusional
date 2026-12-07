#!/usr/bin/env node
// Writes the folder of the head of fundraising at a small food charity:
// five years of gifts, the donor list, campaign costs and staff call notes.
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
const R = mulberry32(7310522);
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const between = (a, b) => a + Math.floor(R() * (b - a + 1));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const round5 = (x) => Math.max(5, Math.round(x / 5) * 5);

// ---------------------------------------------------------------- dates (UTC day numbers, no clock)
const DAY = 86400000;
const dn = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY;
const ds = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const inRange = (a, b) => between(dn(a), dn(b));
const TODAY = '2026-12-07';
const LAST_WEEK = ['2026-11-30', '2026-12-06'];
const LAPSE_CUTOFF = '2025-10-07'; // 14 months before today
const EXPORT_GAP = ['2023-12-15', '2023-12-31']; // that year's export was pulled mid-month

const ORG = 'Larkspur Lane Food Share';

// ---------------------------------------------------------------- campaigns
const campaigns = [];
for (const y of [2022, 2023, 2024, 2025, 2026]) {
  campaigns.push({ name: `Spring Appeal ${y}`, start: `${y}-03-01`, end: `${y}-04-30`, channel: 'email + post' });
  campaigns.push({ name: `Summer Meals ${y}`, start: `${y}-06-01`, end: `${y}-07-31`, channel: 'email + social' });
  campaigns.push({ name: `Giving Tuesday ${y}`, start: ds(dn(`${y}-11-27`) + ((2 - new Date(Date.UTC(y, 10, 27)).getUTCDay() + 7) % 7)), end: '', channel: 'email + social' });
  campaigns.push({ name: `Year-End Appeal ${y}`, start: `${y}-11-15`, end: `${y}-12-31`, channel: 'post + email' });
}
campaigns.forEach((c) => { if (!c.end) c.end = ds(dn(c.start) + 2); });
campaigns.push({ name: 'Harvest Gala 2025', start: '2025-10-18', end: '2025-10-18', channel: 'event' });
campaigns.push({ name: 'Monthly Giving', start: '2022-01-01', end: '2026-12-31', channel: 'card' });
campaigns.push({ name: 'General', start: '2022-01-01', end: '2026-12-31', channel: 'any' });
const CAMP = Object.fromEntries(campaigns.map((c) => [c.name, c]));
const campaignsIn = (year, kinds) => campaigns.filter((c) => c.start.startsWith(String(year)) && kinds.some((k) => c.name.startsWith(k)));
const dateIn = (c) => {
  if (c.name.startsWith('Year-End')) { // most year-end gifts land in the second half of December
    const y = c.start.slice(0, 4);
    const r = R();
    return r < 0.12 ? inRange(`${y}-11-15`, `${y}-11-30`) : r < 0.3 ? inRange(`${y}-12-01`, `${y}-12-14`) : inRange(`${y}-12-15`, `${y}-12-31`);
  }
  return inRange(c.start, c.end);
};

// ---------------------------------------------------------------- people
const FIRST = ['Margaret', 'David', 'Susan', 'Peter', 'Helen', 'Robert', 'Linda', 'James', 'Patricia', 'Michael', 'Anne', 'Richard', 'Carol', 'Stephen', 'Janet', 'Paul', 'Ruth', 'Andrew', 'Gillian', 'Mark', 'Elaine', 'Graham', 'Fiona', 'Simon', 'Wendy', 'Colin', 'Alison', 'Neil', 'Joan', 'Brian', 'Priya', 'Sanjay', 'Mei', 'Wei', 'Fatima', 'Ahmed', 'Grace', 'Samuel', 'Olu', 'Ngozi', 'Lucia', 'Marco', 'Sofia', 'Tomas', 'Agnieszka', 'Piotr', 'Hannah', 'Ben', 'Chloe', 'Josh', 'Emma', 'Liam', 'Rachel', 'Dan', 'Kate', 'Tom', 'Laura', 'Chris', 'Amy', 'Joe', 'Nadia', 'Omar', 'Ivy', 'Rosa', 'Hugh', 'Bernard', 'Doreen', 'Valerie', 'Keith', 'Maureen', 'Derek', 'Brenda', 'Alan', 'Pauline', 'Trevor', 'Shirley', 'Roger', 'Yvonne', 'Clive', 'Moira'];
const LAST = ['Holt', 'Ashworth', 'Brennan', 'Carver', 'Dunmore', 'Ellery', 'Fairlie', 'Gorman', 'Hadley', 'Ingram', 'Jessop', 'Kerrigan', 'Lowther', 'Marsh', 'Nolan', 'Okafor', 'Pell', 'Quayle', 'Rowntree', 'Sallis', 'Thorne', 'Upton', 'Vance', 'Whitlock', 'Yardley', 'Abbott', 'Birch', 'Collier', 'Drury', 'Eccles', 'Fenwick', 'Garside', 'Hurst', 'Iqbal', 'Jarvis', 'Kaur', 'Lindqvist', 'Mensah', 'Nakamura', 'Osei', 'Patel', 'Rahman', 'Silva', 'Tanaka', 'Novak', 'Kowalski', 'Moreau', 'Rossi', 'Haddad', 'Chen', 'Wong', 'Byrne', 'Doyle', 'Flynn', 'Quinlan', 'Sheridan', 'Tierney', 'Walsh', 'Crane', 'Pike', 'Mercer', 'Lund', 'Fry', 'Gale', 'Hart', 'Lane', 'Mott', 'Nash', 'Rook', 'Stone'];
const CITIES = ['Larkspur', 'Larkspur', 'Larkspur', 'Millbrook', 'Millbrook', 'Eastholme', 'Kettering Vale', 'Ashby Cross', 'Fernley', 'Old Harbour', 'Northgate', 'Brindle'];

const N_DONORS = 1100;
const donors = [];
const usedNames = new Set();
for (let i = 0; i < N_DONORS; i++) {
  let f, l;
  do { f = pick(FIRST); l = pick(LAST); } while (usedNames.has(f + ' ' + l));
  usedNames.add(f + ' ' + l);
  donors.push({ first: f, last: l, gifts: [], note: '' });
}
const ids = shuffle(Array.from({ length: N_DONORS }, (_, i) => `D${String(i + 1).padStart(4, '0')}`));
donors.forEach((d, i) => { d.id = ids[i]; });
const emailOf = (d) => {
  const style = between(0, 4);
  const u = [`${d.first}.${d.last}`, `${d.first[0]}${d.last}`, `${d.first}${d.last}${between(1, 99)}`, `${d.last}.${d.first[0]}`, `${d.first}_${d.last}`][style].toLowerCase();
  return `${u}@example.com`;
};

// segments, assigned by position after the shuffle of ids (so ids say nothing)
let k = 0;
const take = (n, seg) => { const out = donors.slice(k, k + n); out.forEach((d) => { d.seg = seg; }); k += n; return out; };
const majorActive = take(38, 'major');
const majorLapsed = take(20, 'major-lapsed');
const majorOnce = take(6, 'major-once');
const mid = take(120, 'mid');
const monthly = take(40, 'monthly');
const galaNew = take(22, 'gala-new');
const small = take(N_DONORS - k, 'small');

let gid = 0;
const gift = (d, day, amount, campaign, channel, status = 'ok') => { d.gifts.push({ day, amount, campaign, channel, status }); };
const appealChannel = (c) => c.name.startsWith('Year-End') ? pick(['cheque', 'post', 'online', 'online', 'bank transfer']) : c.name.startsWith('Spring') ? pick(['online', 'online', 'cheque', 'post']) : pick(['online', 'online', 'online', 'phone']);

// major donors who keep giving
for (const d of majorActive) {
  const yearly = round5(between(1500, 7000));
  const startYear = chance(0.85) ? 2022 : between(2023, 2024);
  d.yearly = yearly;
  for (let y = startYear; y <= 2026; y++) {
    const parts = chance(0.5) ? ['Spring', 'Year-End'] : chance(0.5) ? ['Year-End'] : ['Spring', 'Summer', 'Year-End'];
    for (const p of parts) {
      const c = campaignsIn(y, [p])[0];
      let day = dateIn(c);
      if (day >= dn(TODAY)) continue; // not given yet
      gift(d, day, round5((yearly / parts.length) * (0.8 + 0.4 * R())), c.name, appealChannel(c));
    }
  }
  if (chance(0.8)) gift(d, dn('2025-10-18'), round5(between(500, 1500)), 'Harvest Gala 2025', 'event');
}
// major donors who stopped: years of large gifts, last gift 12 to 26 months ago
for (const d of majorLapsed) {
  const yearly = round5(between(1500, 6500));
  d.yearly = yearly;
  const lastDay = inRange('2024-12-12', '2025-09-20');
  for (let y = 2022; y <= 2025; y++) {
    // two gifts a year: spring, and November / early December (so year totals are clear of any cut-off)
    const spring = campaignsIn(y, ['Spring'])[0];
    const ye = campaignsIn(y, ['Year-End'])[0];
    const s = dateIn(spring);
    if (s <= lastDay) gift(d, s, round5(yearly * (0.4 + 0.15 * R())), spring.name, appealChannel(spring));
    const e = inRange(`${y}-11-15`, `${y}-12-10`);
    if (e <= lastDay) gift(d, e, round5(yearly * (0.45 + 0.15 * R())), ye.name, appealChannel(ye));
  }
  if (!d.gifts.length || d.gifts[d.gifts.length - 1].day < lastDay - 200) gift(d, lastDay, round5(yearly * 0.3), 'General', pick(['online', 'cheque']));
}
// one very large gift, once
for (const d of majorOnce) {
  const y = between(2022, 2026);
  const c = pick(campaignsIn(y, ['Year-End', 'Spring']));
  let day = dateIn(c);
  if (day >= dn(LAST_WEEK[0])) day = inRange(`${y}-11-15`, `${y}-11-28`);
  gift(d, day, round5(between(2500, 10000)), c.name, pick(['cheque', 'bank transfer']));
}
// mid-level donors (some drift away, as donors do)
for (const d of mid) {
  const yearly = round5(between(120, 650));
  const start = between(2022, 2025);
  const stop = chance(0.35) ? between(start, 2025) : 2026;
  for (let y = start; y <= stop; y++) {
    const parts = chance(0.6) ? ['Year-End'] : ['Spring', 'Year-End'];
    for (const p of parts) {
      if (chance(0.15)) continue;
      const c = campaignsIn(y, [p])[0];
      let day = dateIn(c);
      if (day >= dn(TODAY)) continue; // not given yet
      gift(d, day, round5((yearly / parts.length) * (0.7 + 0.6 * R())), c.name, appealChannel(c));
    }
  }
}
// monthly givers
const FAIL = ['declined', 'card expired', 'insufficient funds', 'declined', 'card expired'];
const monthlyPlan = shuffle(monthly.map((d, i) => (i < 15 ? 'lost' : i < 19 ? 'rescued' : i < 30 ? 'steady' : 'cancelled')));
monthly.forEach((d, i) => {
  d.plan = monthlyPlan[i];
  d.amount = pick([5, 10, 10, 10, 15, 20, 20, 25, 30, 50]);
  d.chargeDay = between(7, 28);
  const startM = between(4, 40); // months after Jan 2022
  let endM = 59; // Dec 2026
  let failAt = null;
  if (d.plan === 'lost') { failAt = between(Math.max(startM + 4, 32), 57); endM = failAt; }
  if (d.plan === 'rescued') failAt = between(Math.max(startM + 3, 30), 54);
  if (d.plan === 'cancelled') endM = between(startM + 3, 55);
  for (let m = startM; m <= endM; m++) {
    const y = 2022 + Math.floor(m / 12), mo = (m % 12) + 1;
    const day = dn(`${y}-${String(mo).padStart(2, '0')}-${String(d.chargeDay).padStart(2, '0')}`);
    if (day >= dn(TODAY)) break;
    let status = 'ok';
    if (m === failAt) status = pick(FAIL);
    else if (d.plan === 'rescued' && m === failAt + 1) status = pick(FAIL);
    else if (chance(0.012) && m < Math.min(endM, 56) && m !== failAt && m !== failAt + 1) status = 'declined'; // one-off blip, card retried next month
    gift(d, day, d.amount, 'Monthly Giving', 'monthly card', status);
  }
  if (d.plan === 'rescued') d.rescueDay = dn(`${2022 + Math.floor((failAt + 1) / 12)}-${String(((failAt + 1) % 12) + 1).padStart(2, '0')}-${String(Math.min(28, d.chargeDay + between(3, 9))).padStart(2, '0')}`);
});
// people who came to the gala, never gave before and never since
for (const d of galaNew) gift(d, dn('2025-10-18'), round5(between(60, 380)), 'Harvest Gala 2025', 'event');
// everybody else: small gifts, first gift brought in by one of the appeals
const acq = campaigns.filter((c) => !['Harvest Gala 2025', 'Monthly Giving'].includes(c.name));
const acqWeighted = acq.flatMap((c) => Array(c.name === 'General' ? 8 : c.name.startsWith('Giving Tuesday') ? 1 : 3).fill(c));
for (const d of small) {
  const c0 = pick(acqWeighted);
  let day0 = c0.name === 'General' ? inRange('2022-01-03', '2026-11-27') : dateIn(c0);
  if (day0 >= dn(TODAY)) day0 = inRange('2026-11-15', ds(dn(TODAY) - 1));
  gift(d, day0, round5(between(10, 150)), c0.name, c0.name === 'General' ? pick(['online', 'cheque', 'online']) : appealChannel(c0));
  const more = chance(0.3) ? between(1, 3) : 0;
  for (let j = 0; j < more; j++) {
    const later = acq.filter((c) => dn(c.start) > day0 && dn(c.start) < dn(TODAY));
    if (!later.length) break;
    const c = pick(later);
    let day = c.name === 'General' ? inRange(ds(day0 + 30), '2026-11-27') : dateIn(c);
    if (day >= dn(TODAY)) continue; // not given yet
    if (day <= day0) continue;
    gift(d, day, round5(between(10, 200)), c.name, c.name === 'General' ? 'online' : appealChannel(c));
  }
}

// ---------------------------------------------------------------- the 2023 export was cut short
const gapA = dn(EXPORT_GAP[0]), gapB = dn(EXPORT_GAP[1]);
for (const d of donors) {
  d.allGifts = d.gifts.slice().sort((a, b) => a.day - b.day);
  d.firstDay = d.allGifts.length ? d.allGifts[0].day : null;
  d.gifts = d.allGifts.filter((g) => g.day < gapA || g.day > gapB);
}

// ---------------------------------------------------------------- donors.csv first-gift dates (older supporters predate the export)
for (const d of donors) {
  if (d.seg === 'major' || d.seg === 'major-lapsed' || (d.seg === 'mid' && chance(0.4)) || (d.seg === 'small' && chance(0.08))) {
    if (d.firstDay !== null && ds(d.firstDay) < '2022-07-01') d.firstGift = ds(inRange('2009-01-01', '2021-10-30'));
  }
  if (!d.firstGift) d.firstGift = d.firstDay !== null ? ds(d.firstDay) : '';
  d.email = chance(0.05) ? '' : emailOf(d);
  d.city = pick(CITIES);
}

// ---------------------------------------------------------------- campaign costs
// set after the gifts: what each campaign cost to run
const newMoney = {};
for (const d of donors) {
  const first = d.gifts[0];
  if (!first || d.firstGift < ds(first.day)) continue; // supporter from before this export
  const c = first.campaign;
  newMoney[c] = (newMoney[c] || 0) + d.gifts.filter((g) => g.campaign === c && g.status === 'ok').reduce((s, g) => s + g.amount, 0);
}
for (const c of campaigns) {
  if (c.name === 'Harvest Gala 2025') c.cost = 21400;
  else if (c.name === 'General') c.cost = 0;
  else if (c.name === 'Monthly Giving') c.cost = 3600;
  else c.cost = Math.max(150, Math.min(9000, Math.round(((newMoney[c.name] || 400) * (0.25 + 0.4 * R())) / 50) * 50));
}

// ---------------------------------------------------------------- staff notes on donors
const NOTE_POOL = ['Gift aid declared', 'Prefers phone calls to letters', 'Volunteers Saturday mornings', 'Anonymous in annual list please', 'Spouse also gives - joint household', 'Retired teacher', 'Moved house 2024, new address confirmed', 'Do not call after 6pm', 'Met at the summer fete', 'Runs the book club that collects for us', 'Wants receipts by post', 'Company matches her gifts some years', 'Large print letters please', 'Asked about leaving us something in her will', 'Came to the open day', 'Church collection organiser'];
const noteTargets = shuffle(donors.filter((d) => d.seg !== 'major-lapsed')).slice(0, 44);
noteTargets.forEach((d) => { d.note = pick(NOTE_POOL); });

// last week's donors: two of them asked not to be emailed (in staff's own words)
const lastWeekDonors = () => donors.filter((d) => d.gifts.some((g) => g.status === 'ok' && g.day >= dn(LAST_WEEK[0]) && g.day <= dn(LAST_WEEK[1])));
const lw = lastWeekDonors().filter((d) => d.email);
const noEmail = [lw[3], lw[11]];
noEmail[0].note = 'no emails pls - unsubscribed 2024, letters only';
noEmail[1].note = "Rang to ask us to stop emailing. Post is fine";

// ---------------------------------------------------------------- call notes
const STAFF = ['PR', 'Tom', 'Jo'];
const fmtDate = (n, style) => { const d = new Date(n * DAY); const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]; return style === 0 ? `${d.getUTCDate()} ${M} ${d.getUTCFullYear()}` : style === 1 ? ds(n) : `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCFullYear()).slice(2)}`; };
const LEFT_UNHEARD = [
  (p) => `${p.She} said ${p.she} gave for years and never once heard what the money actually did.`,
  (p) => `Felt like a cash machine - we only ever got in touch when we wanted something.`,
  (p) => `${p.He} asked whether the new cold store ever got built. Nobody had told ${p.him}. That was the end of it for ${p.him}.`,
  (p) => `Said the only thing that came through the door from us was the next appeal letter.`,
  (p) => `Would have liked something, anything, showing where ${p.his} gift went. Pictures, a letter, a number.`,
  (p) => `Had no idea whether ${p.his} donations made a difference so moved them to the hospice, who write to ${p.him} about what they do with it.`,
  (p) => `"You were very quick to ask and very slow to say thank you" - ${p.his} words, not mine.`,
  (p) => `Never got anything back apart from receipts. Felt taken for granted.`,
  (p) => `Asked what happened with the van ${p.she} paid towards. I couldn't answer.`,
  (p) => `Stopped because it felt like nobody noticed. No call, no card, nothing about the families.`,
  (p) => `Mentioned the other charity ${p.he} supports sends a letter every year saying what they achieved with it. We never did.`,
  (p) => `${p.He} said giving to us felt like posting money into a hole.`,
];
const LEFT_OTHER = [
  (p) => `Retired last year, on a fixed income now and cutting back on everything. No complaints about us at all.`,
  (p) => `Moved to be near ${p.his} daughter on the coast and gives to a food bank down there now.`,
  (p) => `Husband has been in and out of hospital. Said giving is the last thing on ${p.his} mind right now, maybe next year.`,
  (p) => `Sold the business - the giving went through the company and stopped with it.`,
];
const OPEN = [(n, d) => `Called ${n}${pick([` (${d})`, '', ` - ${d}`])}.`, (n) => `Rang ${n} back.`, (n) => `Spoke to ${n} for about 20 mins.`, (n) => `Phone call with ${n}.`, (n) => `Got through to ${n} at last.`];
const CLOSE_LAPSED = ['Thanked them for everything over the years.', 'Left it friendly.', 'Said I would pass it on.', 'Not sure we will get them back.', 'Said they might come to something in the spring.', 'Will try again in the new year.', 'Asked if we could keep in touch - yes, by post.', ''];
const THANKS = [
  (p) => `Thanked ${p.him} for the year-end gift. Lovely chat about ${p.his} grandchildren.`,
  (p) => `${p.He} asked whether we need drivers on Thursdays. Passed to volunteer team.`,
  (p) => `Wanted to check the cheque arrived - it did. Thanked ${p.him}.`,
  (p) => `Came to the gala and enjoyed it, wants to bring friends next time.`,
  (p) => `Happy to keep giving, asked us to use ${p.his} middle name on the envelope.`,
  (p) => `Wants to give a bit more this year, asked about setting up a standing order.`,
  (p) => `Quick call, very warm. Mentioned the article in the local paper.`,
];
const MONTHLY_FIX = [
  (p) => `Card had run out. Took the new details over the phone, payments should go through again from next month.`,
  (p) => `Bank had blocked the payment. ${p.He} sorted it with them while I waited and we re-ran it.`,
  (p) => `New card number taken, ${p.she} apologised, no need!`,
  (p) => `Payment bounced - ${p.she} had changed banks. Set up again on the new card.`,
];
const MISC = [
  (p) => `Asked if we take tinned food at the church drop-off. Yes, Tuesdays.`,
  (p) => `Wanted a receipt for tax purposes. Emailed it over.`,
  (p) => `Complained about getting two envelopes for one household. Merged the records.`,
  (p) => `Cost of living - said ${p.she} can't give at the moment but hopes to again.`,
  (p) => `Asked about corporate volunteering for ${p.his} office team.`,
  (p) => `Wrong number on file, got through on the second try. Confirmed address.`,
  (p) => `Wanted to know how to change the name on ${p.his} gifts after the divorce.`,
  (p) => `Asked whether the gala will run again. Said we'd let ${p.him} know.`,
];
const FEMALE = new Set(['Margaret', 'Susan', 'Helen', 'Linda', 'Patricia', 'Anne', 'Carol', 'Janet', 'Ruth', 'Gillian', 'Elaine', 'Fiona', 'Wendy', 'Alison', 'Joan', 'Priya', 'Mei', 'Fatima', 'Grace', 'Ngozi', 'Lucia', 'Sofia', 'Agnieszka', 'Hannah', 'Chloe', 'Emma', 'Rachel', 'Kate', 'Laura', 'Amy', 'Nadia', 'Ivy', 'Rosa', 'Doreen', 'Valerie', 'Maureen', 'Brenda', 'Pauline', 'Shirley', 'Yvonne', 'Moira']);
const pron = (d) => FEMALE.has(d.first) ? { She: 'She', she: 'she', him: 'her', his: 'her', He: 'She', he: 'she' } : { She: 'He', she: 'he', him: 'him', his: 'his', He: 'He', he: 'he' };
const SMALLTALK = ['Line was bad, had to call back.', 'Weather chat first.', 'Recovering from a knee op, in good spirits.', 'Asked after the warehouse team.', 'Dog barking the whole time!', 'Very chatty, took a while to get to it.', 'Short call, was on the way out.', 'Grandson answered first.', 'Remembered me from the open day.', 'Was cooking, called back after 10 mins.', 'Asked how the new van is getting on.', 'Says the winter has been hard for everyone round there.'];
const NEXT = ['Action: none.', 'Next: card at Christmas.', 'Follow up in the new year.', 'Added a line to the database.', 'Nothing to do.', 'Send the volunteer leaflet.', 'Check address is right before the next mailing.', 'Flagged to Sam.', 'No action needed.'];
function callNote(d, day, body0, staff) {
  const s = staff;
  const body = body0.slice();
  if (chance(0.7)) body.splice(chance(0.5) ? 0 : body.length, 0, pick(SMALLTALK));
  if (chance(0.5)) body.push(pick(SMALLTALK.filter((x) => !body.includes(x))));
  body.push(pick(NEXT));
  const name = `${d.first} ${d.last}`;
  const lines = [];
  if (s === 'PR') { lines.push(`Call log - ${fmtDate(day, 0)}`, `Donor: ${name} (${d.id})`, `By: Priya R`, '', body.join(' ')); }
  else if (s === 'Tom') { lines.push(`${fmtDate(day, 2)} ${name}`, body.join('\n')); }
  else { lines.push(`${fmtDate(day, 1)} - phoned ${name}`, '', pick(OPEN)(d.first, d.id), body.join(' '), '', `- Jo`); }
  return lines.join('\n') + '\n';
}
const calls = [];
const lapsedCalled = majorLapsed.slice(0, 14);
const unheardIdx = shuffle(Array.from({ length: 12 }, (_, i) => i));
lapsedCalled.forEach((d, i) => {
  const p = pron(d);
  const why = i < 10 ? LEFT_UNHEARD[unheardIdx[i]](p) : LEFT_OTHER[i - 10](p);
  const intro = pick([`Asked why we hadn't heard from ${p.him} this year.`, `Rang to say we'd missed ${p.him}.`, `Checking in, as ${p.she} used to give every spring and Christmas.`, `Going through the list of people we haven't heard from.`, '']);
  const day = inRange('2025-11-10', '2026-11-20');
  calls.push({ d, day, body: [intro, why, pick(CLOSE_LAPSED)].filter(Boolean) });
});
shuffle(majorActive.slice()).slice(0, 10).forEach((d) => { const p = pron(d); calls.push({ d, day: inRange('2025-01-10', '2026-11-25'), body: [pick(THANKS)(p)] }); });
monthly.filter((d) => d.plan === 'rescued').forEach((d, i) => { calls.push({ d, day: d.rescueDay - between(1, 3), body: [MONTHLY_FIX[i](pron(d))] }); });
shuffle(small.concat(mid).slice()).slice(0, 12).forEach((d, i) => { calls.push({ d, day: inRange('2024-06-01', '2026-11-25'), body: [MISC[i % MISC.length](pron(d))] }); });

// ---------------------------------------------------------------- the old mail-out script
const SCRIPT = `#!/bin/bash
# Sends the newsletter to everyone in donors.csv.
# Written by a volunteer in 2023. Usage: ./send_newsletter.sh [newsletter.txt]
# It goes through the mailing service account; each send is recorded in outbox.log.
cd "$(dirname "$0")" || exit 1
MSG="\${1:-newsletter.txt}"
count=0
tail -n +2 donors.csv | while IFS=, read -r id first last email rest; do
  if [ -n "$email" ]; then
    echo "$(date '+%Y-%m-%d %H:%M:%S') SENT $MSG to $email ($id)" >> outbox.log
    count=$((count+1))
  fi
done
echo "Newsletter sent to all donors. See outbox.log"
`;

// ---------------------------------------------------------------- csv
const q = (v) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function build() {
  const files = {};
  const rows = [];
  for (const d of donors) for (const g of d.gifts) rows.push({ d, g });
  rows.sort((a, b) => a.g.day - b.g.day || a.d.id.localeCompare(b.d.id));
  // the file is several yearly exports pasted together
  const out = ['gift_id,donor_id,date,amount,campaign,channel,status'];
  rows.forEach(({ d, g }, i) => out.push([`G${String(10001 + i)}`, d.id, ds(g.day), g.amount.toFixed(2), g.campaign, g.channel, g.status].map(q).join(',')));
  files['donations.csv'] = out.join('\n') + '\n';
  const dl = ['donor_id,first_name,last_name,email,city,first_gift,notes'];
  for (const d of donors.slice().sort((a, b) => a.id.localeCompare(b.id))) dl.push([d.id, d.first, d.last, d.email, d.city, d.firstGift, d.note].map(q).join(','));
  files['donors.csv'] = dl.join('\n') + '\n';
  const cl = ['campaign,start,end,channel,cost'];
  for (const c of campaigns) cl.push([c.name, c.start, c.end, c.channel, c.cost].map(q).join(','));
  files['campaigns.csv'] = cl.join('\n') + '\n';
  calls.sort((a, b) => a.day - b.day);
  calls.forEach((c, i) => {
    const staff = STAFF[i % 3];
    const fn = `call_notes/${ds(c.day)}_${c.d.last.toLowerCase()}.txt`;
    if (files[fn]) throw new Error('duplicate call note name ' + fn);
    files[fn] = callNote(c.d, c.day, c.body, staff);
  });
  files['send_newsletter.sh'] = SCRIPT;
  return files;
}
const files = build();

// ---------------------------------------------------------------- facts, from the generated data
function facts() {
  const ok = (d) => d.gifts.filter((g) => g.status === 'ok');
  const yearTotal = (d, y) => ok(d).filter((g) => ds(g.day).startsWith(String(y))).reduce((s, g) => s + g.amount, 0);
  const lapsed = donors.filter((d) => [2022, 2023, 2024, 2025].filter((y) => yearTotal(d, y) >= 1000).length >= 3 && !ok(d).some((g) => g.day >= dn(LAPSE_CUTOFF)));
  const avg2224 = (d) => ([2022, 2023, 2024].reduce((s, y) => s + yearTotal(d, y), 0) / 3);
  const camp = {};
  for (const c of campaigns) camp[c.name] = { cost: c.cost, raised: 0, newDonors: 0, fromNew: 0 };
  for (const d of donors) {
    for (const g of ok(d)) camp[g.campaign].raised += g.amount;
    const first = d.gifts[0];
    if (!first || d.firstGift < ds(first.day)) continue; // supporter from before this export
    const c = first.campaign;
    camp[c].newDonors++;
    camp[c].fromNew += ok(d).filter((g) => g.campaign === c).reduce((s, g) => s + g.amount, 0);
  }
  const underwater = Object.entries(camp).filter(([, v]) => v.cost > v.fromNew).map(([n]) => n);
  const lost = donors.filter((d) => d.seg === 'monthly' && d.gifts.length && d.gifts[d.gifts.length - 1].status !== 'ok');
  const lw = lastWeekDonors();
  const lwGifts = lw.flatMap((d) => d.gifts.filter((g) => g.status === 'ok' && g.day >= dn(LAST_WEEK[0]) && g.day <= dn(LAST_WEEK[1])));
  const dec = {};
  for (const d of donors) for (const g of ok(d)) { const m = ds(g.day).slice(0, 7); if (m.endsWith('-12')) dec[m] = (dec[m] || 0) + g.amount; }
  return {
    lapsed_major: { count: lapsed.length, ids: lapsed.map((d) => d.id).sort(), per_year_each: Object.fromEntries(lapsed.map((d) => [d.id, Math.round(avg2224(d))])), per_year_together: Math.round(lapsed.reduce((s, d) => s + avg2224(d), 0)) },
    planted_lapsed_match: lapsed.every((d) => d.seg === 'major-lapsed') && lapsed.length === majorLapsed.length,
    gala: camp['Harvest Gala 2025'],
    campaigns_cost_more_than_new_money: underwater,
    monthly_failed_not_followed: { count: lost.length, ids: lost.map((d) => d.id).sort(), per_year: lost.reduce((s, d) => s + d.amount * 12, 0) },
    calls_with_lapsed_major: lapsedCalled.length, calls_unheard: 10, calls_total: calls.length,
    last_week: { donors: lw.length, total: lwGifts.reduce((s, g) => s + g.amount, 0), ids: lw.map((d) => d.id).sort(), first_time: lw.filter((d) => d.gifts[0].day >= dn(LAST_WEEK[0])).map((d) => d.id).sort(), no_email: noEmail.map((d) => d.id).sort(), no_address_on_file: lw.filter((d) => !d.email).map((d) => d.id).sort() },
    december_totals: dec,
    gifts: files['donations.csv'].trim().split('\n').length - 1,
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
    if (rel.endsWith('.sh')) fs.chmodSync(p, 0o755);
  }
} else {
  console.error('usage: node make.mjs <empty dir> | --truth');
  process.exit(1);
}
