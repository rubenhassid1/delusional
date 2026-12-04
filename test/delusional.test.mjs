import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { lint, lintCard, lintReport, render, link, log, readAsks, score, scoreReport, init, mode, home, FLOOR_LINE, GUARD_LINE, SIZES, KINDS, main } from '../plugins/delusional/skills/delusional/scripts/delusional.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skill = join(root, 'plugins', 'delusional', 'skills', 'delusional');
const good = () => ({
  small: 'Write a follow-up email to the leads from the webinar',
  goal: 'Turn webinar leads into booked calls',
  size: '100x',
  ask: 'Draft an email for every one of the 312 webinar leads who fits our best customers, each written about their own company and asking for a call.',
  number: '312 leads',
  scope: 'every lead, not the 20 warmest',
  done: 'A sheet with all 312 rows: fit or not and why, and the draft.',
  check: { kind: 'record', by: 'the CRM export', how: 'Every row matches a contact in the CRM export, and each email names a fact found on that company\'s own site.' },
  true_if: 'The CRM export has a company name for most leads.',
  sources: [{ url: 'https://example.com', why: 'how a top team does it' }],
});
const tmp = () => mkdtempSync(join(tmpdir(), 'delusional-'));

test('a complete card is ready', () => {
  assert.deepEqual(lintCard(good()), []);
  const r = lint(good());
  assert.equal(r.ready, true);
  assert.match(lintReport(r), /REWRITE READY$/);
});

test('a big wish with no check is not ready', () => {
  const c = good(); c.check = { kind: 'vibes', by: '', how: '' };
  const p = lintCard(c);
  assert.equal(p.filter((x) => x.startsWith('check.')).length, 3);
  assert.match(lintReport(lint(c)), /REWRITE NOT READY: 3 to fix$/);
});

test('the check cannot be you or Claude', () => {
  for (const by of ['you', 'Claude', 'me', 'the model', 'a careful self-review', 'my own judgment', 'double-check it']) {
    const c = good(); c.check.by = by;
    assert.ok(lintCard(c).some((x) => x.startsWith('check.by')), by);
  }
  for (const by of ['the bank export', 'my accountant, Dana', 'a fresh agent with no context', 'the live pricing page', 'your CRM export']) {
    const c = good(); c.check.by = by;
    assert.deepEqual(lintCard(c), [], by);
  }
});

test('no number, some instead of every, scripted steps, too long', () => {
  let c = good(); c.number = 'a lot of leads';
  assert.ok(lintCard(c).some((x) => x.startsWith('number')));
  c = good(); c.scope = 'the best leads';
  assert.ok(lintCard(c).some((x) => x.startsWith('scope')));
  c = good(); c.ask = 'Do this:\n1. Read the list\n2. Write the emails';
  assert.ok(lintCard(c).some((x) => /scripts the steps/.test(x)));
  c = good(); c.ask = Array(95).fill('word').join(' ');
  assert.ok(lintCard(c).some((x) => /90 at most/.test(x)));
  c = good(); c.goal = c.small;
  assert.ok(lintCard(c).some((x) => x.startsWith('goal')));
  c = good(); c.done = 'a great result';
  assert.ok(lintCard(c).some((x) => x.startsWith('done')));
});

test('three cards: one of each size, three different asks', () => {
  const cards = SIZES.map((size, i) => ({ ...good(), size, ask: `${good().ask} v${i}` }));
  assert.equal(lint(cards).ready, true);
  cards[1].size = '10x';
  assert.equal(lint(cards).ready, false);
  cards[1].size = '100x'; cards[2].ask = cards[0].ask;
  assert.match(lintReport(lint(cards)), /same ask/);
});

test('a card with no sources passes, with a note', () => {
  const c = good(); delete c.sources;
  const r = lint(c);
  assert.equal(r.ready, true);
  assert.equal(r.warnings.length, 1);
});

