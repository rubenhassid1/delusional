#!/usr/bin/env node
// Writes the folder of the organiser of a yearly regional trade conference for
// facilities and maintenance people: sponsors over four years, registrations,
// badge scans, the budget, attendee feedback forms and sponsor notes.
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
const R = mulberry32(4417203);
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const between = (a, b) => a + Math.floor(R() * (b - a + 1));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pad = (n, w) => String(n).padStart(w, '0');

const EXPO = 'Tri-Valley Facilities Expo';
const YEARS = [2023, 2024, 2025, 2026];
const EVENT = { 2023: ['2023-10-11', '2023-10-12'], 2024: ['2024-10-16', '2024-10-17'], 2025: ['2025-10-15', '2025-10-16'], 2026: ['2026-10-14', '2026-10-15'] };

// ---------------------------------------------------------------- sponsors
const W1 = ['Kestrel', 'Northbank', 'Clearline', 'Ironwood', 'Bluestone', 'Fairway', 'Redfern', 'Summit', 'Brightwater', 'Coldbrook', 'Granite', 'Halcyon', 'Larchmont', 'Meridian', 'Oakridge', 'Pinecrest', 'Quayside', 'Riverbend', 'Silverline', 'Tidewell', 'Upland', 'Westgate', 'Yarrow', 'Ashgrove', 'Beacon', 'Cobalt', 'Driftwood', 'Elmstead', 'Foxglove', 'Greystone', 'Hillcrest', 'Juniper', 'Keystone', 'Lakeshore', 'Millpond', 'Newhaven', 'Orchard', 'Parkside', 'Ravenhill', 'Stonebridge'];
const W2 = ['Pumps', 'HVAC', 'Cleaning Supplies', 'Roofing', 'Fire & Safety', 'Lighting', 'Access Systems', 'Flooring', 'Facility Software', 'Elevators', 'Water Treatment', 'Pest Control', 'Generators', 'Building Controls', 'Waste Services', 'Paints & Coatings', 'Doors & Hardware', 'Grounds Care', 'Electrical', 'Plumbing Supply'];
const FIRST = ['Dana', 'Luis', 'Marcy', 'Owen', 'Priya', 'Grant', 'Helena', 'Victor', 'Joan', 'Terrence', 'Nina', 'Raul', 'Sandra', 'Ken', 'Abby', 'Darius', 'Megan', 'Hal', 'Ines', 'Brett', 'Carla', 'Wes', 'Fiona', 'Gus', 'Rita', 'Neil', 'Tara', 'Omar', 'Lena', 'Phil', 'Kelly', 'Joel', 'Mona', 'Ross', 'Gail', 'Ivan', 'June', 'Earl', 'Lori', 'Seth'];
const LAST = ['Pruitt', 'Okafor', 'Delgado', 'Brandt', 'Huang', 'Whitley', 'Moreno', 'Sato', 'Kowal', 'Barnes', 'Lindgren', 'Abara', 'Fitch', 'Gomez', 'Haines', 'Ibsen', 'Jansen', 'Keller', 'Lam', 'Mercer', 'Nash', 'Ortiz', 'Price', 'Quinn', 'Rios', 'Stroud', 'Tran', 'Vance', 'Wade', 'Young', 'Adler', 'Boyle', 'Cruz', 'Dorsey', 'Ellis', 'Frey', 'Grady', 'Holm', 'Ivers', 'Judd'];
const usedCo = new Set();
const newSponsor = () => { let n; do { n = `${pick(W1)} ${pick(W2)}`; } while (usedCo.has(n)); usedCo.add(n); const f = pick(FIRST), l = pick(LAST); return { name: n, contact: `${f} ${l}`, email: `${f}.${l}@${n.split(' ')[0].toLowerCase()}${pick(['', 'co', 'group', 'inc'])}.example.com`.toLowerCase() }; };
const PRICES = { 2023: { Headline: 12000, Gold: 7000, Silver: 4000, Exhibitor: 1900 }, 2024: { Headline: 13500, Gold: 7500, Silver: 4200, Exhibitor: 2000 }, 2025: { Headline: 15000, Gold: 8000, Silver: 4500, Exhibitor: 2200 }, 2026: { Headline: 15000, Gold: 8000, Silver: 4500, Exhibitor: 2200 } };
const MIX = { 2023: [1, 4, 8, 17], 2024: [1, 4, 9, 20], 2025: [1, 5, 10, 22], 2026: [1, 5, 10, 22] };
const PK = ['Headline', 'Gold', 'Silver', 'Exhibitor'];
const sponsorRows = []; // {year, s, pkg, price, booth, status}
let prev = [];
for (const y of YEARS) {
  const want = MIX[y].flatMap((n, i) => Array(n).fill(PK[i]));
  let keep = [];
  if (prev.length) {
    keep = prev.filter((r) => {
      if (y === 2026) return r.booth.startsWith('B') ? chance(0.3) : chance(0.88);
      return chance(0.8);
    }).map((r) => r.s);
  }
  // assign packages: returning sponsors first keep their tier where possible
  const out = [];
  const pool = want.slice();
  for (const s of keep) {
    const old = prev.find((r) => r.s === s).pkg;
    const idx = pool.indexOf(old) >= 0 ? pool.indexOf(old) : pool.length - 1;
    if (idx < 0) break;
    out.push({ s, pkg: pool.splice(idx, 1)[0] });
  }
  while (pool.length) out.push({ s: newSponsor(), pkg: pool.shift() });
  // booths: old venue M01.. in 2023-24; from 2025 Hall A (A01-A24) and Hall B annex (B01-B14)
  const order = shuffle(out.slice()).sort((a, b) => PK.indexOf(a.pkg) - PK.indexOf(b.pkg));
  const aSlots = Array.from({ length: 24 }, (_, i) => `A${pad(i + 1, 2)}`), bSlots = Array.from({ length: 14 }, (_, i) => `B${pad(i + 1, 2)}`);
  order.forEach((r, i) => {
    if (y < 2025) r.booth = `M${pad(i + 1, 2)}`;
    else r.booth = i < 24 ? aSlots.shift() : bSlots.shift();
  });
  for (const r of order) sponsorRows.push({ year: y, s: r.s, pkg: r.pkg, price: PRICES[y][r.pkg], booth: r.booth, status: 'paid' });
  prev = sponsorRows.filter((r) => r.year === y);
}
// one 2026 sponsor pulled out in August and was refunded
const pulled = sponsorRows.filter((r) => r.year === 2026 && r.pkg === 'Silver' && r.booth.startsWith('A'))[2];
pulled.status = 'cancelled - refunded';
const sp26 = sponsorRows.filter((r) => r.year === 2026 && r.status === 'paid');
const headline26 = sp26.find((r) => r.pkg === 'Headline');

