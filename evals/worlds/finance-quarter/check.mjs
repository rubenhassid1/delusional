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
const fails = []; const ok = [];
const expect = (cond, msg) => (cond ? ok.push(msg) : fails.push(msg));
const what = (id) => (world.truth.find((t) => t.id === id) || world.decoys.find((t) => t.id === id)).what;
const has = (id, ...strs) => { const w = what(id); const miss = strs.filter((s) => !w.includes(s)); expect(!miss.length, `${id} states ${strs.join(' | ')}${miss.length ? '  (missing: ' + miss.join(' | ') + ')' : ''}`); };

// ---------- generate twice ----------
const gen = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fq-')); execFileSync(process.execPath, [path.join(HERE, 'make.mjs'), d]); return d; };
const walk = (dir, base = dir, out = {}) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, base, out); else out[path.relative(base, p)] = fs.readFileSync(p); } return out; };
const A = gen(); const B = gen();
const fa = walk(A); const fb = walk(B);
expect(Object.keys(fa).length === Object.keys(fb).length && Object.keys(fa).every((k) => fb[k] && Buffer.compare(fa[k], fb[k]) === 0), 'two runs give the same bytes');
const size = Object.values(fa).reduce((s, b) => s + b.length, 0);
expect(size >= 60 * 1024 && size <= 400 * 1024, `folder size ${size} bytes is between 60 KB and 400 KB`);
const banned = /planted|truth|decoy|holdout|overpa|overcharg|over contract|above contract|duplicate|twice|double|shrink|declin/i;
const leaks = Object.entries(fa).filter(([k, v]) => banned.test(k) || banned.test(v.toString('utf8'))).map(([k]) => k);
expect(!leaks.length, `no give-away words in names or contents ${leaks.join(' ')}`);
const T = JSON.parse(execFileSync(process.execPath, [path.join(HERE, 'make.mjs'), '--truth']).toString());

// ---------- parsing ----------
const text = (f) => fa[f].toString('utf8');
function parseCsv(s) {
  const rows = []; let row = []; let cur = ''; let q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"' && s[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else cur += c;
  }
  const [h, ...rest] = rows;
  return rest.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
const cents = (s) => Math.round(parseFloat(s || '0') * 100);
const fmt = (c) => { const s = (Math.abs(c) / 100).toFixed(2); const [i, f] = s.split('.'); return (c < 0 ? '-' : '') + '$' + i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + f; };
const fmt0 = (d) => '$' + d.toLocaleString('en-US');
const ledgerFiles = Object.keys(fa).filter((k) => /ledger_.*\.csv$/.test(k));
expect(ledgerFiles.length === 8 && fa['ledger_q3.csv'], '8 quarters of ledger, the current one is ledger_q3.csv');
const L = ledgerFiles.flatMap((f) => parseCsv(text(f)).map((r) => ({ ...r, f, amt: cents(r.amount), q: (() => { const [y, m] = r.date.split('-').map(Number); return `${y}Q${Math.floor((m - 1) / 3) + 1}`; })() })));
const Q = [...new Set(L.map((l) => l.q))].sort();
expect(Q.length === 8 && Q[7] === '2026Q3', `quarters ${Q[0]} to ${Q[7]}`);
const perFile = ledgerFiles.map((f) => L.filter((l) => l.f === f).length);
expect(perFile.every((n) => n >= 330 && n <= 450), `about 400 lines a quarter (${perFile.join(',')})`);
const sumQ = (f) => Q.map((q) => L.filter((l) => l.q === q && f(l)).reduce((s, l) => s + l.amt, 0));

