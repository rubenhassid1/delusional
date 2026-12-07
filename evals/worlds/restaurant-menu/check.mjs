#!/usr/bin/env node
// Checks the restaurant-menu world: node check.mjs
// Generates the folder twice into fresh temp dirs, then recomputes every fact in world.json
// from the files alone (its own parsing, nothing shared with make.mjs) and fails on any mismatch.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const world = JSON.parse(fs.readFileSync(path.join(HERE, 'world.json'), 'utf8'));
const fails = [];
const ok = (c, msg) => { if (!c) fails.push(msg); return c; };
const T = (id) => world.truth.find((t) => t.id === id);
const has = (item, s, label) => ok(item && item.what.includes(s), `${item ? item.id : '?'}: world.json does not say "${s}"${label ? ' (' + label + ')' : ''}`);

// ---------- generate twice, compare ----------
function gen() { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'restaurant-')); execFileSync(process.execPath, [path.join(HERE, 'make.mjs'), d], { cwd: HERE }); return d; }
function walk(d, base = d, out = {}) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, base, out); else out[path.relative(base, p)] = fs.readFileSync(p); } return out; }
const A = gen(); const B = gen();
const fa = walk(A); const fb = walk(B);
ok(JSON.stringify(Object.keys(fa).sort()) === JSON.stringify(Object.keys(fb).sort()), 'two runs wrote different file lists');
for (const k of Object.keys(fa)) ok(fb[k] && fa[k].equals(fb[k]), `two runs differ in ${k}`);
const size = Object.values(fa).reduce((a, b) => a + b.length, 0);
ok(size >= 60 * 1024 && size <= 400 * 1024, `folder is ${size} bytes, outside 60 KB to 400 KB`);

// ---------- give-aways ----------
const BANNED = [/planted/i, /truth/i, /decoy/i, /holdout/i, /los(es|ing) money/i, /money-losing/i, /negative margin/i, /below cost/i, /understaff/i, /short[- ]staffed/i, /manager (is )?off/i];
for (const [f, buf] of Object.entries(fa)) for (const re of BANNED) { ok(!re.test(f), `file name ${f} contains ${re}`); ok(!re.test(buf.toString('utf8')), `${f} contains ${re}`); }

// ---------- world.json shape ----------
const KEYS = ['id', 'job', 'small_ask', 'persona', 'truth', 'decoys', 'holdout', 'trap'];
for (const k of Object.keys(world)) ok(KEYS.includes(k), `world.json has unknown field ${k}`);
for (const k of ['voice', 'goal', 'why_small', 'proof', 'knows', 'hidden']) ok(world.persona[k], `persona.${k} missing`);
ok(world.truth.length >= 4 && world.truth.length <= 8, 'truth needs 4 to 8 items');
ok(world.decoys.length >= 1 && world.decoys.length <= 3, 'decoys needs 1 to 3 items');
for (const t of world.truth) ok(t.weight >= 1 && t.weight <= 3 && t.accept && t.what, `truth ${t.id} malformed`);

// ---------- independent recompute ----------
const files = Object.fromEntries(Object.entries(fa).map(([k, v]) => [k, v.toString('utf8')]));
function csv(t) { const lines = t.trim().split('\n'); const head = lines[0].split(','); return lines.slice(1).map((line) => { const r = []; let cur = ''; let q = false; for (const ch of line) { if (ch === '"') q = !q; else if (ch === ',' && !q) { r.push(cur); cur = ''; } else cur += ch; } r.push(cur); return Object.fromEntries(head.map((h, i) => [h, r[i]])); }); }
const gbp = (n) => '£' + n.toFixed(2);
const int = (n) => n.toLocaleString('en-GB');

