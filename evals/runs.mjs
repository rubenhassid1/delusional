#!/usr/bin/env node
// Writes RUNS.md: one section per workspace of a graded round. What was typed, what the skill asked instead,
// and what each way of asking found of the facts planted in the workspace. Run report.mjs first: this grades nothing.
//   node runs.mjs [--stamp <name>]
import fs from 'node:fs';
import path from 'node:path';
import { EVALS, RESULTS, loadWorld, latestStamp } from './lib/world.mjs';

const arg = (name, d) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : d; };
const stamps = String(arg('stamp', latestStamp())).split(',');
const read = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const NAME = { small: 'The ask as typed', big: 'The ask + "go 100 times bigger"', goal: 'The ask + the goal in one line', delusional: '/delusional' };
const ARMS = ['small', 'big', 'goal', 'delusional'];
const one = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const L = ['# The runs', '',
  `Round${stamps.length > 1 ? 's' : ''} ${stamps.map((x) => `\`${x}\``).join(', ')}. Each workspace below is made up, with facts planted in it that a good answer should find.`,
  'The same small ask was typed 4 ways. A grader that had not seen the runs counted which planted facts each answer found.',
  'Claude agents did all of it: the work, the person answering the forms, and the grading. Nobody ran these by hand. The numbers, and what they can\'t show, are in [RESULTS.md](RESULTS.md).',
  'The first 6 below are the workspaces the skill was never tuned on. On the 12 after them, the three plain ways of asking were run once, before the skill was changed, and only `/delusional` was run again.', ''];

let count = 0;
for (const stamp of stamps) {
const base = path.join(RESULTS, stamp);
const worlds = fs.readdirSync(base).filter((w) => !w.startsWith('_') && fs.statSync(path.join(base, w)).isDirectory()).sort();
for (const w of worlds) {
  count++;
  const world = loadWorld(w);
  const dir = (arm) => path.join(base, w, arm);
  const grades = Object.fromEntries(ARMS.map((a) => [a, read(path.join(dir(a), 'grade.json'))]));
  if (!grades.delusional) continue;
  const cards = read(path.join(dir('delusional'), 'cards.json'));
  const forms = read(path.join(dir('delusional'), 'forms.json'));
  const answers = Object.assign({}, ...((forms && forms.forms) || []).map((f) => f.answers || {}));
  const pickedLabel = one(answers['Which one do I run?']).replace(/\s*\(Recommended\)/, '');
  const size = { delusional: 'delusional', '100x': '100x', '10x': '10x' }[pickedLabel.toLowerCase()];
  const card = cards && (cards.cards || []).find((c) => c.size === size);
  const total = world.truth.reduce((n, t) => n + t.weight, 0);

  L.push(`## ${upper(one(world.job))}`, '', `**Typed:** "${one(world.small_ask)}"`, '');
  const goal = answers['What is this for?'];
  if (goal) L.push(`**In the form, the goal picked:** ${one(goal).replace(/\s*\(Recommended\)/, '')}`, '');
  if (card) {
    L.push(`**The ask the skill wrote, and ran (${card.size}):**`, '', `> ${one(card.ask)}`, '>', `> Done means: ${one(card.done)}`, '>',
      `> The check is ${one(card.check && card.check.by)}: ${one(card.check && card.check.how)}`, '');
  } else if (pickedLabel) L.push(`**Picked in the second form:** ${pickedLabel}`, '');

  L.push('| Asked as | Planted facts found | Score | False claims | Minutes |', '|---|---|---|---|---|');
  for (const a of ARMS) {
    const g = grades[a]; const m = read(path.join(dir(a), 'metrics.json'));
    if (!g || !m) { L.push(`| ${NAME[a]} | not run | – | – | – |`); continue; }
    const found = g.truth.filter((t) => t.found).length;
    L.push(`| ${NAME[a]} | ${found} of ${world.truth.length} | ${Math.round(g.value)} | ${g.false_claims} | ${(m.total_s / 60).toFixed(1)} |`);
  }
  L.push('');
  const gd = grades.delusional;
  const missed = world.truth.filter((t) => !gd.truth.find((x) => x.id === t.id && x.found));
  const onlyHere = world.truth.filter((t) => gd.truth.find((x) => x.id === t.id && x.found) && !['small', 'big', 'goal'].some((a) => grades[a] && grades[a].truth.find((x) => x.id === t.id && x.found)));
  if (onlyHere.length) L.push('Found by `/delusional` and by no other way of asking:', '', ...onlyHere.map((t) => `- ${one(t.what)}`), '');
  if (missed.length) L.push('Missed by `/delusional`:', '', ...missed.map((t) => `- ${one(t.what)}`), '');
  const lost = ['small', 'big', 'goal'].filter((a) => grades[a] && grades[a].value > gd.value);
  if (lost.length) L.push(`Here \`/delusional\` scored lower than: ${lost.map((a) => NAME[a].toLowerCase()).join(', ')}.`, '');
  L.push(`Score: the share of the planted facts found, by weight (${total} points here).`, '');
}

}
fs.writeFileSync(path.join(EVALS, 'RUNS.md'), L.join('\n'));
console.log(`RUNS.md written: ${count} workspaces from ${stamps.join(', ')}`);
