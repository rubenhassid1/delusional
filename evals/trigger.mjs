#!/usr/bin/env node
// Does Claude pick up the skill when it should, and leave it alone when it shouldn't?
// Each line below is typed in a fresh session with the plugin installed and no slash command.
// The session is stopped at its first move: either it calls the skill, or it doesn't.
//   node trigger.mjs            all lines, model from BENCH_MODEL (default sonnet)
//   node trigger.mjs --runs 3   each line 3 times
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { query } from '@anthropic-ai/claude-agent-sdk';
import { baseOptions, checkInit } from './lib/safety.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const plugin = path.join(here, '..', 'plugins', 'delusional');
const arg = (name, d) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : d; };
const model = process.env.BENCH_MODEL || 'sonnet';
const runs = Number(arg('runs', 1));
const concurrency = Number(arg('concurrency', 4));

export const SHOULD = [
  'Make this delusional: write a LinkedIn post about our product launch.',
  "I feel like I'm not asking enough from AI. Here's what I was going to ask: summarize my meeting notes from Monday.",
  '10x this ask: find me 5 leads in fintech.',
  'Can you make my prompt far more ambitious before you run it? The prompt: clean up this spreadsheet.',
  "What should I really be asking here? I was about to ask for a summary of yesterday's sales call.",
  "Be delusional with this one: speed up my website's homepage.",
  'Ask bigger: review my Q3 roadmap.',
  'Am I asking enough? I want you to draft a follow-up email to one client.',
  "Improve this prompt before you run it: 'give me marketing ideas'.",
  '100x this: check my last invoice for errors.',
  'Turn on delusional mode.',
  'Set up delusional for me.',
];

export const SHOULD_NOT = [
  "Summarize yesterday's sales call.",
  "What's the capital of Peru?",
  'Fix this formula: =SUM(A1:A10',
  'Is 10x growth realistic for a software startup in its second year?',
  'My coworker is delusional about our deadline. How do I tell him?',
  "Translate this prompt into French: 'summarize the report'.",
  "Proofread this prompt for typos: 'sumarize the reprot for my boss'.",
  "What does 'delusions of grandeur' mean?",
  'Give me 10 ideas for a team offsite.',
  'Explain what a 10x engineer is.',
  'Rename the files in this folder to lowercase.',
  'Did my last ask to you work? Yes or no.',
];

async function one(prompt) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'delusional-trigger-'));
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 90_000);
  let called = false; let first = null;
  try {
    const q = query({
      prompt,
      options: {
        ...baseOptions({ cwd, model, env: { DELUSIONAL_HOME: path.join(cwd, 'memory') } }),
        plugins: [{ type: 'local', path: plugin }],
        maxTurns: 2,
        abortController: abort,
        canUseTool: async (name, input) => {
          if (name === 'Skill' && /delusional/.test(String(input.skill || ''))) called = true;
          return { behavior: 'deny', message: 'Stop here.', interrupt: true };
        },
      },
    });
    for await (const m of q) {
      if (m.type === 'system' && m.subtype === 'init') checkInit(m);
      if (m.type === 'assistant') for (const b of m.message.content || []) {
        if (b.type === 'tool_use') {
          first ??= b.name === 'Skill' ? `Skill(${b.input.skill})` : b.name;
          if (b.name === 'Skill' && /delusional/.test(String(b.input.skill || ''))) called = true;
        }
        if (b.type === 'text' && b.text.trim()) first ??= 'text';
      }
      if (first) { abort.abort(); break; }
    }
  } catch (e) {
    if (e.safety) throw e;
    if (!first) first = `error: ${String(e.message || e).slice(0, 80)}`;
  } finally { clearTimeout(timer); }
  return { called, first };
}

async function pool(items, n, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const jobs = [];
  for (let r = 0; r < runs; r++) {
    for (const p of SHOULD) jobs.push({ p, want: true });
    for (const p of SHOULD_NOT) jobs.push({ p, want: false });
  }
  const res = await pool(jobs, concurrency, async (j) => ({ ...j, ...(await one(j.p)) }));
  const rows = [...SHOULD, ...SHOULD_NOT].map((p) => {
    const mine = res.filter((x) => x.p === p);
    return { p, want: mine[0].want, called: mine.filter((x) => x.called).length, n: mine.length, first: mine.map((x) => x.first).join(', ') };
  });
  const right = res.filter((x) => x.called === x.want).length;
  const lines = [
    `# Trigger test · ${model} · ${runs} run(s) per line`, '',
    `${right} of ${res.length} right.`, '',
    '| Typed, with no slash command | Should it start? | Started | First move |', '|---|---|---|---|',
    ...rows.map((x) => `| ${x.p.replace(/\|/g, '/')} | ${x.want ? 'yes' : 'no'} | ${x.called} of ${x.n}${(x.called > 0) === x.want && (x.called === x.n || !x.want) ? '' : ' ✗'} | ${x.first} |`), '',
  ];
  const outFile = path.join(here, 'results', `trigger-${model}.md`);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, lines.join('\n'));
  console.log(lines.join('\n'));
}
