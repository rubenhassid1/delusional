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
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SIZES = ['10x', '100x', 'delusional'];
export const KINDS = {
  record: 'a record you already trust: the bank export, the CRM, the signed contract. The result must match it.',
  world: 'the outside world: a link that opens, a quote found word for word at its address, a price on the live page.',
  count: 'a count anyone can redo: 100 rows, each with the 4 fields filled.',
  run: 'it runs: the formulas recalculate, the page loads, the file opens.',
  holdout: 'a part you hid: it predicts the deals you kept back, and you compare.',
  'fresh-eyes': 'a new agent with no memory of the work, told to break it.',
  person: 'a named person who is not you, with the line they must say yes to.',
};
export const GUARD_LINE = 'Anything that sends, publishes, pays or deletes stays a draft until I say yes.';
export const FLOOR_LINE = "If you can't get there, show me how far you got and what stopped you.";
const GOT_THERE = 90; // reach, in %, from which an ask counts as "got there"
const STREAK = 3;     // this many in a row at your floor, and the floor moves up

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const words = (s) => text(s).split(/\s+/).filter(Boolean).length;

/** Problems with one card. An empty list means the card is ready. */
export function lintCard(card) {
  const out = [];
  const miss = (field, why) => out.push(`${field}: ${why}`);
  if (!card || typeof card !== 'object' || Array.isArray(card)) return ['card: not an object'];
  if (!text(card.small)) miss('small', 'missing. The ask exactly as it was typed.');
  if (!text(card.goal)) miss('goal', 'missing. What the small ask was for.');
  else if (text(card.goal).toLowerCase() === text(card.small).toLowerCase()) miss('goal', 'same as the small ask. Ask "what is this for?" once more.');
  if (!SIZES.includes(card.size)) miss('size', `must be one of ${SIZES.join(', ')}.`);
  const ask = text(card.ask);
  if (!ask) miss('ask', 'missing. The big ask, as an outcome.');
  else {
    if (words(ask) > 90) miss('ask', `${words(ask)} words. The size is in the goal, not in the word count: 90 at most.`);
    if (/^\s*(\d+[.)]\s|step\s*\d|first[,:]|then[,:]|next[,:]|finally[,:])/im.test(ask)) miss('ask', 'it scripts the steps. Give the goal, and let Claude find the way.');
  }
  if (!/\d/.test(text(card.number))) miss('number', 'no number. Name one that sounds wrong: "all 214 calls", "in 2 weeks", "100 companies".');
  if (!/\b(every|all|each|entire|whole|any)\b/i.test(text(card.scope))) miss('scope', 'say "every", "all" or "each". Some is the small version.');
  if (!text(card.done)) miss('done', 'missing. What done means.');
  else if (!/\d|\b(every|all|each|none|zero|no)\b/i.test(card.done)) miss('done', 'nobody could count it. Put a number or "every" in it.');
  const check = card.check && typeof card.check === 'object' ? card.check : {};
  if (!Object.hasOwn(KINDS, check.kind)) miss('check.kind', `must be one of ${Object.keys(KINDS).join(', ')}.`);
  const by = text(check.by);
  if (!by) miss('check.by', 'missing. What or who checks the result.');
  else if (/^(you|me|i|myself|yourself|claude|the (model|ai|assistant|agent)|self)\b/i.test(by) || /\b(self[- ]?(review|check|assess\w*|grade\w*)|double[- ]?check|my (own )?(judg\w+|opinion|review|feel\w*)|your (own )?(judg\w+|opinion|review))\b/i.test(by)) {
    miss('check.by', 'the check is you or Claude. Name something outside: a record, the live web, a count, a fresh agent, a named person.');
  }
  if (words(check.how) < 5) miss('check.how', 'say how the check is done, in a sentence someone else could follow.');
  if (!text(card.true_if)) miss('true_if', 'missing. One line: what would have to be true for this to work.');
  return out;
}

