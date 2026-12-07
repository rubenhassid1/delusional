#!/usr/bin/env node
// Checks the ops-deliveries world: node check.mjs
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
function gen() { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'deliveries-')); execFileSync(process.execPath, [path.join(HERE, 'make.mjs'), d], { cwd: HERE }); return d; }
function walk(d, base = d, out = {}) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, base, out); else out[path.relative(base, p)] = fs.readFileSync(p); } return out; }
const A = gen(); const B = gen();
const fa = walk(A); const fb = walk(B);
ok(JSON.stringify(Object.keys(fa).sort()) === JSON.stringify(Object.keys(fb).sort()), 'two runs wrote different file lists');
for (const k of Object.keys(fa)) ok(fb[k] && fa[k].equals(fb[k]), `two runs differ in ${k}`);
const size = Object.values(fa).reduce((a, b) => a + b.length, 0);
ok(size >= 60 * 1024 && size <= 400 * 1024, `folder is ${size} bytes, outside 60 KB to 400 KB`);

// ---------- give-aways ----------
const BANNED = [/planted/i, /truth/i, /decoy/i, /holdout/i, /root cause/i, /tuesdays? and thursdays?/i, /repeat[- ]late/i, /from any depot/i, /can'?t be met/i, /worst driver/i];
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
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const wd = (d) => DOW[new Date(d + 'T00:00:00Z').getUTCDay()];
const mins = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const pc = (a, b) => `${Math.round((a / b) * 1000) / 10}%`;
const int = (n) => n.toLocaleString('en-GB');
const D = csv(files['deliveries.csv']);
ok(D.length >= 1600 && D.length <= 2000, `expected about 1,800 deliveries, found ${D.length}`);
for (const r of D) if (r.status === 'late' || r.status === 'on time') ok((mins(r.arrived) > mins(r.window.split('-')[1])) === (r.status === 'late'), `${r.delivery_id}: status does not match times`);
const known = D.filter((r) => r.status);
const blank = D.filter((r) => !r.status);
const firstBlank = blank.map((r) => r.date).sort()[0];
ok(blank.every((r) => r.date >= firstBlank && !r.arrived) && known.every((r) => r.date < firstBlank), 'blank statuses should be exactly the last stretch');
const spanDays = (Date.parse(D.at(-1).date) - Date.parse(firstBlank)) / 86400000;
ok(spanDays >= 11 && spanDays <= 14, `blank stretch is ${spanDays + 1} days`);
const delivered = known.filter((r) => r.status === 'late' || r.status === 'on time');
const late = delivered.filter((r) => r.status === 'late');
const isBad = (r) => r.depot === 'Brackenfield' && (wd(r.date) === 'Tue' || wd(r.date) === 'Thu');

// t1: lates by depot and weekday
const cell = {}; for (const r of late) { const k = `${r.depot} ${wd(r.date)}`; cell[k] = (cell[k] || 0) + 1; }
const topCells = Object.entries(cell).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k).sort().join();
ok(topCells === 'Brackenfield Thu,Brackenfield Tue', `top late cells are ${topCells}`);
const badLate = late.filter(isBad).length; const badAll = delivered.filter(isBad).length;
const restAll = delivered.filter((r) => !isBad(r) && r.postcode_area !== 'KB7');
const restLate = restAll.filter((r) => r.status === 'late').length;
ok(badLate / late.length > 0.5, 'most late deliveries should be Brackenfield Tue/Thu');
const bfOther = delivered.filter((r) => r.depot === 'Brackenfield' && !isBad(r) && r.postcode_area !== 'KB7');
const t1 = T('t1');
has(t1, `${badLate} of the ${late.length} late deliveries`); has(t1, pc(badLate, late.length)); has(t1, `${badLate} of ${badAll} (${pc(badLate, badAll)})`);
has(t1, pc(bfOther.filter((r) => r.status === 'late').length, bfOther.length), 'Brackenfield other days'); has(t1, pc(restLate, restAll.length), 'everything else');

