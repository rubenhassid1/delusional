#!/usr/bin/env node
// Writes the finance folder of a 120-person services company: 8 quarters of ledger, budget, headcount, contracts.
//   node make.mjs <empty dir>   write the folder
//   node make.mjs --truth       print the computed numbers as JSON, write nothing
import fs from 'node:fs';
import path from 'node:path';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = mulberry32(90317);
const int = (a, b) => a + Math.floor(R() * (b - a + 1));
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const noise = (p) => 1 + (R() * 2 - 1) * p;
const wpick = (pairs) => { const t = pairs.reduce((s, p) => s + p[1], 0); let r = R() * t; for (const p of pairs) { r -= p[1]; if (r < 0) return p[0]; } return pairs[pairs.length - 1][0]; };
const dec = (c) => (c / 100).toFixed(2);
const money = (c) => { const s = (Math.abs(c) / 100).toFixed(2); const [i, f] = s.split('.'); return (c < 0 ? '-$' : '$') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + f; };
const csvf = (v) => { const s = String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csv = (rows) => rows.map((r) => r.map(csvf).join(',')).join('\n') + '\n';

// months: m = 0 is Oct 2024 ... m = 26 is Dec 2026. Quarter q = floor(m / 3): 0 = 2024Q4 ... 7 = 2026Q3, 8 = 2026Q4 (not in the folder)
const ym = (m) => { const t = 2024 * 12 + 9 + m; return { y: Math.floor(t / 12), mo: (t % 12) + 1 }; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mname = (m) => MON[ym(m).mo - 1];
const daysIn = (m) => { const { y, mo } = ym(m); return new Date(Date.UTC(y, mo, 0)).getUTCDate(); };
const date = (m, d) => { const { y, mo } = ym(m); return `${y}-${String(mo).padStart(2, '0')}-${String(Math.min(d, daysIn(m))).padStart(2, '0')}`; };
const qname = (q) => { const { y } = ym(q * 3); return `${y}Q${Math.floor((ym(q * 3).mo - 1) / 3) + 1}`; };

const lines = []; // { m, date, acct, cc, cp, amt (cents, revenue +, cost -), note }
const L = (m, day, acct, cc, cp, amt, note) => lines.push({ m, date: date(m, day), acct, cc, cp, amt: Math.round(amt), note: note || '' });

const ACCTS = {
  4000: 'Services revenue', 5000: 'Salaries', 5010: 'Payroll taxes & benefits', 5050: 'Bonus accrual', 5100: 'Contractors',
  6100: 'Software & cloud', 6200: 'Rent & facilities', 6210: 'Facilities services', 6250: 'Office move & fit-out', 6300: 'Travel',
  6310: 'Meals & entertainment', 6400: 'Professional fees', 6500: 'Marketing', 6600: 'Recruiting', 6700: 'Office supplies',
  6800: 'Training', 6900: 'Insurance', 6950: 'Telecom & utilities', 6990: 'Bank fees',
};
const CCS = { 'CC-ADV': [51, 920000], 'CC-TECH': [30, 1040000], 'CC-DATA': [9, 1100000], 'CC-SALES': [8, 980000], 'CC-MKT': [4, 820000], 'CC-FIN': [5, 860000], 'CC-PEOPLE': [4, 790000], 'CC-OPS': [9, 740000] };

// ---------- headcount ----------
const head = {}; // cc -> [m]
for (const [cc, [h0]] of Object.entries(CCS)) {
  head[cc] = []; let h = h0;
  for (let m = 0; m < 27; m++) {
    if (cc === 'CC-ADV' || cc === 'CC-TECH') { if (chance(0.3)) h += pick([-1, 1]); h = Math.max(h0 - 2, Math.min(h0 + 2, h)); }
    else if (cc === 'CC-SALES' && chance(0.12)) { h += pick([-1, 1]); h = Math.max(7, Math.min(9, h)); }
    head[cc].push(h);
  }
}

// ---------- revenue ----------
const CUSTOMERS = [
  ['Halvorsen Freight', 68000, 'decline'], ['Pellucid Health', 15000, 'grow'], ['Ostrander Mutual', 142000], ['Bellwether Grocers', 118000], ['Cairnfield Energy', 96000],
  ['Dunmore Logistics', 88000], ['Everleigh Bank', 131000], ['Foxglove Pharma', 74000], ['Greywater Utilities', 69000], ['Hartwell Retail Group', 83000],
  ['Ironbridge Insurance', 102000], ['Juniper Telecom', 57000], ['Kestrel Aviation', 61000], ['Larchmont Schools Trust', 38000], ['Meridale Foods', 47000],
  ['Northcote Housing', 52000], ['Oakhurst Capital', 79000], ['Pemberton Hotels', 44000], ['Quillfield Media', 33000], ['Rowan Manufacturing', 71000],
  ['Saltmarsh Water', 41000], ['Thistledown Care', 36000], ['Upland Agritech', 29000], ['Verity Publishing', 27000],
];
const revNotes = (c, m) => pick([`${mname(m)} fees`, `${mname(m)} retainer`, `Monthly retainer - ${mname(m)}`, `INV ${int(30100, 39999)}`, `${mname(m)} - T&M`, '', `${mname(m)} svc`, `phase ${int(1, 4)} milestone`]);
const RETAINER = {};
for (const [name, base, trend] of CUSTOMERS) if (!trend && chance(0.6)) RETAINER[name] = Math.round(base * 1.3 / 1000) * 100000;
const custCC = Object.fromEntries(CUSTOMERS.map(([n]) => [n, chance(0.6) ? 'CC-ADV' : 'CC-TECH']));
for (let m = 0; m < 27; m++) {
  for (const [name, base, trend] of CUSTOMERS) {
    let f = 1;
    if (trend === 'decline') f = Math.pow(0.84, m / 3);
    if (trend === 'grow') f = Math.pow(1.22, m / 3);
    const amt = RETAINER[name] ? RETAINER[name] : Math.round(base * 1.3 * f * noise(trend ? 0.03 : 0.07)) * 100 + int(0, 99);
    L(m, int(26, 31), 4000, custCC[name], name, amt, revNotes(name, m));
  }
}

// ---------- payroll ----------
for (let m = 0; m < 27; m++) {
  const raise = ym(m).y >= 2026 ? 1.03 : ym(m).y === 2025 ? 1.0 : 0.97;
  for (const [cc, [, avg]] of Object.entries(CCS)) {
    const sal = head[cc][m] * avg * raise * noise(0.008);
    L(m, 25, 5000, cc, 'Payroll', -sal, pick([`${mname(m)} payroll`, `payroll ${mname(m)}`, `${mname(m)} salaries`]));
    L(m, 25, 5010, cc, 'Payroll', -sal * 0.21 * noise(0.01), pick([`${mname(m)} ER taxes + benefits`, `benefits/tax ${mname(m)}`, `${mname(m)} employer costs`]));
  }
}

// ---------- bonus accrual, once a quarter (twice in 2026Q3) ----------
const accr = {};
for (let q = 0; q < 9; q++) {
  const m = q * 3 + 2;
  const amt = q === 7 ? 9640000 : (int(880, 972) * 10000);
  accr[q] = amt;
  L(m, 30, 5050, 'CORP', 'Bonus pool', -amt, pick([`${qname(q).slice(4)} bonus accrual`, `Bonus accrual ${qname(q)}`, `accrue ${qname(q).slice(4)} bonus`]));
  if (q === 7) L(m, 28, 5050, 'CORP', 'Bonus pool', -amt, 'accrue Q3 bonus pool - JL');
}

// ---------- vendors with contracts ----------
const VENDORS = [];
const V = (o) => { VENDORS.push(o); return o; };
const kingsmere = V({ name: 'Kingsmere Property Holdings', acct: 6200, cc: 'CC-OPS', rate: 6175000, unit: 'month', service: 'Office lease, 3 floors', start: '2023-01-01', end: '2028-12-31', note: 'fixed monthly rent' });
const brightwater = V({ name: 'Brightwater Facilities Services', acct: 6210, cc: 'CC-OPS', rate: 1420000, unit: 'month', service: 'Cleaning and building maintenance', start: '2024-07-01', end: '2027-06-30', note: 'fixed monthly fee, no indexation during term' });
const harrowgate = V({ name: 'Harrowgate Managed IT', acct: 6100, cc: 'CC-OPS', rate: 1009400, unit: 'month', service: 'Managed IT and helpdesk', start: '2023-01-01', end: '2026-12-31', note: '3% uplift applied Jan 2026 per clause 7 (was 9,800.00)' });
const stackwise = V({ name: 'Stackwise HR', acct: 6100, cc: 'CC-PEOPLE', rate: 315000, unit: 'month', service: 'HR platform', start: '2024-01-01', end: '2026-12-31', note: '' });
const ledgerline = V({ name: 'Ledgerline Accounting', acct: 6100, cc: 'CC-FIN', rate: 189000, unit: 'month', service: 'Accounting software', start: '2023-06-01', end: '2027-05-31', note: '' });
const fortwall = V({ name: 'Fortwall Security', acct: 6100, cc: 'CC-OPS', rate: 460000, unit: 'month', service: 'Endpoint and email security', start: '2024-03-01', end: '2027-02-28', note: '' });
const plotline = V({ name: 'Plotline Projects', acct: 6100, cc: 'CC-ADV', rate: 295000, unit: 'month', service: 'Project management tool', start: '2024-01-01', end: '2026-12-31', note: '' });
const codeharbor = V({ name: 'Codeharbor Repos', acct: 6100, cc: 'CC-TECH', rate: 148000, unit: 'month', service: 'Code hosting', start: '2024-05-01', end: '2027-04-30', note: '' });
const tidemark = V({ name: 'Tidemark Analytics', acct: 6100, cc: 'CC-DATA', rate: 120000, unit: 'month', service: 'Data quality tool', start: '2024-02-01', end: '2026-12-31', note: '' });
const brightcall = V({ name: 'Brightcall Telecom', acct: 6950, cc: 'CC-OPS', rate: 248000, unit: 'month', service: 'Phones and lines', start: '2023-09-01', end: '2026-08-31', note: 'renewed to 2028-08-31 on same terms' });
const quorra = V({ name: 'Quorra CRM', acct: 6100, cc: 'CC-SALES', rate: 8500, unit: 'seat/month', service: 'CRM', start: '2024-01-01', end: '2026-12-31', note: 'billed on seats in use' });
const pagewright = V({ name: 'Pagewright Docs', acct: 6100, cc: 'CC-OPS', rate: 1200, unit: 'seat/month', service: 'Docs and storage', start: '2024-01-01', end: '2026-12-31', note: 'billed on seats in use' });
const nimbus = V({ name: 'Nimbusfold Cloud', acct: 6100, cc: 'CC-DATA', rate: null, unit: 'usage', service: 'Cloud hosting and storage', start: '2024-06-01', end: '2027-05-31', note: 'pay as you go; est. $12-15k/month at signing' });
const ardent = V({ name: 'Ardent Staffing Partners', acct: 5100, cc: 'CC-DATA', rate: 9500, unit: 'hour', service: 'Contract data engineers', start: '2024-04-01', end: '2026-12-31', note: 'T&M, hours on each invoice' });
const calloway = V({ name: 'Calloway Lund Legal', acct: 6400, cc: 'CC-FIN', rate: 42000, unit: 'hour', service: 'General counsel', start: '2023-01-01', end: '', note: 'hourly, hours on invoice' });
const ashby = V({ name: 'Ashby Rook LLP', acct: 6400, cc: 'CC-FIN', rate: 8400000, unit: 'year', service: 'External audit', start: '2024-01-01', end: '2026-12-31', note: 'paid in 2 instalments (Mar, Sep)' });
const veridian = V({ name: 'Veridian Insurance', acct: 6900, cc: 'CC-FIN', rate: 3720000, unit: 'quarter', service: 'Liability and property cover', start: '2024-01-01', end: '2026-12-31', note: '' });
const mosaic = V({ name: 'Mosaic BI', acct: 6100, cc: 'CC-FIN', rate: 1840000, unit: 'year', service: 'BI licences', start: '2024-02-01', end: '2027-01-31', note: 'annual, billed each Feb' });
const ravelstone = V({ name: 'Ravelstone Interiors', acct: 6250, cc: 'CC-OPS', rate: 16480000, unit: 'fixed', service: 'Fit-out of new 4th floor', start: '2026-06-01', end: '2026-09-30', note: 'one-off project, fixed price, approved by board in May' });
const contractors = [['Bluepeak Consulting', 'CC-ADV', 4200000, 1400000], ['Sable Technical', 'CC-TECH', 2600000, 900000], ['Corbel Associates', 'CC-ADV', 1500000, 600000]];

const vnote = (v, m, extra) => pick([`${mname(m)}`, `INV ${int(1000, 9999)}`, `${mname(m)} ${v.service.split(' ')[0].toLowerCase()}`, `monthly - ${mname(m)}`, '']) + (extra ? (extra.startsWith(' ') ? extra : ' ' + extra) : '');
for (let m = 0; m < 27; m++) {
  const y = ym(m).y;
  L(m, 1, 6200, kingsmere.cc, kingsmere.name, -kingsmere.rate, pick([`${mname(m)} rent`, `rent ${mname(m)}`, 'rent']));
  const bw = y >= 2026 ? 1633000 : brightwater.rate;
  L(m, int(5, 9), 6210, brightwater.cc, brightwater.name, -bw, pick([`${mname(m)} facilities svc`, `monthly cleaning/maint - ${mname(m)}`, `INV BW-${int(2100, 2999)}`, `facilities ${mname(m)}`]));
  L(m, int(2, 6), 6100, harrowgate.cc, harrowgate.name, -(y >= 2026 ? 1009400 : 980000), vnote(harrowgate, m));
  for (const v of [stackwise, ledgerline, fortwall, plotline, codeharbor, tidemark, brightcall]) L(m, int(1, 12), v.acct, v.cc, v.name, -v.rate, vnote(v, m));
  const seats = 38 + Math.floor(m / 6) + int(0, 2);
  L(m, int(1, 10), 6100, quorra.cc, quorra.name, -seats * quorra.rate, `${seats} seats`);
  const ps = Object.values(head).reduce((s, h) => s + h[m], 0);
  L(m, int(1, 10), 6100, pagewright.cc, pagewright.name, -ps * pagewright.rate, pick([`${ps} users`, `seats: ${ps}`]));
  // cloud: usage grows ~15% a quarter, billed in two lines
  const cloud = 1260000 * Math.pow(1.15, m / 3) * noise(0.03);
  L(m, int(3, 8), 6100, nimbus.cc, nimbus.name, -cloud * 0.68, pick([`${mname(m)} compute`, `compute usage ${mname(m)}`, `${mname(m)} usage - compute`]));
  L(m, int(3, 8), 6100, nimbus.cc, nimbus.name, -cloud * 0.32, pick([`${mname(m)} storage`, `storage + egress ${mname(m)}`, `${mname(m)} usage - storage`]));
  // contractor hours: ~12% more each quarter
  const hrs = Math.round(240 * Math.pow(1.12, m / 3) * noise(0.04) * 2) / 2;
  L(m, int(4, 10), 5100, ardent.cc, ardent.name, -hrs * ardent.rate, pick([`${mname(m)} - ${hrs}h`, `${hrs} hrs ${mname(m)}`, `${mname(m)} T&M ${hrs}h`]));
  for (const [nm, cc, base, sd] of contractors) if (chance(0.85)) L(m, int(8, 20), 5100, cc, nm, -(base + int(-sd, sd)) / 1, pick([`${mname(m)} support`, `${mname(m)} - subcontract`, 'subcontract', `INV ${int(500, 999)}`]));
  const lh = int(6, 28) + (chance(0.15) ? 30 : 0);
  L(m, int(10, 25), 6400, calloway.cc, calloway.name, -lh * calloway.rate, pick([`${lh}h ${mname(m)}`, `${mname(m)} - ${lh} hrs`, `contracts review ${lh}h`]));
  if (ym(m).mo === 3 || ym(m).mo === 9) L(m, 15, 6400, ashby.cc, ashby.name, -ashby.rate / 2, pick([`audit FY${y - (ym(m).mo === 3 ? 1 : 0)} instalment`, 'audit fee 1/2', 'audit instalment']));
  if (m % 3 === 0) L(m, 2, 6900, veridian.cc, veridian.name, -veridian.rate, `Q premium`);
  if (ym(m).mo === 2) L(m, 3, 6100, mosaic.cc, mosaic.name, -mosaic.rate, 'annual licence');
  L(m, int(12, 20), 6950, 'CC-OPS', 'Greywater Utilities', -int(380000, 720000), pick([`${mname(m)} power`, 'electricity', `${mname(m)} utilities`]));
  L(m, int(28, 31), 6990, 'CC-FIN', 'First Ledger Bank', -int(9000, 26000), pick(['bank charges', `${mname(m)} fees`, 'acct fees']));
}
// the one-off move
L(22, 14, 6250, ravelstone.cc, ravelstone.name, -ravelstone.rate, 'Office move - fit-out, 4th floor (budgeted)');

// ---------- everyday spend ----------
const TRAVEL = ['Skyhop Air', 'Northbound Rail', 'Larkspur Hotels', 'Swiftcab', 'Harborview Hotels', 'Citylink Car Hire', 'Bramblefield Inn'];
const MEALS = ['Ostra Cafe', 'Little Fig Bistro', 'Hanover Noodle Bar', 'The Copper Kettle', 'Lantern Thai Kitchen', 'Marlow Coffee Roasters'];
const CITIES = ['Denver', 'Leeds', 'Rotterdam', 'Toronto', 'Austin', 'Glasgow', 'Lyon', 'Boston'];
const cust1 = () => pick(CUSTOMERS)[0].split(' ')[0];
const TNOTE = {
  'Skyhop Air': () => [`flight ${pick(CITIES)} client wkshp`, `flights ${pick(CITIES)} rtn`, `${cust1()} onsite - flight`, ''],
  'Northbound Rail': () => [`train ${pick(CITIES)}`, `rail ${cust1()} visit`, 'train tix', ''],
  'Larkspur Hotels': () => [`hotel ${pick(CITIES)} ${int(1, 3)}n`, `${cust1()} onsite hotel`, ''],
  'Harborview Hotels': () => [`hotel ${pick(CITIES)} ${int(1, 4)}n`, 'hotel - workshop', ''],
  'Swiftcab': () => ['taxi airport > client site', 'cab', `taxi ${cust1()} office`, ''],
  'Citylink Car Hire': () => [`car hire ${int(1, 3)}d`, `car ${cust1()} site visits`, ''],
  'Bramblefield Inn': () => [`hotel ${int(1, 2)}n`, `${cust1()} offsite`, ''],
};
const DAILY = [
  { acct: 6300, n: [30, 40], ccs: [['CC-ADV', 6], ['CC-TECH', 3], ['CC-SALES', 3], ['CC-DATA', 0.4], ['CC-MKT', 0.5]], cps: TRAVEL, lo: 2500, hi: 98000, notes: (cp) => pick(TNOTE[cp]()) },
  { acct: 6310, n: [10, 15], ccs: [['CC-ADV', 4], ['CC-SALES', 4], ['CC-TECH', 2], ['CC-PEOPLE', 1]], cps: MEALS, lo: 2500, hi: 62000, notes: () => pick(['team lunch', `${pick(CUSTOMERS)[0].split(' ')[0]} lunch`, 'client dinner', 'offsite catering', 'coffee w prospect', '']) },
  { acct: 6700, n: [4, 6], ccs: [['CC-OPS', 5], ['CC-FIN', 1]], cps: ['Brightleaf Office Mart', 'Paperstack Supplies'], lo: 3000, hi: 48000, notes: () => pick(['stationery', 'printer toner', 'kitchen supplies', 'chairs x2', '']) },
  { acct: 6500, n: [4, 6], ccs: [['CC-MKT', 1]], cps: ['Signalhouse Media', 'Eventry Expo', 'Printwell Studio', 'Searchlane Ads'], lo: 40000, hi: 520000, notes: () => pick(['webinar promo', 'trade show stand', 'brochure print', 'search ads', 'sponsorship', '']) },
  { acct: 6600, n: [1, 3], ccs: [['CC-PEOPLE', 1]], cps: ['Talentry Search', 'Jobwell Boards'], lo: 30000, hi: 1900000, notes: () => pick(['job ads', 'placement fee', 'sr consultant hire', 'listing renewal']) },
  { acct: 6800, n: [2, 4], ccs: [['CC-ADV', 3], ['CC-TECH', 2], ['CC-DATA', 1], ['CC-FIN', 0.5]], cps: ['Northlight Learning', 'Certra Institute'], lo: 20000, hi: 260000, notes: () => pick(['course', 'certification exam', 'conference pass', 'team training day']) },
];
for (let m = 0; m < 27; m++) {
  for (const k of DAILY) {
    const n = int(k.n[0], k.n[1]);
    for (let i = 0; i < n; i++) { const cp = pick(k.cps); L(m, int(1, 28), k.acct, wpick(k.ccs), cp, -int(k.lo, k.hi), k.notes(cp)); }
  }
}

lines.sort((a, b) => a.date.localeCompare(b.date) || a.acct - b.acct || a.cc.localeCompare(b.cc) || a.cp.localeCompare(b.cp));
const inFolder = lines.filter((l) => l.m < 24);

// ---------- budget 2026 ----------
const sumBy = (ls, f) => ls.reduce((s, l) => s + (f(l) ? l.amt : 0), 0);
const budget = [];
const keys = new Map();
for (const l of lines) if (l.m >= 12 && l.m < 15) keys.set(`${l.acct}|${l.cc}`, true); // 2025Q4 run rate
for (const k of [...keys.keys()].sort()) {
  const [a, cc] = k.split('|'); const acct = +a;
  if (acct === 6250) continue;
  const base = Math.abs(sumBy(lines, (l) => l.m >= 12 && l.m < 15 && l.acct === acct && l.cc === cc));
  const up = acct === 4000 ? 1.04 : acct === 5000 || acct === 5010 ? 1.03 : 1.02;
  const qv = Math.round(base * up / 100000) * 1000; // whole thousands, in dollars
  budget.push([acct, ACCTS[acct], cc, qv, qv, qv, qv]);
}
budget.push([6250, ACCTS[6250], 'CC-OPS', 0, 0, 170000, 0]);
budget.sort((a, b) => a[0] - b[0] || a[2].localeCompare(b[2]));

// ---------- files ----------
const files = {};
const header = ['date', 'account', 'cost_centre', 'counterparty', 'amount', 'note'];
for (let q = 0; q < 8; q++) {
  const ls = inFolder.filter((l) => Math.floor(l.m / 3) === q);
  const name = q === 7 ? 'ledger_q3.csv' : `archive/ledger_${qname(q).toLowerCase()}.csv`;
  files[name] = csv([header, ...ls.map((l) => [l.date, l.acct, l.cc, l.cp, dec(l.amt), l.note])]);
}
files['chart_of_accounts.csv'] = csv([['account', 'name'], ...Object.entries(ACCTS).map(([k, v]) => [k, v])]);
files['budget_2026.csv'] = csv([['account', 'account_name', 'cost_centre', 'q1', 'q2', 'q3', 'q4'], ...budget]);
const hc = [['month', 'cost_centre', 'headcount']];
for (let m = 0; m < 24; m++) for (const cc of Object.keys(CCS)) hc.push([date(m, 1).slice(0, 7), cc, head[cc][m]]);
files['headcount.csv'] = csv(hc);
const crow = [];
for (const [name, base, trend] of CUSTOMERS) {
  const kind = RETAINER[name] ? 'monthly retainer' : 'time & materials';
  crow.push([name, 'customer', kind === 'monthly retainer' ? 'Advisory retainer' : 'Consulting, T&M', kind === 'monthly retainer' ? dec(RETAINER[name]) : '', kind === 'monthly retainer' ? 'month' : 'rate card', pick(['2023-01-01', '2023-07-01', '2024-01-01', '2024-04-01', '2024-09-01']), pick(['2026-12-31', '2027-06-30', '2027-12-31']), trend === 'decline' ? 'scope reduced at Mar 2025 review' : trend === 'grow' ? 'phase 2 + 3 signed 2025' : '']);
}
for (const v of VENDORS) if (![codeharbor, tidemark, ledgerline].includes(v)) crow.push([v.name, 'vendor', v.service, v.rate === null ? '' : dec(v.rate), v.unit, v.start, v.end, v.note]);
files['contracts.csv'] = csv([['party', 'type', 'service', 'rate', 'unit', 'start', 'end', 'notes'], ...crow.sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]))]);

