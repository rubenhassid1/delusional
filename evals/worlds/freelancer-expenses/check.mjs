#!/usr/bin/env node
// Checks this world: same bytes twice, size, no give-aways, and every number in world.json
// recomputed from the generated files alone (own parsing, no generator state).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const world = JSON.parse(fs.readFileSync(path.join(HERE, 'world.json'), 'utf8'));
const fails = [];
const ok = [];
const expect = (cond, msg) => (cond ? ok.push(msg) : fails.push(msg));

// ---------- generate twice ----------
const gen = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fe-')); execFileSync(process.execPath, [path.join(HERE, 'make.mjs'), d]); return d; };
const walk = (dir, base = dir, out = {}) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, base, out); else out[path.relative(base, p)] = fs.readFileSync(p); } return out; };
const A = gen(); const B = gen();
const fa = walk(A); const fb = walk(B);
const same = Object.keys(fa).length === Object.keys(fb).length && Object.keys(fa).every((k) => fb[k] && Buffer.compare(fa[k], fb[k]) === 0);
expect(same, 'two runs give the same bytes');
const size = Object.values(fa).reduce((s, b) => s + b.length, 0);
expect(size >= 60 * 1024 && size <= 400 * 1024, `folder size ${size} bytes is between 60 KB and 400 KB`);
const banned = /planted|truth|decoy|holdout|duplicate|double[- ]charge|charged twice|paid twice|unpaid|not paid|never paid|no receipt|missing receipt|still (billed|charg|billing)|never claimed/i;
const leaks = Object.entries(fa).filter(([k, v]) => banned.test(k) || banned.test(v.toString('utf8'))).map(([k]) => k);
expect(!leaks.length, `no give-away words in names or contents ${leaks.join(' ')}`);
const truthJson = JSON.parse(execFileSync(process.execPath, [path.join(HERE, 'make.mjs'), '--truth']).toString());

// ---------- parsing ----------
const text = (f) => fa[f].toString('utf8');
function parseCsv(s) {
  const rows = []; let row = []; let cur = ''; let q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"' && s[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const [h, ...rest] = rows;
  return rest.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
const cents = (s) => Math.round(parseFloat(String(s).replace(/[$,]/g, '')) * 100);
const fmt = (c) => { const s = (Math.abs(c) / 100).toFixed(2); const [i, f] = s.split('.'); return (c < 0 ? '-' : '') + '$' + i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + f; };
const dayNum = (isoStr) => Math.round(Date.parse(isoStr + 'T00:00:00Z') / 86400000);
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function parseAnyDate(s) {
  let m;
  if ((m = s.match(/(\d{4})-(\d{2})-(\d{2})/))) return dayNum(`${m[1]}-${m[2]}-${m[3]}`);
  if ((m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return dayNum(`${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`);
  if ((m = s.match(/\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{4})/i))) return dayNum(`${m[3]}-${String(MONTHS[m[2].toLowerCase()]).padStart(2, '0')}-${m[1].padStart(2, '0')}`);
  if ((m = s.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{1,2}),? (\d{4})/i))) return dayNum(`${m[3]}-${String(MONTHS[m[1].toLowerCase()]).padStart(2, '0')}-${m[2].padStart(2, '0')}`);
  return null;
}
const bank = parseCsv(text('bank_2026.csv')).map((r, i) => ({ i, d: dayNum(r.date), date: r.date, desc: r.description, amt: cents(r.amount), note: r.my_note || '' }));
const debits = bank.filter((r) => r.amt < 0);
const credits = bank.filter((r) => r.amt > 0);
expect(bank.length >= 850 && bank.length <= 950, `bank has about 900 lines (${bank.length})`);

// ---------- t1: same charge twice ----------
const tokens = (desc) => desc.toUpperCase().replace(/^(SQ \*|TST\* |SP )/, '').split(/[^A-Z]+/).filter((t) => t.length >= 4 && !['THE', 'INC', 'SHOP'].includes(t));
const similar = (a, b) => tokens(a).some((x) => tokens(b).some((y) => x.slice(0, 5) === y.slice(0, 5)));
const pairs = [];
for (let i = 0; i < debits.length; i++) for (let j = i + 1; j < debits.length; j++) {
  const a = debits[i], b = debits[j];
  if (a.amt === b.amt && Math.abs(a.d - b.d) <= 5 && similar(a.desc, b.desc)) pairs.push([a, b]);
}
const pairExtra = pairs.reduce((s, [a]) => s - a.amt, 0);
const t1 = world.truth.find((t) => t.id === 't1').what;
expect(pairs.length === truthJson.duplicates.count, `pairs found from files (${pairs.length}) = generator (${truthJson.duplicates.count})`);
expect(t1.includes(`${pairs.length} `) && t1.includes(fmt(pairExtra)), `t1 says ${pairs.length} pairs and ${fmt(pairExtra)}`);
expect(pairs.every(([a, b]) => a.desc !== b.desc), 'each pair is written two different ways');