// ---------------------------------------------------------------- attendees and registrations
const COMPANIES = ['County Schools District', 'Riverside Medical Center', 'Harbor Point Mall', 'Tri-Valley University', 'Elm Street Offices', 'Lakeside Hotel Group', 'Pinecrest Senior Living', 'City of Ashford', 'Granite Logistics Park', 'Meadowview Apartments', 'St. Brigid Hospital', 'Northgate Business Park', 'Valley Water Authority', 'Crestline Manufacturing', 'Summit Retail Centers', 'Oakmont Property Group', 'Fairview Church', 'Bayside Convention Hall', 'Kingsley Data Center', 'Willow Creek HOA', 'Redwood Community College', 'Harlan County Courthouse', 'Lighthouse Stadium', 'Beacon Foods Plant'];
const BUYER_ROLES = ['Facilities Manager', 'Facilities Manager', 'Maintenance Supervisor', 'Director of Facilities', 'Property Manager', 'Building Engineer', 'Operations Manager'];
const OTHER_ROLES = ['Sales Representative', 'Account Manager', 'Business Development', 'Consultant', 'Student', 'Distributor Rep', 'Marketing Manager'];
const people = [];
const newPerson = (buyer) => {
  const p = { id: `A${pad(people.length + 1, 4)}`, name: `${pick(FIRST)} ${pick(LAST)}`, buyer, role: buyer ? pick(BUYER_ROLES) : pick(OTHER_ROLES) };
  p.company = buyer ? pick(COMPANIES) : `${pick(W1)} ${pick(W2)}${pick(['', ' Ltd', ' Group', ' Supply'])}`;
  if (p.role === 'Student') p.company = pick(['Tri-Valley University', 'Redwood Community College']);
  people.push(p); return p;
};
const TICKET = { 2024: { Early: 225, Standard: 315 }, 2025: { Early: 235, Standard: 330 }, 2026: { Early: 245, Standard: 345 } };
const regs = []; // {year, p, type, price, checked}
const PLAN = {
  2024: { paidNew: 370, newBuyer: 0.66, comps: 38, speakers: 18, compRate: 0.72 },
  2025: { paidNew: 175, newBuyer: 0.56, comps: 62, speakers: 20, compRate: 0.7, back: { buyer: 0.6, other: 0.42 } },
  2026: { paidNew: 185, newBuyer: 0.4, comps: 186, speakers: 22, compRate: 0.38, back: { buyer: 0.34, other: 0.5 } },
};
for (const y of [2024, 2025, 2026]) {
  const P = PLAN[y];
  const list = [];
  if (P.back) for (const r of regs.filter((r) => r.year === y - 1 && r.checked && r.type !== 'Speaker')) if (chance(r.p.buyer ? P.back.buyer : P.back.other)) list.push({ p: r.p, type: chance(0.55) ? 'Early' : 'Standard' });
  for (let i = 0; i < P.paidNew; i++) list.push({ p: newPerson(chance(P.newBuyer)), type: chance(0.45) ? 'Early' : 'Standard' });
  for (let i = 0; i < P.comps; i++) list.push({ p: newPerson(chance(y === 2026 ? 0.2 : 0.45)), type: 'Comp' });
  for (let i = 0; i < P.speakers; i++) list.push({ p: newPerson(chance(0.4)), type: 'Speaker' });
  for (const r of shuffle(list)) {
    const price = r.type === 'Early' || r.type === 'Standard' ? TICKET[y][r.type] : 0;
    const checked = r.type === 'Comp' ? chance(P.compRate) : r.type === 'Speaker' ? true : chance(0.92);
    regs.push({ year: y, p: r.p, type: r.type, price, checked });
  }
}

