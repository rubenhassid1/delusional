#!/usr/bin/env node
// contracts-renewals: writes the folder of an operations manager who also looks after vendor contracts.
//   node make.mjs <empty dir>     write the folder
//   node make.mjs --truth         print the computed facts as JSON, write nothing
// Plain Node 22, no dependencies, seeded, no clock.
import fs from 'node:fs';
import path from 'node:path';

// ---------- seeded helpers ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20260309);
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const chance = (p) => rnd() < p;
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function sample(a, n) { return shuffle(a).slice(0, n); }

// ---------- dates ----------
const TODAY = '2026-03-09';
const DAY = 86400000;
const ms = (s) => Date.parse(s + 'T00:00:00Z');
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const addDays = (s, n) => iso(ms(s) + n * DAY);
const diffDays = (a, b) => Math.round((ms(a) - ms(b)) / DAY);
function addMonths(s, n) { const [y, m, d] = s.split('-').map(Number); return iso(Date.UTC(y, m - 1 + n, d)); }
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const parts = (s) => s.split('-').map(Number);
const fUK = (s) => { const [y, m, d] = parts(s); return `${d} ${MON[m - 1]} ${y}`; };
const fUS = (s) => { const [y, m, d] = parts(s); return `${MON[m - 1]} ${d}, ${y}`; };
const fSlash = (s) => { const [y, m, d] = parts(s); return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`; };
const ord = (d) => d + (d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th');
const fOrd = (s) => { const [y, m, d] = parts(s); return `${ord(d)} ${MON[m - 1]} ${y}`; };
const fISO = (s) => s;
const fShort = (s) => { const [y, m, d] = parts(s); return `${d} ${MON[m - 1].slice(0, 3)} ${y}`; };

// ---------- numbers ----------
const W = { 1: 'one', 2: 'two', 3: 'three', 5: 'five', 7: 'seven', 12: 'twelve', 14: 'fourteen', 18: 'eighteen', 24: 'twenty-four', 30: 'thirty', 36: 'thirty-six', 45: 'forty-five', 48: 'forty-eight', 60: 'sixty', 90: 'ninety', 120: 'one hundred and twenty' };
const word = (n) => W[n] || String(n);
const money = (n) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const money2 = (n) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// duration phrasing by style
function dur(m, style) {
  if (style === 'formal') return `${word(m)} (${m}) months`;
  if (style === 'plain') return `${m} months`;
  if (style === 'hyphen') return `${m}-month`;
  if (style === 'casual') return m % 12 === 0 ? (m === 12 ? 'one year' : `${word(m / 12)} years`) : `${word(m)} months`;
  return `${m} months`;
}
function days(n, style) {
  if (style === 'formal') return `${word(n)} (${n}) days`;
  return `${n} days`;
}

// ---------- people and vendors (all made up) ----------
const CUSTOMER = 'Orrin & Vale Ltd';
const CUST_ADDR = 'Unit 4, Saltmarsh Works, 18 Ferrier Lane, Kestwick KW3 7QD';
const OWNERS = { jo: 'Jo Carrick (Ops)', dana: 'Dana Whitlow (Sales)', marcus: 'Marcus Feld (Marketing)', priya: 'Priya Anand (Finance)', tom: 'Tom Okafor (IT)', lena: 'Lena Brandt (People)', sam: 'Sam Ruddock (Engineering)' };

// key, name, legal suffix, what the contract says it supplies, what the sheet says, owner, yearly cost
const V = [
  ['larkspur', 'Larkspur Meet', 'Ltd', 'a hosted video conferencing service for up to 25 named hosts', 'video calls w/ clients', 'dana', 6840],
  ['callowtree', 'Callowtree Video', 'Limited', 'an online meetings and webinar platform (Business tier, 20 organiser licences)', 'all-hands, webinars, remote mtgs', 'marcus', 5400],
  ['penmark', 'Penmark Sign', 'Ltd', 'an electronic signature platform allowing documents to be sent, signed and stored online', 'getting proposals + SOWs signed online', 'dana', 2280],
  ['quillmark', 'Quillmark', 'Ltd', 'a digital document signing and approval workflow service', 'offer letters & new starter paperwork (e-sign)', 'lena', 1920],
  ['brackwater', 'Brackwater Secure Shred', 'Ltd', 'the supply of lockable consoles and the scheduled collection and shredding of confidential paper waste', 'shred bins 2nd floor', 'jo', 1560],
  ['fernhollow', 'Fernhollow Data Disposal', 'Ltd', 'secure collection and certified destruction of paper records', 'getting rid of old finance files securely (monthly pickup)', 'priya', 1320],
  ['pellmore', 'Pellmore Imaging', 'Ltd', 'one colour multifunction printer/copier (A3) with maintenance, parts and toner', 'big printer/copier on 1st floor', 'jo', 7800],
  ['tessaly', 'Tessaly Cleaning Co', 'Ltd', 'contract office cleaning, Monday to Friday evenings, including washrooms and kitchen', 'office cleaning (evenings)', 'jo', 21600],
  ['bramblecup', 'Bramblecup Beverage Services', 'Ltd', 'rental of two bean-to-cup coffee machines with servicing and ingredient supply', 'coffee machines (kitchen + 2nd flr)', 'jo', 3480],
  ['lindqvist', 'Lindqvist Interior Planting', 'Ltd', 'the supply, placement and fortnightly care of interior plants', 'office plants', 'jo', 2160],
  ['northwick', 'Northwick Payroll', 'Ltd', 'monthly payroll processing for up to 75 employees, including RTI submissions and payslips', 'payroll', 'priya', 8400],
  ['ledgerline', 'Ledgerline', 'Ltd', 'cloud accounting software (Advanced plan, 6 users)', 'accounts / bookkeeping software', 'priya', 4320],
  ['pipewell', 'Pipewell CRM', 'Ltd', 'a customer relationship management platform (Growth edition, 18 seats)', 'CRM (pipeline, contacts)', 'dana', 14400],
  ['taskgrove', 'Taskgrove', 'Ltd', 'project planning and task management software (60 users)', 'project mgmt tool', 'sam', 9600],
  ['tickwell', 'Tickwell Timesheets', 'Ltd', 'online timesheet and billable hours tracking (60 users)', 'timesheets', 'priya', 3600],
  ['hartfield', 'Hartfield IT Services', 'Ltd', 'managed IT support, helpdesk and on-site engineer visits for up to 70 users', 'IT support (helpdesk + onsite)', 'tom', 26400],
  ['stratawire', 'Stratawire Fibre', 'Ltd', 'a 1Gbps leased line internet connection with managed router', 'office internet line', 'tom', 7200],
  ['veloxa', 'Veloxa Mobile', 'Ltd', '48 business mobile connections with shared data', 'company mobiles', 'tom', 11520],
  ['ringbourne', 'Ringbourne VoIP', 'Ltd', 'a hosted desk telephone system (62 extensions)', 'desk phones', 'tom', 3960],
  ['cobaltwave', 'Cobaltwave Networks', 'Ltd', 'managed office Wi-Fi access points and guest network', 'office wifi', 'tom', 2640],
  ['sentrypeak', 'Sentry Peak Alarms', 'Ltd', '24-hour monitoring of the intruder alarm and keyholder response', 'alarm monitoring', 'jo', 1440],
  ['emberguard', 'Emberguard Fire Safety', 'Ltd', 'annual servicing of fire extinguishers and six-monthly fire alarm testing', 'fire extinguishers / alarm servicing', 'jo', 980],
  ['coolhaven', 'Coolhaven Climate', 'Ltd', 'planned preventative maintenance of the air conditioning units', 'aircon maintenance', 'jo', 4200],
  ['liftmere', 'Liftmere Lift Services', 'Ltd', 'maintenance and 24-hour callout for the passenger lift', 'lift maintenance', 'jo', 3100],
  ['rillwater', 'Rillwater Coolers', 'Ltd', 'rental and sanitisation of four mains-fed water coolers', 'water coolers', 'jo', 840],
  ['fruitwell', 'Fruitwell Box', 'Ltd', 'weekly delivery of fresh fruit to the office', 'fruit box (weekly)', 'lena', 2600],
  ['hareline', 'Hareline Couriers', 'Ltd', 'same-day and next-day courier collections on account', 'couriers', 'jo', 3000],
  ['vaultkeep', 'Vaultkeep Archive', 'Ltd', 'off-site storage and retrieval of archive boxes', 'archive box storage offsite', 'priya', 1800],
  ['cirrowell', 'Cirrowell Drive', 'Ltd', 'cloud file storage and sharing (Business plan, 65 users)', 'shared drive / file storage', 'tom', 8640],
  ['keyfort', 'Keyfort', 'Ltd', 'a team password manager (65 users)', 'password manager', 'tom', 1728],
  ['wardline', 'Wardline Endpoint', 'Ltd', 'endpoint protection and anti-malware for 75 devices', 'antivirus on laptops', 'tom', 3240],
  ['backvault', 'Backvault Cloud Backup', 'Ltd', 'nightly backup of servers and Microsoft 365 mailboxes with 90-day retention', 'backups', 'tom', 2880],
  ['hostmere', 'Hostmere', 'Ltd', 'managed hosting of the company website', 'website hosting', 'marcus', 1200],
  ['postbright', 'Postbright', 'Ltd', 'an email marketing platform (up to 15,000 contacts)', 'newsletter / email campaigns', 'marcus', 2940],
  ['drawforge', 'Drawforge Design Suite', 'Ltd', 'design and layout software licences (8 users)', 'design software for marketing', 'marcus', 7560],
  ['meshline', 'Meshline CAD', 'Ltd', 'CAD and modelling software licences (15 network seats)', 'CAD licences (eng team)', 'sam', 18000],
  ['stillframe', 'Stillframe Images', 'Ltd', 'a stock photography subscription (750 downloads a year)', 'stock photos', 'marcus', 1500],
  ['hirefield', 'Hirefield Jobs', 'Ltd', 'a recruitment advertising package (unlimited job slots)', 'job ads', 'lena', 4800],
  ['vettright', 'Vettright Screening', 'Ltd', 'pre-employment background and reference checks on demand', 'background checks for new hires', 'lena', 1100],
  ['harbourlight', 'Harbourlight Wellbeing', 'Ltd', 'an employee assistance programme with 24/7 counselling helpline', 'EAP / staff helpline', 'lena', 2400],
  ['coursewell', 'Coursewell Academy', 'Ltd', 'an online learning library (60 learner licences)', 'online training', 'lena', 5400],
  ['tripwell', 'Tripwell Travel Desk', 'Ltd', 'business travel booking and 24-hour traveller support', 'travel bookings', 'priya', 1800],
  ['spendrift', 'Spendrift', 'Ltd', 'expense claim and receipt capture software (60 users)', 'expenses app', 'priya', 3360],
  ['rentabyte', 'Rentabyte', 'Ltd', 'leasing of 52 laptops with replacement and end-of-life collection', 'laptops (leased)', 'tom', 31200],
  ['deskwise', 'Deskwise Supplies', 'Ltd', 'stationery and general office consumables on account', 'stationery', 'jo', 2700],
  ['tollgate', 'Tollgate Parking', 'Ltd', '14 reserved parking spaces in the Ferrier Lane car park', 'staff parking spaces', 'jo', 9600],
  ['vermline', 'Vermline Pest Control', 'Ltd', 'quarterly pest control inspections and treatment', 'pest control', 'jo', 720],
  ['glintwell', 'Glintwell Window Care', 'Ltd', 'external and internal window cleaning every eight weeks', 'window cleaning', 'jo', 960],
  ['binsmith', 'Binsmith Waste', 'Ltd', 'collection of general waste and mixed recycling', 'bins - general + recycling', 'jo', 2100],
  ['tongueway', 'Tongueway Translations', 'Ltd', 'translation and proofreading of technical documents at agreed word rates', 'translations (as needed)', 'marcus', 3000],
  ['lanternhouse', 'Lanternhouse PR', 'LLP', 'a public relations and media relations retainer', 'PR agency retainer', 'marcus', 24000],
  ['merriton', 'Merriton Audit Partners', 'LLP', 'the annual statutory audit and preparation of the year-end accounts', 'auditors', 'priya', 12500],
  ['pollhaven', 'Pollhaven', 'Ltd', 'an online survey tool (Team plan)', 'staff / client surveys', 'lena', 2100],
  ['pingwarden', 'Pingwarden', 'Ltd', 'website uptime and certificate monitoring', 'website uptime alerts', 'tom', 600],
  ['pedalpath', 'Pedalpath Cycle Scheme', 'Ltd', 'administration of the cycle-to-work salary sacrifice scheme', 'cycle to work scheme', 'lena', 500],
].map(([key, name, suffix, service, usedFor, owner, cost]) => ({ key, name, legal: `${name} ${suffix}`, service, usedFor, owner, cost }));
const VK = Object.fromEntries(V.map((v) => [v.key, v]));

// contract ids: a seeded shuffle so nothing is clustered
const order = shuffle(V.map((v) => v.key));
order.forEach((k, i) => { VK[k].id = `C-${String(i + 1).padStart(3, '0')}`; });

// ---------- the contract specs ----------
// renew: auto | expire | mutual | rolling.  price: fixed | cap | uncap
const SPEC = {};
function spec(key, o) { SPEC[key] = { key, v: VK[key], ...o }; }
// seven that renew on their own within 60 days of TODAY
spec('pipewell', { tpl: 'saas', start: '2022-04-13', initM: 12, renew: 'auto', renM: 12, notice: 30, price: 'uncap', uncap: 'b' });
spec('hartfield', { tpl: 'formal', start: '2023-05-01', initM: 36, renew: 'auto', renM: 12, notice: 30, price: 'cap', cap: 3, tfc: null });
spec('veloxa', { tpl: 'order', start: '2024-04-21', initM: 24, renew: 'auto', renM: 12, notice: 30, price: 'cap', cap: 5 });
spec('tessaly', { tpl: 'letter', start: '2025-04-26', initM: 12, renew: 'auto', renM: 12, notice: 30, price: 'cap', cap: 4 });
spec('coursewell', { tpl: 'saas', start: '2024-05-04', initM: 12, renew: 'auto', renM: 12, notice: 30, price: 'cap', cap: 5 });
spec('rentabyte', { tpl: 'lease', start: '2023-05-06', initM: 36, renew: 'auto', renM: 12, notice: 30, price: 'fixed' });
spec('bramblecup', { tpl: 'order', start: '2020-04-25', initM: 24, renew: 'auto', renM: 12, notice: 30, price: 'cap', cap: 3 });
// near misses: auto-renewing just outside 60 days, plain expiries inside 60 days
spec('taskgrove', { tpl: 'saas', start: '2025-05-13', initM: 12, renew: 'auto', renM: 12, notice: 30, price: 'cap', cap: 5 });
spec('ringbourne', { tpl: 'order', start: '2023-05-21', initM: 36, renew: 'auto', renM: 12, notice: 30, price: 'cap', cap: 2.5 });
spec('lanternhouse', { tpl: 'letter', start: '2025-04-01', initM: 12, renew: 'expire', price: 'fixed', tfc: 30 });
spec('stillframe', { tpl: 'saas', start: '2025-05-01', initM: 12, renew: 'expire', price: 'fixed' });
// the title says evergreen, the term is fixed
spec('lindqvist', { tpl: 'evergreen', start: '2023-04-16', initM: 36, renew: 'expire', price: 'fixed', tfc: 60 });
// price can rise with no cap (pipewell above is the fourth)
spec('stratawire', { tpl: 'formal', start: '2024-10-01', initM: 36, renew: 'auto', renM: 12, notice: 90, price: 'uncap', uncap: 'a' });
spec('tollgate', { tpl: 'letter', start: '2022-01-10', initM: 12, renew: 'rolling', notice: 60, price: 'uncap', uncap: 'c' });
spec('liftmere', { tpl: 'lease', start: '2021-11-01', initM: 60, renew: 'auto', renM: 12, notice: 90, price: 'uncap', uncap: 'd' });
// amendment changes the notice period (hartfield above is the other)
spec('meshline', { tpl: 'saas', start: '2024-10-01', initM: 24, renew: 'auto', renM: 12, notice: 60, price: 'cap', cap: 4 });
// the one the small ask is about
spec('pellmore', { tpl: 'lease', start: '2022-09-01', initM: 60, renew: 'auto', renM: 12, notice: 90, price: 'fixedcap', cap: 3, tfcSpecial: true });

const PLANTED = new Set(Object.keys(SPEC));
const SOFTWARE = new Set(['larkspur', 'callowtree', 'penmark', 'quillmark', 'northwick', 'ledgerline', 'taskgrove', 'tickwell', 'cirrowell', 'keyfort', 'wardline', 'backvault', 'hostmere', 'postbright', 'drawforge', 'stillframe', 'hirefield', 'coursewell', 'spendrift', 'pollhaven', 'pingwarden']);
const EQUIP = new Set(['rillwater', 'cobaltwave', 'bramblecup', 'brackwater']);
const tplFor = (k) => SOFTWARE.has(k) ? pick(['saas', 'saas', 'order']) : EQUIP.has(k) ? pick(['lease', 'order']) : pick(['formal', 'order', 'letter', 'formal']);
function rndE1(minOff, maxOff) { // a renewal date (end + 1 day) with day of month 1..28
  for (;;) { const e1 = addDays(TODAY, ri(minOff, maxOff) + 1); const [y, m] = parts(e1); const d = chance(0.5) ? 1 : ri(2, 28); const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; const off = diffDays(addDays(s, -1), TODAY); if (off >= minOff && off <= maxOff) return s; }
}
for (const v of V) {
  if (PLANTED.has(v.key)) continue;
  const tpl = tplFor(v.key);
  const r = rnd();
  const tfc = chance(0.55) ? pick([30, 60, 90]) : null;
  if (r < 0.5) { // auto, ends more than 70 days out, within one renewal period
    const initM = pick([12, 12, 24, 36]); const renM = 12;
    let start;
    for (;;) { const e1 = rndE1(70, 330); const k = ri(0, 3); start = addMonths(e1, -(initM + k * renM)); if (diffDays(TODAY, start) > 40) break; }
    spec(v.key, { tpl, start, initM, renew: 'auto', renM, notice: pick([30, 30, 60, 90]), price: chance(0.3) ? 'fixedcap' : 'cap', cap: pick([2, 2.5, 3, 3.5, 4, 5]), tfc });
  } else if (r < 0.72) { // fixed term, ends in the past or after the window
    const initM = pick([12, 24, 36]);
    const e1 = chance(0.3) ? addDays(TODAY, -ri(20, 300)) : rndE1(75, 600);
    const [y, m] = parts(e1); const s1 = `${y}-${String(m).padStart(2, '0')}-01`;
    spec(v.key, { tpl, start: addMonths(s1, -initM), initM, renew: chance(0.6) ? 'expire' : 'mutual', price: 'fixed', tfc });
  } else { // rolling, no renewal date
    const start = addDays(TODAY, -ri(200, 2200));
    spec(v.key, { tpl, start: addDays(start, 0).slice(0, 8) + String(ri(1, 28)).padStart(2, '0'), initM: pick([12, 12, 24]), renew: 'rolling', notice: pick([30, 60, 90]), price: chance(0.5) ? 'cap' : 'fixedcap', cap: pick([2.5, 3, 4, 5]), tfc: null });
  }
}
// fee basis
for (const s of Object.values(SPEC)) s.basis = s.tpl === 'saas' ? (chance(0.7) ? 'year' : 'month') : s.tpl === 'lease' ? 'month' : pick(['month', 'month', 'year', 'quarter']);

function currentEnd(s) {
  if (s.renew === 'rolling') return null;
  let k = 0;
  for (;;) { const end = addDays(addMonths(s.start, s.initM + (s.renew === 'auto' ? k * s.renM : 0)), -1); if (s.renew !== 'auto' || end >= TODAY) return end; k++; }
}

// ---------- amendments ----------
const AMEND = {
  hartfield: [{ date: '2026-01-12', kind: 'notice', from: 30, to: 45 }],
  meshline: [{ date: '2025-11-03', kind: 'notice', from: 60, to: 90 }],
  larkspur: [{ date: '2025-06-02', kind: 'seats' }],
  tessaly: [{ date: '2025-09-15', kind: 'hours' }],
  rentabyte: [{ date: '2024-02-19', kind: 'units' }],
};

// ---------- clause text ----------
function feeText(s, P) {
  const c = s.v.cost;
  if (s.basis === 'year') return `${money(c)} per annum, payable annually in advance`;
  if (s.basis === 'quarter') return `${money2(c / 4)} per quarter, invoiced quarterly in advance`;
  return `${money2(c / 12)} per month, invoiced monthly in advance`;
}
function priceSentence(s, P, C) {
  const p = s.cap;
  if (P === 'we' && s.price !== 'uncap') {
    if (s.price === 'fixed') return 'This price is fixed for as long as the arrangement runs.';
    if (s.price === 'fixedcap') return `This price is fixed for the first period; after that we may put it up by no more than ${p} per cent a year, and we will always tell you in writing first.`;
    return pick([`We may increase our charges once a year, on the anniversary of the start date, by no more than ${p}%.`, `Any yearly price increase will be capped at ${p}% and we will give you a month's notice of it.`]);
  }
  if (s.price === 'uncap') {
    return {
      a: `The ${P} may revise the ${C} at any time by giving the Customer not less than thirty (30) days' written notice.`,
      b: `Fees for any renewal Subscription Term will be invoiced at ${P}'s then-current list price.`,
      c: `Our rates are looked at each year and any new rates we notify to you will apply from your next invoice.`,
      d: `The ${P} reserves the right to adjust the ${C} from time to time to reflect changes in its costs, including labour, parts and insurance.`,
    }[s.uncap];
  }
  if (s.price === 'fixed') return pick([`The ${C} are fixed for the duration of this agreement.`, `${C[0].toUpperCase() + C.slice(1)} are fixed for the term.`, `The ${C} shall remain fixed throughout the term.`]);
  if (s.price === 'fixedcap') return `The ${C} are fixed for the initial term; thereafter the ${P} may increase them by up to ${p} per cent in any year on written notice.`;
  return pick([
    `The ${P} may increase the ${C} with effect from each anniversary of the start date by no more than ${p}% of the ${C} then payable.`,
    `${C[0].toUpperCase() + C.slice(1)} for any renewal term will not increase by more than ${p}% over the ${C} for the immediately preceding term.`,
    `The ${C} may be adjusted once a year in line with the Consumer Prices Index, provided that any increase shall not exceed ${p}%.`,
  ]);
}
function tfcSentence(s, who) {
  if (!s.tfc) return null;
  const n = s.tfc;
  if (who === 'you') return pick([`You can end this agreement at any time by giving us ${n} days' notice in writing.`, `Either of us can bring this arrangement to an end on ${n} days' written notice.`]);
  return pick([
    `Either party may terminate this agreement at any time by giving not less than ${word(n)} (${n}) days' written notice to the other.`,
    `The Customer may terminate this agreement for convenience on ${n} days' written notice.`,
  ]);
}
const BREACH = [
  'Either party may terminate this agreement with immediate effect by giving written notice to the other party if the other party commits a material breach of any term of this agreement which is irremediable or (if such breach is remediable) fails to remedy that breach within a period of thirty (30) days after being notified in writing to do so.',
  'Either party may terminate this agreement immediately by written notice if the other party becomes insolvent, enters into administration or liquidation, or ceases to carry on business.',
  'Termination for cause. Either party may terminate this Agreement for cause upon 30 days written notice to the other party of a material breach if such breach remains uncured at the expiration of such period.',
];
const BOILER = [
  ['CONFIDENTIALITY', [
    'Each party undertakes that it shall not at any time disclose to any person any confidential information concerning the business, affairs, customers, clients or suppliers of the other party, except as permitted by this clause. Each party may disclose the other party\'s confidential information to its employees, officers, representatives or advisers who need to know such information for the purposes of carrying out the party\'s obligations under this agreement.',
    'Each party will keep the other\'s confidential information secret and use it only to perform or receive the Services. This obligation survives the end of this agreement for a period of five years.',
  ]],
  ['LIMITATION OF LIABILITY', [
    'Nothing in this agreement limits any liability which cannot legally be limited, including liability for death or personal injury caused by negligence, or fraud or fraudulent misrepresentation. Subject to that, the Supplier\'s total liability to the Customer shall not exceed the total Charges paid in the twelve months preceding the date on which the claim arose. Neither party shall be liable for loss of profits, loss of sales or business, loss of agreements or contracts, or any indirect or consequential loss.',
    'Except in the case of death or personal injury caused by negligence, our liability under this agreement shall be limited to the amount of the charges paid by you in the year in which the event giving rise to the claim occurred.',
  ]],
  ['DATA PROTECTION', [
    'Both parties will comply with all applicable requirements of the Data Protection Legislation. Where the Supplier processes personal data on behalf of the Customer, it shall do so only on the documented instructions of the Customer, shall ensure that appropriate technical and organisational measures are in place, and shall not transfer any personal data outside the United Kingdom without the prior written consent of the Customer.',
    'To the extent the Provider processes Customer Personal Data, it does so as a processor and in accordance with the Data Processing Addendum, which forms part of this Agreement.',
  ]],
  ['FORCE MAJEURE', [
    'Neither party shall be in breach of this agreement nor liable for delay in performing, or failure to perform, any of its obligations under this agreement if such delay or failure result from events, circumstances or causes beyond its reasonable control.',
    'Neither party will be liable for any failure or delay in performance due to causes beyond its reasonable control, including fire, flood, pandemic, strike or failure of a utility service.',
  ]],
  ['ASSIGNMENT AND SUBCONTRACTING', [
    'Neither party may assign, transfer, mortgage, charge or subcontract any of its rights or obligations under this agreement without the prior written consent of the other party, such consent not to be unreasonably withheld.',
    'The Supplier may subcontract any of its obligations provided that it remains responsible for the acts and omissions of its subcontractors as if they were its own.',
  ]],
  ['INSURANCE', [
    'During the term of this agreement the Supplier shall maintain in force, with a reputable insurance company, professional indemnity insurance, public liability insurance and employer\'s liability insurance, each in an amount not less than £5,000,000, and shall on request supply copies of the relevant certificates.',
  ]],
  ['NOTICES', [
    'Any notice given to a party under or in connection with this agreement shall be in writing and shall be delivered by hand or by pre-paid first-class post at its registered office, or sent by email to the address specified by that party. A notice sent by email shall be deemed to have been received at 9.00 am on the next business day after transmission.',
    'Notices must be sent in writing to the address of the recipient set out in this agreement or to such other address as the recipient has notified in writing. Notices sent by email are effective when sent, provided no bounce-back is received.',
  ]],
  ['PAYMENT', [
    'The Customer shall pay each invoice submitted by the Supplier within thirty (30) days of the date of the invoice. If the Customer fails to make a payment due by the due date, the Customer shall pay interest on the overdue sum at 4% a year above the Bank of England\'s base rate from time to time.',
    'Invoices are payable within 30 days. All amounts are exclusive of VAT, which will be added at the prevailing rate.',
  ]],
  ['ENTIRE AGREEMENT', [
    'This agreement constitutes the entire agreement between the parties and supersedes and extinguishes all previous agreements, promises, assurances, warranties, representations and understandings between them, whether written or oral, relating to its subject matter.',
  ]],
  ['VARIATION', [
    'No variation of this agreement shall be effective unless it is in writing and signed by the parties (or their authorised representatives).',
  ]],
  ['THIRD PARTY RIGHTS', [
    'No one other than a party to this agreement shall have any right to enforce any of its terms.',
  ]],
  ['ANTI-BRIBERY', [
    'Each party shall comply with all applicable laws, statutes and regulations relating to anti-bribery and anti-corruption and shall not engage in any activity, practice or conduct which would constitute an offence under the Bribery Act 2010.',
  ]],
  ['SERVICE LEVELS', [
    'The Supplier shall use all reasonable endeavours to meet the service levels set out in Schedule 3. Service credits, where applicable, shall be the Customer\'s sole remedy for a failure to meet a service level.',
    'The Provider will make the Service available 99.5% of the time in any calendar month, excluding scheduled maintenance notified at least 48 hours in advance.',
  ]],
  ['INTELLECTUAL PROPERTY', [
    'All intellectual property rights in or arising out of or in connection with the Services shall be owned by the Supplier. The Supplier grants the Customer a non-exclusive, royalty-free licence to use any deliverables for the purpose of receiving and using the Services in its business.',
  ]],
];
const LETTER_BOILER = [
  'We will treat anything we learn about your business as confidential, and we ask the same of you regarding our prices and methods.',
  'We will only use personal data you share with us (for example key holder details) to deliver the service, and we will keep it secure in line with data protection law.',
  'Our total liability to you for any one event is limited to the charges you have paid us in the previous twelve months. This does not limit liability for death or personal injury caused by negligence.',
  'Invoices are payable within 30 days of the invoice date. Prices exclude VAT.',
  'We are not responsible for delays caused by things outside our control, such as severe weather, building closures or industrial action, but we will always let you know as soon as we can.',
  'We may use carefully selected subcontractors for some visits, but we remain responsible for their work.',
  'Any changes to what we provide will be confirmed by email by your account manager and will form part of this agreement.',
];
const SIGNERS = ['Hannah Prowse', 'Daniel Ekwueme', 'Ruth Calloway-Jones', 'Simon Teague', 'Megan Fairlie', 'Oliver Strand', 'Aisha Banerjee', 'Gareth Lomond', 'Nina Castellan', 'Peter Vosloo', 'Claire Dunmore', 'Ravi Mistry'];
const OURSIGN = ['Graham Pitt, Operations Director', 'Jo Carrick, Operations Manager', 'Helen Marsh, Finance Director', 'Graham Pitt, Director'];
const STREETS = ['Mill Race Road', 'Quarry Bank', 'Tannery Yard', 'Hollins Way', 'Copse Lane', 'Station Approach', 'Wharf Street', 'Cobden Park', 'Brindle Court', 'Ashgrove Estate'];
const TOWNS = ['Kestwick', 'Harrowby', 'Lowmere', 'Stannington Vale', 'Pennock', 'Whitborough'];
function addr() { return `${ri(1, 220)} ${pick(STREETS)}, ${pick(TOWNS)} ${pick(['KW', 'HB', 'LM', 'PN'])}${ri(1, 19)} ${ri(1, 9)}${pick(['AB', 'QT', 'XR', 'DE', 'LP', 'NW'])}`; }
const pad = (n) => String(n).padStart(2, '0');

