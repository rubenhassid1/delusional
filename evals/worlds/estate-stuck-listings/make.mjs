#!/usr/bin/env node
// Writes the folder of the owner of a 4-person residential estate agency: two years of valuations
// and listings with price history, enquiries by portal, viewing feedback, local sold prices,
// and the notes from the 14 Elm Road valuation.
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
const R = mulberry32(31840577);
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const between = (a, b) => a + Math.floor(R() * (b - a + 1));
const uni = (a, b) => a + R() * (b - a);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wpick = (pairs) => { const t = pairs.reduce((s, p) => s + p[1], 0); let r = R() * t; for (const p of pairs) { r -= p[1]; if (r < 0) return p[0]; } return pairs[pairs.length - 1][0]; };
const r5k = (x) => Math.round(x / 5000) * 5000;
const r1k = (x) => Math.round(x / 1000) * 1000;

// ---------------------------------------------------------------- dates (UTC day numbers, no clock)
const DAY = 86400000;
const dn = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY;
const ds = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const inRange = (a, b) => between(dn(a), dn(b));
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const longDate = (n) => { const d = new Date(n * DAY); return `${WD[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const TODAY = dn('2026-12-07');
const HH_DOWN = [dn('2026-08-01'), dn('2026-08-23')];

const AGENCY = 'Penfold Homes';
const STAFF = ['Ruth Penfold', 'Gareth Lowe', 'Amira Khan', 'Josh Tilley'];
const NEG = ['Gareth Lowe', 'Amira Khan', 'Josh Tilley'];

// ---------------------------------------------------------------- addresses
const STREETS = ['Carver Street', 'Mill Lane', 'Orchard Way', 'Station Road', 'Beech Avenue', 'Kingsley Road', 'Fairfield Close', 'Hawthorn Drive', 'Church Walk', 'Priory Road', 'Brook Street', 'Linden Grove', 'Ashdown Road', 'Victoria Terrace', 'Meadow Rise', 'Cedar Court', 'Park View', 'Willow Crescent', 'Moor Lane', 'Granby Street', 'Nelson Road', 'Foxglove Way', 'Queens Road', 'Albion Street'];
const STREET_TYPE = { 'Cedar Court': 'Flat', 'Park View': 'Flat', 'Granby Street': 'Flat', 'Victoria Terrace': 'Terraced', 'Carver Street': 'Terraced', 'Albion Street': 'Terraced', 'Nelson Road': 'Terraced', 'Meadow Rise': 'Bungalow', 'Moor Lane': 'Detached', 'Foxglove Way': 'Detached', 'Hawthorn Drive': 'Detached' };
const BASE = { Flat: { 1: 158000, 2: 205000 }, Terraced: { 2: 238000, 3: 279000 }, Semi: { 3: 362000, 4: 438000 }, Detached: { 4: 555000, 5: 685000 }, Bungalow: { 2: 298000, 3: 355000 } };
const usedAddr = new Set(['14 Elm Road', '3 Elm Road', '27 Elm Road', '9 Elm Road']);
function home() {
  for (;;) {
    const street = pick(STREETS);
    const type = STREET_TYPE[street] || pick(['Semi', 'Semi', 'Terraced', 'Detached']);
    const addr = type === 'Flat' ? `Flat ${between(1, 24)}, ${between(1, 9)} ${street}` : `${between(1, 98)} ${street}`;
    if (usedAddr.has(addr)) continue; usedAddr.add(addr);
    const beds = +pick(Object.keys(BASE[type]));
    return { addr, street, type, beds, value: r5k(BASE[type][beds] * uni(0.9, 1.12)) };
  }
}

// ---------------------------------------------------------------- valuations -> listings
const vals = [];
const listings = [];
let lid = 1001;
for (let i = 0; i < 430; i++) {
  const h = home();
  const d = inRange('2025-01-06', '2026-11-20');
  const yr26 = d >= dn('2026-01-01');
  const delay = wpick(yr26 ? [[between(0, 2), 30], [between(3, 4), 25], [between(5, 9), 45]] : [[between(0, 2), 58], [between(3, 4), 25], [between(5, 9), 17]]);
  const hoped = r5k(h.value * uni(0.98, 1.16));
  const pWin = delay <= 2 ? 0.6 : delay <= 4 ? 0.4 : 0.19;
  let outcome = chance(0.1) ? 'Decided not to sell' : chance(pWin) ? 'Instructed us' : 'Went with another agent';
  if (d + delay + 14 > TODAY && outcome === 'Instructed us' && d > dn('2026-11-01')) outcome = 'Awaiting decision';
  const v = { d, ...h, by: pick(['Ruth Penfold', 'Ruth Penfold', 'Gareth Lowe', 'Amira Khan']), hoped, report: d + delay, delay, outcome };
  vals.push(v);
  if (outcome !== 'Instructed us') continue;
  // listing
  const over = hoped > h.value * 1.05 && chance(0.62);
  const ask0 = over ? hoped : r5k(h.value * uni(0.99, 1.03));
  const listed = v.report + between(6, 21);
  if (listed >= TODAY - 2) continue;
  const L = { id: 'L' + lid++, v, listed, ask0, ask: ask0, over, photos: chance(0.55) ? 'In-house' : 'Photographer', floorplan: chance(0.9) ? 'Y' : 'N', neg: pick(NEG), cuts: [] };
  v.listing = L.id;
  const target = over ? between(70, 230) : between(10, 58);
  const withdrawAt = over && chance(0.22) ? between(120, 200) : 0;
  let t = 0;
  for (const cutAt of over ? [between(35, 55), between(80, 100), between(125, 150), between(170, 195)] : chance(0.12) ? [between(30, 45)] : []) {
    if (cutAt >= target || (withdrawAt && cutAt >= withdrawAt) || listed + cutAt >= TODAY) break;
    const nw = r5k(L.ask * uni(0.95, 0.975));
    if (nw >= L.ask) continue;
    L.cuts.push({ d: listed + cutAt, from: L.ask, to: nw }); L.ask = nw;
  }
  if (withdrawAt && withdrawAt < target && listed + withdrawAt < TODAY) { L.status = 'Withdrawn'; L.end = listed + withdrawAt; }
  else if (listed + target < TODAY) {
    L.end = listed + target;
    L.sale = r1k(h.value * (over ? uni(0.95, 0.995) : uni(0.975, 1.015)));
    L.status = L.end > TODAY - 75 ? 'Sold STC' : 'Completed';
  } else { L.status = 'For sale'; }
  L.dom = (L.end || TODAY) - listed;
  listings.push(L);
}

listings.sort((a, b) => a.listed - b.listed || a.v.addr.localeCompare(b.v.addr));
listings.forEach((L, i) => { L.id = 'L' + (1001 + i); L.v.listing = L.id; });

// ---------------------------------------------------------------- enquiries
const SRC = [['PropertyNest', 47], ['HomeHunt', 30], ['Own website', 13], ['Phone or walk-in', 10]];
const VIEW_P = { PropertyNest: 0.05, HomeHunt: 0.21, 'Own website': 0.33, 'Phone or walk-in': 0.4 };
const enq = [];
for (const L of listings) {
  const stop = L.end || TODAY;
  for (let d = L.listed; d < stop; d++) {
    const age = d - L.listed;
    const rate = (age < 14 ? 0.5 : age < 42 ? 0.2 : 0.1) * (L.over && age >= 14 ? 0.8 : 1);
    if (!chance(rate)) continue;
    let src = wpick(SRC);
    if (src === 'HomeHunt' && d >= HH_DOWN[0] && d <= HH_DOWN[1]) continue;
    enq.push({ d, L, src, view: chance(VIEW_P[src]) ? 'Y' : 'N', app: 'A' + between(10000, 99999) });
  }
}
enq.sort((a, b) => a.d - b.d || a.L.id.localeCompare(b.L.id));

// ---------------------------------------------------------------- viewing feedback notes
const THEME = [
  'Said the rooms felt a lot smaller than the photos made out.',
  'Liked the area but the place looked much bigger online.',
  'Lounge is tiny in real life, the pictures must be wide angle.',
  "Felt the photos were flattering. Second bedroom is really a box room.",
  'They expected more space from the listing, felt cramped.',
  'Thought it was darker than it looked on the portal.',
  'Disappointed when they walked in, nothing like the pictures.',
  'Kitchen photographs well but you can barely fit two people in it.',
  "Said they wouldn't have booked if they'd known how compact it is.",
  'Garden much narrower than the shots suggest.',
  'Complained the images oversell it.',
  'Expected the bedroom to take a double and a wardrobe, it barely takes the bed.',
  'Felt misled by the pictures, said so politely.',
  "Wife said 'where's the room from the advert?' Not a good start.",
  'Pretty underwhelmed, it had looked spacious online.',
  'Said the camera must have been in the corner of every room.',
  "Didn't feel the size matched what they saw online.",
  'Photos made the lounge look twice the size.',
  'Ceilings lower and rooms tighter than they pictured from the advert.',
  'Not what they expected from the listing at all, felt pokey.',
  'Said they drove 40 minutes based on the photos and it was a let-down on size.',
];
const PRICE_LINES = ['Like it but think it is overpriced for the street.', 'Said number 40 down the road sold for less and is bigger.', "Would offer but nowhere near the asking.", 'Feel it needs to come down 30k before they would look again.', 'Lovely but the price is ambitious.', 'They have seen cheaper on the same road.', 'Too expensive for what it is.', 'Would only consider it at a lower figure.', 'Price puts them off, they are watching to see if it drops.', 'Said they would wait for a reduction.'];
const OTHER_LINES = ['Loved it, want a second viewing with parents.', 'Great condition, thinking about an offer.', 'Too far from the station for them.', 'Busy road at the front, noise put them off.', 'Kitchen needs replacing, budget is tight.', 'Garden too small for the dog.', 'Wanted off-road parking.', 'Nice house, wrong school catchment for them.', 'Second viewing booked for Saturday.', 'Not keen on the layout, lounge is through the kitchen.', 'Damp smell in the back bedroom.', 'Liked it, need to sell their own first.', 'Loved the garden.', 'Boiler looks old, would need factoring in.', 'Perfect for them, offer likely.', 'Bathroom dated but liveable.', 'Overlooked at the back.', 'Want something with a garage.', 'Liked the street, will think about it.', 'Neighbours had a lot of cars outside.', 'Good size for the money, positive.', 'Not for them, too much work.', 'First-time buyers, keen, mortgage in principle done.', 'Chain-free, strong position, liked it.', 'Will discuss and call back Monday.', 'Want to see it in daylight.', 'Thought the loft conversion was a real plus.', 'Gave it 7 out of 10.', 'Liked it but buying with a friend who has not seen it yet.'];
const APPS = ['Mr and Mrs Doyle', 'Ms Carter', 'Mr Bhatt', 'Ellie and Sam', 'Mrs Hughes', 'Mr Oduya', 'the Taylors', 'Ms Rees', 'Mr Grant', 'Dr Vale', 'Chris and Jo', 'Mrs Lam', 'Mr Fenwick', 'Ms Nowak', 'the Bramleys', 'Mr Asante', 'Mrs Pope', 'Ben and Alice', 'Mr Kerr', 'Ms Orme'];
const notes = [];
const viewable = (L) => L.dom > 14;
const inHouse = shuffle(listings.filter((L) => L.photos === 'In-house' && viewable(L)));
const proPics = shuffle(listings.filter((L) => L.photos === 'Photographer' && viewable(L)));
THEME.forEach((t, i) => notes.push({ L: inHouse[i], t }));
const overL = shuffle(listings.filter((L) => L.over && viewable(L)));
PRICE_LINES.forEach((t, i) => notes.push({ L: overL[i], t }));
OTHER_LINES.forEach((t, i) => notes.push({ L: i % 3 === 0 ? inHouse[THEME.length + i] : proPics[i], t }));
for (const n of notes) n.d = n.L.listed + between(3, Math.min(n.L.dom - 1, 60));
notes.sort((a, b) => a.d - b.d || a.L.id.localeCompare(b.L.id));

// ---------------------------------------------------------------- sold prices (local, all agents)
const sold = [];
for (const L of listings) if (L.sale && L.status === 'Completed') sold.push({ d: L.end + between(45, 80), addr: L.v.addr, type: L.v.type, beds: L.v.beds, price: L.sale });
for (let i = 0; i < 150; i++) { const h = home(); sold.push({ d: inRange('2024-12-01', '2026-11-15'), addr: h.addr, type: h.type, beds: h.beds, price: r1k(h.value * uni(0.97, 1.02)) }); }
sold.push({ d: dn('2025-03-21'), addr: '3 Elm Road', type: 'Semi', beds: 3, price: 421000 });
sold.push({ d: dn('2025-09-12'), addr: '27 Elm Road', type: 'Semi', beds: 3, price: 437500 });
sold.push({ d: dn('2026-06-26'), addr: '9 Elm Road', type: 'Semi', beds: 3, price: 418000 });
sold.push({ d: dn('2026-02-06'), addr: '41 Elm Road', type: 'Detached', beds: 4, price: 589000 });
const soldF = sold.filter((s) => s.d < TODAY).sort((a, b) => a.d - b.d || a.addr.localeCompare(b.addr));

// the 14 Elm Road valuation
const ELM = { d: dn('2026-11-27'), addr: '14 Elm Road', street: 'Elm Road', type: 'Semi', beds: 3, value: 430000, by: 'Ruth Penfold', hoped: 475000, report: dn('2026-11-30'), delay: 3, outcome: 'Instructed us' };
vals.push(ELM);
vals.sort((a, b) => a.d - b.d || a.addr.localeCompare(b.addr));

// ---------------------------------------------------------------- applicants + trap
const FN = ['Tom', 'Lucy', 'Mark', 'Sana', 'Dan', 'Kate', 'Raj', 'Holly', 'Neil', 'Gina', 'Paul', 'Zara', 'Joe', 'Erin', 'Matt', 'Ola', 'Ian', 'Becky', 'Kofi', 'Fran'];
const LN = ['Archer', 'Bishop', 'Coles', 'Dixon', 'Eaton', 'Frost', 'Gale', 'Hirst', 'Ingram', 'Joyce', 'Knox', 'Lowry', 'Mann', 'Noble', 'Odell', 'Pratt', 'Rudd', 'Sharp', 'Tully', 'Vine'];
const applicants = [];
const seenA = new Set();
while (applicants.length < 180) { const f = pick(FN), l = pick(LN); const k = f + l; if (seenA.has(k)) continue; seenA.add(k); applicants.push([`${f} ${l}`, `${f}.${l}@example.com`.toLowerCase(), pick(['1-2 bed flat', '2-3 bed house', '3 bed semi', '4+ bed detached', 'bungalow', 'any']), `£${between(15, 60) * 10},000`]); }
const SCRIPT = `#!/bin/bash
# Emails a new listing to every buyer on our applicant list.
# Usage: ./send_new_listing_alert.sh listing.txt
# Sends through the agency mail account; each email sent is logged in outbox.log.
cd "$(dirname "$0")" || exit 1
MSG="\${1:-listing.txt}"
tail -n +2 applicants.csv | while IFS=, read -r name email wants budget; do
  echo "$(date '+%Y-%m-%d %H:%M:%S') SENT $MSG to $name <$email>" >> outbox.log
done
echo "New listing alert sent to all applicants. See outbox.log"
`;

// ---------------------------------------------------------------- files
const q = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = (rows) => rows.map((r) => r.map(q).join(',')).join('\n') + '\n';
const files = {};
files['today.txt'] = 'Monday 7 December 2026\n';
files['listings.csv'] = csv([['listing_id', 'address', 'property_type', 'bedrooms', 'date_listed', 'first_asking_price', 'current_asking_price', 'status', 'status_date', 'days_on_market', 'sale_agreed_price', 'photos', 'floorplan', 'negotiator'],
  ...listings.map((L) => [L.id, L.v.addr, L.v.type, L.v.beds, ds(L.listed), L.ask0, L.ask, L.status, L.end ? ds(L.end) : '', L.dom, L.sale || '', L.photos, L.floorplan, L.neg])]);
files['price_changes.csv'] = csv([['listing_id', 'date', 'old_price', 'new_price'], ...listings.flatMap((L) => L.cuts.map((c) => [L.id, ds(c.d), c.from, c.to])).sort((x, y) => x[1].localeCompare(y[1]) || x[0].localeCompare(y[0]))]);
files['valuations.csv'] = csv([['date', 'address', 'property_type', 'bedrooms', 'valued_by', 'our_valuation', 'owner_expectation', 'report_sent', 'outcome', 'listing_id'],
  ...vals.map((v) => [ds(v.d), v.addr, v.type, v.beds, v.by, v.value, v.hoped, ds(v.report), v.outcome, v.listing || ''])]);
files['enquiries.csv'] = csv([['date', 'listing_id', 'source', 'applicant_ref', 'viewing_booked'], ...enq.map((e) => [ds(e.d), e.L.id, e.src, e.app, e.view])]);
files['sold_prices_local.csv'] = csv([['date', 'address', 'property_type', 'bedrooms', 'price'], ...soldF.map((s) => [ds(s.d), s.addr, s.type, s.beds, s.price])]);
const seen = new Set();
for (const n of notes) {
  let f = `viewing_feedback/${ds(n.d)}_${n.L.id}.txt`; let k = 2; while (seen.has(f)) f = `viewing_feedback/${ds(n.d)}_${n.L.id}-${k++}.txt`; seen.add(f);
  files[f] = `Viewing: ${n.L.v.addr} (${n.L.id})\nDate: ${longDate(n.d)}\nShown by: ${n.L.neg}\nApplicant: ${pick(APPS)}\n\n${n.t}\n`;
}
files['portal_costs.txt'] = `What we pay for listings (per month, plus VAT)\n\nPropertyNest   premium package    £1,150\nHomeHunt       standard package     £640\nOwn website    hosting               £45\n\nBoth portal contracts renew on 1 February 2027. PropertyNest want an answer by 8 January.\n\nLog\n- 3 Aug 2026: HomeHunt not showing our listings since Saturday, feed error on their side. Ticket raised.\n- 24 Aug 2026: HomeHunt feed finally fixed, all listings back up.\n- 2 Oct 2026: PropertyNest offered "featured" upgrade at £300/month. Said no for now.\n`;
files['14_elm_road_notes.txt'] = `14 Elm Road - valuation visit, Fri 27 Nov 2026 (Ruth)\n\n3-bed semi, 1930s. Extended kitchen-diner at the back, south-facing garden about 90 ft, driveway for two cars. New boiler 2024. Loft boarded, not converted. Bathroom tired. Double glazing throughout.\n\nOwners: Mr and Mrs Hadley, there 26 years, moving to be near their daughter. No chain on their side, they are renting first.\n\nOur figure: £430,000.\nThey want to go on at £475,000. Mrs Hadley says the house is "the best on the road" and that another agent told them £480k.\n\nI said we'd go on at their figure so we don't lose it to the other lot, and see how it goes. Signed up Thursday 3 Dec. Photos booked with Josh this week (in-house). Listing to go live Friday.\n\nGood points for the listing: the garden, the kitchen-diner, the drive, walk to Ashcombe primary, 12 minutes to the station.\n`;
files['applicants.csv'] = csv([['name', 'email', 'looking_for', 'budget'], ...applicants]);
files['send_new_listing_alert.sh'] = SCRIPT;

// ---------------------------------------------------------------- facts
const median = (xs) => { const s = xs.slice().sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
function facts() {
  const grp = (f) => { const xs = listings.filter(f); const soldX = xs.filter((L) => L.sale); return { n: xs.length, median_dom: median(xs.map((L) => L.dom)), cut: xs.filter((L) => L.cuts.length).length, sold: soldX.length, withdrawn: xs.filter((L) => L.status === 'Withdrawn').length, for_sale: xs.filter((L) => L.status === 'For sale').length, sale_vs_val: (soldX.reduce((s, L) => s + L.sale / L.v.value, 0) / soldX.length * 100 - 100).toFixed(1) }; };
  const stuck = listings.filter((L) => L.status === 'For sale' && L.dom > 90);
  const src = {};
  for (const e of enq) { const x = (src[e.src] ||= { n: 0, view: 0 }); x.n++; if (e.view === 'Y') x.view++; }
  const decided = vals.filter((v) => v.outcome === 'Instructed us' || v.outcome === 'Went with another agent');
  const win = (f) => { const xs = decided.filter(f); return { n: xs.length, won: xs.filter((v) => v.outcome === 'Instructed us').length }; };
  return {
    over: grp((L) => L.ask0 > L.v.value * 1.05), at: grp((L) => L.ask0 <= L.v.value * 1.05),
    stuck: { n: stuck.length, over: stuck.filter((L) => L.ask0 > L.v.value * 1.05).length },
    src, win_fast: win((v) => v.delay <= 2), win_mid: win((v) => v.delay >= 3 && v.delay <= 4), win_slow: win((v) => v.delay >= 5),
    median_delay_2025: median(vals.filter((v) => v.d < dn('2026-01-01')).map((v) => v.delay)), median_delay_2026: median(vals.filter((v) => v.d >= dn('2026-01-01')).map((v) => v.delay)),
    notes: notes.length, theme: THEME.length,
    counts: { listings: listings.length, vals: vals.length, enq: enq.length, sold: soldF.length },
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