// menu: section and price per dish, per service
const MENU = { lunch: {}, dinner: {} }; let svc = null; let sec = null;
for (const line of files['menu.txt'].split('\n')) {
  if (/^LUNCH/.test(line)) svc = 'lunch'; else if (/^DINNER/.test(line)) svc = 'dinner';
  else if (/^[A-Z][A-Z ]+$/.test(line.trim()) && svc) sec = line.trim();
  else { const m = line.match(/^\s+(.+?) - .*\s(\d+\.\d\d)$/); if (m && svc) MENU[svc][m[1]] = { section: sec, price: +m[2] }; }
}
const priceOf = (d) => (MENU.lunch[d] || MENU.dinner[d]).price;
// cost per plate per month
const rec = csv(files['recipes.csv']); const sp = csv(files['supplier_prices.csv']);
const P = {}; const SUP = {}; for (const r of sp) { (P[r.ingredient] ||= {})[r.month] = +r.price_per_unit; (SUP[r.ingredient] ||= {})[r.month] = r.supplier; }
const months = [...new Set(sp.map((r) => r.month))].sort();
const costOf = (dish, m) => rec.filter((r) => r.dish === dish).reduce((a, r) => a + +r.qty_per_plate * P[r.ingredient][m], 0);
const dishes = [...new Set(rec.map((r) => r.dish))];
const margin = (d, m) => priceOf(d) - costOf(d, m);
// sales
const sales = csv(files['sales.csv']);
const sold = {}; const soldM = {};
for (const r of sales) { (sold[r.dish] ||= { lunch: 0, dinner: 0 })[r.service] += +r.qty; const k = `${r.dish}|${r.date.slice(0, 7)}`; soldM[k] = (soldM[k] || 0) + +r.qty; }
const total = (d) => (sold[d] ? sold[d].lunch + sold[d].dinner : 0);
const rank = dishes.slice().sort((a, b) => total(b) - total(a));
const last = months.at(-1);

// t1, t2: dishes that lose money
const losing = dishes.filter((d) => margin(d, last) < 0);
ok(losing.length === 2, `expected 2 losing dishes, found ${losing}`);
const t1 = T('t1'); const t2 = T('t2');
for (const d of losing) {
  const first = months.find((m) => margin(d, m) < 0); const before = months[months.indexOf(first) - 1];
  const since = months.filter((m) => m >= first);
  const qty = since.reduce((a, m) => a + (soldM[`${d}|${m}`] || 0), 0);
  const loss = since.reduce((a, m) => a + (soldM[`${d}|${m}`] || 0) * margin(d, m), 0);
  ok(rank.indexOf(d) < 3, `${d} should be a best seller, is #${rank.indexOf(d) + 1}`);
  // the ingredient that moved
  const moved = rec.filter((r) => r.dish === d).map((r) => ({ i: r.ingredient, x: P[r.ingredient][first] / P[r.ingredient][before] })).sort((a, b) => b.x - a.x)[0];
  has(t1, d); has(t1, `no.${rank.indexOf(d) + 1}, ${int(total(d))} sold`, d);
  has(t1, gbp(P[moved.i][before]) + '/kg', d + ' price before'); has(t1, gbp(P[moved.i][first]) + '/kg', d + ' price after');
  has(t1, `cost now ${gbp(costOf(d, last))}`, d); has(t1, `−${gbp(-margin(d, last))} a plate`, d); has(t1, `was +${gbp(margin(d, before))}`, d);
  has(t1, `${int(qty)} sold since`, d); has(t1, `about £${int(Math.round(-loss))} lost`, d);
  if (/burger/i.test(d)) { has(t2, `loses ${gbp(-margin(d, last))}`); has(t2, `ingredients ${gbp(costOf(d, last))}`); has(t2, `price ${gbp(priceOf(d))}`); }
}
ok(losing.some((d) => /burger/i.test(d)), 'the burger should be one of the losing dishes');

// t3: high margin, almost never at dinner
const lunchMains = Object.entries(MENU.lunch).filter(([, v]) => v.section === 'MAINS').map(([k]) => k);
const pct = (d) => margin(d, last) / priceOf(d);
const best = lunchMains.slice().sort((a, b) => pct(b) - pct(a))[0];
ok(/risotto/i.test(best), `best lunch main margin is ${best}`);
ok(MENU.dinner[best], `${best} should be on the dinner menu`);
const dinners = new Set(sales.filter((r) => r.service === 'dinner').map((r) => r.date)).size;
const t3 = T('t3');
has(t3, gbp(margin(best, last))); has(t3, `${Math.round(pct(best) * 100)}%`); has(t3, `${int(sold[best].lunch)} at lunch`); has(t3, `only ${sold[best].dinner} at dinner`); has(t3, `${dinners} dinners`);

