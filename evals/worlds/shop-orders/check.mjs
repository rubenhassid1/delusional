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
const gen = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'so-')); execFileSync(process.execPath, [path.join(HERE, 'make.mjs'), d]); return d; };
const walk = (dir, base = dir, out = {}) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, base, out); else out[path.relative(base, p)] = fs.readFileSync(p); } return out; };
const A = gen(); const B = gen();
const fa = walk(A); const fb = walk(B);
expect(Object.keys(fa).length === Object.keys(fb).length && Object.keys(fa).every((k) => fb[k] && Buffer.compare(fa[k], fb[k]) === 0), 'two runs give the same bytes');
const size = Object.values(fa).reduce((s, b) => s + b.length, 0);
expect(size >= 60 * 1024 && size <= 400 * 1024, `folder size ${size} bytes is between 60 KB and 400 KB`);
const banned = /planted|truth|decoy|holdout|leak|los(es|ing) money|unprofitable|return rate|runs small|repeat customer/i;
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
const n = (x) => x.toLocaleString('en-US');
const pct = (a, b) => (a / b * 100).toFixed(1) + '%';
const day = (s) => Math.round(Date.parse(s + 'T00:00:00Z') / 86400000);

const products = Object.fromEntries(parseCsv(text('products.csv')).map((p) => [p.sku, { cost: cents(p.unit_cost), name: p.name }]));
const orders = parseCsv(text('orders.csv')).map((o) => ({ id: o.order_id, d: day(o.date), cust: o.customer_id, sku: o.sku, qty: +o.qty, gross: +o.qty * cents(o.unit_price), disc: cents(o.discount), code: o.discount_code, ch: o.channel, country: o.country }));
for (const o of orders) { o.net = o.gross - o.disc; o.cost = o.qty * products[o.sku].cost; o.refund = 0; }
const byId = new Map(orders.map((o) => [o.id, o]));
const returns = parseCsv(text('returns.csv'));
for (const r of returns) byId.get(r.order_id).refund += cents(r.refund);
const ads = parseCsv(text('ad_spend.csv'));
expect(orders.length >= 2300 && orders.length <= 2800, `about 2,500 orders (${orders.length})`);

// ---------- t1: the paid channel that looks best and loses money ----------
const ch = {};
for (const o of orders) { const c = (ch[o.ch] ||= { orders: 0, gross: 0, disc: 0, net: 0, refunds: 0, cost: 0, spend: 0 }); c.orders++; c.gross += o.gross; c.disc += o.disc; c.net += o.net; c.refunds += o.refund; c.cost += o.cost; }
for (const a of ads) ch[a.channel].spend += cents(a.spend);
for (const c of Object.values(ch)) c.profit = c.net - c.refunds - c.cost - c.spend;
const top = Object.entries(ch).sort((a, b) => b[1].gross - a[1].gross)[0][0];
const s = ch.social_ads;
expect(top === 'social_ads' && Object.values(ch).every((c) => c === s || c.net < s.net), 'social_ads has the most revenue, gross and net');
expect(s.profit < 0 && Object.entries(ch).every(([k, c]) => k === 'social_ads' || c.profit > 0), 'social_ads is the only channel that loses money');
expect(s.profit + orders.filter((o) => o.ch === 'social_ads' && o.refund).reduce((t, o) => t + o.cost, 0) < 0, 'social_ads still loses money if returned stock is resold');
has('t1', fmt(s.gross), fmt(s.disc), fmt(s.refunds), fmt(s.cost), fmt(s.spend), fmt(-s.profit), fmt(ch.search_ads.profit));
expect(s.profit === Math.round(parseFloat(T.channels.social_ads.profit) * 100), 'social profit = generator');

// ---------- t2: the product that comes back ----------
const sk = {};
for (const o of orders) { const x = (sk[o.sku] ||= { n: 0, r: 0 }); x.n++; if (o.refund) x.r++; }
const rates = Object.entries(sk).map(([k, v]) => [k, v.r / v.n]).sort((a, b) => b[1] - a[1]);
const duv = rates[0][0]; const dv = sk[duv];
const oth = orders.filter((o) => o.sku !== duv); const othR = oth.filter((o) => o.refund).length;
expect(duv === 'LIN-DUV-Q' && rates[0][1] > 4 * rates[1][1], `${duv} comes back far more than any other product`);
has('t2', `${dv.r} of ${dv.n}`, pct(dv.r, dv.n), `${othR} of ${n(oth.length)}`, pct(othR, oth.length));

