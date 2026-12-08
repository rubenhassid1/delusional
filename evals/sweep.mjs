#!/usr/bin/env node
// What does a person see? Runs the skill on every ask of asks.tsv (40 asks from 40 jobs and lives, most with no files),
// then counts, in what they would have seen, the breaks a machine can count: words that are ours and not theirs,
// labels too long to click, previews that are missing, a page too long to read.
//   node sweep.mjs --prefix <name> [--concurrency 8]     run every ask, then count
//   node sweep.mjs --prefix <name> --count               only count what is already there
// One line of asks.tsv: name <tab> recommended|prompts <tab> the ask. Results: results/try/<prefix>-<name>/seen.md
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (name, d) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true) : d; };
const prefix = arg('prefix'); if (!prefix || prefix === true) { console.error('usage: node sweep.mjs --prefix <name> [--count] [--concurrency 8]'); process.exit(1); }
const asks = fs.readFileSync(path.join(here, 'asks.tsv'), 'utf8').trim().split('\n').map((l) => { const [name, pick, ...rest] = l.split('\t'); return { name, pick, ask: rest.join('\t') }; });
const dirOf = (a) => path.join(here, 'results', 'try', `${prefix}-${a.name}`);

if (!arg('count')) {
  const todo = asks.filter((a) => !fs.existsSync(path.join(dirOf(a), 'seen.md')));
  let next = 0;
  const one = () => new Promise((done) => {
    const a = todo[next++]; if (!a) return done();
    const p = spawn('node', [path.join(here, 'try.mjs'), '--ask', a.ask, '--name', `${prefix}-${a.name}`, '--pick', a.pick], { stdio: 'ignore' });
    p.on('exit', () => { console.log(`${a.name} done`); one().then(done); });
  });
  await Promise.all(Array.from({ length: Number(arg('concurrency', 8)) }, one));
}

// Words that belong to the skill, not to the person reading. Counted once per run and per word.
const OURS = { card: /\bcards?\b/i, json: /\.json\b/i, path: /\/home\/|\bout\/|memory\//, scout: /\bscout\b/i, agent: /\b(sub)?agents?\b/i, referee: /\breferee\b/i, engine: /\bengine\b/i,
  lint: /\blint/i, 'memory folder': /memory folder|me\.md/i, floor: /\bfloor\b/i, log: /\blogged\b|\bthe log\b/i, bar: /\bbars?\b/i, session: /\bsession\b/i, proxy: /\bproxy\b|\bfetch(es|ed)?\b/i, csv: /\bCSV\b/ };
const rows = [];
for (const a of asks) {
  const f = path.join(dirOf(a), 'seen.md'); if (!fs.existsSync(f)) { rows.push({ name: a.name, missing: true }); continue; }
  const all = fs.readFileSync(f, 'utf8');
  const stats = (all.match(/Form 1 at ([\d.]+|null) s · end at ([\d.]+) s/) || []);
  const seen = all.split('\n# Every message, in order')[0];                      // forms and the last message
  const said = (all.split('\n# Every message, in order')[1] || '').replace(/\nForm 1 at .*$/s, ''); // every message
  // The line that ends every prompt says "more agents": that one is the prompt's own, so it is not counted.
  const visible = `${seen}\n${said}`.replace(/\*\*\[picked\]\*\* /g, '').replace(/more\s+agents,/g, '');
  const forms = (seen.match(/^## Form \d/gm) || []).length;
  const form2 = seen.split(/^## Form 2.*$/m)[1]?.split(/^## Message/m)[0] || '';
  const labels = [...seen.split(/^## Message/m)[0].matchAll(/^- (?:\*\*\[picked\]\*\* )?([^:\n]+): /gm)].map((m) => m[1].replace(/\s*\((Recommended|Recomendado|Recommandé|Empfohlen)\)/i, '').trim());
  const previews = [...form2.matchAll(/```text\n([\s\S]*?)```/g)].map((m) => m[1]);
  const page = said.split(/### Claude wrote, at/).find((m) => /```text/.test(m) && /Done means|It has failed if|terminado|fertig|Échec/i.test(m)) || '';
  const prompts = [...visible.matchAll(/```text\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n');
  rows.push({ name: a.name, form_s: stats[1] === 'null' ? null : Number(stats[1]), end_s: Number(stats[2]), forms,
    ours: Object.entries(OURS).filter(([, re]) => re.test(visible)).map(([k]) => k),
    long_labels: labels.filter((l) => l.split(/\s+/).length > 5).length, labels: labels.length,
    previews: previews.length, cut: previews.filter((p) => /\(\+|\[\+|\(plus the|…\)\s*$/.test(p)).length,
    page_words: page.split(/\s+/).filter(Boolean).length,
    third: /\bthe user\b|\bthey said\b|\bthe founder'?s?\b/i.test(visible) ? 1 : 0,
    brackets: (prompts.match(/\[[A-Za-z][A-Za-z ']{1,30}\]/g) || []).length,
    zero: /\b0 ?%/.test(visible) ? 1 : 0 });
}
const ok = rows.filter((r) => !r.missing), full = ok.filter((r) => r.forms > 0);
const sum = (k, list = ok) => list.reduce((n, r) => n + (r[k] || 0), 0);
const count = (fn, list = ok) => list.filter(fn).length;
const med = (xs) => { const s = xs.filter((x) => x != null).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };
const words = {}; for (const r of ok) for (const w of r.ours) words[w] = (words[w] || 0) + 1;
const L = [`# What a person saw: ${prefix}`, '', `${ok.length} asks run, ${full.length} of them with the forms (the others were answered as typed). One run each.`, '',
  '| | |', '|---|---|',
  `| First form, median seconds | ${med(full.map((r) => r.form_s))} |`,
  `| End, median seconds | ${med(full.map((r) => r.end_s))} |`,
  `| Runs with both forms | ${count((r) => r.forms === 2, full)} of ${full.length} |`,
  `| Runs where a word of ours reached the person | ${count((r) => r.ours.length > 0, full)} of ${full.length} |`,
  `| Words of ours, per run | ${(sum('ours_n', full.map((r) => ({ ours_n: r.ours.length }))) / Math.max(1, full.length)).toFixed(1)} |`,
  `| Labels over 5 words | ${sum('long_labels', full)} of ${sum('labels', full)} |`,
  `| Runs with a preview cut short or missing in the second form | ${count((r) => r.forms === 2 && (r.previews < 3 || r.cut > 0), full)} of ${count((r) => r.forms === 2, full)} |`,
  `| The page, median words | ${med(full.map((r) => r.page_words).filter(Boolean))} |`,
  `| Runs that talk about the person as "the user" or "they" | ${sum('third', full)} |`,
  `| Runs with something in [brackets] left in a prompt | ${count((r) => r.brackets > 0, full)} |`,
  `| Runs that say "0%" | ${sum('zero', full)} |`, '',
  `Words of ours, by number of runs: ${Object.entries(words).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}.`, '',
  '| Ask | Form at | End | Forms | Ours | Long labels | Previews | Page words |', '|---|---|---|---|---|---|---|---|',
  ...rows.map((r) => (r.missing ? `| ${r.name} | not run | | | | | | |` : `| ${r.name} | ${r.form_s ?? '–'} | ${r.end_s} | ${r.forms} | ${r.ours.join(' ') || '–'} | ${r.long_labels} | ${r.previews}${r.cut ? ` (${r.cut} cut)` : ''} | ${r.page_words || '–'} |`)), ''];
fs.writeFileSync(path.join(here, 'results', `sweep-${prefix}.md`), L.join('\n'));
console.log(L.slice(0, 20).join('\n'));