test('render: the ask, done, the check, no steps, the floor line last', () => {
  const p = render(good());
  assert.ok(p.startsWith(good().ask));
  assert.ok(p.endsWith(FLOOR_LINE));
  assert.match(p, /Done means: /);
  assert.match(p, /isn't you or me/);
  assert.ok(p.includes(GUARD_LINE));
  assert.ok(link(p).startsWith('https://claude.ai/code?prompt='));
  assert.equal(decodeURIComponent(link(p).split('prompt=')[1]), p);
});

test('log needs how far it got, the proof, and what stopped it', () => {
  const dir = tmp();
  assert.throws(() => log(good(), { reach: 'far', proof: 'x' }, dir), /0 to 100/);
  assert.throws(() => log(good(), { reach: 60, proof: '' }, dir), /proof/);
  assert.throws(() => log(good(), { reach: 60, proof: '187 of 312 rows' }, dir), /stopped/);
  log(good(), { reach: 60, proof: '187 of 312 rows match the CRM', stopped: '125 leads have no company name', date: '2026-12-04' }, dir);
  log(good(), { reach: 100, proof: '312 of 312', date: '2026-12-05' }, dir);
  const asks = readAsks(dir);
  assert.equal(asks.length, 2);
  assert.equal(asks[0].reach, 60);
  const md = readFileSync(join(dir, 'asks.md'), 'utf8');
  assert.match(md, /\| 2026-12-04 \| 100x \|/);
  assert.match(md, /125 leads have no company name/);
});

test('score: three in a row at your floor moves the floor up', () => {
  const run = (size, reach) => ({ size, reach, date: '2026-12-04' });
  assert.equal(score([]).floor, '10x');
  assert.equal(score([run('10x', 100), run('10x', 95)]).floor, '10x');
  assert.equal(score([run('10x', 100), run('10x', 95), run('10x', 90)]).floor, '100x');
  // a miss breaks the streak, and never moves the floor down
  assert.equal(score([run('10x', 100), run('10x', 40), run('10x', 100), run('10x', 100)]).floor, '10x');
  const up = [run('10x', 100), run('10x', 100), run('10x', 100), run('100x', 30), run('10x', 100), run('100x', 100), run('100x', 92), run('delusional', 100)];
  assert.equal(score(up).floor, 'delusional');
  // asks under the floor don't count toward the next one
  assert.equal(score([run('10x', 100), run('10x', 100), run('10x', 100), run('10x', 100), run('10x', 100), run('10x', 100)]).floor, '100x');
  assert.match(scoreReport(score(up)), /FLOOR: delusional$/);
  assert.match(scoreReport(score([])), /FLOOR: 10x$/);
});

test('score notes: everything got there, or three stopped early', () => {
  const run = (size, reach) => ({ size, reach });
  assert.ok(score([run('10x', 100)]).notes.some((n) => /none of them was delusional/.test(n)));
  assert.ok(score([run('100x', 10), run('100x', 20), run('delusional', 5)]).notes.some((n) => /stopped early/.test(n)));
});

test('init, mode and home', () => {
  const dir = tmp();
  assert.deepEqual(init(dir).made.sort(), ['README.md', 'asks.jsonl', 'me.md', 'mode']);
  assert.deepEqual(init(dir).made, []);
  assert.equal(mode('status', dir), 'off');
  assert.equal(mode('on', dir), 'on');
  assert.equal(mode(undefined, dir), 'on');
  assert.throws(() => mode('maybe', dir));
  assert.equal(home({ DELUSIONAL_HOME: dir }), dir);
  const cwd = tmp();
  assert.ok(home({}, cwd).endsWith('my-delusional'));
  init(join(cwd, '.delusional'));
  assert.equal(home({}, cwd), join(cwd, '.delusional'));
});

test('the command line: lint exits 1 until the rewrite is ready', () => {
  const out = [];
  assert.equal(main(['lint', join(skill, 'examples', 'lost-deals.json')], (s) => out.push(s)), 0);
  assert.match(out.join('\n'), /REWRITE READY$/);
  assert.equal(main(['nope'], () => {}), 1);
  assert.equal(main([], () => {}), 0);
  assert.equal(Object.keys(KINDS).length, 7);
});

test('every example in examples/ is ready, with three sizes', () => {
  const dir = join(skill, 'examples');
  const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
  assert.ok(files.length >= 8, 'at least 8 examples');
  for (const f of files) {
    const cards = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    assert.equal(cards.length, 3, f);
    const r = lint(cards);
    assert.equal(r.ready, true, `${f}\n${lintReport(r)}`);
    assert.equal(r.warnings.length, 0, `${f}: every example names its source`);
  }
});

test('the plugin files exist, and every link in the skill points at a file', () => {
  for (const p of ['plugins/delusional/hooks/mode.sh', 'plugins/delusional/hooks/hooks.json', 'plugins/delusional/.claude-plugin/plugin.json', '.claude-plugin/marketplace.json']) {
    assert.ok(existsSync(join(root, p)), p);
  }
  const files = ['SKILL.md', ...readdirSync(join(skill, 'references')).map((f) => join('references', f))];
  for (const f of files) {
    const body = readFileSync(join(skill, f), 'utf8');
    for (const m of body.matchAll(/\]\((?!https?:)([^)#]+)\)/g)) {
      assert.ok(existsSync(join(skill, dirname(f), m[1])), `${f} links to ${m[1]}`);
    }
  }
  const market = JSON.parse(readFileSync(join(root, '.claude-plugin', 'marketplace.json'), 'utf8'));
  const plugin = JSON.parse(readFileSync(join(root, 'plugins', 'delusional', '.claude-plugin', 'plugin.json'), 'utf8'));
  assert.equal(market.plugins[0].version, plugin.version, 'one version in both manifests');
});

test('the mode hook says nothing until the mode is on', () => {
  const hook = join(root, 'plugins', 'delusional', 'hooks', 'mode.sh');
  const dir = tmp();
  const run = () => execFileSync('sh', [hook], { env: { ...process.env, DELUSIONAL_HOME: dir }, encoding: 'utf8' });
  assert.equal(run(), '');
  mode('off', dir);
  assert.equal(run(), '');
  mode('on', dir);
  assert.match(run(), /^Delusional mode is on/);
});

test('EXAMPLES.md is what the gallery script writes', async () => {
  const { gallery } = await import('../scripts/gallery.mjs');
  assert.equal(readFileSync(join(root, 'EXAMPLES.md'), 'utf8'), gallery(), 'run: npm run gallery');
});