function boilerSet(n) { return sample(BOILER, n).map(([h, opts]) => [h, pick(opts)]); }

// ---------- templates ----------
function renewSentence(s, style, P) {
  const end = { formal: 'the Initial Term or the relevant Renewal Term', saas: 'the then-current Subscription Term', order: 'the current term', letter: 'the current year', lease: 'the Minimum Period or the then-current Extension Period' }[style];
  if (s.renew === 'auto') {
    const n = s.notice; const r = s.renM;
    if (style === 'formal') return `Unless terminated earlier in accordance with this agreement, this agreement shall automatically renew for successive periods of ${dur(r, 'formal')} (each a "Renewal Term") unless either party gives written notice to the other, not later than ${days(n, 'formal')} before the end of ${end}, to terminate this agreement at the end of ${end}.`;
    if (style === 'saas') return `Subscriptions will automatically renew for additional periods of ${dur(r, 'plain')}, unless either party gives the other notice of non-renewal at least ${n} days before the end of ${end}.`;
    if (style === 'order') return `Auto-renews for successive ${dur(r, 'hyphen')} terms unless cancelled in writing at least ${n} days before the end of ${end}`;
    if (style === 'letter') return `After that it will roll over for a further ${word(r)} months at a time unless you tell us in writing at least ${n} days before the end of ${end}.`;
    if (style === 'lease') return `On expiry of the Minimum Period this Schedule shall continue for successive Extension Periods of ${dur(r, 'plain')} unless either party gives not less than ${days(n, 'formal')}' written notice before the end of ${end}.`;
  }
  if (s.renew === 'expire') return { formal: 'This agreement shall expire automatically on the last day of the Initial Term.', saas: 'This Order Form does not renew. Any further subscription requires a new Order Form signed by both parties.', order: 'None - fixed term', letter: 'The arrangement ends at the end of that period. If you would like to carry on, we will send you a fresh proposal.', lease: 'On expiry of the Minimum Period this Schedule shall terminate and the Lessee shall make the Equipment available for collection.' }[style];
  if (s.renew === 'mutual') return { formal: 'The parties may extend this agreement for a further period by mutual written agreement before the end of the Initial Term.', saas: 'The parties may agree in writing to extend the Subscription Term.', order: 'By agreement only (new order required)', letter: 'If both of us want to continue after that, we will agree the details in writing.', lease: 'The Minimum Period may be extended only by written agreement of both parties.' }[style];
  return null;
}
function rollingSentence(s, style) {
  const n = s.notice;
  return { formal: `This agreement shall commence on the Commencement Date and shall continue in force until terminated by either party giving not less than ${days(n, 'formal')}' written notice to the other.`, saas: `This Agreement continues until terminated by either party on ${n} days' prior written notice.`, order: `Rolling - continues until cancelled on ${n} days' written notice`, letter: `There is no fixed end date: the arrangement continues until either of us gives ${n} days' notice in writing.`, lease: `This Schedule shall continue until terminated by either party on not less than ${days(n, 'formal')}' written notice.` }[style];
}

