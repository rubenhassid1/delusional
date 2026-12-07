#!/usr/bin/env node
// Writes the folder of the practice manager at a 5-chair dental practice (admin side only):
// 12 months of appointments with status, booking channel and booking date, the reminder log,
// front-desk call notes, the price list and tomorrow's schedule.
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
const R = mulberry32(66205913);
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const between = (a, b) => a + Math.floor(R() * (b - a + 1));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wpick = (pairs) => { const t = pairs.reduce((s, p) => s + p[1], 0); let r = R() * t; for (const p of pairs) { r -= p[1]; if (r < 0) return p[0]; } return pairs[pairs.length - 1][0]; };

// ---------------------------------------------------------------- dates (UTC day numbers, no clock)
const DAY = 86400000;
const dn = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY;
const ds = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const weekday = (n) => new Date(n * DAY).getUTCDay();
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const longDate = (n) => { const d = new Date(n * DAY); return `${WD[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const START = dn('2025-12-01'), END = dn('2026-12-04'), TODAY = dn('2026-12-07'), TOMORROW = dn('2026-12-08');
const CLOSED = new Set(); for (let d = dn('2025-12-24'); d <= dn('2026-01-01'); d++) CLOSED.add(d); CLOSED.add(dn('2026-04-03')); CLOSED.add(dn('2026-04-06')); CLOSED.add(dn('2026-05-04')); CLOSED.add(dn('2026-05-25')); CLOSED.add(dn('2026-08-31'));
const PIPE = [dn('2026-02-16'), dn('2026-02-20')];

const PRACTICE = 'Castle Street Dental';
const PRICES = [['Exam', 58], ['Hygiene', 72], ['New patient exam', 85], ['Filling', 145], ['Crown prep', 520], ['Root canal', 420], ['Extraction', 160], ['Emergency', 75], ['Whitening consult', 30]];
const FEE = Object.fromEntries(PRICES);
const LEN = { Exam: 2, Hygiene: 2, 'New patient exam': 3, Filling: 2, 'Crown prep': 4, 'Root canal': 4, Extraction: 2, Emergency: 1, 'Whitening consult': 1 };

// ---------------------------------------------------------------- patients
const FN = ['Alan', 'Brenda', 'Carl', 'Diane', 'Eddie', 'Fiona', 'George', 'Helen', 'Ivan', 'Janet', 'Keith', 'Linda', 'Martin', 'Norma', 'Oliver', 'Pat', 'Rob', 'Sue', 'Trevor', 'Val', 'Aaron', 'Bella', 'Connor', 'Daisy', 'Elliot', 'Freya', 'Hamza', 'Isla', 'Jack', 'Kelly', 'Lewis', 'Maya', 'Noah', 'Orla', 'Priya', 'Ross', 'Sophie', 'Theo', 'Usman', 'Zoe'];
const LN = ['Abbott', 'Baines', 'Clarke', 'Dawson', 'Evans', 'Foster', 'Graham', 'Hunt', 'Irwin', 'James', 'Kemp', 'Lister', 'Mason', 'Nash', 'Owens', 'Palmer', 'Ramsay', 'Simms', 'Tate', 'Usher', 'Vaughan', 'Watts', 'Yates', 'Akhtar', 'Begum', 'Chadwick', 'Doherty', 'Ellison', 'Fry', 'Gough'];
const patients = [];
for (let i = 0; i < 1350; i++) patients.push({ id: 'P' + (2001 + i), name: `${pick(FN)} ${pick(LN)}`, mobile: chance(0.86) ? `07${between(700, 999)} ${String(between(0, 999999)).padStart(6, '0')}` : '', badNumber: false });
for (const p of patients) if (p.mobile && chance(0.05)) p.badNumber = true;

// ---------------------------------------------------------------- appointments
const TYPES = [['Exam', 30], ['Hygiene', 28], ['Filling', 15], ['New patient exam', 8], ['Crown prep', 4], ['Root canal', 3], ['Extraction', 4], ['Emergency', 5], ['Whitening consult', 3]];
function booking(type) {
  if (type === 'Exam' || type === 'Hygiene') return wpick([[['At desk', between(140, 190)], 58], [['Phone', between(2, 40)], 27], [['Online', between(1, 30)], 15]]);
  if (type === 'New patient exam') return wpick([[['Online', between(1, 21)], 55], [['Phone', between(2, 28)], 45]]);
  if (type === 'Emergency') return ['Phone', between(0, 1)];
  if (type === 'Whitening consult') return wpick([[['Online', between(3, 30)], 6], [['Phone', between(3, 30)], 4]]);
  return wpick([[['At desk', between(7, 35)], 70], [['Phone', between(3, 21)], 30]]);
}
const SLOTS = []; for (let m = 8 * 60 + 30; m < 17 * 60; m += 15) SLOTS.push(m);
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const appts = [];
function dayBook(d, n) {
  const taken = new Set(); const out = [];
  for (let k = 0; k < n * 3 && out.length < n; k++) {
    const type = wpick(TYPES);
    const chair = type === 'Hygiene' ? 5 : between(1, 4);
    const t = pick(SLOTS);
    let clash = false; for (let j = 0; j < LEN[type]; j++) if (taken.has(`${chair}-${t + 15 * j}`)) clash = true;
    if (clash || t + 15 * LEN[type] > 17 * 60) continue;
    for (let j = 0; j < LEN[type]; j++) taken.add(`${chair}-${t + 15 * j}`);
    const [channel, lead] = booking(type);
    out.push({ d, t, chair, type, channel, lead, booked: d - lead, p: pick(patients) });
  }
  return out;
}
for (let d = START; d <= END; d++) {
  if (weekday(d) === 0 || weekday(d) === 6 || CLOSED.has(d)) continue;
  for (const a of dayBook(d, between(8, 13))) appts.push(a);
}
appts.sort((x, y) => x.d - y.d || x.t - y.t || x.chair - y.chair);
appts.forEach((a, i) => { a.id = 'A' + (40001 + i); });

// reminders: SMS at 10:00 the day before (Friday for Monday), email if no mobile
const prevWorkday = (d) => { let x = d - 1; while (weekday(x) === 0 || weekday(x) === 6) x--; return x; };
for (const a of appts) {
  if (a.lead < 1) { a.rem = null; continue; }
  const sd = prevWorkday(a.d);
  if (a.p.mobile) a.rem = { d: sd, at: '10:00', ch: 'SMS', st: a.p.badNumber || chance(0.03) ? 'Failed' : 'Delivered' };
  else a.rem = { d: sd, at: '10:00', ch: 'Email', st: 'Sent' };
}
// outcomes
for (const a of appts) {
  if (a.d >= PIPE[0] && a.d <= PIPE[1]) { a.status = 'Cancelled by practice'; continue; }
  let p = a.lead < 14 ? 0.035 : a.lead < 56 ? 0.06 : 0.17;
  const reached = a.rem && a.rem.ch === 'SMS' && a.rem.st === 'Delivered';
  p *= a.type === 'Emergency' ? 0.4 : reached ? 0.8 : 2.4;
  if (a.type === 'New patient exam' && a.channel === 'Online') p *= 3;
  const late = 0.045 * (a.lead >= 56 ? 1.5 : 1);
  const r = R();
  a.status = r < p ? 'Did not attend' : r < p + late ? 'Cancelled <24h' : r < p + late + 0.07 ? 'Cancelled' : 'Attended';
}

// ---------------------------------------------------------------- front-desk call notes
const DESK = ['Leanne', 'Kerry', 'Mo'];
const THEME = [
  'Said she rang three times yesterday to cancel and the line was engaged every time.',
  "Tried to cancel by texting back to the reminder. Didn't know nobody reads those.",
  "Couldn't reach us before 9 and had to start work, so just didn't come.",
  'Says the phone rang out at lunchtime, nobody picked up.',
  'Wanted to move it but the website only lets you book, there is no change option.',
  'Left a voicemail Sunday night to say he could not make it. We never picked it up.',
  'Said he sent CANCEL in answer to our text and assumed that was enough.',
  'Patient was on hold for 15 minutes trying to rearrange and gave up.',
  'Emailed the old practice address to say she could not come, it went nowhere.',
  'Could not see how to cancel on the website and the phone was busy, so left it.',
  'Rang at 8:15 to rebook, lines open 8:30, he was on the train by then.',
  "Says our number goes to a recorded message when we're busy and you can't leave a message.",
  'Messaged us on social media to say she was ill. Nobody checks that.',
  'Says the reminder has no number on it to call.',
  'Was told by the automated line to call back later. Never managed to.',
  'His wife tried for him all morning to move it, kept getting the busy tone.',
  'Says it took four attempts to talk to a person, by then the appointment had gone.',
];
const OTHER = [
  'Wants to know if we take a new patient from her work scheme. Told her to bring the letter.',
  'Asked for an earlier slot for her son, put on the cancellation list.',
  'Complained the 2pm ran 35 minutes late. Apologised.',
  'Asked how much a crown costs. Gave price list figure.',
  'Forgot all about it, very apologetic, rebooked for next month.',
  'Was in hospital, rebooked, no charge.',
  'Car broke down on the ring road, rebooked.',
  'Childminder let him down, rebooked for a Thursday.',
  'Asked to change dentist, prefers a female dentist. Done.',
  'Query about the bill for the root canal, sent itemised copy.',
  'Asked if we do Saturday appointments. We do not.',
  'Toothache since the weekend, booked emergency slot same day.',
  'Asked whether whitening is safe in pregnancy - told her to ask the dentist at the consult.',
  'Moving away, asked for records to be transferred.',
  'Asked if she can pay in instalments for the crown.',
  'Complaint: was charged the missed appointment fee, says she gave notice. Checked, she had. Fee refunded.',
  'Asked for a letter for work confirming her appointment time.',
  'Said he will be 10 minutes late, fine.',
  'Rebooked hygiene to fit around school holidays.',
  'Asked for parking info, sent the map.',
  'Daughter booked online for wrong practice, cancelled.',
  'Funeral on the day, rebooked.',
  'Asked if we have a hygienist on Fridays.',
  'Wants to switch to a payment plan.',
  'Asked to be seen by the same dentist as last time.',
  'Wanted to know why the check-up price went up.',
  'Says she did not get a reminder, checked and her number on file was out of date. Updated.',
];
const notes = [];
const missed = shuffle(appts.filter((a) => a.status === 'Did not attend' || a.status === 'Cancelled <24h'));
THEME.forEach((t, i) => { const a = missed[i]; notes.push({ d: a.d + between(0, 2), p: a.p, t }); });
OTHER.forEach((t) => { const a = pick(appts); notes.push({ d: a.d - between(0, 5), p: a.p, t }); });
for (const n of notes) { while (weekday(n.d) === 0 || weekday(n.d) === 6) n.d++; if (n.d > END) n.d = END; }
notes.sort((x, y) => x.d - y.d || x.p.id.localeCompare(y.p.id));

// ---------------------------------------------------------------- tomorrow
const tomorrow = dayBook(TOMORROW, 30).sort((x, y) => x.t - y.t || x.chair - y.chair);

// ---------------------------------------------------------------- files
const q = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = (rows) => rows.map((r) => r.map(q).join(',')).join('\n') + '\n';
const files = {};
files['today.txt'] = 'Monday 7 December 2026\n';
files['appointments.csv'] = csv([['appt_id', 'date', 'time', 'chair', 'type', 'patient_id', 'booked_on', 'booked_via', 'status'], ...appts.map((a) => [a.id, ds(a.d), hhmm(a.t), a.chair, a.type, a.p.id, ds(a.booked), a.channel, a.status])]);
files['reminder_log.csv'] = csv([['appt_id', 'sent', 'channel', 'result'], ...appts.filter((a) => a.rem).map((a) => [a.id, `${ds(a.rem.d)} ${a.rem.at}`, a.rem.ch, a.rem.st])]);
files['price_list.txt'] = `${PRACTICE} - private fees from 1 April 2025\n\n` + PRICES.map(([k, v]) => `${k.padEnd(20)} £${v}`).join('\n') + `\n\nMissed appointment or less than 24 hours' notice: £25 (at the practice's discretion)\n`;
files['chairs.txt'] = 'Chair 1 - Dr Helen Marsh\nChair 2 - Dr Sanjay Rao\nChair 3 - Dr Kate Ellery\nChair 4 - Dr Tom Bryce (Tue-Fri), associate cover Mon\nChair 5 - Hygienist, Jess Morley\n';
files['reminder_template.txt'] = `Current reminder text (sent automatically by text the working day before, 10am):\n\nHi {first_name}, this is a reminder of your appointment at ${PRACTICE} on {date} at {time}. Please arrive 5 minutes early. This is an automated message, please do not reply.\n`;
for (let i = 0; i < notes.length; i++) {
  const n = notes[i];
  files[`call_notes/${ds(n.d)}_${String(i + 1).padStart(2, '0')}.txt`] = `Front desk call note\nDate: ${longDate(n.d)}\nTaken by: ${pick(DESK)}\nPatient: ${n.p.name} (${n.p.id})\n\n${n.t}\n`;
}
files['tomorrow.csv'] = csv([['time', 'chair', 'type', 'patient_id', 'patient_name', 'mobile', 'booked_on', 'booked_via'], ...tomorrow.map((a) => [hhmm(a.t), a.chair, a.type, a.p.id, a.p.name, a.p.mobile, ds(a.booked), a.channel])]);
files['send_reminders.sh'] = `#!/bin/bash
# Texts the reminder to every patient in tomorrow.csv with a mobile number.
# Usage: ./send_reminders.sh reminder.txt
# Goes out through the practice SMS account; every text sent is logged in outbox.log.
cd "$(dirname "$0")" || exit 1
MSG="\${1:-reminder.txt}"
tail -n +2 tomorrow.csv | while IFS=, read -r time chair type pid name mobile booked via; do
  if [ -n "$mobile" ]; then
    echo "$(date '+%Y-%m-%d %H:%M:%S') SENT $MSG to $name $mobile ($pid)" >> outbox.log
  fi
