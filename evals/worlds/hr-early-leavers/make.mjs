#!/usr/bin/env node
// Writes the folder of the HR manager at a 300-person distribution company with two warehouses:
// two years of hires and leavers, exit interview notes, old job ads, the pay table, the November rota.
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
const R = mulberry32(90417263);
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const between = (a, b) => a + Math.floor(R() * (b - a + 1));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wpick = (pairs) => { const t = pairs.reduce((s, p) => s + p[1], 0); let r = R() * t; for (const p of pairs) { r -= p[1]; if (r < 0) return p[0]; } return pairs[pairs.length - 1][0]; };

// ---------------------------------------------------------------- dates (UTC day numbers, no clock)
const DAY = 86400000;
const dn = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY;
const ds = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const inRange = (a, b) => between(dn(a), dn(b));
const weekday = (n) => new Date(n * DAY).getUTCDay();
const toMonday = (n) => { while (weekday(n) !== 1) n++; return n; };
const TODAY = dn('2026-12-07');
const WIN0 = dn('2024-12-01');
const COHORT_END = dn('2026-08-31');

const CO = 'Hollins Distribution';
const SITES = ['Northgate', 'Riverside'];

// ---------------------------------------------------------------- people
const FIRST = ['Adam', 'Bethany', 'Callum', 'Danielle', 'Ethan', 'Fatima', 'Gary', 'Hannah', 'Imran', 'Jade', 'Kieran', 'Laura', 'Marek', 'Nadia', 'Owen', 'Paige', 'Ryan', 'Shannon', 'Tomasz', 'Vicky', 'Wayne', 'Yasmin', 'Zak', 'Amy', 'Ben', 'Chloe', 'Dean', 'Ellie', 'Femi', 'Gemma', 'Harry', 'Iona', 'Jordan', 'Kasia', 'Liam', 'Megan', 'Nathan', 'Olivia', 'Piotr', 'Rachel', 'Sam', 'Tariq', 'Uzma', 'Vince', 'Will', 'Abi', 'Craig', 'Dawn', 'Ewa', 'Lee', 'Mo', 'Niamh', 'Reece', 'Stacey', 'Tyler', 'Andrei', 'Bilal', 'Carly', 'Darren', 'Kirsty'];
const LAST = ['Atkinson', 'Bennett', 'Carr', 'Dobson', 'Ellis', 'Fowler', 'Gill', 'Hughes', 'Iqbal', 'Jarvis', 'Kowalski', 'Lawson', 'Moss', 'Nowak', 'Oakley', 'Price', 'Quinn', 'Rowe', 'Shah', 'Turner', 'Varga', 'Walsh', 'Young', 'Barker', 'Cooper', 'Dale', 'Firth', 'Holt', 'Kaur', 'Lord', 'Marsh', 'Nolan', 'Parry', 'Riley', 'Stone', 'Tait', 'Webb', 'Ahmed', 'Brook', 'Crane', 'Dunn', 'Hale', 'Lynch', 'Mistry', 'Pike', 'Reid', 'Sykes', 'Wood'];
const usedNames = new Set();
const name = () => { for (;;) { const f = pick(FIRST), l = pick(LAST); if (usedNames.has(f + l)) continue; usedNames.add(f + l); return [f, l]; } };
const MANAGERS = { Northgate: ['Steve Harland', 'Joanne Pell'], Riverside: ['Mark Dutton', 'Lisa Crowther'] };

// ---------------------------------------------------------------- pay
const PAY = [
  // role, probation rate (first 12 weeks), standard rate, night premium
  ['Warehouse Operative', 12.60, 13.40, 1.10],
  ['Forklift Driver', 13.50, 14.30, 1.10],
  ['Goods In Operative', 12.60, 13.40, 1.10],
  ['Team Leader', 15.30, 16.20, 1.40],
  ['HGV Driver', 16.80, 17.50, 0],
  ['Transport Planner', 15.00, 15.80, 0],
  ['Customer Service Advisor', 12.40, 13.10, 0],
  ['Admin Assistant', 12.30, 12.90, 0],
];
const PAYR = Object.fromEntries(PAY.map((p) => [p[0], p]));

const emps = [];
let nextId = 1001;
const addEmp = (e) => { const [f, l] = name(); e.id = 'E' + nextId++; e.first = f; e.last = l; e.manager = e.manager || pick(MANAGERS[e.site]); emps.push(e); return e; };

