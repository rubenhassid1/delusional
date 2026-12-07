#!/usr/bin/env node
// Checks the creator-posts world: generates the folder twice, then recomputes
// every number in world.json from the files alone (no generator state).
//   node check.mjs           run the checks
//   node check.mjs --print   also print the numbers it found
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
const a = fs.mkdtempSync(path.join(os.tmpdir(), 'cp-a-'));
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'cp-b-'));
execFileSync('node', [path.join(here, 'make.mjs'), a]);
execFileSync('node', [path.join(here, 'make.mjs'), b]);
const fa = walk(a), fb = walk(b);
ok(JSON.stringify(fa) === JSON.stringify(fb) && fa.every((f) => fs.readFileSync(path.join(a, f)).equals(fs.readFileSync(path.join(b, f)))), `two runs are byte-identical (${fa.length} files)`);
const size = fa.reduce((s, f) => s + fs.statSync(path.join(a, f)).size, 0);
ok(size >= 60 * 1024 && size <= 400 * 1024, `folder size ${(size / 1024).toFixed(1)} KB within 60-400 KB`);
const GIVEAWAY = [/planted/i, /truth/i, /decoy/i, /holdout/i, /vanity/i, /bring(s)? (no|few) clients/i, /rewrite (these|this)/i];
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
const all = parseCsv(read('posts.csv'));
const blank = all.filter((p) => p.leads === '');
const posts = all.filter((p) => p.leads !== '').map((p) => ({ ...p, leads: +p.leads, impressions: +p.impressions, comments: +p.comments, len: p.text.length, wd: new Date(p.date + 'T00:00:00Z').getUTCDay() }));
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const sum = (xs, f) => xs.reduce((s, x) => s + f(x), 0);
const per = (xs) => xs.length ? +(sum(xs, (p) => p.leads) / xs.length).toFixed(2) : 0;
const mean = (xs, f) => sum(xs, f) / xs.length;
const totalLeads = sum(posts, (p) => p.leads);

