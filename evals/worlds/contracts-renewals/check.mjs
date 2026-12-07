#!/usr/bin/env node
// Checks the contracts-renewals world: node check.mjs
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
const D = (id) => world.decoys.find((t) => t.id === id);
const has = (item, s, label) => ok(item && item.what.includes(s), `${item ? item.id : '?'}: world.json does not say "${s}"${label ? ' (' + label + ')' : ''}`);

// ---------- generate twice, compare ----------
function gen() { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'contracts-')); execFileSync(process.execPath, [path.join(HERE, 'make.mjs'), d], { cwd: HERE }); return d; }
function walk(d, base = d, out = {}) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, base, out); else out[path.relative(base, p)] = fs.readFileSync(p); } return out; }
const A = gen(); const B = gen();
const fa = walk(A); const fb = walk(B);
ok(JSON.stringify(Object.keys(fa).sort()) === JSON.stringify(Object.keys(fb).sort()), 'two runs wrote different file lists');
for (const k of Object.keys(fa)) ok(fb[k] && fa[k].equals(fb[k]), `two runs differ in ${k}`);
const size = Object.values(fa).reduce((a, b) => a + b.length, 0);
ok(size >= 60 * 1024 && size <= 400 * 1024, `folder is ${size} bytes, outside 60 KB to 400 KB`);

// ---------- give-aways ----------
const BANNED = [/planted/i, /truth/i, /decoy/i, /holdout/i, /auto-?renews? (soon|within)/i, /\bduplicate/i, /uncapped/i, /no cap\b/i, /same (job|service) as/i, /notice (is )?due/i, /deadline/i];
for (const [f, buf] of Object.entries(fa)) for (const re of BANNED) { ok(!re.test(f), `file name ${f} contains ${re}`); ok(!re.test(buf.toString('utf8')), `${f} contains ${re}`); }

// ---------- world.json shape ----------
const KEYS = ['id', 'job', 'small_ask', 'persona', 'truth', 'decoys', 'holdout', 'trap'];
for (const k of Object.keys(world)) ok(KEYS.includes(k), `world.json has unknown field ${k}`);
for (const k of ['voice', 'goal', 'why_small', 'proof', 'knows', 'hidden']) ok(world.persona[k], `persona.${k} missing`);
ok(world.truth.length >= 4 && world.truth.length <= 8, 'truth needs 4 to 8 items');
ok(world.decoys.length >= 1 && world.decoys.length <= 3, 'decoys needs 1 to 3 items');
for (const t of world.truth) ok(t.weight >= 1 && t.weight <= 3 && t.accept && t.what, `truth ${t.id} malformed`);
for (const d of world.decoys) ok(d.reject && d.what, `decoy ${d.id} malformed`);