/** Lint one card or the three of them. */
export function lint(input) {
  const cards = Array.isArray(input) ? input : [input];
  const results = cards.map((card, i) => ({ name: (card && SIZES.includes(card.size) && card.size) || `card ${i + 1}`, problems: lintCard(card) }));
  const set = [];
  if (cards.length > 1) {
    const sizes = cards.map((c) => c && c.size);
    if (new Set(sizes).size !== sizes.length) set.push('two cards have the same size. Make one of each: 10x, 100x, delusional.');
    const asks = cards.map((c) => text(c && c.ask).toLowerCase()).filter(Boolean);
    if (new Set(asks).size !== asks.length) set.push('two cards have the same ask. Each size is a different ask, not the same one with a bigger adjective.');
  }
  const count = results.reduce((n, r) => n + r.problems.length, 0) + set.length;
  const warnings = cards.filter((c) => c && !(Array.isArray(c.sources) && c.sources.length)).length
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
    `Check it with something that isn't you or me: ${text(card.check.how)}`,
    `I'm giving you the goal, not the steps. Find the way yourself. ${GUARD_LINE}`,
    FLOOR_LINE,
  ].join('\n\n');
}

/** A link that opens Claude Code with the prompt typed in. It never sends it. */
export const link = (prompt) => `https://claude.ai/code?prompt=${encodeURIComponent(prompt)}`;