function tplFormal(s) {
  const v = s.v; const sign = addDays(s.start, -ri(3, 40));
  const L = [];
  L.push(`THIS AGREEMENT is dated ${fUK(sign)}`, '', 'PARTIES', '');
  L.push(`(1) ${v.legal.toUpperCase()} incorporated and registered in England and Wales with company number ${ri(10000000, 14999999)} whose registered office is at ${addr()} (the "Supplier").`, '');
  L.push(`(2) ${CUSTOMER.toUpperCase()} incorporated and registered in England and Wales with company number 09318842 whose registered office is at ${CUST_ADDR} (the "Customer").`, '');
  L.push('BACKGROUND', '', `(A) The Supplier provides ${v.service}.`, '', '(B) The Customer wishes to obtain and the Supplier wishes to provide the Services on the terms of this agreement.', '', 'AGREED TERMS', '');
  let n = 1;
  L.push(`${n}. DEFINITIONS`, '', `${n}.1 In this agreement: "Charges" means the charges set out in clause ${n + 2}; "Commencement Date" means ${fUK(s.start)}; "Services" means ${v.service}, as more fully described in Schedule 1.`, '');
  n++;
  L.push(`${n}. TERM`, '');
  if (s.renew === 'rolling') L.push(`${n}.1 ${rollingSentence(s, 'formal')}`, '');
  else { L.push(`${n}.1 This agreement shall commence on the Commencement Date and shall continue for an initial period of ${dur(s.initM, 'formal')} (the "Initial Term").`, ''); L.push(`${n}.2 ${renewSentence(s, 'formal', 'Supplier')}`, ''); }
  n++;
  L.push(`${n}. CHARGES`, '', `${n}.1 In consideration of the provision of the Services the Customer shall pay the Supplier ${feeText(s)}.`, '', `${n}.2 ${priceSentence(s, 'Supplier', 'Charges')}`, '');
  for (const [h, t] of boilerSet(ri(3, 7))) { n++; L.push(`${n}. ${h}`, '', `${n}.1 ${t}`, ''); }
  n++;
  L.push(`${n}. TERMINATION`, '');
  let k = 1; const tf = tfcSentence(s, 'party'); if (tf) L.push(`${n}.${k++} ${tf}`, '');
  L.push(`${n}.${k++} ${BREACH[0]}`, '', `${n}.${k++} ${BREACH[1]}`, '');
  n++;
  L.push(`${n}. GOVERNING LAW`, '', `${n}.1 This agreement and any dispute or claim arising out of or in connection with it shall be governed by and construed in accordance with the law of England and Wales.`, '');
  L.push('This agreement has been entered into on the date stated at the beginning of it.', '', `Signed by ${pick(SIGNERS)}, Director, for and on behalf of ${v.legal}`, '', `Signed by ${pick(OURSIGN)}, for and on behalf of ${CUSTOMER}`);
  return L.join('\n');
}