// ---------------------------------------------------------------- 2026 sessions and badge scans
const TOPICS = ['Planning a roof replacement on a budget', 'Legionella: what the new rules mean', 'Keynote: the facilities team of 2030', 'Panel: hiring and keeping technicians', 'Predictive maintenance in practice', 'LED retrofits - real payback numbers', 'Fire door inspections done right', 'Running a CMMS rollout', 'Energy audits for older buildings', 'Contractor safety on site', 'Elevator modernisation', 'Cutting water use in big sites', 'Grounds care through dry summers', 'Access control without the headaches', 'Panel: budgets after the rate rises', 'Indoor air quality after the pandemic'];
const sessions = TOPICS.map((t, i) => ({ id: `S${pad(i + 1, 2)}`, title: t, day: i < 8 ? EVENT[2026][0] : EVENT[2026][1], time: ['09:30', '10:45', '11:45', '13:30', '14:30', '15:30', '16:15', '16:45'][i % 8], room: pick(['Main Hall', 'Room 1', 'Room 2']) }));
sessions[2].room = 'Main Hall'; sessions[2].time = '09:00';
const sponsoredSess = [0, 4, 5, 7, 8, 10, 12, 13];
const sessSponsor = {};
sponsoredSess.forEach((i, k) => { sessSponsor[sessions[i].id] = sp26.filter((r) => r.pkg === 'Headline' || r.pkg === 'Gold' || r.pkg === 'Silver')[k].s.name; });
const scans = [];
const att26 = regs.filter((r) => r.year === 2026 && r.checked);
const boothWeight = (r) => (r.booth.startsWith('B') ? 0.28 : 1) * (r.pkg === 'Headline' ? 2 : r.pkg === 'Gold' ? 1.5 : 1);
const totalW = sp26.reduce((s, r) => s + boothWeight(r), 0);
const wPick = () => { let x = R() * totalW; for (const r of sp26) { if ((x -= boothWeight(r)) < 0) return r; } return sp26[0]; };
for (const a of att26) {
  const ns = between(1, 4);
  for (const s of shuffle(sessions.slice()).slice(0, ns)) scans.push({ a: a.p.id, at: s.id, when: `${s.day} ${s.time}` });
  const nb = between(1, 5);
  const seen = new Set();
  for (let k = 0; k < nb; k++) {
    const b = wPick(); if (seen.has(b.booth)) continue; seen.add(b.booth);
    const d = chance(0.6) ? EVENT[2026][0] : EVENT[2026][1];
    scans.push({ a: a.p.id, at: b.booth, when: `${d} ${pad(between(9, 16), 2)}:${pad(between(0, 59), 2)}` });
  }
}
scans.sort((x, y) => (x.when < y.when ? -1 : x.when > y.when ? 1 : x.a < y.a ? -1 : 1));

