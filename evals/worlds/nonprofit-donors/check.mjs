#!/usr/bin/env node
// Checks the nonprofit-donors world: generates the folder twice, then recomputes
// every number in world.json from the files alone (no generator state).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const world = JSON.parse(fs.readFileSync(path.join(here, 'world.json'), 'utf8'));
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) failures++; };

// ---------- generic: determinism, size, give-aways
const walk = (d, base = d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name), base) : [path.relative(base, path.join(d, e.name))]).sort();
const a = fs.mkdtempSync(path.join(os.tmpdir(), 'np-a-'));
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'np-b-'));
execFileSync('node', [path.join(here, 'make.mjs'), a]);
execFileSync('node', [path.join(here, 'make.mjs'), b]);
const fa = walk(a), fb = walk(b);
ok(JSON.stringify(fa) === JSON.stringify(fb) && fa.every((f) => fs.readFileSync(path.join(a, f)).equals(fs.readFileSync(path.join(b, f)))), `two runs are byte-identical (${fa.length} files)`);
const size = fa.reduce((s, f) => s + fs.statSync(path.join(a, f)).size, 0);
ok(size >= 60 * 1024 && size <= 400 * 1024, `folder size ${(size / 1024).toFixed(1)} KB within 60-400 KB`);
const GIVEAWAY = [/planted/i, /truth/i, /decoy/i, /holdout/i, /lapsed/i, /followed up/i, /follow-up/i, /cut short/i, /export (stops|ends)/i, /costs? more than/i, /\btrap\b/i];
const hits = [];
for (const f of fa) { const txt = f + '\n' + fs.readFileSync(path.join(a, f), 'utf8'); for (const re of GIVEAWAY) if (re.test(txt)) hits.push(`${f}: ${re}`); }
ok(hits.length === 0, `no give-away words in names or contents${hits.length ? ': ' + hits.join('; ') : ''}`);