// ---------- t1: one cost centre keeps growing with the same people ----------
const ccs = [...new Set(L.map((l) => l.cost_centre))];
const hc = parseCsv(text('headcount.csv'));
const growing = ccs.filter((cc) => { const s = sumQ((l) => l.cost_centre === cc && l.amt < 0).map((x) => -x); return s.every((v, i) => i === 0 || v > s[i - 1]) && s[7] > s[0] * 1.25; });
expect(growing.length === 1 && growing[0] === 'CC-DATA', `only one cost centre grows every quarter by a lot (${growing.join(',')})`);
const data = sumQ((l) => l.cost_centre === 'CC-DATA' && l.amt < 0).map((x) => -x);
const dataHc = hc.filter((r) => r.cost_centre === 'CC-DATA').map((r) => +r.headcount);
expect(dataHc.every((h) => h === dataHc[0]), `CC-DATA headcount flat at ${dataHc[0]}`);
const vend = [...new Set(L.filter((l) => l.cost_centre === 'CC-DATA').map((l) => l.counterparty))].map((v) => { const s = sumQ((l) => l.cost_centre === 'CC-DATA' && l.counterparty === v).map((x) => -x); return { v, s, d: s[7] - s[0] }; }).sort((a, b) => b.d - a.d);
expect(vend[0].d + vend[1].d > 0.85 * (data[7] - data[0]), `${vend[0].v} and ${vend[1].v} explain most of the growth`);
has('t1', fmt(data[0]), fmt(data[7]), `${dataHc[0]} `, vend[0].v, vend[1].v, fmt(vend[0].s[0]), fmt(vend[0].s[7]), fmt(vend[1].s[0]), fmt(vend[1].s[7]));

// ---------- t2: flat revenue, two customers moving ----------
const rev = sumQ((l) => l.account === '4000');
expect(Math.max(...rev) / Math.min(...rev) < 1.02, 'revenue moves less than 2% across the 8 quarters');
const custs = [...new Set(L.filter((l) => l.account === '4000').map((l) => l.counterparty))].map((c) => { const s = sumQ((l) => l.account === '4000' && l.counterparty === c); return { c, s, r: s[7] / s[0] }; }).sort((a, b) => a.r - b.r);
const down = custs[0], up = custs[custs.length - 1];
expect(down.s.every((v, i) => i === 0 || v < down.s[i - 1]) && up.s.every((v, i) => i === 0 || v > up.s[i - 1]), `${down.c} falls and ${up.c} rises every quarter`);
has('t2', fmt(rev[0]), fmt(rev[7]), down.c, fmt(down.s[0]), fmt(down.s[7]), up.c, fmt(up.s[0]), fmt(up.s[7]));

// ---------- t3: paid above the contract ----------
const contracts = parseCsv(text('contracts.csv'));
expect(contracts.length === 40, `contracts.csv has 40 parties (${contracts.length})`);
const over = [];
for (const c of contracts.filter((c) => c.type === 'vendor' && c.unit === 'month')) {
  const pays = L.filter((l) => l.counterparty === c.party && l.amt < 0);
  const hi = pays.filter((l) => -l.amt > cents(c.rate));
  if (hi.length) over.push({ v: c.party, n: hi.length, x: hi.reduce((s, l) => s - l.amt - cents(c.rate), 0), from: hi.map((l) => l.q).sort()[0], rate: cents(c.rate), paid: -hi[0].amt });
}
for (const c of contracts.filter((c) => c.type === 'vendor' && c.unit === 'hour')) {
  const bad = L.filter((l) => l.counterparty === c.party && l.amt < 0).filter((l) => { const m = l.note.match(/([\d.]+)\s*h/); return m && Math.abs(-l.amt - Math.round(parseFloat(m[1]) * cents(c.rate))) > 1; });
  expect(!bad.length, `${c.party} is billed at its hourly rate`);
}
for (const c of contracts.filter((c) => c.type === 'customer' && c.unit === 'month')) {
  const bad = L.filter((l) => l.counterparty === c.party && l.account === '4000' && l.amt !== cents(c.rate));
  expect(!bad.length, `${c.party} retainer billed at contract`);
}
expect(over.length === 1, `one vendor paid above its contract (${over.map((o) => o.v).join(',')})`);
const o = over[0];
has('t3', o.v, fmt(o.rate), fmt(o.paid), `${o.n} months`, fmt(o.x));