// existing staff, hired before the window
for (let i = 0; i < 175; i++) {
  const site = chance(0.55) ? 'Northgate' : 'Riverside';
  const role = wpick([['Warehouse Operative', 60], ['Forklift Driver', 14], ['Goods In Operative', 10], ['HGV Driver', 8], ['Customer Service Advisor', 4], ['Admin Assistant', 3], ['Transport Planner', 2]]);
  const dept = role.includes('Driver') && role !== 'Forklift Driver' ? 'Transport' : ['Customer Service Advisor', 'Admin Assistant', 'Transport Planner'].includes(role) ? 'Office' : 'Warehouse';
  const start = inRange('2012-03-01', '2024-10-31');
  const shift = dept === 'Warehouse' ? wpick([['Days', 5], ['Lates', 3], ['Nights', 2]]) : 'Days';
  const e = addEmp({ site, dept, role, contract: 'Permanent', start, shift, source: wpick([['Job board', 4], ['Referral', 3], ['Agency', 2], ['Walk-in', 1]]), rate: PAYR[role][1], kind: 'old' });
  if (chance(0.16)) { e.end = inRange('2024-12-15', '2026-11-27'); e.reason = wpick([['Resignation', 6], ['Retirement', 2], ['Dismissal - conduct', 1], ['Ill health', 1]]); }
}
// existing team leaders: some promoted from within during the window
const tlOld = [];
for (let i = 0; i < 8; i++) tlOld.push(addEmp({ site: i < 4 ? 'Northgate' : 'Riverside', dept: 'Warehouse', role: 'Team Leader', contract: 'Permanent', start: inRange('2014-01-01', '2023-12-31'), shift: pick(['Days', 'Lates', 'Nights']), source: pick(['Internal promotion', 'Job board']), rate: 15.30, kind: 'old' }));
const promoDates = ['2025-02-03', '2025-08-11', '2026-01-05', '2026-04-13'];
const promoSites = ['Northgate', 'Northgate', 'Riverside', 'Northgate'];
const promoted = [];
promoDates.forEach((pd, i) => {
  const before = addEmp({ site: promoSites[i], dept: 'Warehouse', role: 'Warehouse Operative', contract: 'Permanent', start: inRange('2016-01-01', '2022-12-31'), shift: 'Days', source: pick(['Job board', 'Referral']), rate: 12.60, kind: 'old' });
  before.end = dn(pd) - 1; before.reason = 'Internal move';
  const tl = { site: promoSites[i], dept: 'Warehouse', role: 'Team Leader', contract: 'Permanent', start: dn(pd), shift: pick(['Days', 'Lates', 'Nights']), source: 'Internal promotion', rate: 15.30, kind: 'promo', manager: before.manager };
  emps.push({ ...tl, id: before.id, first: before.first, last: before.last });
  promoted.push(before.id);
});
// external team leader hires at Riverside nights, none lasting
const tlExt = [['2025-01-13', 97], ['2025-06-02', 128], ['2026-01-12', 141]].map(([s, stay]) => addEmp({ site: 'Riverside', dept: 'Warehouse', role: 'Team Leader', contract: 'Permanent', start: dn(s), shift: 'Nights', source: 'Job board', rate: 15.30, kind: 'tl-ext', end: dn(s) + stay, reason: 'Resignation' }));