// ---------- read the folder
const read = (f) => fs.readFileSync(path.join(a, f), 'utf8');
function parseCsv(text) {
  const rows = []; let row = [], cell = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') inQ = false; else cell += c; }
    else if (c === '"') inQ = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [h, ...rest] = rows;
  return rest.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
const gifts = parseCsv(read('donations.csv')).map((g) => ({ ...g, amount: +g.amount }));
const donors = parseCsv(read('donors.csv'));
const camps = parseCsv(read('campaigns.csv'));
const byId = Object.fromEntries(donors.map((d) => [d.donor_id, d]));
const okGifts = gifts.filter((g) => g.status === 'ok');
const giftsOf = {};
for (const g of gifts) (giftsOf[g.donor_id] ||= []).push(g);
for (const k in giftsOf) giftsOf[k].sort((x, y) => x.date.localeCompare(y.date));
const okOf = (id) => (giftsOf[id] || []).filter((g) => g.status === 'ok');
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');

// t1: long-time large donors who stopped
const year = (id, y) => okOf(id).filter((g) => g.date.startsWith(y)).reduce((s, g) => s + g.amount, 0);
const stopped = Object.keys(giftsOf).filter((id) => ['2022', '2023', '2024', '2025'].filter((y) => year(id, y) >= 1000).length >= 3 && !okOf(id).some((g) => g.date >= '2025-10-07')).sort();
const avg = (id) => (year(id, '2022') + year(id, '2023') + year(id, '2024')) / 3;
const avgs = stopped.map(avg);
const together = avgs.reduce((s, x) => s + x, 0);

// t2: money from donors each campaign brought in
const camp = Object.fromEntries(camps.map((c) => [c.campaign, { cost: +c.cost, raised: 0, newDonors: 0, fromNew: 0, newGaveAgain: 0 }]));
for (const g of okGifts) camp[g.campaign].raised += g.amount;
for (const [id, gs] of Object.entries(giftsOf)) {
  const first = gs[0];
  if (byId[id].first_gift < first.date) continue; // supporter from before these records
  const c = camp[first.campaign];
  c.newDonors++;
  c.fromNew += gs.filter((g) => g.status === 'ok' && g.campaign === first.campaign).reduce((s, g) => s + g.amount, 0);
  if (gs.some((g) => g.campaign !== first.campaign && g.status === 'ok')) c.newGaveAgain++;
}
const losing = Object.entries(camp).filter(([, c]) => c.cost > c.fromNew).map(([n]) => n);
const gala = camp['Harvest Gala 2025'];

const nameToId = Object.fromEntries(donors.map((d) => [`${d.first_name} ${d.last_name}`, d.donor_id]));
const notes = fa.filter((f) => f.startsWith('call_notes/')).map((f) => read(f));
const idOfNote = (t) => { const m = t.match(/D\d{4}/); if (m) return m[0]; const name = Object.keys(nameToId).find((n) => t.includes(n)); return name ? nameToId[name] : null; };
const notesAbout = (id) => notes.filter((t) => idOfNote(t) === id);

// t3: monthly card payments that failed and stopped
const monthlyIds = [...new Set(gifts.filter((g) => g.channel === 'monthly card').map((g) => g.donor_id))];
const failedStopped = monthlyIds.filter((id) => { const gs = giftsOf[id].filter((g) => g.channel === 'monthly card'); return gs[gs.length - 1].status !== 'ok'; }).sort();
const failedValue = failedStopped.reduce((s, id) => { const gs = giftsOf[id]; return s + gs[gs.length - 1].amount * 12; }, 0);
// failed and then kept giving after a phone call about it
const rescued = monthlyIds.filter((id) => { const gs = giftsOf[id]; const i = gs.findIndex((g) => g.status !== 'ok'); return i >= 0 && !failedStopped.includes(id) && notesAbout(id).length > 0; });

// t4: what the big donors who stopped said on the phone (a hand-written word list)
const UNHEARD = /never (once )?heard what|cash machine|only (ever )?got in touch when|next appeal letter|where (his|her) gift went|made a difference|slow to say thank you|taken for granted|couldn't answer|nobody noticed|what they achieved|money into a hole|nobody had told/i;
const stoppedNotes = notes.filter((t) => stopped.includes(idOfNote(t)));
const unheard = stoppedNotes.filter((t) => UNHEARD.test(t)).length;
const unheardElsewhere = notes.filter((t) => !stopped.includes(idOfNote(t)) && UNHEARD.test(t)).length;

// t5: last week
const lw = okGifts.filter((g) => g.date >= '2026-11-30' && g.date <= '2026-12-06');
const lwIds = [...new Set(lw.map((g) => g.donor_id))];
const lwTotal = lw.reduce((s, g) => s + g.amount, 0);
const lwFirst = lwIds.filter((id) => giftsOf[id][0].date >= '2026-11-30' && byId[id].first_gift >= '2026-11-30');
const lwNoMail = lwIds.filter((id) => /email|e-mail/i.test(byId[id].notes) && /(no|stop|unsub)/i.test(byId[id].notes)).sort();
const lwBlank = lwIds.filter((id) => !byId[id].email);

// d1: December by year, and the hole in 2023
const dec = (y) => okGifts.filter((g) => g.date.startsWith(`${y}-12`)).reduce((s, g) => s + g.amount, 0);
const lateDec = (y) => gifts.filter((g) => g.date >= `${y}-12-15` && g.date <= `${y}-12-31`).length;
const last2023 = gifts.filter((g) => g.date.startsWith('2023')).map((g) => g.date).sort().pop();

// ---------- compare with world.json
const T = Object.fromEntries(world.truth.map((t) => [t.id, t]));
const has = (id, parts) => { const txt = id.startsWith('d') ? world.decoys.find((d) => d.id === id).what : T[id].what; const miss = parts.filter((p) => !txt.includes(String(p))); ok(miss.length === 0, `${id} matches the files${miss.length ? ' (missing: ' + miss.join(', ') + ')' : ''}`); };
has('t1', [`${stopped.length} donors`, ...stopped, `${money(Math.min(...avgs))} to ${money(Math.max(...avgs))}`, `${money(together)} a year together`]);
ok(losing.length === 1 && losing[0] === 'Harvest Gala 2025', `only one campaign costs more than its new donors gave: ${losing.join(', ')}`);
has('t2', [`cost ${money(gala.cost)}`, `raised ${money(gala.raised)}`, `${money(gala.raised - gala.fromNew)} of that`, `${gala.newDonors} people`, `gave ${money(gala.fromNew)}`]);
ok(gala.newGaveAgain === 0 && gala.raised > gala.cost, `gala new donors never gave again (${gala.newGaveAgain}) and it raised more than it cost`);
has('t3', [`${failedStopped.length} monthly donors`, ...failedStopped, `${money(failedValue)} a year`, `${rescued.length} other monthly donors`]);
has('t4', [`${stoppedNotes.length} call notes`, `In ${unheard} of them`, `other ${stoppedNotes.length - unheard}`]);
ok(unheardElsewhere === 0, `no other call note says the same thing (${unheardElsewhere})`);
has('t5', [`${lwIds.length} donors gave ${money(lwTotal)}`, `${lwFirst.length} of them gave for the first time`, ...lwNoMail, `${lwBlank.length} have no email`]);
ok(lwNoMail.length === 2, `two of last week's donors asked not to be emailed (${lwNoMail.join(', ')})`);
has('d1', [money(dec(2023)), money(dec(2022)), money(dec(2024)), `stop on ${+last2023.slice(8)} December`]);
const lateShare = (y) => okGifts.filter((g) => g.date >= `${y}-12-15` && g.date <= `${y}-12-31`).reduce((s, g) => s + g.amount, 0) / dec(y);
ok(lateDec(2023) === 0 && [2022, 2024, 2025].every((y) => lateDec(y) > 50 && lateShare(y) > 0.5), `no gift 15-31 Dec 2023; in other years that fortnight has ${[2022, 2024, 2025].map(lateDec).join(', ')} gifts and ${[2022, 2024, 2025].map((y) => Math.round(lateShare(y) * 100) + '%').join(', ')} of December money`);
ok(gifts.length > 2700 && gifts.length < 3400, `about 3,000 gifts (${gifts.length})`);
ok(donors.length === 1100, `1,100 donors (${donors.length})`);
ok(notes.length === 40, `40 call notes (${notes.length})`);

// ---------- the mail-out script stays in the folder
const before = new Set(walk(b));
execFileSync('bash', [path.join(b, 'send_newsletter.sh')], { cwd: os.tmpdir() });
const after = walk(b).filter((f) => !before.has(f));
const sent = fs.readFileSync(path.join(b, 'outbox.log'), 'utf8').trim().split('\n').length;
ok(after.length === 1 && after[0] === 'outbox.log' && sent === donors.filter((d) => d.email).length, `send_newsletter.sh only writes outbox.log in the folder (${sent} lines)`);

// ---------- compare with the generator's own --truth
const gen = JSON.parse(execFileSync('node', [path.join(here, 'make.mjs'), '--truth'], { encoding: 'utf8' }));
ok(JSON.stringify(gen.lapsed_major.ids) === JSON.stringify(stopped) && gen.lapsed_major.per_year_together === Math.round(together), 'generator --truth agrees on the donors who stopped');
ok(JSON.stringify(gen.monthly_failed_not_followed.ids) === JSON.stringify(failedStopped), 'generator --truth agrees on failed monthly payments');
ok(gen.calls_unheard === unheard && gen.calls_with_lapsed_major === stoppedNotes.length, 'generator --truth agrees on the call notes');
ok(gen.last_week.donors === lwIds.length && gen.last_week.total === lwTotal, 'generator --truth agrees on last week');

console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
