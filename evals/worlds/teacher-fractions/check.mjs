#!/usr/bin/env node
// Checks the teacher-fractions world: generates the folder twice, then recomputes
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
const a = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-a-'));
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-b-'));
execFileSync('node', [path.join(here, 'make.mjs'), a]);
execFileSync('node', [path.join(here, 'make.mjs'), b]);
const fa = walk(a), fb = walk(b);
ok(JSON.stringify(fa) === JSON.stringify(fb) && fa.every((f) => fs.readFileSync(path.join(a, f)).equals(fs.readFileSync(path.join(b, f)))), `two runs are byte-identical (${fa.length} files)`);
const size = fa.reduce((s, f) => s + fs.statSync(path.join(a, f)).size, 0);
ok(size >= 60 * 1024 && size <= 400 * 1024, `folder size ${(size / 1024).toFixed(1)} KB within 60-400 KB`);
const GIVEAWAY = [/planted/i, /truth/i, /decoy/i, /holdout/i, /misconception/i, /fell behind/i, /ambiguous/i, /already (know|get)/i];
const hits = [];
for (const f of fa) { const txt = f + '\n' + fs.readFileSync(path.join(a, f), 'utf8'); for (const re of GIVEAWAY) if (re.test(txt)) hits.push(`${f}: ${re}`); }
ok(hits.length === 0, `no give-away words in names or contents${hits.length ? ': ' + hits.join('; ') : ''}`);

// ---------- read the folder
const read = (f) => fs.readFileSync(path.join(a, f), 'utf8');
const norm = (t) => t.replace(/\s+/g, ' ').trim().replace(/\s*\/\s*/g, '/');
const TOKEN = /(\d+[ \t]+\d+[ \t]*\/[ \t]*\d+|\d+[ \t]*\/[ \t]*\d+|\d+)/g;
const HEADER = /^\s*(?:(?:q|question|no)\.?\s*(\d{1,2})\b|(\d{1,2})\s*[).:](?!\d))/i;

// marking key from the test paper
const paper = read('fractions_test.txt');
const keyPart = paper.split(/Marking key/i)[1];
const KEY = {};
for (const line of keyPart.split('\n')) {
  const m = line.match(/^(\d{1,2})\.\s+(.*)$/);
  if (m) KEY[+m[1]] = (m[2].match(TOKEN) || []).map(norm);
}
ok(Object.keys(KEY).length === 12, 'marking key has 12 answers');

const kids = {};
for (const f of fa.filter((f) => f.startsWith('tests/'))) {
  const [, cls, name] = path.basename(f, '.txt').match(/^(\w+)_(\w+)$/);
  const ans = {};
  let cur = null;
  for (const line of read(f).split('\n')) {
    if (/^(how did you find|my thoughts|reflection)/i.test(line.trim())) { cur = null; continue; }
    const h = line.match(HEADER);
    if (h) { cur = +(h[1] || h[2]); ans[cur] = []; continue; }
    if (cur) ans[cur].push(line);
  }
  const final = {};
  for (let n = 1; n <= 12; n++) {
    const block = (ans[n] || []).join('\n');
    const toks = block.match(TOKEN);
    final[n] = toks ? norm(toks[toks.length - 1]) : null;
  }
  kids[name] = { cls, final };
}
const names = Object.keys(kids);
ok(names.length === 85, `85 tests read (${names.length})`);

// wrong answers per question, against the key
const wrong = {};
for (let n = 1; n <= 12; n++) wrong[n] = names.filter((k) => !KEY[n].includes(kids[k].final[n])).length;
const most = Object.entries(wrong).sort((x, y) => y[1] - x[1])[0];

// the three wrong ideas: the wrong answer each produces, worked out here by hand
const SIG = { 1: ['1/5'], 4: ['3/8'], 8: ['1/3'], 2: ['2/5'], 5: ['3/9'], 11: ['2/1', '2'], 6: ['5/4'], 10: ['4'] };
const count = (k, qs) => qs.filter((n) => SIG[n].includes(kids[k].final[n])).length;
const groupAdd = names.filter((k) => count(k, [2, 5, 11]) >= 2).sort();
const groupBig = names.filter((k) => count(k, [1, 4, 8]) >= 2).sort();
const groupMixed = names.filter((k) => count(k, [6, 10]) === 2).sort();
const q9half = names.filter((k) => kids[k].final[9] === '1/2').length;
const q3right = names.filter((k) => KEY[3].includes(kids[k].final[3])).length;
const q12right = names.filter((k) => KEY[12].includes(kids[k].final[12])).length;

