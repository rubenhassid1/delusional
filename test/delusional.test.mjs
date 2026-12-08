import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, existsSync, writeFileSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { lint, lintCard, lintMap, lintReport, mapText, showText, WAY_LINE, hoursText, cardsOf, FORM, ASSUMED, MAP_SIZES, render, link, log, readAsks, readLog, parseResult, score, scoreReport, init, mode, home, FLOOR_LINE, GUARD_LINE, SIZES, KINDS, main } from '../plugins/delusional/skills/delusional/scripts/delusional.mjs';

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
  fails_if: 'Fewer than 280 of the 312 rows match a contact in the CRM export.',
  sources: [{ url: 'https://example.com', why: 'how a top team does it' }],
});
const goodMap = () => ({
  form: { goal: good().goal, material: 'All 312 leads in the CRM export.', rules: 'Nobody is emailed. Every email stays a draft.', proof: 'The CRM export.' },
  whys: ['To answer the people who came.', good().goal, 'Hit the quarter\'s number.'],
  assumptions: [
    { assumed: 'One email for everyone.', kind: 'habit', because: 'Writing 312 emails by hand was a week.' },
    { assumed: 'Nothing is sent without me.', kind: 'limit', because: 'Every email stays a draft.' },
    { assumed: 'Only people who signed up can be written to.', kind: 'law', because: 'The law on consent says so.' },
  ],
  constraint: 'The time it takes to write one email well.',
  sizes: { '1x': { hours: 0.5, basis: '1 email' }, '10x': { hours: 5, basis: '30 leads x 10 min' }, '100x': { hours: 52, basis: '312 leads x 10 min' }, delusional: { hours: 80, basis: '312 leads x 15 min, plus the replies sorted' } },
  premortem: [
    { reason: 'The emails all sound the same.', answer: 'Each one names a fact from the company\'s own site.' },
    { reason: 'The export has no company names.', answer: 'Nothing yet: it is the true_if line.' },
  ],
  pick: '100x',
});
const three = () => SIZES.map((size, i) => ({ ...good(), check: { ...good().check }, size, ask: `${good().ask} v${i}` }));
const whole = () => ({ map: goodMap(), cards: three() });
const tmp = () => mkdtempSync(join(tmpdir(), 'delusional-'));

test('a complete card is ready', () => {
  assert.deepEqual(lintCard(good()), []);
  const r = lint(good());
  assert.equal(r.ready, true);
  assert.match(lintReport(r), /^CARD READY$/m);
  assert.ok(!/REWRITE/.test(lintReport(r)), 'one card alone is never called a rewrite');
});

