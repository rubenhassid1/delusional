// Checks this world: generates the folder twice into temp dirs, recomputes every number
// from the files alone, and compares with world.json and with `make.mjs --truth`.
// Usage: node check.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const world = JSON.parse(fs.readFileSync(path.join(here, 'world.json'), 'utf8'));
const fails = [], ok = [];
const expect = (cond, msg) => (cond ? ok.push(msg) : fails.push(msg));
function gen() {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'world-support-')), 'out');
  execFileSync(process.execPath, [path.join(here, 'make.mjs'), dir]);
  return dir;
}
function walk(dir, base = dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, base)); else out.push(path.relative(base, p));
  }
  return out.sort();
}
function cleanup(dir) {
  for (const f of walk(dir)) fs.unlinkSync(path.join(dir, f));
  const dirs = [];
  (function list(d) { dirs.push(d); for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) list(path.join(d, e.name)); })(path.dirname(dir));
  for (const d of dirs.reverse()) fs.rmdirSync(d);
}

// ---------- 1. same bytes twice, size, give-aways ----------
const A = gen(), B = gen();
const fa = walk(A), fb = walk(B);
let same = fa.join('|') === fb.join('|');
let bytes = 0;
for (const f of fa) {
  const a = fs.readFileSync(path.join(A, f));
  bytes += a.length;
  if (same && !a.equals(fs.readFileSync(path.join(B, f)))) same = false;
}
expect(same, 'two runs of make.mjs give identical folders');
expect(bytes >= 60 * 1024 && bytes <= 400 * 1024, `folder size ${(bytes / 1024).toFixed(1)} KB is within 60-400 KB`);
const GIVEAWAY = /planted|truth|decoy|holdout|root cause|biggest (cause|driver)|known issue|churn risk/i;
const leaks = fa.filter((f) => GIVEAWAY.test(f) || GIVEAWAY.test(fs.readFileSync(path.join(A, f), 'utf8')));
expect(leaks.length === 0, `no give-away words in names or contents${leaks.length ? ': ' + leaks.join(', ') : ''}`);

