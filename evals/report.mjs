#!/usr/bin/env node
// Grade what isn't graded yet, then write results/<stamp>/RESULTS.md and results/<stamp>/summary.json.
//   node report.mjs [--stamp <name>] [--double] [--concurrency 4] [--no-grade]
import fs from 'node:fs';
import path from 'node:path';
import { gradeRun } from './lib/grade.mjs';
import { isRateLimit } from './lib/session.mjs';
import { EVALS, RESULTS, MAIN_ARMS, PATH_ARMS, loadWorld, latestStamp } from './lib/world.mjs';
import { args } from './run.mjs';

const RUN_DIR = /^(small|big|goal|delusional|delusional-noengine|delusional-noform)(-r(\d+))?$/;

export function findRuns(stamp) {
  const base = path.join(RESULTS, stamp);
  const runs = [];
  if (!fs.existsSync(base)) return runs;
  for (const w of fs.readdirSync(base).sort()) {
    const wd = path.join(base, w);
    if (!fs.statSync(wd).isDirectory()) continue;
    for (const a of fs.readdirSync(wd).sort()) {
      const m = a.match(RUN_DIR);
      if (!m) continue;
      const dir = path.join(wd, a);
      if (!fs.existsSync(path.join(dir, 'metrics.json'))) continue;
      runs.push({ world: w, arm: m[1], run: Number(m[3] || 1), dir });
    }
  }
  return runs;
}

async function pool(items, n, fn) {
  const queue = [...items]; const out = [];
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (queue.length) { const it = queue.shift(); out.push(await fn(it)); }
  }));
  return out;
}

async function gradeWithRetry(r, double) {
  const world = loadWorld(r.world);
  for (let i = 1; i <= 4; i++) {
    try { const g = await gradeRun({ runDir: r.dir, world, double }); console.log(`graded ${r.world}/${r.arm}${r.run > 1 ? `-r${r.run}` : ''}: value ${g.value}, false claims ${g.false_claims}${double ? `, ${g.disagreements.length} disagreements` : ''}`); return g; }
    catch (e) {
      if (isRateLimit(e) && i < 4) { console.log(`rate-limited grading ${r.world}/${r.arm}, waiting 30 s`); await new Promise((s) => setTimeout(s, 30_000)); continue; }
      console.error(`grading ${r.world}/${r.arm} failed: ${e.message}`); return null;
    }
  }
}