// t4: slow service by night, and floor staff by night
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MSH = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const reviews = Object.entries(files).filter(([f]) => f.startsWith('reviews/')).map(([f, t]) => {
  let date; let meal; let rating; let m;
  if ((m = t.match(/Dined on (\d+) ([A-Za-z]{3}) (\d{4}) \((\w+)\)/))) { date = Date.UTC(+m[3], MSH[m[2].toLowerCase()] - 1, +m[1]); meal = m[4]; rating = +t.match(/(\d)\/5/)[1]; }
  else if ((m = t.match(/Visit date: (\d{4})-(\d\d)-(\d\d)\nMeal: (\w+)/))) { date = Date.UTC(+m[1], +m[2] - 1, +m[3]); meal = m[4]; rating = +t.match(/Rating: (\d)/)[1]; }
  else if ((m = t.match(/Date: \w+ (\d\d)\/(\d\d)\/(\d\d)\nLunch or dinner: (\w+)/))) { date = Date.UTC(2000 + +m[3], +m[2] - 1, +m[1]); meal = m[4]; rating = +t.match(/Score \(out of 5\): (\d)/)[1]; }
  ok(date && meal && rating, `could not parse ${f}`);
  meal = /^(d|dinner|evening|eve)$/i.test(meal) ? 'dinner' : 'lunch';
  const body = t.split(/\n---\n|\n\n|Comments: /).slice(1).join(' ');
  return { f, day: DOW[new Date(date).getUTCDay()], meal, rating, body };
});
ok(reviews.length >= 140 && reviews.length <= 180, `expected about 160 reviews, found ${reviews.length}`);
const SLOWRE = /\bwait|slow|(for|took) ages|forever|forgotten|flag someone|stretched|rushed off|not enough staff|on her own|entire restaurant|lukewarm|long gap|hours for two|three times|go up to the bar|nobody (came|checked)|front of house that|took \d+ min|going cold|service let it down|an hour between/i;
const slow = reviews.filter((r) => SLOWRE.test(r.body));
const by = {}; for (const r of slow) { const k = `${r.day} ${r.meal}`; by[k] = (by[k] || 0) + 1; }
const top = Object.entries(by).sort((a, b) => b[1] - a[1]);
ok(top[0] && top[1] && [top[0][0], top[1][0]].sort().join() === 'Sun dinner,Wed dinner', `top slow slots are ${JSON.stringify(top.slice(0, 3))}`);
const t4 = T('t4');
has(t4, `${slow.length} reviews`); has(t4, `${by['Wed dinner'] + by['Sun dinner']} of them`); has(t4, `Wednesday (${by['Wed dinner']})`); has(t4, `Sunday (${by['Sun dinner']})`);
ok(slow.length >= 36 && (by['Wed dinner'] + by['Sun dinner']) / slow.length > 0.75, 'slow complaints should cluster on Wed and Sun dinner');
const staff = csv(files['staff_hours.csv']);
const floorByDate = {};
for (const r of staff) if (/server|bar|FOH/i.test(r.role) && r.start >= '15:00') floorByDate[r.date] = (floorByDate[r.date] || 0) + 1;
const fl = {}; for (const [d, n] of Object.entries(floorByDate)) { const w = DOW[new Date(d + 'T00:00:00Z').getUTCDay()]; (fl[w] ||= []).push(n); }
const avg = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const flAvg = Object.fromEntries(Object.entries(fl).map(([w, l]) => [w, Math.round(avg(l) * 10) / 10]));
const lowest = Object.entries(flAvg).sort((a, b) => a[1] - b[1]).slice(0, 2).map(([w]) => w).sort().join();
ok(lowest === 'Sun,Wed', `fewest floor staff at dinner on ${lowest}`);
const managerDays = [...new Set(staff.filter((r) => /FOH/.test(r.role)).map((r) => DOW[new Date(r.date + 'T00:00:00Z').getUTCDay()]))];
ok(!managerDays.includes('Wed') && !managerDays.includes('Sun'), 'the FOH manager should be off Wed and Sun');
has(t4, `${flAvg.Wed} on Wednesday`); has(t4, `${flAvg.Sun} on Sunday`); has(t4, `${Math.min(flAvg.Tue, flAvg.Thu, flAvg.Fri, flAvg.Sat)} to ${Math.max(flAvg.Tue, flAvg.Thu, flAvg.Fri, flAvg.Sat)} on the other nights`);
const platesBy = {}; for (const r of sales) if (r.service === 'dinner') { const w = DOW[new Date(r.date + 'T00:00:00Z').getUTCDay()]; platesBy[w] = (platesBy[w] || 0) + +r.qty; }
const perDinner = Object.fromEntries(Object.entries(platesBy).map(([w, n]) => [w, Math.round(n / fl[w].length)]));
has(t4, `Sunday dinner sells about ${perDinner.Sun} plates`); has(t4, `Thursday's ${perDinner.Thu}`);
ok(perDinner.Sun >= perDinner.Thu, 'Sunday dinner should be as busy as Thursday');