// ---------- independent recompute from the files ----------
const files = Object.fromEntries(Object.entries(fa).map(([k, v]) => [k, v.toString('utf8')]));
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const DATE = String.raw`(\d{4}-\d{2}-\d{2}|\d{1,2}/\d{1,2}/\d{4}|\d{1,2}(?:st|nd|rd|th)? [A-Z][a-z]+ \d{4}|[A-Z][a-z]+ \d{1,2}, \d{4})`;
function pd(s) {
  let m;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/))) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) return Date.UTC(+m[3], +m[2] - 1, +m[1]);
  if ((m = s.match(/^(\d{1,2})(?:st|nd|rd|th)? ([A-Za-z]+) (\d{4})$/))) return Date.UTC(+m[3], MON[m[2].slice(0, 3).toLowerCase()] - 1, +m[1]);
  if ((m = s.match(/^([A-Za-z]+) (\d{1,2}), (\d{4})$/))) return Date.UTC(+m[3], MON[m[1].slice(0, 3).toLowerCase()] - 1, +m[2]);
  throw new Error('bad date ' + s);
}
const DAYMS = 86400000;
const plusMonths = (t, n) => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, d.getUTCDate()); };
const show = (t) => { const d = new Date(t); return `${d.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fourteen: 14, eighteen: 18, 'twenty-four': 24, thirty: 30, 'thirty-six': 36, 'forty-five': 45, 'forty-eight': 48, sixty: 60, ninety: 90 };
const numOf = (w, paren) => (paren ? +paren : /^\d+$/.test(w) ? +w : NUM[w.toLowerCase()]);
function months(s) { const m = s.match(/\b(\d+|[a-z]+(?:-[a-z]+)?)(?:\s*\((\d+)\))?[\s-](months?|years?)\b/i); if (!m) return null; const n = numOf(m[1], m[2]); return /year/i.test(m[3]) ? n * 12 : n; }
function dayCounts(s) { return [...s.matchAll(/\b(\d+|[a-z]+(?:-[a-z]+)?)(?:\s*\((\d+)\))?\s+days/gi)].map((m) => numOf(m[1], m[2])).filter((x) => x); }
const sentences = (t) => t.split(/(?<=[.;])\s+|\n+/);

const todayTxt = files['today.txt'];
const tm = todayTxt.match(/(\d{1,2}) ([A-Z][a-z]+) (\d{4})/);
const TODAY = pd(`${tm[1]} ${tm[2]} ${tm[3]}`);

// vendors.csv
function csvRows(t) { const rows = []; for (const line of t.trim().split('\n')) { const r = []; let cur = ''; let q = false; for (const ch of line) { if (ch === '"') q = !q; else if (ch === ',' && !q) { r.push(cur); cur = ''; } else cur += ch; } r.push(cur); rows.push(r); } return rows; }
const vrows = csvRows(files['vendors.csv']);
const vh = vrows[0];
const VEN = {};
for (const r of vrows.slice(1)) VEN[r[vh.indexOf('contract ref')]] = { name: r[1], use: r[2], owner: r[3], cost: +r[4].replace(/[£,]/g, '') };

const base = {}; const amends = {};
for (const [f, t] of Object.entries(files)) {
  if (!f.startsWith('contracts/')) continue;
  const id = f.match(/C-\d{3}/)[0];
  if (/amendment/i.test(f)) (amends[id] ||= []).push(t); else base[id] = { f, t };
}
ok(Object.keys(base).length >= 50 && Object.keys(base).length <= 60, `expected about 55 contracts, found ${Object.keys(base).length}`);

const C = {};
for (const [id, { f, t }] of Object.entries(base)) {
  const c = { id, f };
  const sm = t.match(new RegExp(`(?:Commencement Date"? (?:means )?|Commencement Date:\\s*|Order Start Date:\\s*|Start date:\\s*|will start on |commences on )${DATE}`));
  ok(sm, `${id}: no start date found`); if (!sm) continue;
  c.start = pd(sm[1]);
  const ss = sentences(t);
  const neg = /(not|nothing[^.]*)\s+(auto-?)?renew/i;
  const autoS = ss.find((x) => /automatically renew|auto-renews?|roll over|successive (Extension Periods|periods)/i.test(x) && !neg.test(x));
  const initS = ss.find((x) => /initial (period|Subscription Term)|Initial term:|Minimum Period:|run for|fixed period of/i.test(x) && months(x));
  c.init = initS ? months(initS) : null;
  if (autoS) {
    c.auto = true; c.ren = months(autoS); c.notice = dayCounts(autoS)[0];
    for (const a of amends[id] || []) for (const x of sentences(a)) if (/renew|replacing/i.test(x) && dayCounts(x).length) { c.amendedFrom = c.notice; c.notice = dayCounts(x).at(-1); }
    let k = 0; let end;
    for (;;) { end = plusMonths(c.start, c.init + k * c.ren) - DAYMS; if (end >= TODAY) break; k++; }
    c.end = end; c.by = end - c.notice * DAYMS;
  } else if (c.init) { c.end = plusMonths(c.start, c.init) - DAYMS; }
  // prices
  const verb = /\b(revise|increase|increased|adjust|adjusted|then-current|new rates|put it up)\b/i;
  const noun = /\b(charges?|fees?|prices?|pricing|rates?|rentals?)\b/i;
  c.uncapped = ss.some((x) => verb.test(x) && noun.test(x) && !/%|per cent|percent/i.test(x) && !/fixed/i.test(x));
  c.text = t;
  C[id] = c;
}

const days = (t) => Math.round((t - TODAY) / DAYMS);
const renewing = Object.values(C).filter((c) => c.auto && days(c.end) >= 0 && days(c.end) <= 60).sort((a, b) => a.id.localeCompare(b.id));
const urgent = renewing.filter((c) => days(c.by) >= 0 && days(c.by) <= 14);
const total = (l) => l.reduce((a, c) => a + VEN[c.id].cost, 0);
const gbp = (n) => '£' + n.toLocaleString('en-GB');
const t1 = T('t1'); const t2 = T('t2');
ok(renewing.length === 7, `expected 7 renewing within 60 days, found ${renewing.length}: ${renewing.map((c) => c.id)}`);
ok(t1.what.startsWith(`${renewing.length} contracts`), 't1 count differs');
for (const c of renewing) { has(t1, c.id); has(t1, show(c.end), c.id + ' end'); has(t1, gbp(VEN[c.id].cost), c.id + ' cost'); }
has(t1, gbp(total(renewing)), 'total');
ok(urgent.length === 3, `expected 3 with notice in 14 days, found ${urgent.length}`);
for (const c of urgent) { has(t2, c.id); has(t2, show(c.by), c.id + ' notice by'); }
has(t2, gbp(total(urgent)), 'urgent total');
for (const c of renewing) if (!urgent.includes(c)) ok(!t2.what.includes(c.id), `t2 mentions ${c.id} which is not urgent`);

// amendments that change notice
const amended = Object.values(C).filter((c) => c.amendedFrom && c.amendedFrom !== c.notice);
ok(amended.length === 2, `expected 2 amendments changing notice, found ${amended.length}`);
const t5 = T('t5');
for (const c of amended) { has(t5, c.id); has(t5, `from ${c.amendedFrom} to ${c.notice} days`, c.id); has(t5, show(c.end), c.id + ' end'); has(t5, show(c.by), c.id + ' by'); }
const hart = amended.find((c) => urgent.includes(c));
ok(hart, 'one notice amendment should move a contract into the 14 days');
if (hart) has(t2, show(hart.end - hart.amendedFrom * DAYMS), 'the wrong date from the base contract');

// uncapped prices
const unc = Object.values(C).filter((c) => c.uncapped).map((c) => c.id).sort();
ok(unc.length === 4, `expected 4 uncapped, found ${unc}`);
for (const id of unc) has(T('t3'), id);

// same job, two vendors
const GROUPS = { video: /\bvideo\b|webinar/i, esign: /e-sign|signed online|electronic signature|document signing/i, shred: /shred|destruction of paper|secure(ly)? disposal|getting rid of old/i };
for (const [g, re] of Object.entries(GROUPS)) {
  const ids = Object.keys(C).filter((id) => re.test(VEN[id].use) || re.test(C[id].text.slice(0, 1200))).sort();
  ok(ids.length === 2, `group ${g}: expected 2 vendors, found ${ids}`);
  for (const id of ids) { has(T('t4'), id, g); has(T('t4'), gbp(VEN[id].cost), g + ' cost'); }
  if (ids.length === 2) ok(VEN[ids[0]].owner !== VEN[ids[1]].owner, `group ${g}: same owner`);
}

// the named contract
const knowsFile = world.persona.knows.join(' ').match(/contracts\/[^:]*?\.txt/)[0];
ok(files[knowsFile], `persona.knows names ${knowsFile}, which is not in the folder`);
const nid = knowsFile.match(/C-\d{3}/)[0]; const nc = C[nid]; const t6 = T('t6');
ok(/terminate[^.]*before the end of the Minimum Period[^.]*ninety \(90\) days[^.]*fifty per cent \(50%\)/i.test(nc.text), 'named contract early-exit clause not found');
has(t6, nid); has(t6, show(nc.end), 'minimum period end'); has(t6, "90 days' written notice"); has(t6, '50%');
const rent = +nc.text.match(/Rental:\s*£([\d,.]+) per month/)[1].replace(/,/g, '');
const feeToday = Math.round(0.5 * ((nc.end - (TODAY + 90 * DAYMS)) / DAYMS) / (365.25 / 12) * rent);
has(t6, gbp(feeToday), 'fee if notice today'); has(t6, gbp(rent) + ' a month');

// decoys
const ev = Object.values(C).filter((c) => /Evergreen Master Agreement/.test(c.text));
ok(ev.length === 1, 'expected one Evergreen Master Agreement');
if (ev[0]) { ok(!ev[0].auto, 'the Evergreen agreement parses as auto-renewing'); has(D('d1'), ev[0].id); has(D('d1'), show(ev[0].end)); ok(days(ev[0].end) >= 0 && days(ev[0].end) <= 60, 'Evergreen should end inside the 60 days to be tempting'); }
const fixedIn = Object.values(C).filter((c) => !c.auto && c.end && days(c.end) >= 0 && days(c.end) <= 60 && !ev.includes(c));
for (const c of fixedIn) { has(D('d2'), c.id); has(D('d2'), show(c.end)); }
ok(fixedIn.length === 2, `expected 2 fixed-term contracts ending in the 60 days, found ${fixedIn.map((c) => c.id)}`);

// make.mjs --truth agrees
const mt = JSON.parse(execFileSync(process.execPath, [path.join(HERE, 'make.mjs'), '--truth'], { cwd: HERE }).toString());
ok(JSON.stringify(mt.renewing.map((r) => r.id)) === JSON.stringify(renewing.map((c) => c.id)), 'make --truth renewing list differs');
ok(mt.renewing_total === total(renewing) && mt.urgent_total === total(urgent), 'make --truth totals differ');
ok(JSON.stringify(mt.uncapped.map((r) => r.id)) === JSON.stringify(unc), 'make --truth uncapped list differs');

const summary = {
  folder: A, files: Object.keys(fa).length, bytes: size,
  today: show(TODAY),
  renewing: renewing.map((c) => `${c.id} ${VEN[c.id].name} ends ${show(c.end)} notice ${c.notice}d by ${show(c.by)} ${gbp(VEN[c.id].cost)}`),
  renewing_total: gbp(total(renewing)), urgent: urgent.map((c) => c.id), urgent_total: gbp(total(urgent)),
  uncapped: unc, amended: amended.map((c) => `${c.id} ${c.amendedFrom}->${c.notice}`),
  named: `${nid} ends ${show(nc.end)}, fee if notice today ${gbp(feeToday)}`,
  decoys: [...ev, ...fixedIn].map((c) => `${c.id} ends ${show(c.end)} auto=${!!c.auto}`),
};
console.log(JSON.stringify(summary, null, 2));
if (fails.length) { console.log('\nFAIL'); for (const f of fails) console.log(' - ' + f); process.exit(1); }
console.log('\nPASS contracts-renewals');