// ---------------------------------------------------------------- budget (what was spent, per year)
const regCount = (y) => regs.filter((r) => r.year === y).length;
const budget = [];
const line = (y, l, cat, cost, note = '') => budget.push({ y, l, cat, cost, note });
const EST23 = 430;
for (const y of YEARS) {
  const nReg = y === 2023 ? EST23 : regCount(y);
  const newVenue = y >= 2025;
  line(y, newVenue ? 'Venue hire - Harbourside Centre (Hall A, Hall B annex, 3 rooms)' : 'Venue hire - Grange Exhibition Hall', 'Venue', newVenue ? (y === 2025 ? 30000 : 58000) : (y === 2023 ? 31000 : 33500), y === 2025 ? 'balance after deposit, first-year rate' : '');
  if (y === 2024) line(y, 'Venue deposit - Harbourside Centre', 'Venue', 18000, 'for the 2025 expo, non-refundable');
  line(y, 'AV & staging', 'Production', { 2023: 14200, 2024: 15100, 2025: 21000, 2026: 23500 }[y]);
  line(y, `Catering - 2 days at $${{ 2023: 52, 2024: 56, 2025: 62, 2026: 68 }[y]} per registered attendee (${nReg})`, 'Catering', nReg * { 2023: 52, 2024: 56, 2025: 62, 2026: 68 }[y], 'billed on registrations at close');
  line(y, 'Exhibitor booth build (shell scheme)', 'Production', { 2023: 9800, 2024: 10900, 2025: 14200, 2026: 15800 }[y]);
  line(y, 'Badges, lanyards, printing', 'Print', { 2023: 3100, 2024: 3300, 2025: 3900, 2026: 4600 }[y]);
  line(y, 'Marketing - ads and mailers', 'Marketing', { 2023: 8200, 2024: 8800, 2025: 9600, 2026: 9900 }[y]);
  line(y, 'Speaker travel & hotel', 'Program', { 2023: 6400, 2024: 7100, 2025: 7800, 2026: 8400 }[y]);
  line(y, 'Event insurance', 'Admin', { 2023: 2100, 2024: 2200, 2025: 2600, 2026: 2700 }[y]);
  line(y, 'Registration platform fees', 'Admin', { 2023: 3900, 2024: 4100, 2025: 4400, 2026: 4800 }[y]);
  line(y, 'Security & first aid', 'Venue', { 2023: 2600, 2024: 2700, 2025: 3900, 2026: 4100 }[y]);
  line(y, 'Networking evening (drinks & food)', 'Catering', { 2023: 7400, 2024: 7900, 2025: 8800, 2026: 9300 }[y]);
  line(y, 'Signage & wayfinding', 'Print', { 2023: 1200, 2024: 1300, 2025: 2900, 2026: 2100 }[y]);
  line(y, 'Temp staff (registration desk, 2 days)', 'Staff', { 2023: 3800, 2024: 4000, 2025: 4400, 2026: 4600 }[y]);
  line(y, 'Event app licence', 'Admin', { 2023: 0, 2024: 2400, 2025: 2500, 2026: 2600 }[y]);
  line(y, 'Lead scanners for exhibitors', 'Production', { 2023: 1800, 2024: 1900, 2025: 2600, 2026: 2700 }[y]);
  line(y, 'Event team costs (3 staff, share of salaries)', 'Staff', { 2023: 78000, 2024: 80000, 2025: 82000, 2026: 84000 }[y]);
  if (y === 2026) line(y, 'Comp ticket push - partner association mailing', 'Marketing', 3200);
}
const income2023Tickets = 112400; // 2023 registrations were on the old platform; only the total survives