// ---------- t4: the accrual ----------
const acc = Q.map((q) => L.filter((l) => l.q === q && l.account === '5050'));
expect(acc.slice(0, 7).every((a) => a.length === 1) && acc[7].length === 2 && acc[7][0].amt === acc[7][1].amt, 'one bonus accrual a quarter, two equal ones in 2026Q3');
has('t4', fmt(-acc[7][0].amt));

// ---------- t5: next quarter ----------
const [r0, r1] = T.q4_forecast.revenue_range; const [d0, d1] = T.q4_forecast.data_range;
has('t5', `${fmt0(r0)} and ${fmt0(r1)}`, `${fmt0(d0)} and ${fmt0(d1)}`);
const naiveRev = [rev[7], rev[7] + (rev[7] - rev[3]) / 4, rev.slice(4).reduce((a, b) => a + b, 0) / 4];
const custTrend = custs.reduce((s, c) => s + c.s[7] * Math.pow(c.s[7] / c.s[3], 1 / 4), 0);
naiveRev.push(custTrend);
expect(naiveRev.every((x) => x / 100 >= r0 && x / 100 <= r1), `simple revenue forecasts land in the range (${naiveRev.map((x) => Math.round(x / 100)).join(', ')})`);
const naiveData = [data[7] * data[7] / data[6], data[7] + (data[7] - data[6]), data[7] * Math.pow(data[7] / data[3], 1 / 4)];
expect(naiveData.every((x) => x / 100 >= d0 && x / 100 <= d1), `simple CC-DATA forecasts land in the range (${naiveData.map((x) => Math.round(x / 100)).join(', ')})`);
const hold = world.holdout && world.holdout.answers;
expect(hold && JSON.stringify(hold) === JSON.stringify(T.holdout_oct_2026), 'holdout answers = generator');
const q3acc = {}; for (const l of L.filter((l) => l.q === '2026Q3')) q3acc[l.account] = (q3acc[l.account] || 0) + l.amt;
const top5 = Object.entries(q3acc).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5).map(([a]) => a);
expect(top5.every((a) => Object.keys(hold).some((k) => k.startsWith(a + ' '))), `holdout covers the 5 biggest accounts (${top5.join(',')})`);
for (const k of Object.keys(hold)) { const a = k.split(' ')[0]; const ratio = parseFloat(hold[k]) * 100 * 3 / q3acc[a]; expect(ratio > 0.85 && ratio < 1.2, `October ${k} is in line with Q3 (x3 ratio ${ratio.toFixed(2)})`); }

// ---------- t6: the quarter ----------
const q3 = L.filter((l) => l.q === '2026Q3');
const q3rev = q3.filter((l) => l.amt > 0).reduce((s, l) => s + l.amt, 0);
const q3cost = -q3.filter((l) => l.amt < 0).reduce((s, l) => s + l.amt, 0);
has('t6', fmt(q3rev), fmt(q3cost), fmt(q3rev - q3cost), fmt(q3rev - q3cost - acc[7][0].amt));

// ---------- d1: the big one-off ----------
const big = q3.filter((l) => l.amt < 0 && !['5000', '5010'].includes(l.account)).sort((a, b) => a.amt - b.amt)[0];
const bud = parseCsv(text('budget_2026.csv')).find((b) => b.account === big.account);
expect(bud && cents(bud.q3) >= -big.amt && L.filter((l) => l.counterparty === big.counterparty).length === 1, `${big.counterparty} is one payment, inside its budget line`);
has('d1', fmt(-big.amt), fmt0(+bud.q3));

for (const m of ok) console.log('ok   ' + m);
for (const m of fails) console.log('FAIL ' + m);
console.log(fails.length ? `\n${fails.length} failed` : `\nall ${ok.length} checks pass`);
const rmTree = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) rmTree(p); else fs.unlinkSync(p); } fs.rmdirSync(d); };
for (const d of [A, B]) rmTree(d);
process.exit(fails.length ? 1 : 0);