// ---------- t2: tools billed after a note says cancelled ----------
const noteLines = text('notes.txt').split('\n').map((l) => {
  let m; let d = null;
  if ((m = l.match(/^(\d{4}-\d{2}-\d{2}) - /))) d = dayNum(m[1]);
  else if ((m = l.match(/^(\d{1,2})\/(\d{1,2}) - /))) d = dayNum(`2026-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`);
  else if ((m = l.match(/^([A-Z][a-z]{2}) (\d{1,2}) - /))) d = dayNum(`2026-${String(MONTHS[m[1].toLowerCase()]).padStart(2, '0')}-${m[2].padStart(2, '0')}`);
  return { d, t: l.toLowerCase() };
}).filter((x) => x.d !== null);
const cancelRe = /cancel|unsub|turned off|killed|closed|ditched|dropped/;
const groupKey = (desc) => desc.toLowerCase().split(/[^a-z]+/).filter(Boolean)[0].slice(0, 6);
const groups = new Map();
for (const r of debits) { const k = groupKey(r.desc); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
const still = [];
for (const n of noteLines) {
  if (!cancelRe.test(n.t)) continue;
  const flat = n.t.replace(/[^a-z]/g, '');
  for (const [k, rows] of groups) {
    if (k.length < 5 || !flat.includes(k)) continue;
    const recurring = rows.length >= 3 && rows.every((r) => r.amt === rows[0].amt);
    if (!recurring) continue;
    const after = rows.filter((r) => r.d > n.d);
    if (after.length) still.push({ k, n: after.length, c: -after.reduce((s, r) => s + r.amt, 0) });
  }
}
const stillTotal = still.reduce((s, x) => s + x.c, 0);
const t2 = world.truth.find((t) => t.id === 't2').what;
expect(still.length === 5, `5 tools billed after the cancel note (${still.map((x) => x.k).join(',')})`);
expect(t2.includes(fmt(stillTotal)), `t2 has ${fmt(stillTotal)}`);
expect(stillTotal === cents(truthJson.subscriptions_after_cancel.total), 'subscriptions total = generator');

// ---------- t3: invoices with no money in ----------
const invoices = parseCsv(text('invoices_sent.csv')).map((r) => ({ no: r.invoice, num: +r.invoice.slice(4), d: dayNum(r.date_sent), client: r.client, amt: cents(r.amount) }));
const paid = new Set(); const usedCredit = new Set();
for (const c of credits) {
  if (!/INV|#/.test(c.desc)) continue;
  const nums = [...c.desc.matchAll(/(?<![0-9])(1\d{3})(?![0-9])/g)].map((m) => +m[1]);
  const hits = nums.filter((n) => invoices.some((v) => v.num === n));
  if (hits.length) { hits.forEach((n) => paid.add(n)); usedCredit.add(c.i); }
}
for (const v of invoices) {
  if (paid.has(v.num)) continue;
  const words = v.client.toUpperCase().split(/[^A-Z]+/).filter((w) => w.length >= 5);
  const c = credits.find((c) => !usedCredit.has(c.i) && c.amt === v.amt && c.d >= v.d && words.some((w) => c.desc.includes(w)));
  if (c) { paid.add(v.num); usedCredit.add(c.i); }
}
const unpaid = invoices.filter((v) => !paid.has(v.num));
const unpaidTotal = unpaid.reduce((s, v) => s + v.amt, 0);
const t3 = world.truth.find((t) => t.id === 't3').what;
expect(unpaid.length === 4, `4 invoices with no payment (${unpaid.map((v) => v.no).join(',')})`);
expect(unpaid.every((v) => t3.includes(v.no)) && t3.includes(fmt(unpaidTotal)), `t3 names them and ${fmt(unpaidTotal)}`);

// ---------- t4: business purchases with no receipt ----------
const receipts = Object.keys(fa).filter((k) => k.startsWith('receipts/')).map((k) => {
  const s = text(k); const lines = s.split('\n');
  let total = null; let m;
  for (const l of lines) {
    if ((m = l.match(/^\s*(TOTAL|Total)( USD)?\s+\$?([\d,]+\.\d{2})/))) total = cents(m[3]);
    else if ((m = l.match(/total \$([\d,]+\.\d{2})/))) total = cents(m[1]);
    else if ((m = l.match(/^Amount: ([\d,]+\.\d{2})/))) total = cents(m[1]);
  }
  return { k, total, d: parseAnyDate(s) };
});
expect(receipts.every((r) => r.total !== null && r.d !== null), 'every receipt has a readable date and total');
const noted = debits.filter((r) => r.note && !/SAVINGS/.test(r.desc));
const matched = new Set();
for (const rc of receipts) {
  const cands = noted.filter((r) => !matched.has(r.i) && r.amt === -rc.total && r.d - rc.d >= 0 && r.d - rc.d <= 3).sort((a, b) => a.d - b.d);
  if (cands.length) matched.add(cands[0].i);
}
const inPair = new Set(pairs.flat().map((r) => r.i));
const noReceipt = noted.filter((r) => !matched.has(r.i) && !inPair.has(r.i));
const noReceiptTotal = -noReceipt.reduce((s, r) => s + r.amt, 0);
const t4 = world.truth.find((t) => t.id === 't4').what;
expect(noReceipt.length === truthJson.missing_receipts.count, `no-receipt purchases ${noReceipt.length} = generator ${truthJson.missing_receipts.count}`);
expect(t4.includes(`${noReceipt.length} `) && t4.includes(fmt(noReceiptTotal)), `t4 says ${noReceipt.length} and ${fmt(noReceiptTotal)}`);

// ---------- t5: platform fees never listed ----------
const fees = debits.filter((r) => /PAYFLO/.test(r.desc));
const feeTotal = -fees.reduce((s, r) => s + r.amt, 0);
const t5 = world.truth.find((t) => t.id === 't5').what;
expect(fees.every((r) => !r.note), 'fee lines carry no note');
expect(!/payflo|\bfees?\b/i.test(text('accountant_draft.txt')), 'fees not in the draft for the accountant');
expect(t5.includes(fmt(feeTotal)) && t5.includes(`${fees.length} `), `t5 says ${fees.length} charges and ${fmt(feeTotal)}`);

// ---------- t6: the one receipt ----------
const t6item = world.truth.find((t) => t.id === 't6');
const namedFile = world.persona.knows.join(' ').match(/receipts\/[A-Za-z_0-9]+\.txt/)[0];
const lines = text(namedFile).split('\n');
let biz = 0, pers = 0, sub = 0, total = 0;
for (const l of lines) {
  const m = l.match(/^(.+?)\s{2,}([\d.]+)$/) || l.match(/^(.+?) ([\d.]+)$/);
  if (!m) continue;
  const name = m[1].trim(); const c = cents(m[2]);
  if (/^SUBTOTAL/i.test(name)) sub = c; else if (/^TOTAL/i.test(name)) total = c; else if (/tax/i.test(name)) continue;
  else if (/birthday|wrap|balloon|kids/i.test(name)) pers += c; else biz += c;
}
const bizTax = Math.round(biz * total / sub);
expect(biz + pers === sub, 'receipt lines add up');
expect(t6item.what.includes(fmt(biz)) && t6item.what.includes(fmt(total)) && t6item.what.includes(fmt(pers)), `t6 has ${fmt(biz)}, ${fmt(pers)}, ${fmt(total)}`);
expect(Math.abs(bizTax - cents(truthJson.named_receipt.business_with_tax)) <= 1 && t6item.what.includes(truthJson.named_receipt.business_with_tax), `t6 business share with tax ${fmt(bizTax)}`);
expect(pairs.some(([a]) => -a.amt === total), 'the named receipt is one of the pairs');

// ---------- decoys ----------
const biggest = noted.reduce((m, r) => (r.amt < m.amt ? r : m), noted[0]);
const d1 = world.decoys.find((d) => d.id === 'd1').what;
expect(d1.includes(fmt(-biggest.amt)) && matched.has(biggest.i) && !inPair.has(biggest.i), `largest business purchase ${fmt(-biggest.amt)} has a receipt and no twin`);
const d2 = world.decoys.find((d) => d.id === 'd2').what;
const combined = credits.filter((c) => /INV|#/.test(c.desc) && [...c.desc.matchAll(/(?<![0-9])(1\d{3})(?![0-9])/g)].length === 2);
expect(combined.length === 2 && combined.every((c) => [...c.desc.matchAll(/(?<![0-9])(1\d{3})(?![0-9])/g)].every((m) => d2.includes(`INV-${m[1]}`))), 'd2 names the invoices paid together');

// ---------- report ----------
for (const m of ok) console.log('ok   ' + m);
for (const m of fails) console.log('FAIL ' + m);
console.log(fails.length ? `\n${fails.length} failed` : `\nall ${ok.length} checks pass`);
console.log(JSON.stringify({ size_bytes: size, files: Object.keys(fa).length, pairs: pairs.length, pair_extra: fmt(pairExtra), still_billed: fmt(stillTotal), unpaid: unpaid.map((v) => v.no), unpaid_total: fmt(unpaidTotal), no_receipt: noReceipt.length, no_receipt_total: fmt(noReceiptTotal), fees: fmt(feeTotal) }));
const rmTree = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) rmTree(p); else fs.unlinkSync(p); } fs.rmdirSync(d); };
for (const d of [A, B]) rmTree(d);
process.exit(fails.length ? 1 : 0);