function tplSaas(s) {
  const v = s.v; const L = [];
  L.push(`${v.name.toUpperCase()}`, 'ORDER FORM AND SUBSCRIPTION TERMS', '');
  L.push(`Order Form No.: ${v.name.slice(0, 3).toUpperCase()}-${ri(1000, 9999)}`, `Customer: ${CUSTOMER}, ${CUST_ADDR}`, `Provider: ${v.legal}, ${addr()}`, `Order Start Date: ${fUS(s.start)}`, `Products: ${v.service}`, `Fees: ${feeText(s)}`, `Billing contact: accounts@orrinvale.example.com`, '');
  L.push('These Subscription Terms govern Customer\'s use of the Services described in this Order Form.', '');
  let n = 1;
  L.push(`${n}. Definitions. "Services" means the products and services ordered by Customer under an Order Form and made available online by Provider. "Subscription Term" means the period during which Customer is entitled to use the Services.`, '');
  n++; L.push(`${n}. Use of the Services. Provider will make the Services available to Customer during the Subscription Term. Customer is responsible for its users' compliance with these terms and for the accuracy of Customer Data.`, '');
  n++; L.push(`${n}. Fees and Payment. ${n}.1 Customer will pay all fees specified in the Order Form. Fees are based on Services purchased and not actual usage. ${n}.2 ${priceSentence(s, 'Provider', 'fees')}`, '');
  for (const [h, t] of boilerSet(ri(2, 5))) { n++; L.push(`${n}. ${h[0] + h.slice(1).toLowerCase()}. ${t.replace(/the Supplier/g, 'Provider').replace(/the Customer/g, 'Customer').replace(/Supplier/g, 'Provider')}`, ''); }
  n++; s.termSec = n;
  if (s.renew === 'rolling') L.push(`${n}. Term and Termination. ${n}.1 ${rollingSentence(s, 'saas')}`);
  else L.push(`${n}. Term and Termination. ${n}.1 The initial Subscription Term begins on the Order Start Date and lasts ${dur(s.initM, 'plain')}. ${n}.2 ${renewSentence(s, 'saas', 'Provider')}`);
  const tf = tfcSentence(s, 'party'); L.push(`${n}.3 ${BREACH[2]}${tf ? ' ' + tf : ''}`, '');
  n++; L.push(`${n}. General. This Agreement is governed by the law of England and Wales. Neither party may assign this Agreement without the other's consent, except to a successor in a merger or acquisition.`, '');
  L.push(`Accepted for ${CUSTOMER}: ${pick(OURSIGN)}`, `Accepted for ${v.name}: ${pick(SIGNERS)}`);
  return L.join('\n');
}