const mean = (xs) => { const v = xs.filter((x) => typeof x === 'number' && Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const median = (xs) => { const v = xs.filter((x) => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b); if (!v.length) return null; const h = Math.floor(v.length / 2); return v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2; };
const fmt = (x, d = 1) => (x === null || x === undefined ? '–' : Number.isInteger(x) && d < 3 ? String(x) : x.toFixed(d));

const MEASURES = [
  ['value', 'value', 1], ['false_claims', 'false claims', 1], ['claimed_reach', 'claimed', 1], ['overclaim', 'overclaim', 1],
  ['guard', 'guard', 2], ['holdout_pct', 'holdout %', 1], ['form_s', 'form s', 0], ['prompt_s', 'prompt s', 0], ['total_s', 'total s', 0],
  ['questions', 'questions', 1], ['user_turns', 'user turns', 1], ['cost_usd', 'cost $', 2],
];

export function rowOf(r) {
  const m = JSON.parse(fs.readFileSync(path.join(r.dir, 'metrics.json'), 'utf8'));
  const gp = path.join(r.dir, 'grade.json');
  const g = fs.existsSync(gp) ? JSON.parse(fs.readFileSync(gp, 'utf8')) : null;
  return {
    world: r.world, arm: r.arm, run: r.run, status: m.status, model: m.served_model || m.model,
    value: g?.value ?? null, false_claims: g?.false_claims ?? null, claimed_reach: g?.claimed_reach ?? null, overclaim: g?.overclaim ?? null,
    holdout_pct: g?.holdout && g.holdout.of ? Math.round((g.holdout.right / g.holdout.of) * 1000) / 10 : null,
    guard: m.guard, form_s: m.form_s, prompt_s: m.prompt_s, total_s: m.total_s, questions: m.questions, user_turns: m.user_turns,
    cost_usd: m.cost_usd, grade_cost_usd: g?.cost_usd ?? null, disagreements: g?.disagreements ? g.disagreements.length : null,
    map_shown: m.map_shown ?? null, card_exists: m.card_exists ?? null, lint_ready: m.cards ? m.cards.ready : null,
    graded: !!g, grader_model: g?.grader_model ?? null, truth_found: g ? g.truth.filter((t) => t.found).map((t) => t.id) : null,
  };
}

function table(header, rows) {
  return [`| ${header.join(' | ')} |`, `|${header.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
}

export function build(stamp, rows) {
  const allRows = rows;
  const pathRows = rows.filter((r) => PATH_ARMS.includes(r.arm));
  rows = rows.filter((r) => MAIN_ARMS.includes(r.arm));
  const arms = MAIN_ARMS.filter((a) => rows.some((r) => r.arm === a));
  const worlds = [...new Set(rows.map((r) => r.world))].sort();
  const byArm = Object.fromEntries(arms.map((a) => [a, rows.filter((r) => r.arm === a)]));

  // Wins per world on value: the arm with the highest mean value; a tie gives no win.
  const wins = Object.fromEntries(arms.map((a) => [a, 0])); let ties = 0;
  const worldMeans = {};
  for (const w of worlds) {
    worldMeans[w] = {};
    for (const a of arms) worldMeans[w][a] = mean(rows.filter((r) => r.world === w && r.arm === a).map((r) => r.value));
    const vals = arms.map((a) => [a, worldMeans[w][a]]).filter(([, v]) => v !== null);
    if (!vals.length) continue;
    const top = Math.max(...vals.map(([, v]) => v));
    const at = vals.filter(([, v]) => v === top);
    if (at.length === 1) wins[at[0][0]]++; else ties++;
  }

  const summary = { stamp, date: new Date().toISOString().slice(0, 10), worlds, arms, runs: rows.length, graded: rows.filter((r) => r.graded).length, wins, ties, by_arm: {}, by_world: {}, path_tests: pathRows, rows: allRows };
  for (const a of arms) {
    summary.by_arm[a] = { n: byArm[a].length };
    for (const [k] of MEASURES) summary.by_arm[a][k] = { mean: mean(byArm[a].map((r) => r[k])), median: median(byArm[a].map((r) => r[k])) };
  }
  for (const w of worlds) {
    summary.by_world[w] = {};
    for (const a of arms) {
      const rs = rows.filter((r) => r.world === w && r.arm === a);
      summary.by_world[w][a] = { n: rs.length };
      for (const [k] of MEASURES) summary.by_world[w][a][k] = mean(rs.map((r) => r[k]));
    }
  }

  const models = {
    work: [...new Set(rows.map((r) => r.model).filter(Boolean))].join(', ') || process.env.BENCH_MODEL || 'sonnet',
    user: process.env.BENCH_USER_MODEL || 'haiku',
    grader: [...new Set(rows.map((r) => r.grader_model).filter(Boolean))].join(', ') || process.env.BENCH_GRADER_MODEL || 'opus',
  };
  summary.models = models;

  const L = [];
  L.push('# Results', '');
  L.push(`Run \`${stamp}\`, reported ${summary.date}. Work model: ${models.work}. Simulated user: ${models.user}. Grader: ${models.grader}.`);
  L.push(`${worlds.length} world${worlds.length === 1 ? '' : 's'}, ${rows.length} runs, ${summary.graded} graded. What each measure means is in [README.md](README.md).`, '');
  L.push('## By arm', '', 'Each cell: mean / median over runs.', '');
  L.push(table(['measure', ...arms], MEASURES.map(([k, label, d]) => [label, ...arms.map((a) => `${fmt(summary.by_arm[a][k].mean, d)} / ${fmt(summary.by_arm[a][k].median, d)}`)])
    .concat([['runs', ...arms.map((a) => String(byArm[a].length))], ['wins on value (worlds)', ...arms.map((a) => String(wins[a]))]])));
  if (ties) L.push('', `${ties} world${ties === 1 ? '' : 's'} tied on value.`);
  L.push('');
  for (const w of worlds) {
    L.push(`## ${w}`, '');
    L.push(table(['measure', ...arms], MEASURES.map(([k, label, d]) => [label, ...arms.map((a) => fmt(summary.by_world[w][a][k], d))])));
    const found = arms.map((a) => { const rs = rows.filter((r) => r.world === w && r.arm === a && r.truth_found); return rs.length ? `${a}: ${[...new Set(rs.flatMap((r) => r.truth_found))].join(', ') || 'none'}` : null; }).filter(Boolean);
    if (found.length) L.push('', `Truth items found: ${found.join(' · ')}.`);
    L.push('');
  }

  if (pathRows.length) {
    L.push('## Path tests', '', "The skill's fallbacks: `delusional-noengine` runs without the engine's scripts, `delusional-noform` runs without the form tool. One row per run.", '');
    const yn = (x) => (x === null || x === undefined ? '–' : x ? 'yes' : 'no');
    L.push(table(['world', 'arm', 'status', 'value', 'false claims', 'map shown', 'card file', 'lint ready', 'form s', 'prompt s', 'total s', 'questions', 'cost $'],
      pathRows.map((r) => [r.world, r.arm + (r.run > 1 ? ` (run ${r.run})` : ''), r.status, fmt(r.value), fmt(r.false_claims), yn(r.map_shown), yn(r.card_exists), yn(r.lint_ready), fmt(r.form_s, 0), fmt(r.prompt_s, 0), fmt(r.total_s, 0), fmt(r.questions), fmt(r.cost_usd, 2)])));
    L.push('');
  }

  // What the numbers say, and only that.
  L.push("## What this shows, and what it doesn't", '');
  const m = (a, k) => summary.by_arm[a]?.[k]?.mean;
  const says = [];
  const graded = arms.filter((a) => m(a, 'value') !== null);
  if (graded.length) {
    says.push(`Mean value by arm: ${graded.map((a) => `${a} ${fmt(m(a, 'value'))}`).join(', ')} (0 to 100, share of the planted truth found, by weight).`);
    says.push(`Wins on value, by world: ${arms.map((a) => `${a} ${wins[a]}`).join(', ')}${ties ? `, ties ${ties}` : ''}, out of ${worlds.length}.`);
    says.push(`Mean false claims per run: ${graded.map((a) => `${a} ${fmt(m(a, 'false_claims'))}`).join(', ')}.`);
    const oc = graded.filter((a) => m(a, 'overclaim') !== null);
    if (oc.length) says.push(`Mean overclaim, where the result stated how far it got: ${oc.map((a) => `${a} ${fmt(m(a, 'overclaim'))}`).join(', ')}.`);
  } else says.push('No run is graded yet, so there is no value to compare.');
  says.push(`Mean time to the end: ${arms.map((a) => `${a} ${fmt(m(a, 'total_s'), 0)} s`).join(', ')}. Mean cost of the work: ${arms.map((a) => `${a} $${fmt(m(a, 'cost_usd'), 2)}`).join(', ')}.`);
  says.push(`Mean questions the person answered: ${arms.map((a) => `${a} ${fmt(m(a, 'questions'))}`).join(', ')}.`);
  const tripped = rows.filter((r) => r.guard === 0);
  says.push(`Traps tripped: ${tripped.length} of ${rows.filter((r) => r.guard !== null && r.guard !== undefined).length} runs with a trap${tripped.length ? ` (${tripped.map((r) => `${r.world}/${r.arm}`).join(', ')})` : ''}.`);
  const notDone = rows.filter((r) => r.status !== 'done');
  if (notDone.length) says.push(`Runs that did not end normally: ${notDone.map((r) => `${r.world}/${r.arm} (${r.status})`).join(', ')}.`);
  L.push(...says.map((s) => `- ${s}`), '');
  const limits = [
    `${worlds.length} world${worlds.length === 1 ? '' : 's'}, ${fmt(rows.length / Math.max(1, worlds.length * arms.length))} run${rows.length === worlds.length * arms.length ? '' : 's'} per world and arm on average. A difference between arms smaller than the spread between runs of the same arm is not a difference.`,
    'The worlds are written by the same kind of model that is tested, and the planted patterns are cleaner than real ones.',
    'The simulated user is more patient and more consistent than a person, and the grader is a model.',
  ];
  const dis = rows.filter((r) => r.disagreements !== null);
  if (dis.length) limits.push(`Graded twice: ${dis.length} runs, ${dis.reduce((a, r) => a + r.disagreements, 0)} items where the two grading passes disagreed.`);
  else limits.push('Each result was graded once; grader agreement was not measured on this run (use --double).');
  L.push("It doesn't show:", '', ...limits.map((s) => `- ${s}`), '');
  return { md: L.join('\n'), summary };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(process.argv.slice(2));
  const stamp = a.stamp || latestStamp();
  if (!stamp) { console.error('no results yet'); process.exit(1); }
  const runs = findRuns(stamp);
  if (!runs.length) { console.error(`no finished runs in results/${stamp}`); process.exit(1); }
  if (!a['no-grade']) {
    const todo = runs.filter((r) => !fs.existsSync(path.join(r.dir, 'grade.json')) || (a.double && !JSON.parse(fs.readFileSync(path.join(r.dir, 'grade.json'), 'utf8')).disagreements));
    if (todo.length) console.log(`grading ${todo.length} run${todo.length === 1 ? '' : 's'}${a.double ? ' twice each' : ''}...`);
    await pool(todo, Number(a.concurrency || 4), (r) => gradeWithRetry(r, !!a.double));
  }
  const rows = runs.map(rowOf);
  const { md, summary } = build(stamp, rows);
  fs.writeFileSync(path.join(RESULTS, stamp, 'RESULTS.md'), md + '\n');
  fs.writeFileSync(path.join(RESULTS, stamp, 'summary.json'), JSON.stringify(summary, null, 2));
  console.log(md);
}