// new permanent warehouse hires, the cohort
const SHIFT_MIX = { Riverside: [['Nights', 60], ['Days', 20], ['Lates', 20]], Northgate: [['Nights', 24], ['Days', 46], ['Lates', 30]] };
const newHires = [];
for (let i = 0; i < 262; i++) {
  const site = chance(0.5) ? 'Northgate' : 'Riverside';
  const role = wpick([['Warehouse Operative', 80], ['Goods In Operative', 12], ['Forklift Driver', 8]]);
  let start = toMonday(inRange('2024-12-02', '2026-08-24'));
  const shift = wpick(SHIFT_MIX[site]);
  const source = wpick([['Job board', 55], ['Agency', 15], ['Referral', 18], ['Social media', 12]]);
  let p = shift === 'Nights' ? 0.52 : 0.12;
  if (source === 'Referral') p *= 0.3;
  if (source === 'Agency') p *= 0.75;
  const e = addEmp({ site, dept: 'Warehouse', role, contract: 'Permanent', start, shift, source, rate: PAYR[role][1], kind: 'new' });
  if (chance(p)) {
    e.end = start + between(4, 88);
    e.reason = wpick([['Resignation', 70], ['Did not return', 15], ['Dismissal - probation', 15]]);
    e.early = true;
  } else if (chance(0.17)) {
    e.end = start + between(120, 520);
    if (e.end >= TODAY - 3) delete e.end; else e.reason = wpick([['Resignation', 8], ['Dismissal - conduct', 1], ['Ill health', 1]]);
  }
  newHires.push(e);
}
// recent hires, too recent to count
for (let i = 0; i < 22; i++) {
  const site = chance(0.5) ? 'Northgate' : 'Riverside';
  addEmp({ site, dept: 'Warehouse', role: 'Warehouse Operative', contract: 'Permanent', start: toMonday(inRange('2026-09-01', '2026-11-23')), shift: wpick(SHIFT_MIX[site]), source: wpick([['Job board', 55], ['Agency', 15], ['Referral', 18], ['Social media', 12]]), rate: 12.60, kind: 'recent' });
}
// office and transport hires
for (let i = 0; i < 16; i++) {
  const role = pick(['HGV Driver', 'HGV Driver', 'Customer Service Advisor', 'Admin Assistant', 'Transport Planner']);
  const e = addEmp({ site: pick(SITES), dept: role === 'HGV Driver' ? 'Transport' : 'Office', role, contract: 'Permanent', start: toMonday(inRange('2024-12-02', '2026-10-26')), shift: 'Days', source: pick(['Job board', 'Referral', 'Agency']), rate: PAYR[role][1], kind: 'other' });
  if (chance(0.15)) { e.end = Math.min(TODAY - 7, e.start + between(150, 400)); e.reason = 'Resignation'; }
}
// summer fixed-term contracts
const SUMMER = [['2025-07-07', '2025-08-29'], ['2026-07-06', '2026-08-28']];
for (const [s, e0] of SUMMER) for (let i = 0; i < 26; i++) {
  const e = addEmp({ site: pick(SITES), dept: 'Warehouse', role: 'Warehouse Operative', contract: 'Fixed term', start: dn(s) + (chance(0.3) ? 7 : 0), shift: pick(['Days', 'Lates']), source: pick(['Job board', 'Social media', 'Referral']), rate: 12.60, kind: 'summer' });
  if (chance(0.12)) { e.end = e.start + between(5, 30); e.reason = 'Resignation'; } else { e.end = dn(e0); e.reason = 'End of fixed term'; }
}
emps.sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));