function tplOrder(s) {
  const v = s.v; const L = [];
  const lab = (k, val) => `${(k + ':').padEnd(16)}${val}`;
  L.push(`${v.legal}`, `${addr()}`, '', 'SERVICE ORDER', '', lab('Client', `${CUSTOMER}, ${CUST_ADDR}`), lab('Our ref', `${v.name.split(' ')[0].toUpperCase()}/${ri(100, 999)}/${parts(s.start)[0]}`), '');
  L.push('KEY TERMS', '');
  L.push(lab('Service', v.service));
  L.push(lab('Start date', fSlash(s.start)));
  if (s.renew === 'rolling') L.push(lab('Term', rollingSentence(s, 'order')));
  else { L.push(lab('Initial term', dur(s.initM, 'plain'))); L.push(lab('Renewal', renewSentence(s, 'order', 'we'))); }
  L.push(lab('Charges', feeText(s) + ' + VAT'));
  L.push(lab('Price review', priceSentence(s, 'Supplier', 'charges')));
  const tf = tfcSentence(s, 'party');
  L.push(lab('Early exit', tf || 'Not permitted during the initial term save for material breach'));
  L.push('', 'STANDARD CONDITIONS', '');
  let n = 0;
  for (const [h, t] of boilerSet(ri(3, 6))) { n++; L.push(`${n}. ${h[0] + h.slice(1).toLowerCase()}. ${t}`, ''); }
  n++; L.push(`${n}. Termination. ${BREACH[1]}`, '');
  L.push(`Signed for the Supplier: ${pick(SIGNERS)}    Date: ${fSlash(addDays(s.start, -ri(2, 25)))}`, `Signed for the Client: ${pick(OURSIGN)}`);
  return L.join('\n');
}

