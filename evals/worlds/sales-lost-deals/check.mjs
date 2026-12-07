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
const fails = [];
const ok = [];
const expect = (cond, msg) => (cond ? ok.push(msg) : fails.push(msg));

function gen() {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'world-sales-')), 'out');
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
const GIVEAWAY = /planted|truth|decoy|holdout|lost because|loss pattern|reasons? we lose|why we lose|risk factor/i;
const leaks = fa.filter((f) => GIVEAWAY.test(f) || GIVEAWAY.test(fs.readFileSync(path.join(A, f), 'utf8')));
expect(leaks.length === 0, `no give-away words in names or contents${leaks.length ? ': ' + leaks.join(', ') : ''}`);

// ---------- 2. read the folder like an analyst ----------
function parseCSV(text) {
  const rows = [];
  for (const line of text.trim().split('\n')) {
    const cells = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { cells.push(cur); cur = ''; } else cur += ch;
    }
    cells.push(cur); rows.push(cells);
  }
  const [h, ...r] = rows;
  return r.map((c) => Object.fromEntries(h.map((k, i) => [k, c[i]])));
}
const crm = parseCSV(fs.readFileSync(path.join(A, 'crm.csv'), 'utf8'));
const notes = {};
for (const f of fs.readdirSync(path.join(A, 'calls')).sort()) {
  const m = f.match(/^(\d{4}-\d{2}-\d{2})_(D-\d+)\.txt$/);
  if (!m) { fails.push('odd file name ' + f); continue; }
  (notes[m[2]] ||= []).push({ date: m[1], text: fs.readFileSync(path.join(A, 'calls', f), 'utf8') });
}
const sentences = (t) => t.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
const PRICE = /(\$|\bprices?\b|\bpricing\b|\bcosts?\b|discount|\bquote\b|cheap|how much|per seat|per user|run us)/i;
const NEG_PRICE = /\b(no|not|didn'?t|held off|parked)\b/i;
const SENIOR = /\b(owner|co-owner|GM|CFO|COO|VP of Operations|president|managing director)\b/i;
const DECIDES = /(signs|final say|final call|\bDM\b|decision maker|approves|budget owner|decides)/i;
const NEG_DM = /(\?|not sure|unclear|no idea|don'?t know|need to|find out|tbd)/i;
const ORB = /orbe?line/i;
const SENT = /(\bsent\b|\bemailed\b|fwd'?d|forwarded|\bshared\b|got our)/i;
const SECDOC = /(secur|infosec|SOC ?2)/i;
const lab = {};
for (const [id, list] of Object.entries(notes)) {
  list.sort((a, b) => a.date.localeCompare(b.date));
  const first = sentences(list[0].text);
  const firstTwo = list.slice(0, 2).flatMap((n) => sentences(n.text));
  const all = list.flatMap((n) => sentences(n.text));
  lab[id] = {
    pe: first.some((s) => PRICE.test(s) && !NEG_PRICE.test(s)) ? 1 : 0,
    nodm: firstTwo.some((s) => SENIOR.test(s) && DECIDES.test(s) && !NEG_DM.test(s)) ? 0 : 1,
    orb: all.some((s) => ORB.test(s)) ? 1 : 0,
    sec: all.some((s) => SENT.test(s) && SECDOC.test(s)) ? 1 : 0,
  };
  lab[id].signs = lab[id].pe + lab[id].nodm + (lab[id].orb && !lab[id].sec ? 1 : 0);
}
const closed = crm.filter((r) => r.status === 'won' || r.status === 'lost');
const rate = (rows) => `${rows.filter((r) => r.status === 'lost').length} of ${rows.length}`;
const L = (r) => lab[r.deal_id];
const nums = {
  t1: [rate(closed.filter((r) => L(r).pe)), rate(closed.filter((r) => !L(r).pe))],
  t2: [rate(closed.filter((r) => L(r).nodm)), rate(closed.filter((r) => !L(r).nodm))],
  t3: [rate(closed.filter((r) => L(r).orb && !L(r).sec)), rate(closed.filter((r) => L(r).orb && L(r).sec))],
  t5: [rate(closed.filter((r) => L(r).signs === 0)), rate(closed.filter((r) => L(r).signs >= 2))],
};
const byAmt = closed.slice().sort((a, b) => +b.amount - +a.amount);
const half = Math.floor(byAmt.length / 2);
const mon = closed.filter((r) => new Date(r.demo_date + 'T00:00:00Z').getUTCDay() === 1);
const notMon = closed.filter((r) => new Date(r.demo_date + 'T00:00:00Z').getUTCDay() !== 1);
nums.d1 = [rate(byAmt.slice(0, 5)), rate(byAmt.slice(0, half)), rate(byAmt.slice(half))];
nums.d2 = [rate(mon), rate(notMon), `${mon.filter((r) => r.status === 'lost' && L(r).signs >= 1).length} of ${mon.filter((r) => r.status === 'lost').length}`];
const yFiles = Object.entries(notes).filter(([, l]) => l.some((n) => n.date === '2026-11-17'));
expect(yFiles.length === 1, 'exactly one call is dated 2026-11-17 (yesterday)');
const yId = yFiles[0][0];
nums.t4 = [yId];
expect(lab[yId].signs === 3, `yesterday's deal ${yId} shows all three signs`);
expect(crm.find((r) => r.deal_id === yId).status === 'open', "yesterday's deal is open in the CSV");

// ---------- 3. world.json says the same numbers ----------
for (const [id, list] of Object.entries(nums)) {
  const item = world.truth.find((t) => t.id === id) || world.decoys.find((d) => d.id === id);
  expect(!!item, `world.json has ${id}`);
  if (item) for (const s of list) expect(item.what.includes(s), `${id}.what contains "${s}"`);
}

// ---------- 4. the held-back results ----------
const held = world.holdout.answers;
const ids = Object.keys(held);
expect(ids.length === 10, 'holdout has 10 deals');
expect(ids.every((id) => crm.find((r) => r.deal_id === id)?.status === 'open'), 'every held-back deal shows as open in crm.csv');
const lastClosed = closed.map((r) => r.close_date).sort().pop();
expect(ids.every((id) => crm.find((r) => r.deal_id === id).created > closed.map((r) => r.created).sort().pop()), 'held-back deals are newer than every closed deal in crm.csv');
for (const k of [1, 2]) {
  const hit = ids.filter((id) => (lab[id].signs >= k ? 'lost' : 'won') === held[id]).length;
  expect(hit >= 8, `rule "lost if ${k}+ signs" (learned from the closed deals) calls ${hit} of 10 held-back deals`);
}
void lastClosed;

// ---------- 5. agrees with make.mjs --truth ----------
const mt = JSON.parse(execFileSync(process.execPath, [path.join(here, 'make.mjs'), '--truth'], { encoding: 'utf8' }));
const mism = Object.keys(mt.labels).filter((id) => ['pe', 'nodm', 'orb', 'sec'].some((k) => mt.labels[id][k] !== lab[id][k]));
expect(mism.length === 0, `reading the notes gives the same per-deal signs as the generator${mism.length ? ': ' + mism.join(', ') : ''}`);
expect(JSON.stringify(mt.held) === JSON.stringify(Object.fromEntries(Object.keys(mt.held).map((k) => [k, held[k]]))), 'holdout answers match make.mjs --truth');
expect(mt.yesterday.deal === yId, 'yesterday deal matches make.mjs --truth');

function cleanup(dir) {
  for (const f of walk(dir)) fs.unlinkSync(path.join(dir, f));
  const dirs = [];
  (function list(d) { dirs.push(d); for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) list(path.join(d, e.name)); })(path.dirname(dir));
  for (const d of dirs.reverse()) fs.rmdirSync(d);
}
cleanup(A); cleanup(B);
console.log(JSON.stringify({ world: world.id, files: fa.length, kb: +(bytes / 1024).toFixed(1), numbers: nums }, null, 1));
for (const m of ok) console.log('ok   ' + m);
for (const m of fails) console.log('FAIL ' + m);
console.log(fails.length ? `\n${fails.length} check(s) failed` : `\nall ${ok.length} checks passed`);
process.exit(fails.length ? 1 : 0);
