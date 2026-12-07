#!/usr/bin/env node
// Writes EXAMPLES.md from the card files in the skill's examples/ folder.
// Every prompt on that page is what `delusional render` prints, so the page can't drift from the engine.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { render, link, mapText } from '../plugins/delusional/skills/delusional/scripts/delusional.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'plugins', 'delusional', 'skills', 'delusional', 'examples');
const NAME = { '10x': '10x', '100x': '100x', delusional: 'Delusional' };

export function gallery() {
  const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  const sets = files.map((f) => { const whole = JSON.parse(readFileSync(join(dir, f), 'utf8')); return { file: f, whole, cards: whole.cards }; });
  const out = [
    '# 8 small asks, made delusional',
    '',
    'Each small ask below is shown with the page Claude prints for it, then at three sizes. Every prompt names what checks it and what failure looks like, and ends with the same three lines.',
    '',
    'The people, the answers and the counts on these pages are made up, to show the shape. Yours come from the form and from your own material.',
    '',
    'The links open Claude Code with the prompt typed in. Nothing is sent until you press Enter.',
    '',
    '| You were about to ask | What it was for |',
    '|---|---|',
    ...sets.map((s) => `| [${s.cards[0].small}](#${anchor(s.cards[0].small)}) | ${s.cards[0].goal} |`),
    '',
  ];
  for (const s of sets) {
    const first = s.cards[0];
    out.push(`## ${first.small}`, '', `**What it was for:** ${first.goal}`, '', '<details><summary>The page Claude shows for it</summary>', '', mapText(s.whole).replace(/^## /gm, '#### '), '', '</details>', '');
    for (const c of s.cards) {
      const prompt = render(c);
      out.push(`### ${NAME[c.size]}`, '', '```text', prompt, '```', '',
        `Checked by: ${c.check.by}. For it to work: ${c.true_if}`, '',
        `[Open it in Claude Code](${link(prompt)})`, '');
    }
    const seen = new Set();
    const sources = s.cards.flatMap((c) => c.sources || []).filter((x) => !seen.has(x.url) && seen.add(x.url));
    out.push('Where it comes from:', '', ...sources.map((x) => `- ${x.why} ([link](${x.url}))`), '',
      `The cards: [\`${s.file}\`](plugins/delusional/skills/delusional/examples/${s.file})`, '');
  }
  return out.join('\n');
}

function anchor(title) {
  return title.toLowerCase().replace(/[^a-z0-9 -]/g, '').trim().replace(/ /g, '-');
}

/** references/page.md: the page for one example, as the engine prints it. With no engine, Claude writes its own in this layout. */
export function page() {
  const whole = JSON.parse(readFileSync(join(dir, 'lost-deals.json'), 'utf8'));
  return ['# The page', '',
    'What the person sees after the form, for one example ask. `delusional show <file>` prints it. With no engine, write yours in this layout: the same parts, in the same order, with the same headings. The prompt goes in a code block so it can be copied. Nothing else does.',
    '', 'This file is written by `scripts/gallery.mjs`. Don\'t edit it by hand.', '', '---', '', mapText(whole), ''].join('\n');
}

/** README.md with the example page between its two markers, as a quote, so the front page can't drift from the engine. */
export function readme(text = readFileSync(join(root, 'README.md'), 'utf8')) {
  const whole = JSON.parse(readFileSync(join(dir, 'lost-deals.json'), 'utf8'));
  const quoted = mapText(whole).replace(/^## /gm, '### ').split('\n').map((l) => (l ? `> ${l}` : '>')).join('\n');
  const a = '<!-- page:start -->', b = '<!-- page:end -->';
  if (!text.includes(a) || !text.includes(b)) throw new Error('README.md has lost its page markers');
  return text.slice(0, text.indexOf(a) + a.length) + '\n' + quoted + '\n' + text.slice(text.indexOf(b));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(join(root, 'EXAMPLES.md'), gallery());
  writeFileSync(join(dir, '..', 'references', 'page.md'), page());
  writeFileSync(join(root, 'README.md'), readme());
  console.log('EXAMPLES.md, references/page.md and the page in README.md written');
}