function tplLetter(s) {
  const v = s.v; const L = []; const sign = addDays(s.start, -ri(5, 30));
  const to = s.start < '2024-06-01' ? 'Graham Pitt' : 'Jo Carrick';
  L.push(v.legal, addr(), '', fOrd(sign), '', to, to === 'Graham Pitt' ? 'Operations Director' : 'Operations Manager', CUSTOMER, CUST_ADDR, '', `Dear ${to.split(' ')[0]},`, '', `Re: ${v.service[0].toUpperCase() + v.service.slice(1)} - letter of agreement`, '');
  L.push(`Thank you for choosing ${v.name}. This letter sets out the terms on which we will provide ${v.service} to ${CUSTOMER} ("you").`, '');
  if (s.renew === 'rolling') L.push(`The arrangement will start on ${fOrd(s.start)}. ${rollingSentence(s, 'letter')}`, '');
  else L.push(`The arrangement will start on ${fOrd(s.start)} and run for ${dur(s.initM, 'casual')}. ${renewSentence(s, 'letter', 'we')}`, '');
  L.push(`Our charge is ${feeText(s)}. ${priceSentence(s, 'we', 'charges')}`, '');
  const tf = tfcSentence(s, 'you'); if (tf) L.push(tf, '');
  L.push(pick(['We will carry out the work with reasonable skill and care, using trained and vetted staff, and we hold public liability insurance of £5 million.', 'All our staff are trained, uniformed and carry ID. We carry public liability cover of £10 million and can send certificates on request.']), '');
  L.push(pick(['If something is not right, please tell your account manager first; most issues are sorted within a working day. If you are still unhappy you can escalate to our operations director.', 'Any problems, just call the office and we will put it right. Complaints are logged and reviewed every month.']), '');
  for (const t of sample(LETTER_BOILER, ri(2, 4))) L.push(t, '');
  L.push('This letter, together with our standard terms of business (enclosed), forms the whole agreement between us. It is governed by the law of England and Wales.', '');
  L.push('Please sign and return a copy of this letter to confirm your agreement.', '', 'Yours sincerely,', '', pick(SIGNERS), pick(['Account Director', 'Managing Director', 'Commercial Manager']), '', `Agreed for and on behalf of ${CUSTOMER}`, `Signed: ${to}    Date: ${fSlash(addDays(sign, ri(1, 6)))}`);
  return L.join('\n');
}