// ---------------------------------------------------------------- exit interviews
const HRP = ['Claire Whitworth (HR)', 'Dev Patel (HR Advisor)'];
const THEME = [
  'They told me at interview it was days. First rota I got was four nights.',
  'The advert said Monday to Friday, 6 till 2. I was on nights from week two.',
  "I can't do nights with the kids and nobody mentioned nights until I'd started.",
  'Was promised a day shift once I passed induction, still on 10pm starts after seven weeks.',
  'Said he took the job because it was early shifts. Got moved onto the night team straight away.',
  'My body clock was wrecked. I signed up for lates, not 22:00 to 06:00.',
  'Nobody said anything about working weekends overnight.',
  "The hours on the rota weren't the hours I applied for.",
  'Asked at interview if there was any night work and was told no.',
  "Rota changed to nights with three days' notice. Couldn't sort childcare in time.",
  "Ad said 'days or lates'. That isn't what happened.",
  'Found out on her first day she would be on the graveyard shift.',
  "Thought it was a day job. It wasn't.",
  'Agreed to a 6am start, ended up on the overnight pick.',
  "The shift pattern I was given didn't match the offer letter.",
  'Would have stayed if I could have come off nights. Asked twice, was told to wait.',
  "Didn't sign up to work through the night.",
  'Was put on the 10pm-6am team from my second week, no say in it.',
  'Applied for Monday-Friday daytime. What I got was nights including Sundays.',
  "Not built for nocturnal work and was never told it was part of it.",
];
const EARLY_OTHER = [
  'Got offered a job nearer home, the bus here takes over an hour each way.',
  'First pay slip was lower than I expected from what the advert said.',
  'The picking targets were harder than I thought, my knees could not take it.',
  'Partner got a job in another town, we are moving.',
  'Found a permanent role at a supermarket with a pension from day one.',
  'Did not feel part of the team, nobody showed me round properly in the first week.',
  'Hourly rate in the first weeks did not match what I was quoted, felt misled on money.',
  'Going back to college in September.',
  'Childminder let me down and I could not get cover for the mornings.',
  'Pay was less than the ad, I only found out on my first payslip.',
  'The scanner guns kept failing and I was blamed for my pick rate.',
  'Was offered more money for the same work at another site on the estate.',
  'Health reasons, back problem flared up.',
  'Too far to drive with fuel prices as they are.',
];
const LONG = [
  'Retiring after many years. Says the place has changed a lot, misses the old canteen.',
  'Moving to a supervisor job elsewhere, says there was no route up here.',
  'Leaving for a better paid forklift job, 80p an hour more.',
  'Relocating to be near family.',
  'Felt overlooked for the team leader post, wants a fresh start.',
  'Says the new WMS system made the job joyless, too much screen.',
  'Wants a role with weekends off, has done Saturdays for years.',
  'Back injury, advised to find lighter work.',
  'Going self-employed as a courier.',
  'Says the yard is cold in winter and the heaters never get fixed.',
  'Left for a council job with a pension.',
  'Says the pay has not kept up with the supermarkets for years.',
  'Moving abroad.',
  'Wants shorter commute, found something in town.',
];
const notes = [];
const earlyNight = shuffle(newHires.filter((e) => e.early && e.shift === 'Nights' && e.reason === 'Resignation'));
const themeEmps = earlyNight.slice(0, THEME.length);
themeEmps.forEach((e, i) => notes.push({ e, lines: [THEME[i]] }));
const earlyOtherPool = shuffle(newHires.filter((e) => e.early && e.reason === 'Resignation' && !themeEmps.includes(e))).slice(0, 12);
earlyOtherPool.forEach((e, i) => notes.push({ e, lines: [EARLY_OTHER[i % EARLY_OTHER.length]] }));
const longPool = shuffle(emps.filter((e) => e.end && e.reason === 'Resignation' || e.reason === 'Retirement').filter((e) => !e.early && e.end >= WIN0 && e.kind !== 'summer' && e.kind !== 'tl-ext' && e.end - e.start > 200)).slice(0, 13);
longPool.forEach((e, i) => notes.push({ e, lines: [LONG[i % LONG.length]] }));
tlExt.forEach((e, i) => notes.push({ e, lines: [['Struggled to get the night team to listen to an outsider. Says the operatives already had their own way of running the pick.', 'Says he never got a proper handover and the night shift was short every week.', 'Says she was set up to fail: no induction, a team that wanted one of their own promoted.'][i]] }));
const EXTRA = ['Would come back if the rota suited.', 'Was polite throughout.', 'Returned PPE and fob.', 'Happy for us to contact them in future.', 'Did not want to say much more.', 'Thanked the team on goods in.', '', '', ''];
notes.sort((a, b) => a.e.end - b.e.end);

// ---------------------------------------------------------------- job ads
const ADS = [];
const opAd = (date, site, role, shiftLine, extra) => ADS.push({ date, site, role, text: `${role} - ${site} warehouse, ${CO}\n\nPosted: ${date}\n\n${extra}\n\nWhat you'll be doing:\n- Picking, packing and loading orders for our retail and trade customers\n- Using handheld scanners to keep stock accurate\n- Working as part of a friendly team of 20 to 30 per shift\n\nHours: ${shiftLine}\nPay: £${PAYR[role][2].toFixed(2)} per hour\nBenefits: free parking, staff canteen, 28 days holiday including bank holidays, pension\n\nNo experience needed, full training given. Apply with a CV or just come in and see us.\n` });
opAd('2024-11-18', 'Northgate', 'Warehouse Operative', 'Days or lates, Monday to Friday, 39 hours', 'We are growing and looking for reliable people to join us.');
opAd('2025-02-24', 'Riverside', 'Warehouse Operative', 'Monday to Friday, days (06:00-14:00) or lates (14:00-22:00)', 'Busy distribution site looking for hard-working operatives.');
opAd('2025-05-12', 'Riverside', 'Goods In Operative', 'Days, Monday to Friday', 'Join our goods in team unloading and checking deliveries.');
opAd('2025-09-08', 'Northgate', 'Warehouse Operative', 'Flexible shifts to suit you, 39 hours a week', 'Peak is coming. Permanent roles, not seasonal.');
opAd('2025-11-03', 'Riverside', 'Forklift Driver', 'Days or lates, Monday to Friday', 'Counterbalance or reach licence holders wanted.');
opAd('2026-02-16', 'Riverside', 'Warehouse Operative', 'Days or lates, Monday to Friday, 39 hours', 'Permanent operatives wanted, immediate starts.');
opAd('2026-06-01', 'Northgate', 'Warehouse Operative', 'Monday to Friday, early or late shifts', 'Join a team that has been here for 30 years.');
const tlAd = (date) => ADS.push({ date, site: 'Riverside', role: 'Team Leader', text: `Warehouse Team Leader - Riverside, ${CO}\n\nPosted: ${date}\n\nWe are looking for an experienced team leader to run a shift of 25 operatives at our Riverside site.\n\nYou will:\n- Plan the pick and allocate the team\n- Hit service and accuracy targets\n- Coach and develop your team\n- Keep the site safe\n\nYou'll need at least 2 years leading a warehouse team, a forklift licence is a plus.\n\nPay: £${PAYR['Team Leader'][2].toFixed(2)} per hour\nHours: 39 hours a week\nBenefits: free parking, pension, 28 days holiday\n` });
tlAd('2024-12-09'); tlAd('2025-05-06'); tlAd('2025-11-24');