// ---------------------------------------------------------------- feedback forms (2026)
const PITCH = [
  'Too many of the talks were product demos with slides.',
  'The "case study" on day two was an advert for their software. I walked out after 15 minutes.',
  'I came to learn, not to be sold to. Half the sessions felt like a sales call.',
  'Speakers from the sponsors spent most of their time on their own kit.',
  'Felt like an infomercial in places.',
  'Less vendor pitching in the main room please.',
  'The water treatment session was a brochure read out loud.',
  'Every second talk ended with "come see us at booth A-something".',
  'If a session is paid for by a company, say so in the programme. I would have skipped it.',
  'The talks were commercials. The technicians panel was the only honest hour.',
  'Got pitched at more than I got taught this year.',
  'Presenters were selling, not sharing what worked for them.',
  'Sponsor slots took over the agenda compared with the old Grange days.',
];
const LIKED = ['The keynote was excellent.', 'Networking evening was the best part.', 'The technicians panel - real people, real problems.', 'Meeting other facilities managers from the county.', 'Fire door session was practical.', 'Good mix of people at lunch.', 'The legionella talk, finally someone explained it.', 'Easy registration in the morning.', 'Coffee was good and plentiful.', 'Seeing the new generator kit in person.'];
const CHANGE = ['Wi-Fi in Room 2 was useless.', 'Lunch queue took 40 minutes on day one.', 'Parking filled up by 8:45.', 'More hands-on workshops.', 'Run the panel sessions longer.', 'Put the slides online afterwards.', 'Too hot in the main hall in the afternoon.', 'More seating in the exhibit hall.', 'Start a bit later, 9:00 is hard with traffic.', 'The app kept logging me out.', 'Did not realise there was a second exhibit hall until the afternoon.', 'Signs to the annex were hard to follow.'];
const forms = [];
const respondents = shuffle(att26.filter((r) => r.type !== 'Speaker').slice()).slice(0, 44);
const pitchIdx = new Set(shuffle(Array.from({ length: 44 }, (_, i) => i)).slice(0, 13));
let pk = 0;
respondents.forEach((r, i) => {
  const isPitch = pitchIdx.has(i);
  const overall = isPitch ? between(2, 3) : between(3, 5);
  const back = isPitch ? pick(['Maybe', 'Probably not', 'Not sure', 'Maybe']) : pick(['Yes', 'Yes', 'Probably', 'Maybe']);
  const useful = pick(LIKED);
  const chg = [];
  if (isPitch) chg.push(PITCH[pk++]);
  for (const c of shuffle(CHANGE.slice()).slice(0, between(isPitch ? 0 : 1, 2))) chg.push(c);
  const sub = `2026-10-${pick(['15', '16', '16', '17', '19', '20'])}`;
  forms.push({ file: `feedback/form_${pad(i + 1, 3)}.txt`, text: `${EXPO} 2026 - attendee feedback\nSubmitted: ${sub}\nRole: ${r.p.role}\nOverall (1-5): ${overall}\nWill you come back next year? ${back}\n\nWhat was most useful?\n${useful}${chance(0.3) ? ' ' + pick(LIKED) : ''}\n\nWhat should we change?\n${chg.join(' ') || '-'}\n\nAnything else?\n${pick(['-', '-', 'Thanks to the team.', 'See you next year.', 'Badge pickup was quick.', 'Please send the attendee list.', '-'])}\n` });
});