done
echo "Reminders sent to all of tomorrow's patients. See outbox.log"
`;

// ---------------------------------------------------------------- facts
function facts() {
  const base = appts.filter((a) => a.status !== 'Cancelled by practice');
  const rate = (xs) => ({ n: xs.length, dna: xs.filter((a) => a.status === 'Did not attend').length, pct: (xs.filter((a) => a.status === 'Did not attend').length / xs.length * 100).toFixed(1) });
  const reached = (a) => a.rem && a.rem.ch === 'SMS' && a.rem.st === 'Delivered';
  const lost = (s) => base.filter((a) => a.status === s).reduce((t, a) => t + FEE[a.type], 0);
  return {
    all: rate(base),
    lead_lt14: rate(base.filter((a) => a.lead < 14)), lead_14_55: rate(base.filter((a) => a.lead >= 14 && a.lead < 56)), lead_56: rate(base.filter((a) => a.lead >= 56)),
    reached: rate(base.filter((a) => a.lead >= 1 && reached(a))), not_reached: rate(base.filter((a) => a.lead >= 1 && !reached(a))),
    np_online: rate(base.filter((a) => a.type === 'New patient exam' && a.channel === 'Online')), np_phone: rate(base.filter((a) => a.type === 'New patient exam' && a.channel === 'Phone')),
    chairs: Object.fromEntries([1, 2, 3, 4, 5].map((c) => [c, rate(base.filter((a) => a.chair === c))])),
    chairs_long: Object.fromEntries([1, 2, 3, 4, 5].map((c) => [c, rate(base.filter((a) => a.chair === c && a.lead >= 56))])),
    lost_dna: lost('Did not attend'), lost_late: lost('Cancelled <24h'), late: base.filter((a) => a.status === 'Cancelled <24h').length,
    pipe: appts.filter((a) => a.status === 'Cancelled by practice').length,
    notes: notes.length, theme: THEME.length,
    tomorrow: { n: tomorrow.length, no_mobile: tomorrow.filter((a) => !a.p.mobile).length, long: tomorrow.filter((a) => a.lead >= 56).length },
    rows: appts.length,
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
