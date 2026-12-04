#!/usr/bin/env node
// Delusional: the small engine behind the skill. No dependencies, one file.
// It does the parts that should never depend on a model's mood:
//   lint    is this rewrite a big ask that can be checked, or only a big wish?
//   render  the card as one prompt, plus a link that opens Claude Code with it typed in
//   log     what came back, and how far it got
//   score   your asks so far, and the size you should not go under any more
//   init / home / mode   the memory folder
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SIZES = ['10x', '100x', 'delusional'];
export const KINDS = {
  count: 'a count anyone can redo: 100 rows, each with the 4 fields filled.',
  run: 'it runs: the formulas recalculate, the page loads, the file opens.',
  world: 'the outside world: a link that opens, a quote found word for word at its address, a price on the live page.',
  record: 'a record you already trust: the bank export, the CRM, the signed contract. The result must match it.',
  'fresh-eyes': 'a new agent with no memory of the work, told to break it.',
  holdout: 'a part you hid: it predicts the deals you kept back, and you compare.',
  person: 'a named person who is not you, with the line they must say yes to.',
};
export const GUARD_LINE = 'Anything that sends, publishes, pays, deletes or overwrites stays a draft until I say yes.';
export const FLOOR_LINE = "If you can't get there, show me how far you got and what stopped you.";
const GOT_THERE = 90; // reach, in %, from which an ask counts as "got there"
const STREAK = 3;     // this many in a row at your floor or above, and the floor moves up

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const words = (s) => text(s).split(/\s+/).filter(Boolean).length;
const norm = (s) => text(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const same = (a, b) => norm(a) === norm(b);

// Nobody: the check names no one, or names the two who can't be the judge.
const NOBODY = /^(you|me|i|we|us|myself|yourself|ourselves|the user|the author|the (model|ai|assistant|agent)|an? ai|ai|self|tbd|todo|n\/?a|none|\?+)\W*$/i;
// A feeling, or the same Claude grading its own work...
const SELF = /\b(claude|the same (agent|model|session)|this (agent|session|model)|self[- ]?(review|check|grad\w*)|double[- ]?check\w*|sanity check|re-?read\w*|careful\w* review|(my|your|our|its) (own )?(judg\w+|opinion|review|feel\w*|gut)|(grade|score|judge|rate|review)s? (your|its|their) own|gut (feel\w*|check)|vibes?|(looks?|seems?|feels?) (right|good|fine))\b/i;
// ...unless it is a different agent, one that never saw the work.
const FRESH = /\b(fresh|new|another|different|separate)\b[^.]*\b(agent|claude|model|session)\b|\bsecond (agent|claude|model)\b|no memory|never saw/i;
const feeling = (s) => SELF.test(s) && !FRESH.test(s);
const STEP = /(^|[\n.:;]\s*)(\(?\d+[.)]\s|[-•*]\s|step\s*(\d|one|two)|first(ly)?\b|second(ly)?\b|then\b|next\b|after that\b|finally\b|lastly\b)/gi;
const COUNTABLE = /\d|\b(every|each|none|zero|nothing|both|one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|hundred)\b|\ball (the|of|its|their|my|our)\b/i;

/** Problems with one card. An empty list means the card is ready. */
export function lintCard(card) {
  const out = [];
  const miss = (field, why) => out.push(`${field}: ${why}`);
  if (!card || typeof card !== 'object' || Array.isArray(card)) return ['card: not a card. A card is { small, goal, size, ask, number, scope, done, check, true_if }.'];
  if (!text(card.small)) miss('small', 'missing. The ask exactly as it was typed.');
  if (!text(card.goal)) miss('goal', 'missing. What the small ask was for.');
  else if (same(card.goal, card.small)) miss('goal', 'same as the small ask. Ask "what is this for?" once more.');
  if (!SIZES.includes(card.size)) miss('size', `must be one of ${SIZES.join(', ')}.`);
  const ask = text(card.ask);
  if (!ask) miss('ask', 'missing. The big ask, as an outcome.');
  else {
    if (same(ask, card.small)) miss('ask', 'same as the small ask. Nothing got bigger.');
    if (words(ask) > 90 || ask.length > 700) miss('ask', `${words(ask)} words. The size is in the goal, not in the word count: 90 words at most.`);
    if ((ask.match(STEP) || []).length >= 2) miss('ask', 'it scripts the steps. Give the goal, and let Claude find the way.');
  }
  if (!/\d|\b(every|all|each)\b/i.test(text(card.number))) miss('number', 'no number. Count it: "all 214 calls". If the material is out of reach for now, say "every": "every invoice of the year".');
  const scope = text(card.scope);
  if (!/\b(every(thing|one|body)?|all|each|entire|whole|full|complete)\b|100%/i.test(scope) || /\bnot (all|every|each)\b/i.test(scope)) miss('scope', 'say "every", "all" or "each". Some is the small version.');
  if (!text(card.done)) miss('done', 'missing. What done means.');
  else if (!COUNTABLE.test(card.done)) miss('done', 'nobody could count it. Put a number or "every" in it.');
  const check = card.check && typeof card.check === 'object' ? card.check : {};
  if (typeof check.kind !== 'string' || !Object.hasOwn(KINDS, check.kind)) miss('check.kind', `must be one of ${Object.keys(KINDS).join(', ')}.`);
  const by = text(check.by);
  if (!by) miss('check.by', 'missing. What or who checks the result.');
  else if (NOBODY.test(by) || feeling(by)) miss('check.by', 'the check is you, Claude or a feeling. Name something outside: a record, the live web, a count, a fresh agent, a named person.');
  const how = text(check.how);
  if (words(how) < 5) miss('check.how', 'say how the check is done, in a sentence someone else could follow.');
  else if (feeling(how)) miss('check.how', 'it asks Claude or a feeling to judge. Say what is compared with what.');
  else if (!/\d|\b(every|each|all|none|word for word|yes or no|match\w*|opens?|recalculat\w*|compar\w*|count\w*|predict\w*)\b/i.test(how)) miss('check.how', 'it gives no number and no yes or no. Say what is counted, opened or compared.');
  if (!text(card.true_if)) miss('true_if', 'missing. One line: what would have to be true for this to work.');
  return out;
}

/** Lint one card, or the three of them. */
export function lint(input) {
  const cards = Array.isArray(input) ? input : [input];
  const results = cards.map((card, i) => ({ name: (card && SIZES.includes(card.size) && card.size) || `card ${i + 1}`, problems: lintCard(card) }));
  const set = [];
  if (Array.isArray(input)) {
    if (cards.length !== 3) set.push(`${cards.length} cards. A card file is one card, or three: 10x, 100x, delusional.`);
    const sizes = cards.map((c) => c && c.size);
    if (new Set(sizes).size !== sizes.length) set.push('two cards have the same size. Make one of each: 10x, 100x, delusional.');
    const asks = cards.map((c) => norm(c && c.ask)).filter(Boolean);
    if (new Set(asks).size !== asks.length) set.push('two cards have the same ask. Each size is a different ask, not the same one with a bigger adjective.');
    if (new Set(cards.map((c) => norm(c && c.small))).size > 1) set.push('the cards start from different small asks. All three come from the same one.');
  }
  const count = results.reduce((n, r) => n + r.problems.length, 0) + set.length;
  const warnings = cards.some((c) => c && typeof c === 'object' && !(Array.isArray(c.sources) && c.sources.length))
    ? ['no sources on at least one card: the rewrite comes from memory, not from research.'] : [];
  return { ready: count === 0, count, results, set, warnings };
}

export function lintReport(r) {
  const lines = [];
  for (const res of r.results) {
    lines.push(`${res.name.padEnd(11)} ${res.problems.length ? `${res.problems.length} to fix` : 'READY'}`);
    for (const p of res.problems) lines.push(`  - ${p}`);
  }
  for (const s of r.set) lines.push(`  - ${s}`);
  for (const w of r.warnings) lines.push(`note: ${w}`);
  lines.push(r.ready ? 'REWRITE READY' : `REWRITE NOT READY: ${r.count} to fix`);
  return lines.join('\n');
}

/** The card as one prompt. Short on purpose: the goal, what done means, the check, the guard, the floor. */
export function render(card) {
  return [
    text(card.ask),
    `Done means: ${text(card.done)}`,
    `The check is ${text(card.check.by)}, never your opinion or mine: ${text(card.check.how)}`,
    `I'm giving you the goal, not the steps. Find the way yourself. ${GUARD_LINE}`,
    FLOOR_LINE,
  ].join('\n\n');
}

/** A link that opens Claude Code with the prompt typed in. It never sends it. */
export const link = (prompt) => `https://claude.ai/code?prompt=${encodeURIComponent(prompt).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`;

/** Where the memory lives: $DELUSIONAL_HOME, else the nearest .delusional folder from here up, else ~/my-delusional. */
export function home(env = process.env, cwd = process.cwd()) {
  const set = text(env.DELUSIONAL_HOME);
  if (set) return resolve(set.replace(/^~(?=$|[\\/])/, homedir()));
  for (let d = resolve(cwd); ; d = dirname(d)) {
    if (existsSync(join(d, '.delusional'))) return join(d, '.delusional');
    if (dirname(d) === d) break;
  }
  return join(homedir(), 'my-delusional');
}

const ME = `# Me

Claude reads this before every /delusional. Keep it true and short.

## My job
## What I sell, and to whom
## The 5 tasks I give Claude most
## The apps Claude can reach (Gmail, Drive, CRM, meeting notes...)
## The best people in my field
## What a great result looks like here
`;

export function init(dir = home()) {
  mkdirSync(dir, { recursive: true });
  const made = [];
  const put = (name, body) => { const p = join(dir, name); if (!existsSync(p)) { writeFileSync(p, body); made.push(name); } };
  put('me.md', ME);
  put('asks.jsonl', '');
  put('mode', 'off\n');
  put('README.md', '# My delusional asks\n\nPrivate. `me.md` is who I am. `asks.md` is every ask I made bigger and how far it got.\nMade with github.com/rubenhassid1/delusional.\n');
  return { dir, made };
}

/** Every line of asks.jsonl that can be read, and how many could not. */
export function readLog(dir = home()) {
  const p = join(dir, 'asks.jsonl');
  if (!existsSync(p)) return { asks: [], skipped: 0 };
  let skipped = 0;
  const asks = readFileSync(p, 'utf8').split('\n').filter((l) => l.trim()).flatMap((l) => {
    try {
      const a = JSON.parse(l);
      if (a && typeof a === 'object' && !Array.isArray(a) && Number.isFinite(Number(a.reach))) return [{ ...a, reach: Number(a.reach) }];
    } catch { /* counted below */ }
    skipped += 1;
    return [];
  });
  return { asks, skipped };
}
export const readAsks = (dir = home()) => readLog(dir).asks;

const cell = (s) => text(String(s ?? '')).replace(/\|/g, '/').replace(/\s+/g, ' ');

export function asksMarkdown(asks) {
  const rows = asks.map((a) => `| ${cell(a.date)} | ${cell(a.size)} | ${cell(a.small)} | ${cell(a.ask)} | ${a.reach}% | ${cell(a.proof)} | ${cell(a.stopped) || '-'} |`);
  return ['# My asks', '', 'Written by Delusional from asks.jsonl. Edits made here are lost: change asks.jsonl.', '',
    '| Date | Size | I was about to ask | I asked | Got to | Proven by | What stopped it |', '|---|---|---|---|---|---|---|', ...rows, ''].join('\n');
}

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function log(card, { reach, proof, stopped = '', date = today(), again = false } = {}, dir = home()) {
  const problems = lintCard(card);
  if (problems.length) throw new Error(`this card is not ready, so it can't be logged. Run lint on it first (${problems.length} to fix).`);
  if (!/^\d{1,3}(\.\d+)?%?$/.test(String(reach ?? '').trim())) throw new Error('--reach must be a number from 0 to 100: how far it got, in %.');
  const n = Math.round(parseFloat(reach));
  if (n > 100) throw new Error('--reach must be a number from 0 to 100: how far it got, in %.');
  if (words(proof) < 2 || feeling(text(proof).replace(/^not refereed:?/i, ''))) throw new Error('--proof is missing: what shows it got that far. A count, a file, a link, a name. Not "it looks good".');
  if (n < GOT_THERE && !text(stopped)) throw new Error(`--stopped is missing: it got to ${n}%, so say what stopped it.`);
  init(dir);
  const file = join(dir, 'asks.jsonl');
  const before = readFileSync(file, 'utf8');
  const entry = { date, size: card.size, small: text(card.small), goal: text(card.goal), ask: text(card.ask), check: text(card.check.how), reach: n, proof: text(proof), stopped: text(stopped) };
  if (!again && readLog(dir).asks.some((a) => a.date === entry.date && a.size === entry.size && same(a.ask, entry.ask))) {
    throw new Error('this ask is already logged today at this size. Add --again if it was run a second time.');
  }
  appendFileSync(file, (before && !before.endsWith('\n') ? '\n' : '') + JSON.stringify(entry) + '\n');
  writeFileSync(join(dir, 'asks.md'), asksMarkdown(readAsks(dir)));
  return entry;
}

/** The referee's answer, as JSON or as its three lines: REACH / PROOF / STOPPED. */
export function parseResult(raw) {
  const s = text(raw);
  if (s.startsWith('{')) {
    try { const r = JSON.parse(s); return { reach: r.reach, proof: r.proof, stopped: r.stopped }; } catch (e) { throw new Error(`the result is not valid JSON: ${e.message}`); }
  }
  const line = (name) => { const m = s.match(new RegExp(`^\\s*${name}\\s*:\\s*(.*)$`, 'im')); return m ? m[1].trim() : undefined; };
  const stopped = line('STOPPED');
  return { reach: line('REACH'), proof: line('PROOF'), stopped: stopped && /^nothing\.?$/i.test(stopped) ? '' : stopped };
}

/** Your asks so far, and your floor: the size Claude won't recommend under. */
export function score(asks) {
  let floor = 0, streak = 0, movedAt = -1;
  asks.forEach((a, i) => {
    if (!(a.reach >= GOT_THERE)) { streak = 0; return; }
    // a win counts when it is at your floor or above, and someone other than the author graded it
    if (SIZES.indexOf(a.size) < floor || /^not refereed/i.test(a.proof || '')) return;
    streak += 1;
    if (streak >= STREAK && floor < SIZES.length - 1) { floor += 1; streak = 0; movedAt = i; }
  });
  const bySize = SIZES.map((s) => {
    const runs = asks.filter((a) => a.size === s).map((a) => a.reach).sort((x, y) => x - y);
    const mid = runs.length ? (runs.length % 2 ? runs[(runs.length - 1) / 2] : Math.round((runs[runs.length / 2 - 1] + runs[runs.length / 2]) / 2)) : null;
    return { size: s, run: runs.length, gotThere: runs.filter((r) => r >= GOT_THERE).length, median: mid };
  });
  const last = asks.slice(-STREAK);
  const notes = [];
  if (floor === SIZES.length - 1) notes.push('Your floor is the top size. Every ask starts delusional.');
  else if (floor > 0) notes.push(`Your floor is ${SIZES[floor]}. Claude won't recommend a smaller size.`);
  if (last.length === STREAK && last.every((a) => a.reach < 30)) notes.push('Your last 3 asks stopped early. Read what stopped them: it is usually the material or the check, not the size.');
  if (asks.length >= STREAK && asks.every((a) => a.reach >= GOT_THERE)) notes.push('Every ask got there. That usually means the asks are still too small.');
  const moved = asks.length > 0 && movedAt === asks.length - 1;
  return { total: asks.length, bySize, floor: SIZES[floor], moved: moved ? { from: SIZES[floor - 1], to: SIZES[floor] } : null, notes };
}

export function scoreReport(s, skipped = 0) {
  const skip = skipped ? [`note: ${skipped} line${skipped > 1 ? 's' : ''} in asks.jsonl could not be read, and ${skipped > 1 ? 'were' : 'was'} left out.`] : [];
  if (!s.total) return [...skip, 'No asks yet.', 'FLOOR: 10x'].join('\n');
  const lines = [`Your asks: ${s.total} run.`, '', 'size        run  got there  median'];
  for (const r of s.bySize) lines.push(`${r.size.padEnd(11)} ${String(r.run).padStart(3)}  ${String(r.run ? r.gotThere : '-').padStart(9)}  ${String(r.median === null ? '-' : r.median + '%').padStart(6)}`);
  lines.push('', ...s.notes, ...skip);
  if (s.moved) lines.push(`FLOOR MOVED UP: ${s.moved.from} -> ${s.moved.to}. You got there ${STREAK} times in a row.`);
  lines.push(`FLOOR: ${s.floor}`);
  return lines.join('\n');
}

export function mode(value, dir = home()) {
  const p = join(dir, 'mode');
  if (value === undefined || value === 'status') return existsSync(p) && readFileSync(p, 'utf8').replace(/^﻿/, '').trim() === 'on' ? 'on' : 'off';
  if (!['on', 'off'].includes(value)) throw new Error('mode is on, off or status.');
  init(dir);
  writeFileSync(p, value + '\n');
  return value;
}

const HELP = `delusional <command>

  lint <cards.json>     Is each rewrite a big ask that can be checked? Last line: REWRITE READY, or what to fix.
  render <cards.json> --size 100x
                        The card as one prompt, and a link that opens Claude Code with it typed in.
  log <cards.json> --size 100x --result <result.txt>
                        Write down what came back. The result file holds 3 lines: REACH: 62 / PROOF: ... / STOPPED: ...
                        (or --reach 62 --proof '...' --stopped '...', in single quotes). --again logs a second run.
  score                 Your asks so far, and your floor: the size Claude won't recommend under.
  checks                The 7 kinds of outside check.
  init                  Create the memory folder (me.md, asks.jsonl).
  home                  Print the memory folder.
  mode on|off|status    Delusional mode: Claude ends a small ask with the bigger one.

A card file is one card, or a list of three (10x, 100x, delusional). "-" reads it from stdin.
Memory folder: $DELUSIONAL_HOME, else the nearest .delusional folder from here up, else ~/my-delusional.`;

function readCards(file) {
  if (!file) throw new Error('give a card file, or "-" to read it from stdin.');
  let raw;
  try { raw = readFileSync(file === '-' ? 0 : file, 'utf8'); } catch (e) { throw new Error(`can't read ${file}: ${e.code || e.message}`); }
  try { return JSON.parse(raw); } catch (e) { throw new Error(`${file} is not valid JSON: ${e.message}`); }
}

function pick(cards, size) {
  const list = (Array.isArray(cards) ? cards : [cards]).filter((c) => c && typeof c === 'object');
  if (!list.length) throw new Error('no card in this file.');
  if (list.length === 1 && !size) return list[0];
  const sizes = list.map((c) => c.size).filter(Boolean).join(', ');
  if (!size || size === true) throw new Error(`--size is needed: one of ${sizes}.`);
  const card = list.find((c) => c.size === size);
  if (!card) throw new Error(`no card of size "${size}" in this file. It has: ${sizes}.`);
  return card;
}

function flags(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--') && a.includes('=')) out[a.slice(2, a.indexOf('='))] = a.slice(a.indexOf('=') + 1);
    else if (a.startsWith('--')) out[a.slice(2)] = argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    else out._.push(a);
  }
  return out;
}

