import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, existsSync, writeFileSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { lint, lintCard, lintReport, render, link, log, readAsks, readLog, parseResult, score, scoreReport, init, mode, home, FLOOR_LINE, GUARD_LINE, SIZES, KINDS, main } from '../plugins/delusional/skills/delusional/scripts/delusional.mjs';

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

test('the check cannot be you, Claude or a feeling', () => {
  const bad = ['you', 'Claude', 'me', 'we', 'the user', 'the model', 'an AI', 'TBD', '?', 'a careful self-review', 'my own judgment', 'double-check it',
    "the team's gut feeling", 'a second pass by Claude', 'sanity check', 'it looks right', 'the same agent', 'vibes'];
  for (const by of bad) {
    const c = good(); c.check.by = by;
    assert.ok(lintCard(c).some((x) => x.startsWith('check.by')), by);
  }
  const fine = ['the bank export', 'my accountant, Dana', 'a fresh agent with no context', 'a new Claude with no memory of the work', 'the live pricing page', 'your CRM export',
    'I open the CRM and compare', 'the assistant manager, Sam Lee', 'the financial model in Sheets', 'the AI Act text on eur-lex.europa.eu', 'the 10 deals I kept back'];
  for (const by of fine) {
    const c = good(); c.check.by = by;
    assert.deepEqual(lintCard(c), [], by);
  }
});

test('how the check is done cannot be a feeling either', () => {
  const bad = ['Claude rereads the summary and confirms it is right.', 'I will read it and see if it looks good.', 'Double-check everything carefully before you finish.',
    'You grade your own answers out of ten.', 'TBD TBD TBD TBD TBD', 'Sources are included at the bottom.', 'Get feedback from the team on it.'];
  for (const how of bad) {
    const c = good(); c.check.how = how;
    assert.ok(lintCard(c).some((x) => x.startsWith('check.how')), how);
  }
  const fine = ['I pick 5 rows at random and open their links.', 'A new agent with no memory of the work lists every place the plan breaks a rule.',
    'She says yes or no to one line: I can file from this.', 'Every formula recalculates when I change the price in B2.'];
  for (const how of fine) {
    const c = good(); c.check.how = how;
    assert.deepEqual(lintCard(c), [], how);
  }
});

test('no number, some instead of every, scripted steps, too long, nothing bigger', () => {
  const problem = (change, start) => { const c = good(); change(c); return lintCard(c).some((x) => x.startsWith(start)); };
  assert.ok(problem((c) => { c.number = 'a lot of leads'; }, 'number'));
  assert.ok(!problem((c) => { c.number = 'every invoice of the year'; }, 'number'));
  for (const scope of ['the best leads', 'any', 'not every lead: only the warm ones', 'a few of them']) assert.ok(problem((c) => { c.scope = scope; }, 'scope'), scope);
  for (const scope of ['everything in the Drive folder', 'the full year, not one month', 'every call, not a sample', '100% of the invoices']) assert.ok(!problem((c) => { c.scope = scope; }, 'scope'), scope);
  for (const ask of ['Do this:\n1. Read all 312 leads\n2. Write the emails', 'First read all 214 calls. Then list the patterns. Finally email me the top 3.', 'Do this:\n- Read the 214 calls\n- List the patterns']) {
    assert.ok(problem((c) => { c.ask = ask; }, 'ask: it scripts'), ask);
  }
  for (const ask of ['Step 2 of our signup loses 40% of people. Find out why from all 1,900 session notes.', 'Read all 214 calls. First, I want the 3 patterns that cost me the most.', 'Find every invoice of fiscal year\n2026. All 1,412 of them.']) {
    assert.ok(!problem((c) => { c.ask = ask; }, 'ask'), ask);
  }
  assert.ok(problem((c) => { c.ask = Array(95).fill('word').join(' '); }, 'ask: 95 words'));
  assert.ok(problem((c) => { c.ask = 'x'.repeat(800); }, 'ask'));
  assert.ok(problem((c) => { c.ask = c.small + '.'; }, 'ask: same as the small ask'));
  assert.ok(problem((c) => { c.goal = c.small.toUpperCase() + '!'; }, 'goal'));
  for (const done of ['a great result', 'no errors', 'All good', 'The team is happy.']) assert.ok(problem((c) => { c.done = done; }, 'done'), done);
  for (const done of ['Twenty drafts, one per lead.', 'Nothing is left unmatched.', 'All the invoices have a document.']) assert.ok(!problem((c) => { c.done = done; }, 'done'), done);
  assert.ok(problem((c) => { c.check.kind = ['count']; }, 'check.kind'));
});

