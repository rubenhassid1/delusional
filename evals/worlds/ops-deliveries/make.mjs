#!/usr/bin/env node
// ops-deliveries: writes the folder of a logistics coordinator at a regional furniture retailer.
//   node make.mjs <empty dir>     write the folder
//   node make.mjs --truth         print the computed facts as JSON, write nothing
// Plain Node 22, no dependencies, seeded, no clock.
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
const rnd = mulberry32(7110426);
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const chance = (p) => rnd() < p;
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function pois(l) { const L = Math.exp(-l); let k = 0; let p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; }
function gauss() { return (rnd() + rnd() + rnd() + rnd() - 2) * 1.73; }

const DAY = 86400000;
const ms = (s) => Date.parse(s + 'T00:00:00Z');
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const addDays = (s, n) => iso(ms(s) + n * DAY);
const dow = (s) => new Date(ms(s)).getUTCDay();
const DOWN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MSH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m) % 60).padStart(2, '0')}`;
const START = '2026-07-06'; const END = '2026-10-31'; const BLANK_FROM = '2026-10-19';
const DATES = []; for (let d = START; d <= END; d = addDays(d, 1)) if (dow(d) !== 0) DATES.push(d);

// ---------- network ----------
const DEPOTS = {
  Brackenfield: { mean: 7.1, areas: ['HL1', 'HL2', 'HL4', 'HL5'], vans: ['VAN-01', 'VAN-02', 'VAN-03', 'VAN-04', 'VAN-05'] },
  'Corrin Park': { mean: 5.5, areas: ['RN2', 'RN3', 'RN6'], vans: ['VAN-06', 'VAN-07', 'VAN-08', 'VAN-09', 'VAN-10', 'VAN-11'] },
  Westmere: { mean: 4.9, areas: ['TQ4', 'TQ7', 'TQ8'], vans: ['VAN-12', 'VAN-13', 'VAN-14', 'VAN-15', 'VAN-16'] },
};
const ROUTES = {
  Brackenfield: { HL1: 18, HL2: 26, HL4: 34, HL5: 41, RN2: 64, RN3: 72, TQ4: 88, KB7: 136 },
  'Corrin Park': { RN2: 22, RN3: 31, RN6: 38, HL4: 61, TQ7: 70, KB7: 151 },
  Westmere: { TQ4: 19, TQ7: 27, TQ8: 36, RN6: 66, HL5: 79, KB7: 164 },
};
const KM = (min) => Math.round(min * 0.72 + ri(-3, 3));
const DISPATCH = 7 * 60 + 30;
// drivers: name, depot, days worked (0 Sun .. 6 Sat)
const DRIVERS = [
  ['Gary Pruett', 'Brackenfield', [2, 4, 6]],
  ['Leon Achterberg', 'Brackenfield', [1, 2, 3, 4, 5]],
  ['Kim Saddler', 'Brackenfield', [1, 2, 3, 4, 5]],
  ['Marta Wolanski', 'Brackenfield', [1, 3, 4, 5, 6]],
  ['Shaun Pickavance', 'Brackenfield', [1, 2, 5, 6]],
  ['Rob Haverty', 'Corrin Park', [1, 2, 3, 4, 5]],
  ['Dionne Lacey', 'Corrin Park', [1, 2, 3, 5, 6]],
  ['Femi Adeyemi', 'Corrin Park', [2, 3, 4, 5, 6]],
  ['Callum Breese', 'Corrin Park', [1, 3, 4, 6]],
  ['Wes Thornley', 'Westmere', [1, 2, 3, 4, 5]],
  ['Ania Kowal', 'Westmere', [1, 2, 4, 5, 6]],
  ['Jordan Mbeki', 'Westmere', [2, 3, 4, 5, 6]],
  ['Pete Ollerton', 'Westmere', [1, 3, 5, 6]],
];
const ITEMS = ['3-seat sofa', '2-seat sofa', 'corner sofa', 'armchair', 'footstool', 'oak dining table', 'dining chairs x4', 'dining chairs x6', 'sideboard', 'double bed frame', 'king bed frame', 'mattress (king)', 'mattress (double)', 'wardrobe 2-door', 'wardrobe 3-door', 'chest of drawers', 'bedside tables x2', 'coffee table', 'TV unit', 'bookcase', 'desk', 'office chair', 'recliner', 'sofa bed', 'garden set'];
const PRICE = { '3-seat sofa': 899, '2-seat sofa': 699, 'corner sofa': 1499, armchair: 449, footstool: 149, 'oak dining table': 749, 'dining chairs x4': 396, 'dining chairs x6': 594, sideboard: 549, 'double bed frame': 429, 'king bed frame': 529, 'mattress (king)': 649, 'mattress (double)': 499, 'wardrobe 2-door': 459, 'wardrobe 3-door': 689, 'chest of drawers': 329, 'bedside tables x2': 258, 'coffee table': 199, 'TV unit': 279, bookcase: 189, desk: 249, 'office chair': 179, recliner: 799, 'sofa bed': 849, 'garden set': 699 };

// trade accounts (hotels, letting agents, offices) order again and again; retail customers once
const TRADE = [];
const TRADE_NAMES = ['Harbour View Lettings', 'Kilnbrook Holiday Cottages', 'Northgate Student Lets', 'The Brambles Hotel', 'Copperleaf Care Home', 'Larch & Co Offices', 'Ferrous Property Mgmt', 'Saltcote Serviced Apts', 'Mossgrove B&B', 'Oakwell Housing Assoc', 'Tidewell Lodges', 'Eastholme Rentals'];
for (let i = 0; i < 64; i++) {
  const dep = pick(['Brackenfield', 'Brackenfield', 'Corrin Park', 'Westmere']);
  TRADE.push({ id: `T-${100 + i}`, depot: dep, area: pick(DEPOTS[dep].areas), late: 0, lates: [], weight: 0.5 + rnd() });
}

// ---------- simulate ----------
const rows = []; let did = 24001; let oid = 580112; let retail = 30001;
const vanDays = []; // for notes
for (const d of DATES) {
  const w = dow(d);
  for (const [dep, D] of Object.entries(DEPOTS)) {
    const mult = { 1: 1.1, 2: 0.95, 3: 0.95, 4: 1.0, 5: 1.1, 6: 0.9 }[w];
    const n = Math.max(2, pois(D.mean * mult));
    const drivers = shuffle(DRIVERS.filter((x) => x[1] === dep && x[2].includes(w)));
    // Gary is always out on the days he works
    drivers.sort((a, b) => (b[0] === 'Gary Pruett') - (a[0] === 'Gary Pruett'));
    const nv = Math.min(drivers.length, Math.ceil(n / 4));
    const fleet = shuffle(D.vans);
    if (dep === 'Corrin Park' && !fleet.slice(0, nv).includes('VAN-11') && chance(0.45)) fleet.unshift('VAN-11');
    const vans = [];
    const bayDay = dep === 'Brackenfield' && (w === 2 || w === 4) && chance(0.88);
    const bayDelay = ri(75, 145);
    for (let v = 0; v < nv; v++) {
      const bayHeld = bayDay;
      const delay = bayHeld ? bayDelay + ri(-12, 12) : chance(0.05) ? ri(25, 60) : 0;
      vans.push({ driver: drivers[v][0], vehicle: fleet[v], delay, bayHeld, drops: [], failedFrom: null });
    }
    for (let k = 0; k < n; k++) {
      const van = vans[k % nv];
      let area = pick(D.areas);
      if (chance(0.03)) area = 'KB7';
      else if (chance(0.06)) area = pick(Object.keys(ROUTES[dep]).filter((a) => a !== 'KB7' && !D.areas.includes(a)));
      // customer
      let cust; let trade = null;
      if (chance(0.36)) {
        const pool = TRADE.filter((t) => t.depot === dep);
        let tot = pool.reduce((a, t) => a + t.weight, 0); let r = rnd() * tot;
        trade = pool.find((t) => (r -= t.weight) <= 0) || pool[0];
        cust = trade.id; area = trade.area;
      } else cust = `R-${retail++}`;
      // window
      let ws;
      if (area === 'KB7') ws = 8;
      else ws = pick([8, 8, 10, 10, 12, 12, 14, 16]);
      const items = []; const ni = pick([1, 1, 1, 2, 2, 3]);
      for (let j = 0; j < ni; j++) items.push(pick(ITEMS));
      const value = items.reduce((a, x) => a + PRICE[x], 0) + (chance(0.3) ? 39 : 0);
      van.drops.push({ id: `D-${did++}`, order: `SO-${oid++}`, date: d, depot: dep, driver: van.driver, vehicle: van.vehicle, cust, trade, area, ws, items, value, van });
    }
    for (const van of vans) {
      van.drops.sort((a, b) => a.ws - b.ws);
      van.drops.forEach((x, i) => {
        // planned time sits inside the window
        let planned = x.ws * 60 + 12 + rnd() * 95;
        let arr = planned + van.delay + gauss() * 14;
        if (chance(0.045)) arr += ri(30, 110); // traffic, a long previous drop
        if (x.area === 'KB7') arr = Math.max(arr, DISPATCH + van.delay + ROUTES[dep].KB7 + ri(15, 45));
        x.arr = Math.round(arr);
        x.late = x.arr > x.ws * 60 + 120;
        x.failed = x.vehicle === 'VAN-11' ? chance(0.16) : chance(0.012);
      });
      vanDays.push({ date: d, depot: dep, ...van });
    }
    for (const van of vans) for (const x of van.drops) rows.push(x);
  }
}
rows.sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date.localeCompare(b.date)));
// cancellations: a trade account that has had two late deliveries starts cancelling
for (const x of rows) {
  const t = x.trade;
  const p = t && t.late >= 2 ? 0.42 : 0.018;
  x.cancelled = chance(p);
  if (x.cancelled) continue;
  if (t && x.late && !x.failed) { t.late++; t.lates.push(x.id); }
}
for (const x of rows) {
  x.status = x.cancelled ? 'cancelled' : x.failed ? 'failed' : x.late ? 'late' : 'on time';
}

// ---------- the delivery the small ask is about ----------
const NAMED_DAY = ['2026-10-15', '2026-10-13', '2026-10-08', '2026-10-06', '2026-10-01', '2026-09-29'].find((d) => rows.some((x) => x.date === d && x.depot === 'Brackenfield' && x.status === 'late' && !x.trade && x.van.bayHeld && x.driver !== 'Gary Pruett' && x.arr - x.ws * 60 - 120 > 75));
const named = rows.filter((x) => x.date === NAMED_DAY && x.depot === 'Brackenfield' && x.status === 'late' && !x.trade && x.area !== 'KB7' && x.van.bayHeld && x.driver !== 'Gary Pruett')
  .sort((a, b) => (b.arr - b.ws * 60) - (a.arr - a.ws * 60))[0];

// ---------- holdout: the last two weeks, blank in the file ----------
const tail = rows.filter((x) => x.date >= BLANK_FROM && (x.status === 'late' || x.status === 'on time'));
const predLate = (x) => x.area === 'KB7' || (x.depot === 'Brackenfield' && [2, 4].includes(dow(x.date)));
const hl = shuffle(tail.filter((x) => predLate(x) && x.status === 'late')).slice(0, 20);
const ho = shuffle(tail.filter((x) => !predLate(x) && x.status === 'on time')).slice(0, 40 - hl.length);
const HOLD = Object.fromEntries([...hl, ...ho].sort((a, b) => a.id.localeCompare(b.id)).map((x) => [x.id, x.status === 'late' ? 'late' : 'on_time']));

// ---------- deliveries.csv ----------
const q = (s) => (/[",;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const csv = ['delivery_id,order_id,date,depot,driver,vehicle,customer_id,postcode_area,window,arrived,items,order_value,status'];
for (const x of rows) {
  const blank = x.date >= BLANK_FROM;
  const cancelled = x.status === 'cancelled' && !blank;
  const arrived = blank || cancelled || x.status === 'failed' ? '' : hm(x.arr);
  csv.push([x.id, x.order, x.date, x.depot, cancelled ? '' : x.driver, cancelled ? '' : x.vehicle, x.cust, x.area, `${hm(x.ws * 60)}-${hm(x.ws * 60 + 120)}`, arrived, q(x.items.join('; ')), x.value.toFixed(2), blank ? '' : x.status].join(','));
}

// ---------- routes.csv ----------
const routes = ['depot,postcode_area,drive_minutes,distance_km,first_van_out'];
for (const [dep, r] of Object.entries(ROUTES)) for (const [a, m] of Object.entries(r)) routes.push(`${dep},${a},${m},${KM(m)},07:30`);

// ---------- driver notes ----------
const first = (n) => n.split(' ')[0].toLowerCase();
const DEPAB = { Brackenfield: ['Brackenfield', 'BKF', 'Bracken', 'brack'], 'Corrin Park': ['Corrin Pk', 'CP', 'Corrin'], Westmere: ['Westmere', 'WM', 'W/mere'] };
const BAY = [
  'couldnt load till gone 9, the Pellam trailer was sat on the bay again',
  'inbound lorry on both dock doors from 6.30, we got a bay at 9.15',
  'waited {d} for a loading door, stock delivery taking all of them',
  'warehouse tipping the supplier artic first so we went out late',
  'goods in had priority on the dock this morning. left at {t}',
  'big container being unloaded, vans all queued in the yard',
  'yard blocked by the trailer, couldnt reverse onto bay 2 til nearly 9',
  'forklifts all on the incoming delivery so nobody to load us',
  'loading didnt start til {t}, the incoming load had both bays',
  'no bay free til after 9, inbound stock everywhere',
  'first drop {h} late bc we couldnt get loaded - container being emptied',
  'sat waiting to load while they emptied a 40ft box of flatpack',
  'late away, dock full with deliveries coming in',
  'had to wait for goods-in to finish AGAIN',
  'same story, Pellam wagon on the bay, out at {t}',
  'stuck behind the supplier lorry in the yard for ages',
  'loaders said nothing moves til the trailer is empty. left {t}',
  'didnt get our doors till {t}, supplier drop in progress',
];
const BAY_AFTER = ['rang ahead to all drops', 'customers not happy', 'chased the whole day after that', 'every drop late after that', 'had to skip lunch to catch up', 'traffic fine once out', 'office knew', '', '', ''];
const VAN11 = [
  '11 wouldnt start again, needed the jump pack',
  'engine warning light on van 11 came on at drop 2, limped back',
  'eleven went into limp mode on the bypass, recovery called, rest of drops rebooked',
  'tail lift on VAN-11 jammed, couldnt do the 2 wardrobes',
  'van 11 overheating again',
  '11 is back at the garage, 3rd time this month i think',
  'gearbox on 11 grinding, had to abandon after drop 3',
  'VAN 11 battery flat in the morning, late start then failed 2 drops',
  'can someone look at 11 properly, its not safe',
  'clutch going on eleven',
];
const KB = [
  'KB7 booked 8-10, its over 2 hours just to get out there',
  'no way to make Kilnbrook for 10, we dont leave til half 7',
  'another KB7 early slot. impossible. who is booking these',
  'got to Kilnbrook at {t}, customer moaning slot was 8-10',
  'KB7 first drop, got there {t}. cant be done from here',
  'Kilnbrook again on an 8-10. same as last time',
];
const NOISE = [
  'customer not in at drop 4, card left', 'roadworks on the A-road, 20 min hold up', 'drop 2 three flights of stairs no lift, took 40 mins', 'all good today', 'quiet day, all drops done by 2', 'sofa wouldnt fit through the door, customer refused, brought back', 'parking a nightmare in the town centre', 'customer wanted it assembled, told them to ring the office', 'wrong address on the paperwork for drop 5, sorted with office', 'packaging torn on the wardrobe, customer accepted, photo taken', 'rain all day, kept everything covered', 'sat nav sent us down a farm track', 'nice day, customers lovely', 'drop 6 refused delivery, said they cancelled weeks ago??', 'bridge closed, long diversion', 'customer asked us to take old sofa, said no', 'mattress plastic split, customer ok with it', 'all on time, no issues', 'drop 3 dog went for my mate', 'had to wait 15 min for customer to come back from school run', 'out on time, back by 3', 'loaded fine, away by 7.35', 'chair leg missing from box, reported',
];
const notes = new Map();
function fmtHead(d, drv, veh, dep, style) {
  const [y, m, dd] = d.split('-').map(Number);
  const ab = pick(DEPAB[dep]);
  if (style === 0) return `${DOWN[dow(d)]} ${dd}/${m} - ${veh.replace('VAN-', 'van ')} - ${ab}`;
  if (style === 1) return `${dd} ${MSH[m - 1]}. ${veh}. ${ab}. ${drv.split(' ')[0]}`;
  return `date: ${String(dd).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}  van: ${veh}  depot: ${ab}`;
}
function fill(s, van) {
  const out = DISPATCH + van.delay;
  return s.replace('{t}', pick([hm(out).replace(':', '.'), hm(out), hm(out).replace(/^0/, '')])).replace('{d}', `${Math.floor(van.delay / 60)}h${String(van.delay % 60).padStart(2, '0')}`).replace('{h}', `${Math.round(van.delay / 60)}hrs`).replace('{d}', '');
}
const noted = new Set();
function addNote(d, van, lines) {
  if (noted.has(van)) return; noted.add(van);
  let key = `driver_notes/${d}_${first(van.driver)}.txt`; let k = 2;
  while (notes.has(key)) key = `driver_notes/${d}_${first(van.driver)}_${k++}.txt`;
  notes.set(key, fmtHead(d, van.driver, van.vehicle, van.depot, ri(0, 2)) + '\n' + lines.filter(Boolean).join('\n') + '\n');
}
const bayDays = vanDays.filter((v) => v.bayHeld);
const namedVan = named.van;
let bayPool = shuffle(BAY);
let bi = 0;
const nextBay = () => { if (bi >= bayPool.length) { bayPool = shuffle(BAY); bi = 0; } return bayPool[bi++]; };
for (const v of bayDays) {
  const isNamed = v.date === named.date && v.driver === named.driver;
  if (!isNamed && !chance(0.55)) continue;
  const lines = [fill(nextBay(), v)];
  if (chance(0.5)) lines.push(pick(BAY_AFTER));
  if (isNamed) lines.push('drop at ' + named.area + ' was the worst, customer had taken the day off');
  addNote(v.date, v, lines);
}
for (const v of shuffle(vanDays.filter((x) => x.vehicle === 'VAN-11' && x.drops.some((y) => y.failed))).slice(0, 12)) addNote(v.date, v, [fill(pick(VAN11), v)]);
for (const v of shuffle(vanDays.filter((x) => x.drops.some((y) => y.area === 'KB7' && y.late))).slice(0, 7)) { const y = v.drops.find((z) => z.area === 'KB7'); addNote(v.date, v, [pick(KB).replace('{t}', hm(y.arr))]); }
const quiet = shuffle(vanDays.filter((x) => !x.bayHeld && x.vehicle !== 'VAN-11'));
let qi = 0;
while (notes.size < 122) { const v = quiet[qi++]; addNote(v.date, v, [pick(NOISE), chance(0.3) ? pick(NOISE) : null]); }

// ---------- complaints.csv ----------
const LATE_TXT = ['Customer rang at {w}, no sign of van', 'says waited in all morning, took day off work', 'very unhappy, window was {win} and nobody turned up til {a}', 'wants delivery charge refunded', 'asked why no call to say running late', 'customer upset - had to cancel plans', 'emailed twice about late delivery', 'no text or call, van turned up {a}', 'complained on web chat about the wait', 'says will not order from us again', 'rang to ask where driver was, told 20 mins, came an hour later'];
const TRADE_TXT = ['second late delivery this month for this account', 'manager says guests checking in and no beds', 'account says keeps happening, considering other supplier', 'property manager furious, tenant moving in today', 'asked for account manager to call back'];
const OTHER_TXT = ['item damaged on arrival (scuffed leg)', 'wrong colour delivered', 'driver left packaging behind', 'missing fixings pack', 'failed delivery, customer says was home all day', 'rebooking requested after failed delivery', 'mattress delivered with tear in cover', 'driver rude (customer says)'];
const comp = ['date,delivery_id,customer_id,channel,summary'];
const CH = ['phone', 'phone', 'email', 'web form', 'chat'];
const compRows = [];
for (const x of rows) {
  if (x.date >= BLANK_FROM) continue;
  const lateBy = x.arr - (x.ws * 60 + 120);
  let txt = null;
  if (x === named) txt = `customer furious, window ${hm(x.ws * 60)}-${hm(x.ws * 60 + 120)}, van arrived ${hm(x.arr)}, had taken day off work. wants an apology`;
  else if (x.status === 'late' && chance(lateBy > 60 ? 0.32 : 0.12)) txt = (x.trade && chance(0.5) ? pick(TRADE_TXT) : pick(LATE_TXT)).replace('{w}', hm(x.ws * 60 + 125)).replace('{win}', `${x.ws}-${x.ws + 2}`).replace('{a}', hm(x.arr));
  else if (x.status === 'failed' && chance(0.3)) txt = pick(OTHER_TXT.slice(4, 6));
  else if ((x.status === 'on time') && chance(0.03)) txt = pick(OTHER_TXT.filter((t) => !/failed|rebook/.test(t)));
  if (txt) compRows.push([addDays(x.date, x === named ? 0 : ri(0, 2)), x.id, x.cust, pick(CH), q(txt)]);
}
compRows.push(['2026-10-30', named.id, named.cust, 'email', q('2nd email from this customer, still waiting for an apology about the delivery on the ' + Number(NAMED_DAY.slice(8)) + 'th')]);
compRows.sort((a, b) => a[0].localeCompare(b[0]));
for (const r of compRows) comp.push(r.join(','));

// ---------- files ----------
const files = new Map();
files.set('deliveries.csv', csv.join('\n') + '\n');
files.set('routes.csv', routes.join('\n') + '\n');
files.set('complaints.csv', comp.join('\n') + '\n');
for (const [k, v] of notes) files.set(k, v);

// ---------- computed facts ----------
function facts() {
  const known = rows.filter((x) => x.date < BLANK_FROM);
  const delivered = known.filter((x) => x.status === 'late' || x.status === 'on time');
  const late = delivered.filter((x) => x.status === 'late');
  const bad = (x) => x.depot === 'Brackenfield' && [2, 4].includes(dow(x.date));
  const rate = (l) => Math.round((l.filter((x) => x.status === 'late').length / l.length) * 1000) / 10;
  const out = {
    known_rows: known.length, delivered: delivered.length, late: late.length,
    bf_tt_late: late.filter(bad).length, bf_tt_rate: rate(delivered.filter(bad)), other_rate: rate(delivered.filter((x) => !bad(x) && x.area !== 'KB7')),
    bay_notes: [...notes.entries()].filter(([, t]) => BAY.some((b) => t.includes(b.split('{')[0].slice(0, 20)))).length,
  };
  const ops = known.filter((x) => x.status !== 'cancelled');
  const v11 = ops.filter((x) => x.vehicle === 'VAN-11');
  out.van11 = { drops: v11.length, failed: v11.filter((x) => x.status === 'failed').length, rest_drops: ops.length - v11.length, rest_failed: ops.filter((x) => x.vehicle !== 'VAN-11' && x.status === 'failed').length };
  const kb = delivered.filter((x) => x.area === 'KB7');
  out.kb7 = { delivered: kb.length, late: kb.filter((x) => x.status === 'late').length, by_depot: Object.fromEntries(Object.keys(DEPOTS).map((d) => [d, `${kb.filter((x) => x.depot === d && x.status === 'late').length}/${kb.filter((x) => x.depot === d).length}`])) };
  // repeat-late trade customers
  const byC = {};
  for (const x of known) (byC[x.cust] ||= []).push(x);
  let repeat = 0; let cancelled = 0; let value = 0; let cancelledOrders = 0; let otherOrders = 0; let otherCancelled = 0;
  for (const [c, l] of Object.entries(byC)) {
    let lates = 0; let hit = false;
    for (const x of l) {
      if (lates >= 2) { if (x.status === 'cancelled') { hit = true; value += x.value; cancelledOrders++; } }
      else { otherOrders++; if (x.status === 'cancelled') otherCancelled++; }
      if (x.status === 'late') lates++;
    }
    if (lates >= 2) { repeat++; if (hit) cancelled++; }
  }
  out.repeat_late = { customers: repeat, cancelled_customers: cancelled, cancelled_orders: cancelledOrders, cancelled_value: Math.round(value * 100) / 100, base_cancel_rate: Math.round(otherCancelled / otherOrders * 1000) / 10 };
  const drv = {};
  for (const x of delivered) { const k = x.driver; (drv[k] ||= { n: 0, l: 0, ttn: 0, ttl: 0 }); drv[k].n++; if (x.status === 'late') drv[k].l++; if (bad(x)) { drv[k].ttn++; if (x.status === 'late') drv[k].ttl++; } }
  out.drivers = Object.fromEntries(Object.entries(drv).map(([k, v]) => [k, `${v.l}/${v.n} overall, ${v.ttl}/${v.ttn} at BF Tue/Thu`]));
  out.named = { id: named.id, date: named.date, window: `${hm(named.ws * 60)}-${hm(named.ws * 60 + 120)}`, arrived: hm(named.arr), driver: named.driver, vehicle: named.vehicle, out_at: hm(DISPATCH + namedVan.delay), customer: named.cust, area: named.area, items: named.items.join('; ') };
  out.holdout = HOLD;
  out.blank_rows = rows.length - known.length;
  out.total_rows = rows.length;
  out.notes = notes.size;
  return out;
}

const arg = process.argv[2];
if (arg === '--truth') { console.log(JSON.stringify(facts(), null, 2)); process.exit(0); }
if (!arg) { console.error('usage: node make.mjs <empty dir> | --truth'); process.exit(2); }
const dir = path.resolve(arg);
fs.mkdirSync(dir, { recursive: true });
for (const [f, c] of [...files.entries()].sort()) { const p = path.join(dir, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, c); }