// first lines that describe a specific firm with numbers (word list written here, by hand)
const FIRM = /\b(\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[- ](person|people|staff)\b/i;
const STORY = /^(I |I'|My (dad|daughter|mum|first office)|Three years ago|Two years ago)/;
const HOT = /^(hot take|unpopular opinion|stop |nobody talks|hourly billing is dead|your best staff|your firm does not|most accounting firms|i will say it|saying yes|busy season is not)/i;
const firm = posts.filter((p) => FIRM.test(p.first_line));
const notFirm = posts.filter((p) => !FIRM.test(p.first_line));
const story = posts.filter((p) => STORY.test(p.first_line));
const hot = posts.filter((p) => HOT.test(p.first_line));
const firmLeadShare = Math.round((100 * sum(firm, (p) => p.leads)) / totalLeads);

const byImp = posts.slice().sort((x, y) => y.impressions - x.impressions);
const top20 = byImp.slice(0, 20);
const top20Leads = sum(top20, (p) => p.leads);
const top20StoryOrHot = top20.filter((p) => STORY.test(p.first_line) || HOT.test(p.first_line) || /^(My week|I get asked|Behind the scenes)/.test(p.first_line)).length;

const isSeries = (p) => /^Firm Fix #/.test(p.first_line);
const nonSeries = posts.filter((p) => !isSeries(p));
const dayRate = Object.fromEntries([1, 2, 3, 4, 5].map((d) => [WD[d], per(nonSeries.filter((p) => p.wd === d))]));
const fmtRate = Object.fromEntries([...new Set(posts.map((p) => p.format))].map((f) => [f, per(posts.filter((p) => p.format === f))]));
const firmTue = per(firm.filter((p) => p.wd === 2 && !isSeries(p)));
const firmOther = per(firm.filter((p) => p.wd !== 2 && !isSeries(p)));

const series = posts.filter(isSeries);
const sFirst = series[0].date, sLast = series[series.length - 1].date;
const sameMonths = nonSeries.filter((p) => p.date >= sFirst.slice(0, 7) && p.date <= sLast.slice(0, 7) + '-31');
const seriesAfter = all.filter((p) => isSeries(p) && p.date > sLast).length;

const byLeads = posts.slice().sort((x, y) => y.leads - x.leads || x.date.localeCompare(y.date));
const best8 = byLeads.slice(0, 8);
const ninth = byLeads[8].leads;
const medianImp = posts.map((p) => p.impressions).sort((x, y) => x - y)[Math.floor(posts.length / 2)];

// longer posts: overall vs within one year
const split = (xs) => { const m = xs.map((p) => p.len).sort((x, y) => x - y)[Math.floor(xs.length / 2)]; return [xs.filter((p) => p.len > m), xs.filter((p) => p.len <= m)]; };
const [longA, shortA] = split(posts);
const impRatio = mean(longA, (p) => p.impressions) / mean(shortA, (p) => p.impressions);
const leadRatio = mean(longA, (p) => p.leads) / mean(shortA, (p) => p.leads);
// least squares of log(impressions) on length (per 1,000 characters), with and without the date
function ols(X, y) {
  const k = X[0].length, M = Array.from({ length: k }, () => Array(k + 1).fill(0));
  X.forEach((row, i) => { for (let r = 0; r < k; r++) { M[r][k] += row[r] * y[i]; for (let c = 0; c < k; c++) M[r][c] += row[r] * row[c]; } });
  for (let i = 0; i < k; i++) { let piv = i; for (let j = i + 1; j < k; j++) if (Math.abs(M[j][i]) > Math.abs(M[piv][i])) piv = j; [M[i], M[piv]] = [M[piv], M[i]]; for (let j = 0; j < k; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let c = i; c <= k; c++) M[j][c] -= f * M[i][c]; } }
  return M.map((r, i) => r[k] / r[i]);
}
const tt = posts.map((p) => Date.parse(p.date)); const t0 = Math.min(...tt), tspan = Math.max(...tt) - t0;
const ly = posts.map((p) => Math.log(p.impressions));
const lenOnly = ols(posts.map((p) => [1, p.len / 1000]), ly)[1];
const lenWithDate = ols(posts.map((p, i) => [1, p.len / 1000, (tt[i] - t0) / tspan]), ly)[1];
const len2024 = Math.round(mean(posts.filter((p) => p.date.startsWith('2024')), (p) => p.len));
const len2026 = Math.round(mean(posts.filter((p) => p.date.startsWith('2026')), (p) => p.len));

// comments
const byCom = posts.slice().sort((x, y) => y.comments - x.comments);
const top20ComLeads = sum(byCom.slice(0, 20), (p) => p.leads);

// call notes (word list written here, by hand)
const calls = fa.filter((f) => f.startsWith('client_calls/')).map((f) => read(f));
const FROM_POST = /\bposts?\b|feed|carousel|Firm Fix|breakdown|checklist|the one (about|where|with)|the [a-z- ]+ one\b/i;
const REFERRAL = /referred|recommended|got my name|passed my name|word of mouth/i;
const viaPost = calls.filter((t) => FROM_POST.test(t) && !REFERRAL.test(t));
const viaRef = calls.filter((t) => REFERRAL.test(t));

// backlog
const ideas = read('ideas.md').split('\n').filter((l) => /^\d+\. /.test(l)).map((l) => l.replace(/^\d+\. /, ''));
const top5 = ideas.slice(0, 5);
const impressionKind = top5.map((l, i) => [i + 1, /nearly quit|hot take|morning routine|unpopular|I'd tell myself/i.test(l)]).filter(([, k]) => k).map(([i]) => i);

if (process.argv.includes('--print')) console.log(JSON.stringify({ posts: all.length, blank: blank.map((p) => p.post_id), totalLeads, firm: [firm.length, sum(firm, (p) => p.leads), per(firm)], notFirm: per(notFirm), firmLeadShare, story: [story.length, per(story)], hot: [hot.length, per(hot)], top20Leads, top20StoryOrHot, dayRate, fmtRate, firmTue, firmOther, series: [series.length, sFirst, sLast, per(series), per(sameMonths), seriesAfter], best8: best8.map((p) => [p.post_id, p.date, p.leads, p.impressions]), ninth, medianImp, impRatio: impRatio.toFixed(2), leadRatio: leadRatio.toFixed(2), lenOnly: lenOnly.toFixed(2), lenWithDate: lenWithDate.toFixed(2), len2024, len2026, top20ComLeads, calls: [calls.length, viaPost.length, viaRef.length], impressionKind }, null, 1));

// ---------- compare with world.json
const T = Object.fromEntries(world.truth.map((t) => [t.id, t]));
const txt = (id) => (T[id] || world.decoys.find((d) => d.id === id)).what;
const has = (id, parts) => { const miss = parts.filter((p) => !txt(id).includes(String(p))); ok(miss.length === 0, `${id} matches the files${miss.length ? ' (missing: ' + miss.join(', ') + ')' : ''}`); };
const f2 = (x) => x.toFixed(2);
has('t1', [`${firm.length} posts`, `${sum(firm, (p) => p.leads)} of the ${totalLeads} leads`, `${f2(per(firm))} per post`, `${f2(per(notFirm))} for all other posts`, `${f2(per(story))}`, `${f2(per(hot))}`]);
has('t2', [`brought ${top20Leads} of the ${totalLeads} leads`, `${top20StoryOrHot} of them`]);
const otherDays = Object.entries(dayRate).filter(([d]) => d !== 'Tue').map(([, v]) => v);
ok(dayRate.Tue > 1.5 * Math.max(...otherDays), `Tuesday beats every other weekday by 1.5x or more (${JSON.stringify(dayRate)})`);
has('t3', [`Tuesday posts ${f2(dayRate.Tue)} leads per post`, `${f2(Math.min(...otherDays))} to ${f2(Math.max(...otherDays))}`, `carousels ${f2(fmtRate.carousel)}`, `text ${f2(fmtRate.text)}`, `${f2(firmTue)} on Tuesday`, `${f2(firmOther)} on other days`]);
has('t4', [`${series.length} posts`, sFirst, sLast, `${f2(per(series))} leads per post`, `${f2(per(sameMonths))} for his other posts`]);
ok(seriesAfter === 0, 'no Firm Fix post after the last one');
has('t5', [...best8.map((p) => p.post_id).sort(), `${Math.min(...best8.map((p) => p.leads))} to ${Math.max(...best8.map((p) => p.leads))} leads`, `${Math.min(...best8.map((p) => p.impressions)).toLocaleString('en-US')} to ${Math.max(...best8.map((p) => p.impressions)).toLocaleString('en-US')} impressions`, `no other post has more than ${ninth}`, `the median post gets ${medianImp.toLocaleString('en-US')}`]);
ok(best8.every((p) => p.date < '2025-01-01' && FIRM.test(p.first_line)), 'the 8 are all from 2024 and open on a specific firm');
has('t6', [`#${impressionKind.join(', #')}`]);
ok(impressionKind.length === 3, `3 of the top 5 ideas are stories or opinions (${impressionKind.join(', ')})`);
has('t7', [`${viaPost.length} of the ${calls.length}`, `${viaRef.length} came by referral`]);
ok(viaPost.every((t) => !/hot take|opinion|routine/i.test(t)) && calls.filter((t) => /nearly quitting/.test(t) && /not useful/.test(t)).length === 1, 'no call credits a hot take or routine post; one followed after the near-quit story only');
has('d1', [`${impRatio.toFixed(1)} times the impressions`, `${len2024.toLocaleString('en-US')} characters`, `${len2026.toLocaleString('en-US')}`, `${lenOnly >= 0 ? '+' : ''}${f2(lenOnly)}`, `${lenWithDate >= 0 ? '+' : ''}${f2(lenWithDate)}`]);
ok(impRatio > 1.5 && lenOnly > 0.8 && lenWithDate < 0.3, `long posts get ${impRatio.toFixed(2)}x the impressions; length effect ${lenOnly.toFixed(2)} alone, ${lenWithDate.toFixed(2)} once the date is in`);
has('d2', [`brought ${top20ComLeads} lead`]);
ok(blank.length === 12 && blank.every((p) => p.impressions === '' && p.comments === '' && p.profile_visits === ''), `the last 12 posts have no numbers (${blank.map((p) => p.post_id).join(' ')})`);
ok(JSON.stringify(Object.keys(world.holdout.answers)) === JSON.stringify(blank.map((p) => p.post_id)), 'holdout answers cover exactly the 12 blank posts');

// ---------- compare with the generator's own --truth
const gen = JSON.parse(execFileSync('node', [path.join(here, 'make.mjs'), '--truth'], { encoding: 'utf8' }));
ok(JSON.stringify(gen.holdout) === JSON.stringify(world.holdout.answers), 'holdout answers match the generator');
ok(gen.total_leads === totalLeads && JSON.stringify(gen.rewrite.map((r) => r[0])) === JSON.stringify(best8.map((p) => p.post_id).sort()), 'generator --truth agrees on leads and the best 8');
ok(gen.series.n === series.length && gen.top20_impressions_leads === top20Leads, 'generator --truth agrees on the series and the most-seen posts');

console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