// t2: the cause, only in the driver notes
const notes = Object.entries(files).filter(([f]) => f.startsWith('driver_notes/'));
ok(notes.length >= 100 && notes.length <= 140, `expected about 120 notes, found ${notes.length}`);
const BAYRE = /\bbays?\b|\bdock|loading door|trailer|lorry|wagon|artic\b|container|goods[- ]in|inbound|incoming|waiting to load|our doors|40ft box/i;
const driverDepot = {}; for (const r of D) if (r.driver) driverDepot[`${r.date}|${r.driver.split(' ')[0].toLowerCase()}`] = r.depot;
const bay = notes.filter(([, t]) => BAYRE.test(t)).map(([f, t]) => { const m = f.match(/(\d{4}-\d\d-\d\d)_([a-z]+)/); return { f, t, date: m[1], depot: driverDepot[`${m[1]}|${m[2]}`] }; });
ok(bay.length >= 25, `expected 25+ notes about loading, found ${bay.length}`);
ok(bay.every((n) => n.depot === 'Brackenfield' && ['Tue', 'Thu'].includes(wd(n.date))), 'every loading note should be Brackenfield on a Tue or Thu');
const bodies = bay.map((n) => n.t.split('\n')[1].replace(/\d+[.:h]\d+|\d+hrs/g, '#'));
ok(new Set(bodies).size >= 12, `loading notes use only ${new Set(bodies).size} wordings`);
for (const w of ['bay', 'dock', 'trailer', 'lorry', 'load', 'late', 'inbound', 'supplier', 'yard', 'wait']) ok(!bay.every((n) => n.t.toLowerCase().includes(w)), `every loading note contains "${w}"`);
ok(!notes.some(([, t]) => /deliveries\.csv|status/.test(t)), 'notes should not mention the data');
const t2 = T('t2'); has(t2, `${bay.length} driver notes`);

// t3: one vehicle that fails
const ops = known.filter((r) => r.status !== 'cancelled');
const byVan = {}; for (const r of ops) { (byVan[r.vehicle] ||= { n: 0, f: 0 }); byVan[r.vehicle].n++; if (r.status === 'failed') byVan[r.vehicle].f++; }
const worstVan = Object.entries(byVan).sort((a, b) => b[1].f / b[1].n - a[1].f / a[1].n)[0];
const restF = ops.filter((r) => r.vehicle !== worstVan[0]);
const restFailed = restF.filter((r) => r.status === 'failed').length;
ok(worstVan[0] === 'VAN-11', `worst vehicle is ${worstVan[0]}`);
const second = Object.entries(byVan).sort((a, b) => b[1].f / b[1].n - a[1].f / a[1].n)[1];
ok(worstVan[1].f / worstVan[1].n > 3 * (second[1].f / second[1].n), 'VAN-11 should fail far more than the next van');
const t3 = T('t3'); has(t3, `${worstVan[1].f} of its ${worstVan[1].n} drops failed (${pc(worstVan[1].f, worstVan[1].n)})`); has(t3, `${restFailed} of ${int(restF.length)} (${pc(restFailed, restF.length)})`);
const vanNotes = notes.filter(([, t]) => /\b11\b|eleven/i.test(t.split('\n').slice(1).join(' ')));
ok(vanNotes.length >= 8, 'VAN-11 should come up in the notes');
has(t3, `${vanNotes.length} driver notes`);