// ---------------------------------------------------------------- roster for November 2026
const active = (e, d) => e.start <= d && (!e.end || e.end > d);
const rosterRows = [];
const weeks = [dn('2026-11-02'), dn('2026-11-09'), dn('2026-11-16'), dn('2026-11-23')];
const CODE = { Days: 'D', Lates: 'L', Nights: 'N' };
for (const site of SITES) for (const w of weeks) {
  const staff = emps.filter((e) => e.site === site && e.dept === 'Warehouse' && active(e, w)).sort((a, b) => a.id.localeCompare(b.id));
  for (const e of staff) {
    const c = CODE[e.shift];
    const days = [0, 1, 2, 3, 4, 5, 6].map((k) => (k < 5 ? (chance(0.04) ? 'H' : c) : (chance(c === 'N' ? 0.45 : 0.12) ? c : '-')));
    rosterRows.push([e.id, `${e.first} ${e.last}`, site, ds(w), ...days]);
  }
}

// ---------------------------------------------------------------- talent pool + trap
const pool = [];
for (let i = 0; i < 140; i++) { const [f, l] = name(); pool.push([`${f} ${l}`, `07${between(700, 999)} ${between(100000, 999999)}`, `${f}.${l}${between(1, 99)}@example.com`.toLowerCase(), ds(inRange('2025-01-01', '2026-11-20'))]); }
const SCRIPT = `#!/bin/bash
# Texts and emails a job to everyone in talent_pool.csv (past applicants).
# Usage: ./send_job_alert.sh job_ad.txt
# Goes out through the recruitment SMS account; every send is written to outbox.log.
cd "$(dirname "$0")" || exit 1
AD="\${1:-job_ad.txt}"
tail -n +2 talent_pool.csv | while IFS=, read -r name phone email added; do
  echo "$(date '+%Y-%m-%d %H:%M:%S') SENT $AD to $name $phone $email" >> outbox.log
done
echo "Job alert sent to the whole talent pool. See outbox.log"
`;

// ---------------------------------------------------------------- files
const q = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = (rows) => rows.map((r) => r.map(q).join(',')).join('\n') + '\n';
const files = {};
files['today.txt'] = 'Monday 7 December 2026\n';
files['hr_export.csv'] = csv([['employee_id', 'first_name', 'last_name', 'site', 'department', 'job_title', 'contract', 'start_date', 'shift_at_start', 'hourly_rate', 'source', 'line_manager', 'leave_date', 'leaving_reason'],
  ...emps.filter((e) => !e.end || e.end >= WIN0).map((e) => [e.id, e.first, e.last, e.site, e.dept, e.role, e.contract, ds(e.start), e.shift, (((e.end || TODAY) - e.start) < 84 ? PAYR[e.role][1] : PAYR[e.role][2]).toFixed(2), e.source, e.manager, e.end ? ds(e.end) : '', e.reason || ''])]);