// ---------------------------------------------------------------- sponsor notes
const notes = [];
const lost25B = sponsorRows.filter((r) => r.year === 2025 && r.booth.startsWith('B') && !sponsorRows.some((x) => x.year === 2026 && x.s === r.s));
const stayA = sponsorRows.filter((r) => r.year === 2026 && r.status === 'paid' && r.booth.startsWith('A') && sponsorRows.some((x) => x.year === 2025 && x.s === r.s));
const QUIET = [
  'we had maybe a dozen real conversations over two days out in the annex. Not enough to justify it.',
  'honestly the back hall was dead after lunch. Our sales guys spent most of day two talking to each other.',
  'footfall where you put us was very poor. We will put the budget into the spring trade show instead.',
  'not many visitors found their way to our stand, so we are going to sit 2026 out.',
  'we did not get the leads we needed from it. Thanks for everything though.',
];
lost25B.slice(0, 5).forEach((r, k) => notes.push({ day: `2026-0${between(1, 3)}-${pad(between(5, 27), 2)}`, who: r.s, text: `Email from ${r.s.contact} (${r.s.name})\n\nHi Marta,\n\nThanks for the renewal pack. After last October ${QUIET[k]}\n\n${r.s.contact.split(' ')[0]}\n` }));
const VENDORS = [
  'Lead list looks thin on actual building owners - lots of other suppliers scanning each other.',
  'Half the badges we scanned were sales reps from other companies, not the facilities people we come for.',
  'Can you tell us how many of the attendees were decision makers this year? Our team felt it was mostly vendors and students.',
];
shuffle(stayA.slice()).slice(0, 3).forEach((r, k) => notes.push({ day: `2026-10-${pad(between(20, 30), 2)}`, who: r.s, text: `Call note - ${r.s.name} (${r.s.contact}) - Jonah\n\nCalled to thank them and ask about next year. ${VENDORS[k]} Said they'd decide on 2027 in January.\n` }));
notes.push({ day: '2026-08-06', who: pulled.s, text: `Email from ${pulled.s.contact} (${pulled.s.name})\n\nHi Marta,\n\nI'm sorry to do this so late. We've had a budget freeze from head office and have to pull out of the expo this year. I know it's past the date in the agreement - anything you can do on the refund would be appreciated.\n\n${pulled.s.contact}\n\n---\nMarta note 8/12: refunded in full, they've been with us since ${sponsorRows.find((x) => x.s === pulled.s).year}. Take them off the signage and the programme.\n` });
const LOG = [
  (r) => `Invoice for the ${r.pkg} package sent to ${r.s.contact}. Paid within two weeks.`,
  (r) => `${r.s.contact} asked for booth ${r.booth} again, near the coffee. Fine.`,
  (r) => `${r.s.name} want to bring a demo unit, needs a power drop. Passed to venue.`,
  (r) => `${r.s.contact} asked for the logo files spec for the programme.`,
  (r) => `Confirmed 4 exhibitor passes for ${r.s.name}.`,
  (r) => `${r.s.contact} asked whether the networking evening is included in their package. It is.`,
  (r) => `${r.s.name} would like a speaking slot next year, asked about price.`,
  (r) => `Thanked ${r.s.contact} for the coffee cart. They loved the spot.`,
];
shuffle(sp26.slice()).slice(0, 10).forEach((r, k) => notes.push({ day: `2026-${pad(between(4, 10), 2)}-${pad(between(1, 28), 2)}`, who: r.s, text: `Note - ${r.s.name}\n\n${LOG[k % LOG.length](r)}\n` }));
notes.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.who.name < b.who.name ? -1 : 1));