test('a big wish with no check is not ready', () => {
  const c = good(); c.check = { kind: 'vibes', by: '', how: '' };
  const p = lintCard(c);
  assert.equal(p.filter((x) => x.startsWith('check.')).length, 3);
  assert.match(lintReport(lint(c)), /CARD NOT READY: 3 to fix$/);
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

test('three cards: one of each size, three different asks, one small ask, one goal', () => {
  assert.equal(lint(whole()).ready, true, lintReport(lint(whole())));
  assert.match(lintReport(lint(whole())), /REWRITE READY$/);
  let f = whole(); f.cards[1].size = '10x';
  assert.equal(lint(f).ready, false);
  f = whole(); f.cards[2].ask = f.cards[0].ask.toUpperCase() + '!';
  assert.match(lintReport(lint(f)), /same ask/);
  f = whole(); f.cards[2].small = 'Something else entirely';
  assert.match(lintReport(lint(f)), /different small asks/);
  f = whole(); f.cards[2].goal = 'Another goal';
  assert.match(lintReport(lint(f)), /different goals/);
  assert.equal(lint([]).ready, false);
  assert.equal(lint({ map: goodMap(), cards: three().slice(0, 2) }).ready, false);
  assert.equal(lint([null, 'x', 3]).ready, false);
  assert.equal(cardsOf(whole()).length, 3);
  assert.equal(cardsOf(three()).length, 3);
  assert.equal(cardsOf(good()).length, 1);
});

test('three cards with no map are not ready: the thinking was skipped', () => {
  const r = lint(three());
  assert.equal(r.ready, false);
  assert.match(lintReport(r), /map: missing/);
  assert.match(lintReport(lint({ cards: three() })), /map: missing/);
});

test('the map: the form was answered, the whys go up, the goal is one of them', () => {
  const bad = (change, re) => { const f = whole(); change(f.map, f); const r = lint(f); assert.equal(r.ready, false); assert.match(lintReport(r), re); };
  for (const k of Object.keys(FORM)) bad((m) => { m.form[k] = ' '; }, new RegExp(`map\\.form\\.${k}: missing`));
  assert.deepEqual(Object.keys(FORM), ['goal', 'material', 'rules', 'proof']);
  { const f = whole(); f.map.form.rules = 'None.'; assert.equal(lint(f).ready, true, '"none" is an answer to the rules question'); }
  bad((m) => { delete m.pick; }, /map\.pick: missing/);
  bad((m) => { m.pick = '1000x'; }, /map\.pick: missing/);
  bad((m) => { delete m.form; }, /map\.form\.goal/);
  bad((m) => { m.whys = m.whys.slice(0, 2); }, /map\.whys: 2 lines/);
  bad((m) => { m.whys = 'because'; }, /map\.whys: 0 lines/);
  bad((m) => { m.whys[2] = m.whys[0].toUpperCase(); }, /two lines say the same thing/);
  bad((m, f) => { m.whys[0] = f.cards[0].small; }, /repeats the small ask/);
  bad((m) => { m.whys[1] = 'Something near the goal'; }, /the goal on the cards is not one of these lines/);
});

test('the map: what the small ask assumed is a law, a limit or a habit, and one habit goes', () => {
  const bad = (change, re) => { const f = whole(); change(f.map); assert.match(lintReport(lint(f)), re); assert.equal(lint(f).ready, false); };
  assert.deepEqual(Object.keys(ASSUMED), ['law', 'limit', 'habit']);
  bad((m) => { m.assumptions.pop(); }, /map\.assumptions: 2 listed/);
  bad((m) => { m.assumptions[0].kind = 'guess'; }, /"kind" must be one of law, limit, habit/);
  bad((m) => { m.assumptions[0].kind = 'law'; }, /no habit found/);
  bad((m) => { m.assumptions[1].because = 'obvious'; }, /missing "because"/);
  bad((m) => { m.assumptions[2].assumed = ''; }, /missing "assumed"/);
  bad((m) => { m.constraint = 'Time'; }, /map\.constraint: missing/);
  const f = whole(); for (const a of f.map.assumptions) a.kind = 'habit';
  assert.equal(lint(f).ready, true);
  assert.ok(lint(f).warnings.some((w) => /every assumption is called a habit/.test(w)));
});

test('the map: each size is more hours by hand than the one before, with the arithmetic', () => {
  const bad = (change, re) => { const f = whole(); change(f.map); assert.match(lintReport(lint(f)), re); assert.equal(lint(f).ready, false); };
  assert.deepEqual(MAP_SIZES, ['1x', '10x', '100x', 'delusional']);
  bad((m) => { delete m.sizes['100x']; }, /map\.sizes\.100x: missing "hours"/);
  bad((m) => { m.sizes['1x'].hours = 0; }, /map\.sizes\.1x: missing "hours"/);
  bad((m) => { m.sizes['10x'].basis = 'a lot of leads'; }, /map\.sizes\.10x: missing "basis"/);
  bad((m) => { m.sizes.delusional.hours = 52; }, /a bigger size takes no more hours/);
  bad((m) => { m.premortem.pop(); }, /map\.premortem: 1 listed/);
  bad((m) => { m.premortem[0].answer = ''; }, /map\.premortem\[1\]: missing "answer"/);
  const f = whole(); f.map.sizes.delusional.hours = 40; f.map.sizes['100x'].hours = 30;
  assert.equal(lint(f).ready, true);
  assert.ok(!lint(f).warnings.some((w) => /times the small ask/.test(w)), 'a size under 100 times is not a note: with nothing counted, the hours are a guess');
  assert.deepEqual(lintMap(goodMap(), three()), { problems: [], notes: [] });
  assert.equal(hoursText(0.5), '30 min');
  assert.equal(hoursText(3), '3 h');
  assert.equal(hoursText(10), '10 h (1 day)');
  assert.equal(hoursText(120), '120 h (3 weeks)');
  assert.equal(hoursText(1200), '1,200 h (30 weeks)');
  assert.equal(hoursText(NaN), '?');
});

test('a card says what failure looks like, as something counted', () => {
  const problem = (v) => { const c = good(); c.fails_if = v; return lintCard(c).filter((x) => x.startsWith('fails_if')); };
  assert.equal(problem(undefined).length, 1);
  assert.equal(problem('It is not good enough.').length, 1);
  assert.equal(problem(good().done).length, 1);
  assert.equal(problem('5 or fewer of the 10 predictions are right.').length, 0);
  assert.equal(problem('None of the hidden customers are in the list.').length, 0);
});

test('show: the ask to make instead comes first, in full, then the other sizes in full, then why', () => {
  const t = showText(whole());
  assert.equal(mapText, showText);
  assert.ok(t.startsWith(`**You were about to ask:** ${good().small}\nThat is about 30 min of work by hand: 1 email.`));
  assert.match(t, /## Ask this instead\n\n\*\*100x\*\* · about 52 h \(1\.5 weeks\) of work by hand \(312 leads x 10 min\) · about 104 times your ask\n\n```text\nDraft an email/);
  assert.ok(t.indexOf('```text') < t.indexOf('## Why this is the ask'), 'the prompt is above the reasons');
  assert.match(t, /It has failed if: Fewer than 280/);
  assert.match(t, /\*\*For it to work:\*\* The CRM export has a company name/);
  assert.match(t, new RegExp(`2\\. \\*\\*${good().goal}\\*\\* ← your goal\n3\\. Hit the quarter's number\\. \\*\\(left for later\\)\\*`));
  assert.match(t, /\| Habit \| One email for everyone\. \| It goes\. Writing 312 emails/);
  assert.match(t, /\| Law \| Only people who signed up/);
  assert.match(t, /\*\*The one thing in the way today\.\*\* The time it takes/);
  assert.ok(!/You said|Nobody answered/.test(t), 'their own answers are not repeated to them');
  assert.ok(t.indexOf('## The other sizes') > t.indexOf('**For it to work:**') && t.indexOf('## The other sizes') < t.indexOf('## Why this is the ask'), 'the other sizes come before the reasons');
  const rest = t.slice(t.indexOf('## The other sizes'), t.indexOf('## Why this is the ask'));
  assert.equal((rest.match(/```text/g) || []).length, 2, 'the two other sizes are there in full, each in its own block');
  assert.ok(rest.indexOf('**Delusional**') < rest.indexOf('**10x**'), 'biggest first');
  assert.equal((rest.match(/If you can\'t get there, show me how far you got/g) || []).length, 2);
  const unanswered = whole(); for (const k of ['goal', 'material', 'rules', 'proof']) unanswered.map.form[k] = `assumed: ${unanswered.map.form[k]}`;
  assert.match(showText(unanswered), /\*\*Nobody answered the form, so I assumed\.\*\* Goal: .* · All of it: All 312 leads in the CRM export\. · Rules: Nobody is emailed/);
  const few = whole(); few.map.sizes['100x'].hours = 12; few.map.sizes['10x'].hours = 5; few.map.sizes.delusional.hours = 20;
  assert.ok(!/times your ask/.test(showText(few)), 'under 100 times, the number is left out');
  assert.match(t, /\*\*10x\*\* · about 5 h of work by hand/);
  assert.match(t, /\*\*Delusional\*\* · about 80 h \(2 weeks\) of work by hand/);
  assert.ok(!/\| \*\*100x\*\* \|/.test(t), 'the picked size is not repeated in the table');
  for (const line of t.split('```text')[1].split('```')[0].split('\n')) assert.ok(line.length <= 96, 'the prompt is wrapped so it never scrolls sideways');
  const dir = tmp(); const ok = join(dir, 'ok.json'); const no = join(dir, 'no.json');
  writeFileSync(ok, JSON.stringify(whole())); writeFileSync(no, JSON.stringify(three()));
  const out = [];
  assert.equal(main(['show', ok], (x) => out.push(x)), 0);
  assert.equal(out.join('\n'), t);
  out.length = 0;
  assert.equal(main(['map', ok], (x) => out.push(x)), 0, 'the old name still works');
  out.length = 0;
  assert.equal(main(['show', no], (x) => out.push(x)), 1);
  assert.match(out.join('\n'), /REWRITE NOT READY/);
});

test('a card with no sources passes, with a note', () => {
  const c = good(); delete c.sources;
  const r = lint(c);
  assert.equal(r.ready, true);
  assert.equal(r.warnings.length, 1);
});

test('render: the ask, done, the check, what failure is, no steps, the floor line last', () => {
  const p = render(good());
  assert.match(p, /\n\nIt has failed if: Fewer than 280 of the 312 rows/);
  assert.equal(p.split('\n\n').length, 7);
  assert.equal(p.split('\n\n')[4], WAY_LINE);
  assert.ok(!/Whatever you do/.test(p), 'no rules, no rules line');
  { const c = good(); c.rules = 'Nobody is emailed.'; assert.match(render(c), /\n\nWhatever you do: Nobody is emailed\. Anything that sends/); }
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

test('the referee result: 5 lines, a reach written the way a referee writes it', () => {
  const five = 'REACH: 62 (of 100)\nPROOF: Opened 20 of 214 quotes; Claude cited 38 calls, all found\nSTOPPED: 82 calls have no transcript\nWRONG: nothing found\nMISSED: 14 refunds over $500 in refunds.csv';
  assert.deepEqual(parseResult(five), { reach: '62', proof: 'Opened 20 of 214 quotes; Claude cited 38 calls, all found', stopped: '82 calls have no transcript' });
  for (const [raw, want] of [['62%', '62'], ['62/100', '62'], ['62 out of 100', '62'], ['89.4', '89.4'], ['7 of 10', '7 of 10'], ['about 60', 'about 60']]) {
    assert.equal(parseResult(`REACH: ${raw}\nPROOF: 10 of 10 rows\nSTOPPED: nothing`).reach, want, raw);
  }
  const dir = tmp();
  const entry = log(good(), parseResult(five), dir);
  assert.equal(entry.reach, 62);
  assert.match(entry.proof, /Claude cited 38 calls/);
  assert.doesNotThrow(() => log(good(), { reach: 62, proof: 'not refereed: re-read every row, 62 of 100 pass', stopped: '38 rows have no date' }, tmp()));
  assert.throws(() => log(good(), { reach: 95, proof: 'not refereed: ok' }, tmp()), /proof/);
  assert.throws(() => log(good(), { reach: 95, proof: 'the numbers seem fine to me' }, tmp()), /proof/);
  assert.throws(() => log(good(), parseResult('REACH: 7 of 10\nPROOF: 7 of 10 rows\nSTOPPED: nothing'), tmp()), /0 to 100/);
});

test('the lines that save the memory folder stop when the folder is unknown', () => {
  const skill = readFileSync(new URL('../plugins/delusional/skills/delusional/SKILL.md', import.meta.url), 'utf8');
  const setup = readFileSync(new URL('../plugins/delusional/skills/delusional/references/setup.md', import.meta.url), 'utf8');
  for (const page of [skill, setup]) {
    const lines = page.split('\n').filter((l) => /git (add|init)/.test(l));
    assert.ok(lines.length >= 1);
    for (const l of lines) assert.match(l, /^d="\$\(delusional home\)" && \[ -n "\$d" \] && cd "\$d" && /, l);
  }
  assert.doesNotMatch(skill + setup, /cd "\$\(/, 'cd "$(...)" with an empty answer stays in the folder they work in');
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
  assert.equal(run('render', file).code, 0);
  assert.match(run('render', file).out, /^## Delusional\n\n[\s\S]+## 100x\n\n[\s\S]+## 10x\n\n/);
  assert.match(run('render', file, '--size', '1000x').code, /no card of size "1000x"/);
  assert.equal(run('render', file, '--size=100x').code, 0);
  assert.match(run('lint', join(skill, 'nope.json')).code, /can't read/);
  assert.equal(run('map', file).code, 0);
  assert.equal(run('assumed').code, 0);
  const dir = tmp(); const empty = join(dir, 'empty.json'); writeFileSync(empty, '[]');
  assert.equal(run('lint', empty).code, 1);
  assert.equal(run('render', empty).code, 1);
  assert.match(run('render', empty).out, /REWRITE NOT READY/);
  // --again takes no value, so it can sit before the file name
  assert.equal(run('lint', '--again', file).code, 0);
  // a file that starts with a byte-order mark still reads
  const bom = join(dir, 'bom.json'); writeFileSync(bom, '\uFEFF' + readFileSync(file, 'utf8'));
  assert.equal(run('lint', bom).code, 0);
});

test('a file of placeholders is refused, line by line', () => {
  const f = whole();
  f.map.form = { goal: f.cards[0].goal, material: 'x', rules: 'n/a', proof: '?' };
  f.map.whys = ['a b', f.cards[0].goal, 'why why why'];
  f.map.assumptions = [{ assumed: 'x', kind: 'habit', because: 'yes yes yes' }, { assumed: 'One email.', kind: 'habit', because: 'It was a week of work.' }, { assumed: 'One email.', kind: 'limit', because: 'It stays a draft always.' }];
  f.map.constraint = 'time time time';
  f.map.premortem = [{ reason: 'bad bad bad', answer: 'ok' }, { reason: 'The export has no names.', answer: 'nothing yet' }];
  const t = lintReport(lint(f));
  for (const re of [/map\.form\.material: missing/, /map\.form\.rules: missing/, /map\.form\.proof: missing/, /a line is under 3 words/, /map\.assumptions\[1\]: missing "assumed"/, /map\.assumptions\[1\]: missing "because"/, /two of them say the same thing/, /map\.constraint: missing/, /map\.premortem\[1\]: missing "reason"/, /map\.premortem\[1\]: missing "answer"/]) assert.match(t, re);
  assert.ok(!/map\.premortem\[2\]/.test(t), '"nothing yet" is an answer');
});

test('the map: the goal is their answer, hours are numbers, and the biggest is at least double', () => {
  const bad = (change, re) => { const f = whole(); change(f.map, f); const r = lint(f); assert.equal(r.ready, false); assert.match(lintReport(r), re); };
  bad((m) => { m.form.goal = 'Something they never said'; }, /map\.form\.goal: it is not the goal on the cards/);
  bad((m) => { m.sizes['10x'].hours = '5'; }, /map\.sizes\.10x: missing "hours"/);
  bad((m) => { m.sizes.delusional.hours = 30000; }, /map\.sizes\.delusional: missing "hours"/);
  bad((m) => { m.sizes = { '1x': { hours: 10, basis: '1 x 10 h' }, '10x': { hours: 11, basis: '1 x 11 h' }, '100x': { hours: 12, basis: '1 x 12 h' }, delusional: { hours: 13, basis: '1 x 13 h' } }; }, /under 2 times the small ask/);
  bad((m) => { m.premortem[1].reason = m.premortem[0].reason; }, /two reasons say the same thing/);
  let f = whole(); f.map.form.goal = `assumed: ${f.cards[0].goal}`;
  assert.equal(lint(f).ready, true, 'a skipped form is marked, not refused');
  f = whole(); f.map.whys = [f.map.whys[0], 'So the leads get an answer this week.', f.cards[0].goal];
  assert.ok(lint(f).warnings.some((w) => /the whys stop at the goal/.test(w)));
});

test('a card: the ask is not the small ask with words added, the check is not "me, then"', () => {
  const problem = (change, key) => { const c = good(); change(c); return lintCard(c).some((x) => x.startsWith(key)); };
  assert.ok(problem((c) => { c.ask = `${c.small} for every one of the 312 leads`; }, 'ask'));
  for (const by of ['me, with the export', 'you (later)', 'somebody on the team', 'a colleague', 'the team']) assert.ok(problem((c) => { c.check.by = by; }, 'check.by'), by);
  for (const by of ['the CRM export', 'my accountant, Dana', 'the 10 deals I kept back']) assert.ok(!problem((c) => { c.check.by = by; }, 'check.by'), by);
  assert.ok(problem((c) => { c.fails_if = `${c.done} Or not.`; }, 'fails_if'));
  assert.ok(problem((c) => { c.fails_if = '3 of 0 rows match.'; }, 'fails_if'));
  assert.ok(problem((c) => { c.fails_if = 'All 312 rows match a contact.'; }, 'fails_if'));
});

test('map, render and log refuse a file that is not whole', () => {
  const dir = tmp(); const one = join(dir, 'one.json'); const set = join(dir, 'set.json');
  writeFileSync(one, JSON.stringify(good())); writeFileSync(set, JSON.stringify(three()));
  const run = (...args) => { const out = []; let code; try { code = main(args, (x) => out.push(x)); } catch (e) { code = `threw: ${e.message}`; } return { code, out: out.join('\n') }; };
  assert.equal(run('map', one).code, 1);
  assert.match(run('map', one).out, /one card, with no map/);
  assert.equal(run('render', set, '--size', '100x').code, 1);
  assert.match(run('render', set, '--size', '100x').out, /map: missing/);
  assert.match(String(run('log', set, '--size', '100x', '--reach', '50', '--proof', '156 rows', '--stopped', 'time').code), /not ready, so nothing from it can be logged/);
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
    const file = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    assert.equal(file.cards.length, 3, f);
    const r = lint(file);
    assert.equal(r.ready, true, `${f}\n${lintReport(r)}`);
    assert.ok(!r.warnings.some((w) => /no sources/.test(w)), `${f}: every example names its source`);
    assert.ok(file.map.whys.length >= 4, `${f}: the ladder goes one step past the goal`);
    assert.deepEqual(new Set(file.map.assumptions.map((a) => a.kind)), new Set(['habit', 'limit', 'law']), `${f}: shows all three kinds`);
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
  const { gallery, page } = await import('../scripts/gallery.mjs');
  assert.equal(readFileSync(join(root, 'EXAMPLES.md'), 'utf8'), gallery(), 'run: npm run gallery');
  assert.equal(readFileSync(join(skill, 'references', 'page.md'), 'utf8'), page(), 'run: npm run gallery');
  const { readme } = await import('../scripts/gallery.mjs');
  assert.equal(readFileSync(join(root, 'README.md'), 'utf8'), readme(), 'run: npm run gallery');
});

test('dist/delusional.zip is the skill as it is now, with nothing the Claude app can not fill in', async () => {
  const { pack, forApp, ZIP } = await import('../scripts/pack.mjs');
  assert.ok(readFileSync(ZIP).equals(pack()), 'run: npm run pack');
  const md = forApp(readFileSync(join(skill, 'SKILL.md'), 'utf8'));
  assert.ok(!md.includes('$ARGUMENTS') && !md.includes('CLAUDE_SKILL_DIR'));
  const description = md.match(/^description: (.*)$/m)[1];
  assert.ok(description.length <= 1024, 'the Claude app cuts a description at 1,024 characters');
});

test('form: the second form puts the picked size first, each with the 4 parts that differ, then "Just the prompts"', async () => {
  const { formInput } = await import('../plugins/delusional/skills/delusional/scripts/delusional.mjs');
  const whole = JSON.parse(readFileSync(join(skill, 'examples', 'lost-deals.json'), 'utf8'));
  const q = formInput(whole).questions[0];
  assert.equal(q.header, 'Run');
  assert.deepEqual(q.options.map((o) => o.label), ['Delusional (Recommended)', '100x', '10x', 'Just the prompts']);
  for (const o of q.options.slice(0, 3)) {
    const flat = o.preview.replace(/\s+/g, ' ');
    assert.ok(flat.includes('Done means:') && flat.includes('The check is') && flat.includes('It has failed if:') && flat.endsWith('show me how far you got.') && !flat.includes('use everything you have'), o.label);
    assert.ok(o.preview.length < 1200, 'a preview is short enough to be passed on as it is');
    assert.ok(o.preview.split('\n').every((l) => l.length <= 76));
    assert.ok(o.label.split(' ').length <= 5 && /^About .* by hand\. Checked by /.test(o.description));
  }
  assert.ok(q.header.length <= 12 && q.options.length <= 4);
  const out = [];
  assert.equal(main(['form', join(skill, 'examples', 'lost-deals.json')], (l) => out.push(l)), 0);
  assert.deepEqual(JSON.parse(out.join('\n')), formInput(whole));
});