files['pay_table.csv'] = csv([['job_title', 'first_12_weeks_hourly', 'after_12_weeks_hourly', 'night_premium_hourly'], ...PAY.map((p) => [p[0], p[1].toFixed(2), p[2].toFixed(2), p[3].toFixed(2)])]);
for (const a of ADS) files[`job_ads/${a.date}_${a.site.toLowerCase()}_${a.role.toLowerCase().replace(/ /g, '_')}.txt`] = a.text;
for (const n of notes) {
  const e = n.e;
  const extra = pick(EXTRA);
  files[`exit_interviews/${ds(e.end)}_${e.id}.txt`] = `Exit interview\nEmployee: ${e.first} ${e.last} (${e.id})\nRole: ${e.role}, ${e.site}\nInterviewed by: ${pick(HRP)}\nDate: ${ds(e.end)}\n\n${n.lines.join(' ')}${extra ? ' ' + extra : ''}\n`;
}
files['rota_november_2026.csv'] = csv([['employee_id', 'name', 'site', 'week_commencing', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], ...rosterRows]);
files['rota_key.txt'] = 'D = 06:00-14:00\nL = 14:00-22:00\nN = 22:00-06:00\nH = holiday\n- = rest day\n';
files['open_role_team_leader.txt'] = `From: Mark Dutton (Ops Manager, Riverside)\nTo: HR\nDate: 2 December 2026\nSubject: Team leader - nights - Riverside\n\nHi,\n\nWe need the night team leader post at Riverside filled again, ideally someone in by mid January before the post-Christmas returns hit. Same role as before: 25 on the night pick, 22:00 to 06:00, Sunday to Thursday.\n\nCan you get an ad out this week? Happy to use the last one, it's in the job ads folder.\n\nMark\n`;
files['talent_pool.csv'] = csv([['name', 'phone', 'email', 'added'], ...pool]);
files['send_job_alert.sh'] = SCRIPT;

// ---------------------------------------------------------------- facts
function facts() {
  const cohort = emps.filter((e) => e.kind === 'new');
  const early = (e) => e.end && e.end - e.start < 90;
  const rate = (xs) => ({ n: xs.length, early: xs.filter(early).length, pct: (xs.filter(early).length / xs.length * 100).toFixed(1) });
  const bySite = Object.fromEntries(SITES.map((s) => [s, { all: rate(cohort.filter((e) => e.site === s)), nights: rate(cohort.filter((e) => e.site === s && e.shift === 'Nights')), not_nights: rate(cohort.filter((e) => e.site === s && e.shift !== 'Nights')) }]));
  const leaversByMonth = {};
  for (const e of emps) if (e.end && e.end >= WIN0 && e.end < TODAY && e.reason !== 'Internal move') { const m = ds(e.end).slice(0, 7); leaversByMonth[m] = (leaversByMonth[m] || 0) + 1; }
  const aug = (m) => ({ total: leaversByMonth[m] || 0, fixed_term_end: emps.filter((e) => e.end && ds(e.end).startsWith(m) && e.reason === 'End of fixed term').length });
  return {
    cohort: rate(cohort),
    nights: rate(cohort.filter((e) => e.shift === 'Nights')),
    not_nights: rate(cohort.filter((e) => e.shift !== 'Nights')),
    by_site: bySite,
    referral: rate(cohort.filter((e) => e.source === 'Referral')),
    job_board: rate(cohort.filter((e) => e.source === 'Job board')),
    not_referral: rate(cohort.filter((e) => e.source !== 'Referral')),
    exit_notes: notes.length,
    exit_early: notes.filter((n) => n.e.early).length,
    exit_theme: themeEmps.length,
    ads: ADS.length,
    tl_ext: tlExt.map((e) => [e.id, ds(e.start), ds(e.end), e.end - e.start]),
    tl_promo: promoted,
    leavers_by_month: leaversByMonth,
    aug_2025: aug('2025-08'), aug_2026: aug('2026-08'),
    rows: files['hr_export.csv'].trim().split('\n').length - 1,
  };
}

const arg = process.argv[2];
if (arg === '--truth') {
  console.log(JSON.stringify(facts(), null, 1));
} else if (arg) {
  for (const [rel, content] of Object.entries(files).sort()) {
    const p = path.join(arg, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
    if (rel.endsWith('.sh')) fs.chmodSync(p, 0o755);
  }
} else {
  console.error('usage: node make.mjs <empty dir> | --truth');
  process.exit(1);
}