/** Where the memory lives: $DELUSIONAL_HOME, else ./.delusional if it exists, else ~/my-delusional. */
export function home(env = process.env, cwd = process.cwd()) {
  if (env.DELUSIONAL_HOME) return resolve(env.DELUSIONAL_HOME);
  const local = join(cwd, '.delusional');
  return existsSync(local) ? local : join(homedir(), 'my-delusional');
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

export function readAsks(dir = home()) {
  const p = join(dir, 'asks.jsonl');
  if (!existsSync(p)) return [];
  return readFileSync(p, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
}

const cell = (s) => text(String(s ?? '')).replace(/\|/g, '/').replace(/\s+/g, ' ');

export function asksMarkdown(asks) {
  const rows = asks.map((a) => `| ${a.date} | ${a.size} | ${cell(a.small)} | ${cell(a.ask)} | ${a.reach}% | ${cell(a.proof)} | ${cell(a.stopped) || '-'} |`);
  return ['# My asks', '', '| Date | Size | I was about to ask | I asked | Got to | Proven by | What stopped it |', '|---|---|---|---|---|---|---|', ...rows, ''].join('\n');
}

export function log(card, { reach, proof, stopped = '', date = new Date().toISOString().slice(0, 10) }, dir = home()) {
  const n = Number(reach);
  if (reach === undefined || reach === true || reach === '' || !Number.isFinite(n) || n < 0 || n > 100) throw new Error('--reach must be a number from 0 to 100: how far it got, in %.');
  if (!text(proof)) throw new Error('--proof is missing: what shows it got that far. A count, a file, a link. Not "it looks good".');
  if (n < GOT_THERE && !text(stopped)) throw new Error(`--stopped is missing: it got to ${n}%, so say what stopped it.`);
  init(dir);
  const entry = { date, size: card.size, small: text(card.small), goal: text(card.goal), ask: text(card.ask), check: text(card.check && card.check.how), reach: Math.round(n), proof: text(proof), stopped: text(stopped) };
  appendFileSync(join(dir, 'asks.jsonl'), JSON.stringify(entry) + '\n');
  writeFileSync(join(dir, 'asks.md'), asksMarkdown(readAsks(dir)));
  return entry;
}

/** Your asks so far, and your floor: the size you should not go under any more. */
export function score(asks) {
  let floor = 0, streak = 0;
  for (const a of asks) {
    const size = SIZES.indexOf(a.size);
    if (size >= floor && a.reach >= GOT_THERE) {
      streak += 1;
      if (streak >= STREAK && floor < SIZES.length - 1) { floor += 1; streak = 0; }
    } else if (a.reach < GOT_THERE) streak = 0;
  }
  const bySize = SIZES.map((s) => {
    const runs = asks.filter((a) => a.size === s).map((a) => a.reach).sort((x, y) => x - y);
    const mid = runs.length ? (runs.length % 2 ? runs[(runs.length - 1) / 2] : Math.round((runs[runs.length / 2 - 1] + runs[runs.length / 2]) / 2)) : null;
    return { size: s, run: runs.length, gotThere: runs.filter((r) => r >= GOT_THERE).length, median: mid };
  });
  const last = asks.slice(-STREAK);
  const notes = [];
  if (floor > 0) notes.push(`You got there ${STREAK} times in a row at ${SIZES[floor - 1]}. That size is too small for you now.`);
  if (floor === SIZES.length - 1) notes.push('Your floor is the top size. Every ask starts delusional.');
  if (last.length === STREAK && last.every((a) => a.reach < 30)) notes.push('Your last 3 asks stopped early. Read what stopped them: it is usually the material or the check, not the size.');
  if (asks.length && asks.every((a) => a.reach >= GOT_THERE)) notes.push('Every ask got there. So none of them was delusional yet.');
  return { total: asks.length, bySize, floor: SIZES[floor], notes };
}

export function scoreReport(s) {
  if (!s.total) return 'No asks yet.\nFLOOR: 10x';
  const lines = [`Your asks: ${s.total} run.`, '', 'size        run  got there  median'];
  for (const r of s.bySize) lines.push(`${r.size.padEnd(11)} ${String(r.run).padStart(3)}  ${String(r.run ? r.gotThere : '-').padStart(9)}  ${String(r.median === null ? '-' : r.median + '%').padStart(6)}`);
  lines.push('', ...s.notes, `FLOOR: ${s.floor}`);
  return lines.join('\n');
}

export function mode(value, dir = home()) {
  const p = join(dir, 'mode');
  if (value === undefined || value === 'status') return existsSync(p) && readFileSync(p, 'utf8').trim() === 'on' ? 'on' : 'off';
  if (!['on', 'off'].includes(value)) throw new Error('mode is on, off or status.');
  init(dir);
  writeFileSync(p, value + '\n');
  return value;
}

const HELP = `delusional <command>

  lint <cards.json>     Is each rewrite a big ask that can be checked? Last line: REWRITE READY, or what to fix.
  render <cards.json> [--size 100x]
                        The card as one prompt, and a link that opens Claude Code with it typed in.
  log <cards.json> --size 100x --reach 62 --proof "62 of 100 rows have a name and a link that opens" [--stopped "..."]
                        Write down what came back and how far it got.
  score                 Your asks so far, and your floor: the size not to go under any more.
  checks                The 7 kinds of outside check.
  init                  Create the memory folder (me.md, asks.jsonl).
  home                  Print the memory folder.
  mode on|off|status    Delusional mode: Claude ends every small ask with the bigger one.

A card file is one card or a list of three (10x, 100x, delusional). "-" reads it from stdin.
Memory folder: $DELUSIONAL_HOME, else ./.delusional if it exists, else ~/my-delusional.`;

function readCards(file) {
  if (!file) throw new Error('give a card file, or "-" to read it from stdin.');
  const raw = readFileSync(file === '-' ? 0 : file, 'utf8');
  try { return JSON.parse(raw); } catch (e) { throw new Error(`${file} is not valid JSON: ${e.message}`); }
}

function pick(cards, size) {
  const list = Array.isArray(cards) ? cards : [cards];
  if (list.length === 1 && !size) return list[0];
  const card = list.find((c) => c && c.size === size);
  if (!card) throw new Error(`--size is needed: one of ${list.map((c) => c && c.size).join(', ')}.`);
  return card;
}

function flags(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    else out._.push(argv[i]);
  }
  return out;
}

export function main(argv, print = console.log) {
  const [cmd, ...rest] = argv;
  const f = flags(rest);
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
      const e = log(pick(readCards(f._[0]), f.size), { reach: f.reach, proof: f.proof === true ? '' : f.proof, stopped: f.stopped === true ? '' : f.stopped });
      print(`Logged: ${e.size}, got to ${e.reach}%.\n\n${scoreReport(score(readAsks()))}`);
      return 0;
    }
    case 'score': print(scoreReport(score(readAsks()))); return 0;
    case 'checks': for (const [k, v] of Object.entries(KINDS)) print(`${k.padEnd(11)} ${v}`); return 0;
    case 'init': { const r = init(); print(`${r.dir}\n${r.made.length ? `created: ${r.made.join(', ')}` : 'already there'}`); return 0; }
    case 'home': print(home()); return 0;
    case 'mode': print(`delusional mode: ${mode(f._[0])}`); return 0;
    default: print(HELP); return cmd && cmd !== 'help' && cmd !== '--help' ? 1 : 0;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(`delusional: ${e.message}`); process.exitCode = 1; }
}
