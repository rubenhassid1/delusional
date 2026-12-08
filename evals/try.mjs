#!/usr/bin/env node
// Try the skill on any ask, in a copy of any folder, and keep what a person would have seen.
//   node try.mjs --ask "Make my homepage faster." [--dir <folder to copy>] [--name <label>] [--pick prompts|recommended]
// It answers the first form with the first option of each question (the skill's own guesses),
// and the second form with "Just the prompts" (or the recommended size with --pick recommended).
// Writes results/try/<name>/: seen.md (forms and messages, in order, with seconds), transcript.jsonl, out/, memory/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runSession } from './lib/session.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN = process.env.BENCH_PLUGIN || path.join(here, '..', 'plugins', 'delusional');
const arg = (name, d) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : d; };

const ask = arg('ask');
if (!ask) { console.error('usage: node try.mjs --ask "<the small ask>" [--dir <folder>] [--name <label>] [--pick prompts|recommended]'); process.exit(1); }
const name = arg('name', ask.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40));
const pick = arg('pick', 'prompts');
const slash = arg('slash', 'yes') !== 'no';

let work = path.join(here, 'results', 'try', name);
for (let i = 2; fs.existsSync(work); i++) work = path.join(here, 'results', 'try', `${name}-${i}`);
const outDir = path.join(work, 'out'); const memory = path.join(work, 'memory');
fs.mkdirSync(outDir, { recursive: true }); fs.mkdirSync(memory, { recursive: true });
if (arg('dir')) fs.cpSync(path.resolve(arg('dir')), outDir, { recursive: true });

const seen = [`# ${ask}`, ''];
let forms = 0;
const user = async (e) => {
  if (e.kind === 'form') {
    forms++;
    seen.push(`## Form ${forms}, at ${e.at} s`, '');
    const answers = {};
    for (const q of e.questions) {
      const size = /^run$/i.test(q.header || '') || /which one/i.test(q.question || '') || q.options.some((o) => /prompts/i.test(o.label));
      let choice = q.options[0];
      if (size && pick === 'prompts') choice = q.options.find((o) => /prompts/i.test(o.label)) || q.options[q.options.length - 1];
      answers[q.question] = choice.label;
      seen.push(`**${q.header}** · ${q.question}${q.multiSelect ? ' (several allowed)' : ''}`, '');
      for (const o of q.options) {
        seen.push(`- ${o === choice ? '**[picked]** ' : ''}${o.label}: ${o.description || ''}`);
        if (o.preview) seen.push('', '  <details><summary>preview</summary>', '', '```text', o.preview, '```', '', '  </details>', '');
      }
      seen.push('');
    }
    return { answers, go: forms > 1 };
  }
  seen.push(`## Message, at ${e.at} s`, '', e.text, '');
  return { done: true };
};

const state = await runSession({
  prompt: `${slash ? '/delusional ' : ''}${ask}`, cwd: outDir, runDir: work, readRoots: [PLUGIN], plugins: [PLUGIN],
  model: process.env.BENCH_MODEL || 'sonnet', env: { DELUSIONAL_HOME: memory }, maxMinutes: Number(process.env.BENCH_MAX_MINUTES || 15),
  maxUserTurns: 3, transcriptPath: path.join(work, 'transcript.jsonl'), user, log: (s) => console.log(s),
});

// Everything Claude wrote as a message, in order, between the forms.
const lines = fs.readFileSync(path.join(work, 'transcript.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const said = lines.filter((l) => l.kind === 'text' && !l.sub).map((l) => `### Claude wrote, at ${l.t} s\n\n${l.text}\n`);
fs.writeFileSync(path.join(work, 'seen.md'), [...seen, '---', '', '# Every message, in order', '', ...said,
  `Form 1 at ${state.timings.form_s} s · end at ${state.timings.total_s} s · $${state.costUsd.toFixed(2)} · tools ${JSON.stringify(state.toolCalls)}`, ''].join('\n'));
console.log(`\n${path.join(work, 'seen.md')}`);