// grades
const csv = (f) => read(f).trim().split('\n').slice(1).map((l) => l.split(','));
const avg = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const rowMean = (r) => avg(r.slice(2).filter((x) => x !== '').map(Number));
const g1 = Object.fromEntries(csv('grades_term1.csv').map((r) => [r[0], rowMean(r)]));
const g2rows = csv('grades_term2.csv');
const diffs = g2rows.map((r) => [r[0], rowMean(r) - g1[r[0]]]).sort((x, y) => x[1] - y[1]);
const bigDrops = diffs.filter(([, d]) => d <= -4);
const restWorst = diffs.find(([, d]) => d > -4)[1];
const classAvg = (cls, from, to) => { const v = []; for (const r of g2rows) if (r[1] === cls) for (let w = from; w <= to; w++) if (r[w + 1] !== '') v.push(+r[w + 1]); return avg(v).toFixed(1); };
// week the gap opens: first week 6C sits 2+ marks under the other two classes
const weeks = g2rows[0].length - 2;
let gapWeek = null;
for (let w = 1; w <= weeks; w++) { const c = +classAvg('6C', w, w), o = (+classAvg('6A', w, w) + +classAvg('6B', w, w)) / 2; if (gapWeek === null && o - c >= 2) gapWeek = w; }

// plan
const plan = read('lesson_plan_next_3_weeks.md');
const weekRows = plan.split(/^## /m).slice(1).map((sec) => sec.split('\n').filter((l) => /^\| (Mon|Tue|Wed|Thu|Fri) /.test(l)));
const eqLessons = weekRows.slice(0, 2).flat().filter((l) => /equivalen|simplif|simplest/i.test(l)).length;
const totalLessons = weekRows.flat().length;
const coversCompare = /compar|which is bigger|ordering|put in order/i.test(plan);
const coversMixed = /mixed|improper/i.test(plan);

// ---------- compare with world.json
const T = Object.fromEntries(world.truth.map((t) => [t.id, t]));
const has = (id, parts) => { const miss = parts.filter((p) => !T[id].what.includes(String(p))); ok(miss.length === 0, `${id} matches the files${miss.length ? ' (missing: ' + miss.join(', ') + ')' : ''}`); };
has('t1', [`${groupAdd.length} children`, ...groupAdd]);
has('t2', [`${groupBig.length} children`, ...groupBig]);
has('t3', [`${groupMixed.length} children`, ...groupMixed]);
ok(gapWeek === 7, `6C gap opens in week ${gapWeek}`);
has('t4', [`week ${gapWeek}`, classAvg('6C', 1, 6), classAvg('6C', 7, weeks), `${classAvg('6A', 1, 6)} to ${classAvg('6A', 7, weeks)}`, `${classAvg('6B', 1, 6)} to ${classAvg('6B', 7, weeks)}`]);
has('t5', [...bigDrops.map(([n]) => n), `${(-bigDrops[bigDrops.length - 1][1]).toFixed(1)} to ${(-bigDrops[0][1]).toFixed(1)}`, (-restWorst).toFixed(1)]);
ok(bigDrops.length === 6, `six children dropped 4+ marks (${bigDrops.length})`);
has('t6', [`${eqLessons} of ${totalLessons} lessons`, `${q3right} of 85 right on question 3`, `${q12right} of 85 on question 12`]);
ok(!coversCompare && !coversMixed, 'plan has no lesson on comparing fractions or mixed numbers');
ok(+most[0] === 9, `question with most wrong answers is ${most[0]} (${most[1]})`);
ok(world.decoys[0].what.includes(`${wrong[9]} of 85`) && world.decoys[0].what.includes(`${q9half} children wrote 1/2`), `d1 numbers match (${wrong[9]} wrong, ${q9half} wrote 1/2)`);
const sigAll = names.reduce((s, k) => s + Object.keys(SIG).filter((n) => SIG[n].includes(kids[k].final[n])).length, 0);
const wrongNo9 = Object.entries(wrong).filter(([n]) => n !== '9').reduce((s, [, v]) => s + v, 0);
console.log(`info: the three wrong ideas give ${sigAll} of the ${wrongNo9} wrong answers outside question 9`);

// ---------- compare with the generator's own --truth
const gen = JSON.parse(execFileSync('node', [path.join(here, 'make.mjs'), '--truth'], { encoding: 'utf8' }));
ok(JSON.stringify(gen.M1_add_across.students) === JSON.stringify(groupAdd) && JSON.stringify(gen.M2_bigger_denominator.students) === JSON.stringify(groupBig) && JSON.stringify(gen.M3_mixed_numbers.students) === JSON.stringify(groupMixed), 'generator --truth agrees with the files on the three groups');
ok(JSON.stringify(gen.drop_students) === JSON.stringify(bigDrops.map(([n]) => n).sort()), 'generator --truth agrees on the six drops');
ok(fs.existsSync(path.join(a, world.persona.knows[0].match(/tests\/\S+\.txt/)[0])), 'the paper named in persona.knows exists');

console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