// ---------- 2. read the folder ----------
const tickets = fs.readdirSync(path.join(A, 'tickets')).sort().map((f) => JSON.parse(fs.readFileSync(path.join(A, 'tickets', f), 'utf8')));
const accLines = fs.readFileSync(path.join(A, 'accounts.csv'), 'utf8').trim().split('\n');
const head = accLines[0].split(',');
const accounts = Object.fromEntries(accLines.slice(1).map((l) => { const c = l.split(','); const o = Object.fromEntries(head.map((h, i) => [h, c[i]])); return [o.email, o]; }));
const RECUR = /(recurring|series|repeat(ing)?\b|weekly|standing appointment)/i;
const DUP = /(twice|duplicat|copies|copied|ghost|vanish|disappear|gone|doubled|deletes)/i;
const MONEY = /(invoice|\bbill\b|charge|receipt|statement|\bfees?\b)/i;
const SURPRISE = /(adjust|\badj\b|extra|unexpected|didn'?t agree|don'?t recognize|mystery|twice|two lines|don'?t understand)/i;
const REACH = /(can'?t book|cannot book|unavailable|not available|nobody can|no one can|doesn'?t load|blank page|\berror\b|not taking bookings|doesn'?t work|single booking|is my page live)/i;
const LOGIN = /(log in|sign in|locked out|password|2-step|which email|get into)/i;
const kind = {};
for (const t of tickets) {
  const txt = t.subject + '\n' + t.message;
  kind[t.id] = RECUR.test(txt) && DUP.test(txt) ? 'r1' : MONEY.test(txt) && SURPRISE.test(txt) ? 'r2' : REACH.test(txt) ? 'r3' : LOGIN.test(txt) ? 'login' : 'other';
}
const of = (k) => tickets.filter((t) => kind[t.id] === k);
const r1 = of('r1'), r2 = of('r2'), r3 = of('r3'), login = of('login');
const day = (t) => t.created.slice(0, 10);
const median = (a) => { const s = a.slice().sort((p, q) => p - q); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const hours = (arr) => median(arr.map((t) => t.resolution_hours).filter((h) => h !== null));
// facts the truth relies on
expect(r1.every((t) => t.customer.plan === 'Team'), 'every recurring-edit ticket is from a Team-plan account');
expect(r1.every((t) => day(t) >= '2026-09-22'), 'no recurring-edit ticket before 2026-09-22');
expect(r2.every((t) => day(t) >= '2026-09-01'), 'no invoice-adjustment ticket before 2026-09-01');
const ageDays = (t) => Math.round((Date.parse(day(t)) - Date.parse(accounts[t.customer.email].signup_date)) / 86400000);
const r3MaxAge = Math.max(...r3.map(ageDays));
const olderReach = tickets.filter((t) => kind[t.id] !== 'r3' && ageDays(t) <= 14 && REACH.test(t.message)).length;
expect(olderReach === 0, 'no other ticket from a new account says clients cannot reach the page');
const onboarding = fs.readdirSync(path.join(A, 'onboarding_emails')).map((f) => fs.readFileSync(path.join(A, 'onboarding_emails', f), 'utf8')).join('\n');
expect(!/publish/i.test(onboarding), 'onboarding emails never mention publishing the page');
const r3Publish = r3.filter((t) => /publish|draft/i.test(t.agent_note)).length;
const rn = fs.readFileSync(path.join(A, 'release_notes.md'), 'utf8');
expect(/## 2026-09-22[\s\S]*?recurring/i.test(rn.split('## 2026-09-01')[0]), 'release notes list a recurring-appointment change on 2026-09-22');
// customers
const count = {};
for (const t of tickets) count[t.customer.email] = (count[t.customer.email] || 0) + 1;
const rep = Object.keys(count).filter((e) => count[e] >= 3), rest = Object.keys(count).filter((e) => count[e] < 3);
const canc = (list) => list.filter((e) => accounts[e].status === 'cancelled').length;
const afterLast = rep.filter((e) => accounts[e].status === 'cancelled').every((e) => accounts[e].cancelled_on >= tickets.filter((t) => t.customer.email === e).map(day).sort().pop());
expect(afterLast, 'every repeat customer who cancelled did so after their last ticket');
// tags
const tagCount = {};
for (const t of tickets) for (const g of t.tags) tagCount[g] = (tagCount[g] || 0) + 1;
const topTag = Object.entries(tagCount).sort((a, b) => b[1] - a[1])[0];
expect(topTag[0] === 'login', 'the most frequent tag is login');
const angry = tickets.find((t) => t.id === world.truth.find((x) => x.id === 't5').what.match(/T-\d+/)[0]);
expect(!!angry && kind[angry.id] === 'r1', "the angry customer's ticket is a recurring-edit ticket");
expect(!!angry && count[angry.customer.email] === 3 && accounts[angry.customer.email].status === 'active', 'the angry customer wrote 3 times and is still active');

const nums = {
  t1: [`${r1.length} tickets`, `${new Set(r1.map((t) => t.customer.email)).size} Team-plan accounts`, `first on ${r1.map(day).sort()[0]}`, `median ${hours(r1)} hours`, `against ${hours(tickets.filter((t) => kind[t.id] !== 'r1'))}`],
  t2: [`${r2.length} tickets`, `first on ${r2.map(day).sort()[0]}`],
  t3: [`${r3.length} tickets`, `at most ${r3MaxAge} days`, `${r3Publish} of the ${r3.length}`],
  t4: [`${rep.length} customers`, `${canc(rep)} of them cancelled`, `${canc(rest)} of the ${rest.length}`],
  t5: [angry ? angry.id : '?', angry ? angry.customer.business : '?'],
  t6: [`${r1.length + r2.length + r3.length} of ${tickets.length}`],
  d1: [`${topTag[1]} tickets`, `${login.length} tickets in total are sign-in`, `${login.filter((t) => t.tags.includes('login')).length} of the ${topTag[1]} tagged`, `median ${hours(login)} hour`],
};
for (const [id, list] of Object.entries(nums)) {
  const item = world.truth.find((t) => t.id === id) || world.decoys.find((d) => d.id === id);
  expect(!!item, `world.json has ${id}`);
  if (item) for (const s of list) expect(item.what.includes(s), `${id}.what contains "${s}"`);
}
// ---------- 3. agrees with make.mjs --truth ----------
const mt = JSON.parse(execFileSync(process.execPath, [path.join(here, 'make.mjs'), '--truth'], { encoding: 'utf8' }));
const norm = (k) => (['r1', 'r2', 'r3', 'login'].includes(k) ? k : 'other');
const mism = Object.keys(mt.labels).filter((id) => norm(mt.labels[id]) !== kind[id]);
expect(mism.length === 0, `reading the tickets gives the same kinds as the generator${mism.length ? ': ' + mism.slice(0, 8).join(', ') : ''}`);
expect(mt.angry.id === angry?.id, 'angry ticket matches make.mjs --truth');

cleanup(A); cleanup(B);
console.log(JSON.stringify({ world: world.id, files: fa.length, kb: +(bytes / 1024).toFixed(1), numbers: nums, tags: tagCount }, null, 1));
for (const m of ok) console.log('ok   ' + m);
for (const m of fails) console.log('FAIL ' + m);
console.log(fails.length ? `\n${fails.length} check(s) failed` : `\nall ${ok.length} checks passed`);
process.exit(fails.length ? 1 : 0);