test('three cards: one of each size, three different asks, one small ask', () => {
  const three = () => SIZES.map((size, i) => ({ ...good(), check: { ...good().check }, size, ask: `${good().ask} v${i}` }));
  assert.equal(lint(three()).ready, true);
  let cards = three(); cards[1].size = '10x';
  assert.equal(lint(cards).ready, false);
  cards = three(); cards[2].ask = cards[0].ask.toUpperCase() + '!';
  assert.match(lintReport(lint(cards)), /same ask/);
  cards = three(); cards[2].small = 'Something else entirely';
  assert.match(lintReport(lint(cards)), /different small asks/);
  assert.equal(lint([]).ready, false);
  assert.equal(lint(three().slice(0, 2)).ready, false);
  assert.equal(lint([null, 'x', 3]).ready, false);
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
  assert.match(p, /The check is the CRM export, never your opinion or mine: /);
  assert.ok(p.includes(GUARD_LINE));
  assert.ok(link(p).startsWith('https://claude.ai/code?prompt='));
  assert.equal(decodeURIComponent(link(p).split('prompt=')[1]), p);
  assert.ok(!/['()!*]/.test(link("it's (all) done!").split('prompt=')[1]));
});

test('log needs how far it got, the proof, and what stopped it', () => {
  const dir = tmp();
  assert.throws(() => log(good(), { reach: 'far', proof: '187 rows' }, dir), /0 to 100/);
  assert.throws(() => log(good(), { reach: '0x10', proof: '187 rows' }, dir), /0 to 100/);
  assert.throws(() => log(good(), { reach: 140, proof: '187 rows' }, dir), /0 to 100/);
  assert.throws(() => log(good(), { reach: 60, proof: '' }, dir), /proof/);
  assert.throws(() => log(good(), { reach: 95, proof: 'it looks good' }, dir), /proof/);
  assert.throws(() => log(good(), { reach: 60, proof: '187 of 312 rows' }, dir), /stopped/);
  assert.throws(() => log(good(), { reach: 89.4, proof: '279 of 312 rows' }, dir), /stopped/);
  const bad = good(); bad.check.by = 'Claude';
  assert.throws(() => log(bad, { reach: 100, proof: '312 of 312' }, dir), /not ready/);
  assert.throws(() => log(null, { reach: 100, proof: '312 of 312' }, dir), /not ready/);
  assert.equal(readAsks(dir).length, 0, 'a refused log writes nothing');
  log(good(), { reach: '60%', proof: '187 of 312 rows match the CRM, $48,210 of $77,900', stopped: '125 leads have no company name', date: '2026-12-04' }, dir);
  log(good(), { reach: 100, proof: '312 of 312', date: '2026-12-05' }, dir);
  assert.throws(() => log(good(), { reach: 100, proof: '312 of 312', date: '2026-12-05' }, dir), /already logged/);
  log(good(), { reach: 100, proof: '312 of 312', date: '2026-12-05', again: true }, dir);
  const asks = readAsks(dir);
  assert.equal(asks.length, 3);
  assert.equal(asks[0].reach, 60);
  const md = readFileSync(join(dir, 'asks.md'), 'utf8');
  assert.match(md, /\| 2026-12-04 \| 100x \|/);
  assert.match(md, /125 leads have no company name/);
  assert.match(md, /\$48,210 of \$77,900/);
});

test('a damaged log is read around, never lost', () => {
  const dir = tmp(); init(dir);
  writeFileSync(join(dir, 'asks.jsonl'), '{"date":"2026-12-01","size":"10x","ask":"a","reach":"95"}\n{corrupt\n<<<<<<< HEAD\nnull\n{"date":"2026-12-02","size":"10x","ask":"b","reach":40}');
  const { asks, skipped } = readLog(dir);
  assert.equal(asks.length, 2);
  assert.equal(asks[0].reach, 95);
  assert.equal(skipped, 3);
  assert.match(scoreReport(score(asks), skipped), /3 lines in asks.jsonl could not be read/);
  log(good(), { reach: 100, proof: '312 of 312' }, dir);
  assert.equal(readLog(dir).asks.length, 3, 'the new line starts on its own line');
});

test('the referee result: three lines, or JSON', () => {
  assert.deepEqual(parseResult('REACH: 62\nPROOF: 132 of 214 calls read; see `matched.csv`, $48,210\nSTOPPED: 82 calls have no transcript'),
    { reach: '62', proof: '132 of 214 calls read; see `matched.csv`, $48,210', stopped: '82 calls have no transcript' });
  assert.equal(parseResult('reach: 100\nproof: 312 of 312\nstopped: nothing').stopped, '');
  assert.deepEqual(parseResult('{"reach":62,"proof":"132 of 214","stopped":"no transcript"}'), { reach: 62, proof: '132 of 214', stopped: 'no transcript' });
  assert.throws(() => parseResult('{oops'), /not valid JSON/);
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

test('score: the floor moves once, says so once, and only for graded wins', () => {
  const run = (size, reach, proof = '10 of 10') => ({ size, reach, proof });
  const three = [run('10x', 100), run('10x', 95), run('10x', 90)];
  assert.deepEqual(score(three).moved, { from: '10x', to: '100x' });
  assert.match(scoreReport(score(three)), /FLOOR MOVED UP: 10x -> 100x/);
  const later = [...three, run('100x', 40)];
  assert.equal(score(later).moved, null);
  assert.doesNotMatch(scoreReport(score(later)), /MOVED UP/);
  assert.ok(score(later).notes.some((n) => /Your floor is 100x/.test(n)));
  // delusional wins count at any floor, and the note never names a size that was not run
  const top = [run('delusional', 100), run('delusional', 100), run('delusional', 100)];
  assert.equal(score(top).floor, '100x');
  assert.doesNotMatch(scoreReport(score(top)), /at 10x/);
  // graded by its own author: it does not move the floor
  assert.equal(score([run('10x', 100, 'not refereed: 10 of 10'), run('10x', 100, 'not refereed: ok'), run('10x', 100, 'not refereed: ok')]).floor, '10x');
});

test('score notes: everything got there, or three stopped early', () => {
  const run = (size, reach) => ({ size, reach });
  assert.ok(score([run('10x', 100), run('10x', 100), run('100x', 100)]).notes.some((n) => /still too small/.test(n)));
  assert.equal(score([run('10x', 100)]).notes.length, 0);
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
  assert.ok(!home({ DELUSIONAL_HOME: '~/somewhere' }).includes('~'));
  const cwd = tmp();
  assert.ok(home({}, cwd).endsWith('my-delusional'));
  init(join(cwd, '.delusional'));
  assert.equal(home({}, cwd), join(cwd, '.delusional'));
  mkdirSync(join(cwd, 'deep', 'er'), { recursive: true });
  assert.equal(home({}, join(cwd, 'deep', 'er')), join(cwd, '.delusional'), 'found from a subfolder');
});

test('the command line', () => {
  const run = (...args) => { const out = []; let code; try { code = main(args, (x) => out.push(x)); } catch (e) { code = `threw: ${e.message}`; } return { code, out: out.join('\n') }; };
  const file = join(skill, 'examples', 'lost-deals.json');
  assert.match(run('lint', file).out, /REWRITE READY$/);
  assert.equal(run('lint', file).code, 0);
  assert.equal(run('nope').code, 1);
  for (const help of [[], ['help'], ['-h'], ['--help']]) assert.equal(run(...help).code, 0);
  assert.equal(Object.keys(KINDS).length, 7);
  assert.match(run('render', file).code, /--size is needed: one of 10x, 100x, delusional/);
  assert.match(run('render', file, '--size', '1000x').code, /no card of size "1000x"/);
  assert.equal(run('render', file, '--size=100x').code, 0);
  assert.match(run('lint', join(skill, 'nope.json')).code, /can't read/);
  const dir = tmp(); const empty = join(dir, 'empty.json'); writeFileSync(empty, '[]');
  assert.equal(run('lint', empty).code, 1);
  assert.match(run('render', empty).code, /no card in this file/);
});

test('log --result reads the referee file, so no shell ever touches the proof', () => {
  const dir = tmp(); const result = join(dir, 'result.txt');
  writeFileSync(result, 'REACH: 62\nPROOF: 132 of 214 calls; see `matched.csv`, $48,210 of $77,900\nSTOPPED: 82 calls have no transcript, about $29,690\n');
  const out = [];
  const old = process.env.DELUSIONAL_HOME; process.env.DELUSIONAL_HOME = join(dir, 'memory');
  try {
    assert.equal(main(['log', join(skill, 'examples', 'lost-deals.json'), '--size', '100x', '--result', result], (x) => out.push(x)), 0);
    assert.match(out.join('\n'), /^Created .*memory\nLogged: 100x, got to 62%\./);
    const [a] = readAsks(join(dir, 'memory'));
    assert.equal(a.proof, '132 of 214 calls; see `matched.csv`, $48,210 of $77,900');
    assert.equal(a.stopped, '82 calls have no transcript, about $29,690');
  } finally { if (old === undefined) delete process.env.DELUSIONAL_HOME; else process.env.DELUSIONAL_HOME = old; }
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
  writeFileSync(join(dir, 'mode'), 'on\t\r\n');
  assert.match(run(), /^Delusional mode is on/);
  // found from a subfolder of a project that has .delusional, like the engine does
  const project = tmp(); init(join(project, '.delusional')); mode('on', join(project, '.delusional'));
  mkdirSync(join(project, 'deep', 'er'), { recursive: true });
  const env = { ...process.env }; delete env.DELUSIONAL_HOME;
  assert.match(execFileSync('sh', [hook], { env, cwd: join(project, 'deep', 'er'), encoding: 'utf8' }), /^Delusional mode is on/);
});

test('EXAMPLES.md is what the gallery script writes', async () => {
  const { gallery } = await import('../scripts/gallery.mjs');
  assert.equal(readFileSync(join(root, 'EXAMPLES.md'), 'utf8'), gallery(), 'run: npm run gallery');
});