// ---------- computed numbers ----------
const qOf = (l) => Math.floor(l.m / 3);
const byQ = (f) => Array.from({ length: 9 }, (_, q) => sumBy(lines, (l) => qOf(l) === q && f(l)));
const rev = byQ((l) => l.acct === 4000);
const cost = byQ((l) => l.amt < 0);
const dataSpend = byQ((l) => l.cc === 'CC-DATA' && l.amt < 0).map((x) => -x);
const nimbusQ = byQ((l) => l.cp === nimbus.name).map((x) => -x);
const ardentQ = byQ((l) => l.cp === ardent.name).map((x) => -x);
const halv = byQ((l) => l.cp === 'Halvorsen Freight');
const pell = byQ((l) => l.cp === 'Pellucid Health');
const bwOver = sumBy(lines, (l) => l.cp === brightwater.name && l.m >= 15 && l.m < 24) * -1 - 9 * brightwater.rate;
const q3 = (f) => sumBy(inFolder, (l) => qOf(l) === 7 && f(l));
const acctQ3 = {};
for (const l of inFolder) if (qOf(l) === 7) acctQ3[l.acct] = (acctQ3[l.acct] || 0) + l.amt;
const top5 = Object.entries(acctQ3).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5).map(([a]) => +a);
const oct = Object.fromEntries(top5.map((a) => [`${a} ${ACCTS[a]}`, dec(sumBy(lines, (l) => l.m === 24 && l.acct === a))]));
const range = (x, p, step) => [Math.floor(x * (1 - p) / step) * step, Math.ceil(x * (1 + p) / step) * step];
const truth = {
  quarters: Array.from({ length: 9 }, (_, q) => qname(q)),
  revenue: rev.map(dec), costs: cost.map(dec),
  data_cc: { spend: dataSpend.map(dec), headcount: head['CC-DATA'].slice(0, 24), nimbus: nimbusQ.map(dec), ardent: ardentQ.map(dec) },
  halvorsen: halv.map(dec), pellucid: pell.map(dec),
  brightwater: { contract: dec(brightwater.rate), paid_2026: dec(1633000), months: 9, overpaid: dec(bwOver) },
  accrual: { amount: dec(accr[7]), lines_q3: inFolder.filter((l) => qOf(l) === 7 && l.acct === 5050).length },
  q3: { revenue: dec(q3((l) => l.acct === 4000)), costs: dec(-q3((l) => l.amt < 0)), result: dec(q3(() => true)), result_without_double: dec(q3(() => true) + accr[7]), fitout: dec(ravelstone.rate) },
  q4_forecast: { revenue: dec(rev[8]), revenue_range: range(rev[8] / 100, 0.03, 10000), data_spend: dec(dataSpend[8]), data_range: range(dataSpend[8] / 100, 0.05, 10000) },
  holdout_oct_2026: oct,
  counts: { lines_per_quarter: Array.from({ length: 8 }, (_, q) => inFolder.filter((l) => qOf(l) === q).length), headcount_sep_2026: Object.values(head).reduce((s, h) => s + h[23], 0) },
};

const arg = process.argv[2];
if (arg === '--truth') { process.stdout.write(JSON.stringify(truth, null, 2) + '\n'); process.exit(0); }
if (!arg) { console.error('usage: node make.mjs <empty dir> | --truth'); process.exit(1); }
const out = path.resolve(arg);
fs.mkdirSync(out, { recursive: true });
for (const [f, t] of Object.entries(files).sort()) { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); }