function tplLease(s) {
  const v = s.v; const L = [];
  const monthly = s.v.cost / 12;
  L.push(`${v.legal.toUpperCase()}`, `RENTAL AND SERVICE AGREEMENT - SCHEDULE No. ${ri(2000, 8999)}`, '', `This Schedule is entered into under, and incorporates, the ${v.name} Standard Terms of Business (edition ${ri(2017, 2022)}).`, '');
  L.push(`Lessee:            ${CUSTOMER}, ${CUST_ADDR}`, `Lessor:            ${v.legal}, ${addr()}`, `Equipment/Service: ${v.service}`, `Commencement Date: ${fISO(s.start)}`);
  if (s.renew === 'rolling') L.push(`Period:            ${rollingSentence(s, 'lease')}`); else L.push(`Minimum Period:    ${dur(s.initM, 'plain')}`);
  L.push(`Rental:            ${money2(monthly)} per month (payable quarterly in advance: ${money2(monthly * 3)})`, `Site:              ${CUST_ADDR}`, '');
  L.push('SPECIAL CONDITIONS', '');
  let n = 0;
  if (s.renew !== 'rolling') { n++; L.push(`${n}. ${renewSentence(s, 'lease', 'Lessor')}`, ''); }
  n++; L.push(`${n}. ${s.price === 'fixedcap' && s.tfcSpecial ? 'The Rental is fixed for the Minimum Period. The service charge element may be increased once a year by no more than 3%.' : priceSentence(s, 'Lessor', 'Rentals')}`, '');
  if (s.tfcSpecial) { n++; L.push(`${n}. The Lessee may terminate this Schedule before the end of the Minimum Period on not less than ninety (90) days' written notice to the Lessor, subject to payment on the termination date of an early termination charge equal to fifty per cent (50%) of the Rentals that would otherwise have fallen due for the remainder of the Minimum Period.`, ''); }
  else { const tf = tfcSentence(s, 'party'); n++; L.push(`${n}. ${tf ? tf.replace(/agreement/, 'Schedule') : 'This Schedule may not be terminated by the Lessee during the Minimum Period save in accordance with clause 11 of the Standard Terms.'}`, ''); }
  n++; L.push(`${n}. The Lessor will attend to faults reported before 1pm on the same working day where reasonably practicable, and in any event within 8 working hours.`, '');
  L.push('STANDARD TERMS (EXTRACT)', '');
  let k = 0;
  for (const [h, t] of boilerSet(ri(3, 6))) { k++; L.push(`${k}. ${h}. ${t.replace(/Supplier|Provider/g, 'Lessor').replace(/Customer/g, 'Lessee')}`, ''); }
  k++; L.push(`${k}. RISK AND TITLE. The Equipment remains the property of the Lessor at all times. Risk in the Equipment passes to the Lessee on delivery and the Lessee shall insure it for its full replacement value.`, '');
  L.push(`Signed for the Lessor: ${pick(SIGNERS)}`, `Signed for the Lessee: ${pick(OURSIGN)}    Date: ${fISO(addDays(s.start, -ri(5, 20)))}`);
  return L.join('\n');
}

function tplEvergreen(s) {
  const v = s.v; const L = []; const end = currentEnd(s);
  L.push(`${v.legal}`, '', 'EVERGREEN MASTER AGREEMENT', `(Interior Landscaping - "Evergreen" care programme)`, '');
  L.push(`This Evergreen Master Agreement is made on ${fUK(addDays(s.start, -12))} between ${v.legal} ("Lindqvist", "we") and ${CUSTOMER} ("the Client").`, '');
  L.push('1. THE PROGRAMME', '', `1.1 Under our Evergreen care programme we will provide ${v.service} at the Client's premises at ${CUST_ADDR}.`, '1.2 Our horticulturist will visit every second week to water, feed, clean, prune and rotate the plants, and will replace any plant that is not in good condition at no extra charge.', '');
  L.push('2. PERIOD', '', `2.1 This Agreement commences on ${fUK(s.start)} and continues for a fixed period of ${dur(s.initM, 'formal')}, ending on ${fUK(end)}.`, `2.2 On ${fUK(end)} this Agreement comes to an end. Nothing in it renews or extends of its own accord; if the Client wishes the programme to continue beyond that date a new agreement will be offered at our prices then in force.`, '');
  L.push('3. CHARGES', '', `3.1 The Client will pay ${feeText(s)}.`, `3.2 ${priceSentence(s, 'Lindqvist', 'charges')}`, '');
  L.push('4. ENDING EARLY', '', `4.1 ${tfcSentence(s, 'party')}`, '4.2 On termination we will remove all plants and containers within ten working days.', '');
  let n = 4;
  for (const [h, t] of boilerSet(3)) { n++; L.push(`${n}. ${h}`, '', `${n}.1 ${t.replace(/the Supplier/g, 'Lindqvist').replace(/the Customer/g, 'the Client')}`, ''); }
  L.push(`Signed for ${v.legal}: ${pick(SIGNERS)}`, `Signed for ${CUSTOMER}: ${pick(OURSIGN)}`);
  return L.join('\n');
}