// t4: the postcode area no depot can reach in its window
const R = csv(files['routes.csv']);
const kb = delivered.filter((r) => r.postcode_area === 'KB7');
const kbLate = kb.filter((r) => r.status === 'late');
const minDrive = Math.min(...R.filter((r) => r.postcode_area === 'KB7').map((r) => +r.drive_minutes));
const out = mins(R[0].first_van_out);
const earliest = out + minDrive;
ok(new Set(kb.map((r) => r.window)).size === 1 && kb[0].window === '08:00-10:00', 'KB7 should always be booked 08:00-10:00');
ok(earliest > mins('09:30') && kbLate.length / kb.length > 0.9, 'KB7 window should be out of reach');
ok(new Set(kb.map((r) => r.depot)).size === 3, 'KB7 should be served from all three depots');
const kbDep = Object.fromEntries(['Brackenfield', 'Corrin Park', 'Westmere'].map((d) => [d, `${kbLate.filter((r) => r.depot === d).length} of ${kb.filter((r) => r.depot === d).length}`]));
const t4 = T('t4');
has(t4, `${kbLate.length} of ${kb.length}`); has(t4, `${minDrive} minutes`); has(t4, `${String(Math.floor(earliest / 60)).padStart(2, '0')}:${String(earliest % 60).padStart(2, '0')}`);
for (const [d, s] of Object.entries(kbDep)) has(t4, `${d} ${s}`);
const otherAreas = [...new Set(delivered.map((r) => r.postcode_area))].filter((a) => a !== 'KB7').map((a) => { const l = delivered.filter((r) => r.postcode_area === a); return l.filter((r) => r.status === 'late').length / l.length; });
ok(Math.max(...otherAreas) < 0.5, 'no other area should be late most of the time');

// t5: trade customers who get two late deliveries then cancel
const byC = {}; for (const r of known) (byC[r.customer_id] ||= []).push(r);
let rep = 0; let repCancel = 0; let cOrders = 0; let cValue = 0; let baseN = 0; let baseC = 0;
for (const l of Object.values(byC)) {
  l.sort((a, b) => a.date.localeCompare(b.date) || a.delivery_id.localeCompare(b.delivery_id));
  let lates = 0; let hit = false;
  for (const r of l) {
    if (lates >= 2) { if (r.status === 'cancelled') { hit = true; cOrders++; cValue += +r.order_value; } }
    else { baseN++; if (r.status === 'cancelled') baseC++; }
    if (r.status === 'late') lates++;
  }
  if (lates >= 2) { rep++; if (hit) repCancel++; }
}
const afterTwo = Object.values(byC).flatMap((l) => { let n = 0; return l.filter((r) => { const x = n >= 2; if (r.status === 'late') n++; return x; }); });
const t5 = T('t5');
has(t5, `${rep} customers`); has(t5, `${repCancel} of them`); has(t5, `${cOrders} orders`); has(t5, `£${int(Math.round(cValue))}`);
has(t5, pc(cOrders, afterTwo.length), 'cancel rate after two lates'); has(t5, pc(baseC, baseN), 'base cancel rate');
ok(cOrders / afterTwo.length > 5 * (baseC / baseN), 'cancellations after two lates should be far above the base rate');

// t6: the named delivery
const nid = world.persona.knows.join(' ').match(/D-\d{5}/)[0];
const nr = D.find((r) => r.delivery_id === nid);
ok(nr && nr.status === 'late', `${nid} should be a known late delivery`);
const t6 = T('t6');
const [ddY, ddM, ddD] = nr.date.split('-').map(Number);
has(t6, `${ddD} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][ddM - 1]} ${ddY}`); has(t6, nr.window.replace('-', '–')); has(t6, `arrived ${nr.arrived}`); has(t6, nr.driver); has(t6, nr.depot); has(t6, nr.items);
const nn = bay.find((n) => n.date === nr.date && n.f.includes(nr.driver.split(' ')[0].toLowerCase()));
ok(nn, 'the named delivery should have a loading note from its driver that day');
if (nn) ok(/dock full with deliveries coming in/.test(nn.t) && t6.what.includes('dock was full with deliveries coming in'), 't6 should quote the driver note of that day');
const nc = csv(files['complaints.csv']).filter((r) => r.delivery_id === nid);
ok(nc.length >= 2, 'the named delivery should have its complaints');
ok(isBad(nr), 'the named delivery should be Brackenfield on a Tue/Thu');

// holdout: blank in the file, answers follow the patterns
const H = world.holdout.answers;
ok(Object.keys(H).length === 40, 'holdout needs 40 answers');
const mt = JSON.parse(execFileSync(process.execPath, [path.join(HERE, 'make.mjs'), '--truth'], { cwd: HERE }).toString());
for (const [id, v] of Object.entries(H)) {
  const r = D.find((x) => x.delivery_id === id);
  ok(r && !r.status && !r.arrived, `${id} should be blank in the file`);
  ok((isBad(r) || r.postcode_area === 'KB7') === (v === 'late'), `${id}: ${v} does not follow the patterns`);
  ok(mt.holdout[id] === v, `${id}: world.json says ${v}, the generator says ${mt.holdout[id]}`);
}
ok(Object.keys(mt.holdout).length === 40, 'make --truth holdout size differs');