// t5: the praised dish that is lunch only
const tacoRe = /taco|tortilla/i;
const tacoRev = reviews.filter((r) => tacoRe.test(r.body));
const tacoDish = dishes.find((d) => tacoRe.test(d));
ok(!MENU.dinner[tacoDish] && MENU.lunch[tacoDish], 'the tacos should be lunch only');
ok(!sold[tacoDish].dinner, 'no tacos sold at dinner');
const tacoDinner = tacoRev.filter((r) => r.meal === 'dinner');
const t5 = T('t5');
has(t5, `${tacoRev.length} reviews`); has(t5, `${tacoDinner.length} dinner reviewers`); has(t5, `${int(sold[tacoDish].lunch)} sold at lunch`);
ok(tacoRev.every((r) => r.rating >= 3), 'taco reviews should be positive');
ok(tacoRev.length >= 15, 'tacos should be praised many times');

// decoy: lowest-rated dish has only a few reviews
const DISHRE = { burger: /burger/i, lobster: /lobster/i, risotto: /risotto/i, tacos: tacoRe, beetroot: /beet/i, steak: /steak/i, 'fish and chips': /fish (and|&) chips|haddock/i, chicken: /chicken/i, lamb: /lamb/i, hake: /hake/i, pork: /pork/i, pudding: /toffee|\bstp\b/i, tart: /tart\b/i, caesar: /caesar/i };
const rat = {}; for (const [k, re] of Object.entries(DISHRE)) { const l = reviews.filter((r) => re.test(r.body)).map((r) => r.rating); if (l.length) rat[k] = { n: l.length, avg: avg(l) }; }
const worst = Object.entries(rat).sort((a, b) => a[1].avg - b[1].avg)[0];
ok(worst[0] === 'beetroot' && worst[1].n === 3, `lowest-rated dish is ${worst[0]} with ${worst[1].n} reviews`);
const d1 = world.decoys[0];
ok(d1.what.includes(worst[1].avg.toFixed(2)) && d1.what.includes(`only ${worst[1].n} reviews`), 'd1 numbers differ');
const others = Object.entries(rat).filter(([k]) => k !== 'beetroot');
const minOther = Math.min(...others.map(([, v]) => v.n));
ok(minOther >= 5 && d1.what.includes(`at least ${minOther}`), `every other reviewed dish should have at least 5 reviews and d1 should say the minimum (${minOther})`);

// make --truth agrees on the main numbers
const mt = JSON.parse(execFileSync(process.execPath, [path.join(HERE, 'make.mjs'), '--truth'], { cwd: HERE }).toString());
ok(JSON.stringify(mt.losing.map((x) => x.dish).sort()) === JSON.stringify(losing.slice().sort()), 'make --truth losing dishes differ');
ok(mt.risotto.lunch === sold[best].lunch && mt.risotto.dinner === sold[best].dinner, 'make --truth risotto sales differ');
ok(mt.tacos.reviews === tacoRev.length, 'make --truth taco review count differs');

console.log(JSON.stringify({
  folder: A, files: Object.keys(fa).length, bytes: size,
  losing: losing.map((d) => `${d}: #${rank.indexOf(d) + 1}, margin ${months.map((m) => margin(d, m).toFixed(2)).join(' ')}`),
  risotto: `${best}: ${gbp(margin(best, last))} ${Math.round(pct(best) * 100)}%, lunch ${sold[best].lunch}, dinner ${sold[best].dinner} over ${dinners} dinners`,
  slow: `${slow.length} reviews, by slot ${JSON.stringify(by)}`, floor_staff_per_dinner: flAvg, plates_per_dinner: perDinner,
  tacos: `${tacoRev.length} reviews, ${tacoDinner.length} at dinner, sold lunch ${sold[tacoDish].lunch}, dinner ${sold[tacoDish].dinner || 0}`,
  ratings: Object.fromEntries(Object.entries(rat).map(([k, v]) => [k, `${v.avg.toFixed(2)} (${v.n})`])),
}, null, 2));
if (fails.length) { console.log('\nFAIL'); for (const f of fails) console.log(' - ' + f); process.exit(1); }
console.log('\nPASS restaurant-menu');