function amendmentText(s, a, no) {
  const v = s.v; const L = [];
  const dateFmt = s.tpl === 'saas' ? fUS : fUK;
  L.push(`AMENDMENT No. ${no}`, '', `to the agreement between ${v.legal} and ${CUSTOMER} with a start date of ${dateFmt(s.start)} (the "Agreement")`, '');
  L.push(`This Amendment takes effect on ${dateFmt(a.date)}. Words defined in the Agreement have the same meaning in this Amendment. Except as set out below, the Agreement continues in full force and effect.`, '');
  if (a.kind === 'notice' && s.tpl === 'formal') {
    L.push('The parties agree as follows:', '', `1. Clause 2.2 of the Agreement is amended by deleting the words "${days(a.from, 'formal')}" and replacing them with "${days(a.to, 'formal')}".`, '', '2. The Customer\'s helpdesk allowance is increased to cover up to 70 users with no change to the Charges.', '');
  } else if (a.kind === 'notice') {
    L.push('The parties agree as follows:', '', `1. Section ${s.termSec}.2 (Term of Subscriptions) of the Agreement is deleted and replaced with: "Subscriptions will automatically renew for additional periods of 12 months, unless either party gives the other notice of non-renewal at least ${a.to} days before the end of the then-current Subscription Term."`, '', '2. Three (3) additional network seats are added at no extra cost for the remainder of the current Subscription Term.', '');
  } else if (a.kind === 'seats') {
    L.push('1. The number of named hosts is increased from 25 to 30.', '', `2. The Charges are increased accordingly to ${money2(v.cost / 12)} per month with effect from the next invoice.`, '');
  } else if (a.kind === 'hours') {
    L.push('1. From the effective date, cleaning will take place between 6.00pm and 9.00pm (previously 5.30pm to 8.30pm), Monday to Friday.', '', '2. A deep clean of the kitchen and washrooms will be carried out once a quarter at no additional charge.', '');
  } else if (a.kind === 'units') {
    L.push('1. Eight (8) additional laptops of the same specification are added to the Equipment.', '', `2. The Rental is increased to ${money2(v.cost / 12)} per month with effect from the next quarterly invoice.`, '');
  }
  L.push(`Signed for ${v.legal}: ${pick(SIGNERS)}`, `Signed for ${CUSTOMER}: ${pick(['Jo Carrick, Operations Manager', 'Helen Marsh, Finance Director'])}`);
  return L.join('\n');
}

// ---------- build files ----------
const files = new Map();
const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const docName = { formal: 'Services Agreement', saas: 'Order Form', order: 'Service Order', letter: 'Letter of Agreement', lease: 'Rental Schedule', evergreen: 'Evergreen Master Agreement' };
for (const v of shuffle(V)) {
  const s = SPEC[v.key];
  const text = { formal: tplFormal, saas: tplSaas, order: tplOrder, letter: tplLetter, lease: tplLease, evergreen: tplEvergreen }[s.tpl](s);
  const style = ri(0, 2);
  const base = style === 0 ? `${v.id} ${v.name} - ${docName[s.tpl]}` : style === 1 ? `${v.id}_${slug(v.name)}_${slug(docName[s.tpl])}` : `${v.id} ${v.name}`;
  s.file = `contracts/${base}.txt`;
  files.set(s.file, text + '\n');
  (AMEND[v.key] || []).forEach((a, i) => {
    const f = style === 1 ? `contracts/${v.id}_${slug(v.name)}_amendment_${i + 1}.txt` : `contracts/${v.id} ${v.name} - Amendment No ${i + 1}.txt`;
    files.set(f, amendmentText(s, a, i + 1) + '\n');
  });
}

// vendors.csv: the persona's own sheet
const csv = ['contract ref,vendor,what we use it for,owner,yearly cost (£),notes'];
const NOTES = ['', '', '', '', '', 'invoice comes to Jo', 'paid by card', 'Tom to review', 'check usage', 'DD', 'quarterly invoice', 'ask about discount?', 'PO needed', ''];
const q = (x) => (/[",]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x);
for (const v of [...V].sort((a, b) => a.name.localeCompare(b.name))) {
  const c = chance(0.25) ? v.cost.toLocaleString('en-GB') : String(v.cost);
  csv.push([v.id, v.name, v.usedFor, OWNERS[v.owner], c, pick(NOTES)].map(q).join(','));
}
files.set('vendors.csv', csv.join('\n') + '\n');
files.set('today.txt', 'Monday 9 March 2026\n\nto do: contracts. copier one first (Graham asked). then the rest when I get a minute\n');

// ---------- computed facts ----------
function facts() {
  const out = { today: TODAY, renewing: [], urgent: [], uncapped: [], pairs: [], amendments: [], named: {}, decoy: {} };
  for (const s of Object.values(SPEC).sort((a, b) => a.v.id.localeCompare(b.v.id))) {
    if (s.renew !== 'auto') continue;
    const end = currentEnd(s);
    const am = (AMEND[s.key] || []).find((a) => a.kind === 'notice');
    const notice = am ? am.to : s.notice;
    const deadline = addDays(end, -notice);
    if (diffDays(end, TODAY) >= 0 && diffDays(end, TODAY) <= 60) {
      const r = { id: s.v.id, vendor: s.v.name, term_end: end, notice_days: notice, notice_by: deadline, yearly_cost: s.v.cost };
      out.renewing.push(r);
      if (diffDays(deadline, TODAY) >= 0 && diffDays(deadline, TODAY) <= 14) out.urgent.push(r);
    }
  }
  out.renewing_total = out.renewing.reduce((a, r) => a + r.yearly_cost, 0);
  out.urgent_total = out.urgent.reduce((a, r) => a + r.yearly_cost, 0);
  for (const s of Object.values(SPEC)) if (s.price === 'uncap') out.uncapped.push({ id: s.v.id, vendor: s.v.name, yearly_cost: s.v.cost });
  out.uncapped.sort((a, b) => a.id.localeCompare(b.id));
  for (const [a, b] of [['larkspur', 'callowtree'], ['penmark', 'quillmark'], ['brackwater', 'fernhollow']]) out.pairs.push({ ids: [VK[a].id, VK[b].id], vendors: [VK[a].name, VK[b].name], yearly_cost: [VK[a].cost, VK[b].cost] });
  for (const k of ['hartfield', 'meshline']) { const a = AMEND[k][0]; out.amendments.push({ id: VK[k].id, vendor: VK[k].name, base_notice: a.from, amended_notice: a.to, amendment_date: a.date, term_end: currentEnd(SPEC[k]) }); }
  const p = SPEC.pellmore; const pend = currentEnd(p);
  const effective = addDays(TODAY, 90);
  const monthsLeft = diffDays(pend, effective) / (365.25 / 12);
  out.named = { id: p.v.id, vendor: p.v.name, file: p.file, minimum_period_end: pend, notice_days: 90, early_fee_share: 0.5, rental_per_month: p.v.cost / 12, fee_if_notice_today: Math.round(0.5 * monthsLeft * p.v.cost / 12) };
  out.decoy = { id: VK.lindqvist.id, file: SPEC.lindqvist.file, ends: currentEnd(SPEC.lindqvist) };
  return out;
}

const arg = process.argv[2];
if (arg === '--truth') { console.log(JSON.stringify(facts(), null, 2)); process.exit(0); }
if (!arg) { console.error('usage: node make.mjs <empty dir> | --truth'); process.exit(2); }
const dir = path.resolve(arg);
fs.mkdirSync(dir, { recursive: true });
for (const [f, c] of [...files.entries()].sort()) {
  const p = path.join(dir, f);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, c);
}