// ---------- t3: why, from the emails only ----------
const emails = Object.keys(fa).filter((k) => k.startsWith('emails/')).map((k) => text(k));
const duvIds = new Set(orders.filter((o) => o.sku === duv).map((o) => o.id));
const aboutDuv = (e) => /duvet|queen|linen cover|bedding/i.test(e) || [...e.matchAll(/\b(1\d{4})\b/g)].some((m) => duvIds.has(m[1]));
const fitRe = /small|short|tight|snug|undersized|not long enough|doesn't cover|does not fit|pokes out|hanging out|sizing|dimensions|measured|shrank|folded|will not go in|barely covers|more like a full|inches across|scrunch|corners|bunches|narrow|under a normal|several inches/i;
const fit = emails.filter((e) => aboutDuv(e) && fitRe.test(e));
expect(fit.length === T.duvet.fit_emails, `emails about the cover's size: ${fit.length} = generator ${T.duvet.fit_emails}`);
const firstWords = new Set(fit.map((e) => (e.match(fitRe) || [''])[0].toLowerCase()));
expect(firstWords.size >= 10, `said in many wordings (${firstWords.size} different trigger words)`);
expect(!returns.some((r) => fitRe.test(r.reason)), 'the returns file never gives the size as a reason');
has('t3', `${fit.length} `);

// ---------- t4: the code ----------
const ty = orders.filter((o) => o.code === 'THANKYOU30');
const tyCust = new Set(ty.map((o) => o.cust)).size;
const tyDisc = ty.reduce((t, o) => t + o.disc, 0);
const intended = (emails.find((e) => /THANKYOU30/.test(e) && /signed up/.test(e)) || '').match(/the (\d+) of you/);
const late = ty.filter((o) => o.d >= day('2026-08-27')).length;
expect(intended && +intended[1] === 35, 'the founder email says it was for 35 people');
has('t4', `${ty.length} orders`, `${tyCust} different customers`, fmt(tyDisc), '35', `${late} `);

// ---------- t5: repeat buyers ----------
const per = new Map();
for (const o of orders) per.set(o.cust, (per.get(o.cust) || []).concat(o));
const gp = (o) => o.net - o.refund - o.cost;
let all = 0, rep = 0, nRep = 0;
for (const os of per.values()) { const g = os.reduce((t, o) => t + gp(o), 0); all += g; if (os.length >= 2) { rep += g; nRep++; } }
has('t5', `${nRep} of ${n(per.size)}`, pct(nRep, per.size), pct(rep, all), fmt(rep), fmt(all));

// ---------- t6: this week ----------
const last = Math.max(...orders.map((o) => o.d));
const wk = (end) => orders.filter((o) => o.d > end - 7 && o.d <= end);
const w0 = wk(last), w1 = wk(last - 7);
const sum = (os) => os.reduce((t, o) => t + o.net, 0);
expect(new Date(last * 86400000).getUTCDay() === 0, 'data ends on a Sunday');
has('t6', `${w0.length} orders`, fmt(sum(w0)), `${w1.length} orders`, fmt(sum(w1)));

// ---------- d1: the holiday week ----------
const hw = day('2026-06-29');
const inW = (start, f) => orders.filter((o) => o.d >= start && o.d < start + 7 && f(o)).length;
const us = (st) => inW(st, (o) => o.country === 'US'); const nus = (st) => inW(st, (o) => o.country !== 'US');
const weeks = []; for (let st = day('2026-05-04'); st <= last - 6; st += 7) weeks.push(inW(st, () => true));
expect(Math.min(...weeks) === inW(hw, () => true), 'the week of Jun 29 is the lowest week');
expect(nus(hw) >= Math.min(nus(hw - 7), nus(hw + 7)), 'orders from outside the US did not drop that week');
has('d1', `${inW(hw, () => true)} orders`, `${inW(hw - 7, () => true)}`, `US orders ${us(hw)}`, `${us(hw - 7)} and ${us(hw + 7)}`, `${nus(hw)}`);

for (const m of ok) console.log('ok   ' + m);
for (const m of fails) console.log('FAIL ' + m);
console.log(fails.length ? `\n${fails.length} failed` : `\nall ${ok.length} checks pass`);
const rmTree = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) rmTree(p); else fs.unlinkSync(p); } fs.rmdirSync(d); };
for (const d of [A, B]) rmTree(d);
process.exit(fails.length ? 1 : 0);