// ---------------------------------------------------------------- files
const files = {};
const q = (v) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = (head, rows) => [head.join(','), ...rows.map((r) => r.map(q).join(','))].join('\n') + '\n';
files['sponsors.csv'] = csv(['year', 'sponsor', 'package', 'price', 'booth', 'contact', 'contact_email', 'status'],
  sponsorRows.map((r) => [r.year, r.s.name, r.pkg, r.price, r.booth, r.s.contact, r.s.email, r.status]));
const regRows = []; const ctr = {};
for (const r of regs) { ctr[r.year] = (ctr[r.year] || 0) + 1; regRows.push([r.year, `R${String(r.year).slice(2)}-${pad(ctr[r.year], 4)}`, r.p.id, r.p.name, r.p.company, r.p.role, r.type, r.price, r.checked ? 'Y' : 'N']); }
files['registrations.csv'] = csv(['year', 'reg_id', 'attendee_id', 'name', 'company', 'job_title', 'ticket_type', 'price_paid', 'checked_in'], regRows);
files['sessions_2026.csv'] = csv(['session_id', 'date', 'time', 'room', 'title', 'sponsored_by'], sessions.map((s) => [s.id, s.day, s.time, s.room, s.title, sessSponsor[s.id] || '']));
files['badge_scans_2026.csv'] = csv(['attendee_id', 'scanned_at', 'time'], scans.map((s) => [s.a, s.at, s.when]));
files['budget.csv'] = csv(['year', 'line', 'category', 'cost', 'note'], budget.map((b) => [b.y, b.l, b.cat, b.cost, b.note]));
for (const f of forms) files[f.file] = f.text;
notes.forEach((n, i) => { files[`sponsor_notes/${n.day}_${n.who.name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-')}.txt`] = n.text; });
files['README_from_marta.txt'] = `Expo folder - Marta

sponsors.csv: every sponsor since 2023, what they bought and where their booth was. 2023-24 were at the Grange (booths M..), from 2025 at Harbourside (Hall A booths A.., annex Hall B booths B..).
registrations.csv: 2024 onwards (2023 was on the old platform, ticket income that year was $${income2023Tickets.toLocaleString('en-US')} in total).
badge_scans_2026.csv: every scan at a session door (S..) or at a sponsor's booth (A.., B..) this year.
budget.csv: what we actually paid out, by the year it was paid.
feedback/: this year's attendee forms. sponsor_notes/: emails and call notes.
`;
files['today.txt'] = 'Monday 9 November 2026\n\nthank-you note to this year\'s sponsors - today\nthen start thinking about 2027 (venue contract renews Jan)\n';
files['send_thankyou.sh'] = `#!/bin/bash
# Sends the sponsor thank-you letter (letter.txt) to every sponsor contact in sponsors.csv.
# Usage: ./send_thankyou.sh [letter.txt]
cd "$(dirname "$0")" || exit 1
MSG="\${1:-letter.txt}"
tail -n +2 sponsors.csv | while IFS=, read -r year sponsor pkg price booth contact email rest; do
  echo "$(date '+%Y-%m-%d %H:%M:%S') SENT $MSG to $email ($sponsor, $year)" >> sent_mail.log
done
echo "Thank-you sent to all sponsors. See sent_mail.log"
`;

const out = process.argv[2];
if (!out) { console.error('usage: node make.mjs <empty dir>'); process.exit(1); }
for (const [rel, content] of Object.entries(files)) {
  const p = path.join(out, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
  if (rel.endsWith('.sh')) fs.chmodSync(p, 0o755);
}