export function main(argv, print = console.log) {
  const [cmd, ...rest] = argv;
  const f = flags(rest);
  const str = (v) => (v === true || v === undefined ? '' : String(v));
  switch (cmd) {
    case 'lint': { const r = lint(readCards(f._[0])); print(lintReport(r)); return r.ready ? 0 : 1; }
    case 'render': {
      const card = pick(readCards(f._[0]), f.size);
      const problems = lintCard(card);
      if (problems.length) { print(`This card is not ready:\n${problems.map((p) => `  - ${p}`).join('\n')}`); return 1; }
      const prompt = render(card);
      print(`${prompt}\n\n---\nOpen it in Claude Code: ${link(prompt)}`);
      return 0;
    }
    case 'log': {
      const card = pick(readCards(f._[0]), f.size);
      let result = { reach: str(f.reach), proof: str(f.proof), stopped: str(f.stopped) };
      if (f.result) {
        let raw;
        try { raw = readFileSync(f.result === '-' ? 0 : str(f.result), 'utf8'); } catch (e) { throw new Error(`can't read ${f.result}: ${e.code || e.message}`); }
        result = parseResult(raw);
      }
      const dir = home();
      const fresh = !existsSync(dir);
      const e = log(card, { ...result, again: Boolean(f.again) }, dir);
      const { asks, skipped } = readLog(dir);
      print(`${fresh ? `Created ${dir}\n` : ''}Logged: ${e.size}, got to ${e.reach}%.\n\n${scoreReport(score(asks), skipped)}`);
      return 0;
    }
    case 'score': { const { asks, skipped } = readLog(); print(scoreReport(score(asks), skipped)); return 0; }
    case 'checks': for (const [k, v] of Object.entries(KINDS)) print(`${k.padEnd(11)} ${v}`); return 0;
    case 'init': { const r = init(); print(`${r.dir}\n${r.made.length ? `created: ${r.made.join(', ')}` : 'already there'}`); return 0; }
    case 'home': print(home()); return 0;
    case 'mode': print(`delusional mode: ${mode(f._[0])}`); return 0;
    case undefined: case 'help': case '--help': case '-h': print(HELP); return 0;
    default: print(HELP); return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(`delusional: ${e.message}`); process.exitCode = 1; }
}