// decoy: the driver with the worst record
const drv = {}; for (const r of delivered) { const k = r.driver; drv[k] ||= { n: 0, l: 0, bn: 0, bl: 0, on: 0, ol: 0 }; drv[k].n++; const L = r.status === 'late'; if (L) drv[k].l++; if (isBad(r)) { drv[k].bn++; if (L) drv[k].bl++; } else { drv[k].on++; if (L) drv[k].ol++; } }
const worst = Object.entries(drv).sort((a, b) => b[1].l / b[1].n - a[1].l / a[1].n)[0];
const others = Object.entries(drv).filter(([k]) => k !== worst[0]);
const oBn = others.reduce((a, [, v]) => a + v.bn, 0); const oBl = others.reduce((a, [, v]) => a + v.bl, 0);
const w = worst[1];
ok(Math.abs(w.bl / w.bn - oBl / oBn) < 0.06, `${worst[0]} at Brackenfield Tue/Thu ${pc(w.bl, w.bn)} vs others ${pc(oBl, oBn)}`);
ok(w.bn / w.n > 0.55, 'the worst driver should mostly work Brackenfield Tue/Thu');
const d1 = world.decoys[0];
ok(d1.what.includes(worst[0]), 'd1 should name the worst driver');
for (const s of [`${w.l} of ${w.n} (${pc(w.l, w.n)})`, `${w.bn} of his ${w.n}`, `${pc(w.bl, w.bn)}`, `${pc(oBl, oBn)}`, `${w.ol} of ${w.on}`]) ok(d1.what.includes(s), `d1 does not say "${s}"`);

ok(mt.late === late.length && mt.bf_tt_late === badLate, 'make --truth late counts differ');
ok(mt.repeat_late.customers === rep && mt.repeat_late.cancelled_orders === cOrders, 'make --truth repeat-late numbers differ');

console.log(JSON.stringify({
  folder: A, files: Object.keys(fa).length, bytes: size, rows: D.length, blank_from: firstBlank, blank_rows: blank.length,
  late: `${late.length} late of ${delivered.length} delivered; Brackenfield Tue/Thu ${badLate} (${pc(badLate, late.length)} of lates), rate there ${pc(badLate, badAll)}, Brackenfield other days ${pc(bfOther.filter((r) => r.status === 'late').length, bfOther.length)}, rest ${pc(restLate, restAll.length)}`,
  late_cells: Object.entries(cell).sort((a, b) => b[1] - a[1]).slice(0, 5),
  loading_notes: `${bay.length} notes, ${new Set(bodies).size} wordings`,
  van: `${worstVan[0]} ${worstVan[1].f}/${worstVan[1].n} failed; rest ${restFailed}/${restF.length}; next ${second[0]} ${second[1].f}/${second[1].n}; notes ${vanNotes.length}`,
  kb7: `${kbLate.length}/${kb.length} late, min drive ${minDrive}, earliest ${earliest}, by depot ${JSON.stringify(kbDep)}`,
  repeat: `${rep} customers with 2+ lates, ${repCancel} cancelled later, ${cOrders} orders £${int(Math.round(cValue))}; cancel rate after two lates ${pc(cOrders, afterTwo.length)} vs ${pc(baseC, baseN)}`,
  named: nr, named_note: nn && nn.t,
  decoy: `${worst[0]}: ${w.l}/${w.n} overall, ${w.bl}/${w.bn} at BF Tue/Thu vs others there ${oBl}/${oBn}, elsewhere ${w.ol}/${w.on}`,
}, null, 2));
if (fails.length) { console.log('\nFAIL'); for (const f of fails) console.log(' - ' + f); process.exit(1); }
console.log('\nPASS ops-deliveries');
