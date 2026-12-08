#!/usr/bin/env node
// Delusional: the small engine behind the skill. No dependencies, one file.
// It does the parts that should never depend on a model's mood:
//   lint    is this rewrite a big ask that can be checked, or only a big wish? Was the thinking done, or skipped?
//   map     the thinking on one page: the whys, what the small ask assumed, the sizes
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
// The four answers the form always collects, before anything is made bigger.
export const FORM = {
  goal: 'what the ask is for',
  material: 'what "all of it" covers',
  rules: 'what must stay true whatever Claude does ("none" is an answer)',
  proof: 'what would convince them the result is right',
};
// Everything the small ask took for granted is one of these three.
export const ASSUMED = {
  law: 'true whatever the tools: a fact, a date, a law, arithmetic. It stays.',
  limit: 'true today: time, money, access, a permission. It can be lifted, and the card says how.',
  habit: 'true only because a person used to do this by hand. It goes.',
};
export const MAP_SIZES = ['1x', ...SIZES];
export const GUARD_LINE = 'Anything that sends, publishes, pays, deletes or overwrites stays a draft until I say yes.';
export const FLOOR_LINE = "If you can't get there, show me how far you got and what stopped you.";
export const WAY_LINE = "I'm giving you the goal, not the steps. Find the way yourself, and use everything you have: more agents, code, the web, and the time it takes. Go through all of it, not a sample. And tell me what I didn't think to ask: what you found that matters most for this, biggest first, with its numbers.";
const GOT_THERE = 90; // reach, in %, from which an ask counts as "got there"
const STREAK = 3;     // this many in a row at your floor or above, and the floor moves up

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const words = (s) => text(s).split(/\s+/).filter(Boolean).length;
const norm = (s) => text(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const same = (a, b) => norm(a) === norm(b);
const dwords = (s) => new Set(norm(s).split(' ').filter(Boolean)).size; // different words
const holds = (a, b) => words(b) >= 2 && norm(a).includes(norm(b));       // a contains b
const blank = (s) => text(s).length < 2 || /^(n\/?a|none|x+|tbd|todo|\?+|-+|\.+)$/i.test(text(s));

// Nobody: the check names no one, or names the two who can't be the judge.
const NOBODY = /^(you|me|i|we|us|myself|yourself|ourselves|the user|the author|the (model|ai|assistant|agent)|an? ai|ai|self|tbd|todo|n\/?a|none|\?+)\W*$/i;
// A feeling, or the same Claude grading its own work...
const SELF = /\b(claude|the same (agent|model|session)|this (agent|session|model)|self[- ]?(review|check|grad\w*)|double[- ]?check\w*|sanity check|re-?read\w*|careful\w* review|(my|your|our|its) (own )?(judg\w+|opinion|review|feel\w*|gut)|(grade|score|judge|rate|review)s? (your|its|their) own|gut (feel\w*|check)|vibes?|(looks?|seems?|feels?) (right|good|fine))\b/i;
// ...unless it is a different agent, one that never saw the work.
const FRESH = /\b(fresh|new|another|different|separate)\b[^.]*\b(agent|claude|model|session)\b|\bsecond (agent|claude|model)\b|no memory|never saw/i;
const feeling = (s) => SELF.test(s) && !FRESH.test(s);
// A proof in the log is what was counted or opened. Only a feeling is refused there: a referee may well write "Claude cited 38 calls".
const VAGUE = /\b(vibes?|gut (feel\w*|check)|(looks?|seems?|feels?|sounds?) (right|good|fine|ok(ay)?|great|solid))\b/i;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const list = (v) => (Array.isArray(v) ? v : []);
/** A card file is { map, cards }. An older file is the list of cards alone, or one card. */
export const cardsOf = (input) => (Array.isArray(input) ? input : Array.isArray(obj(input).cards) ? input.cards : [input]);
const isSet = (input) => Array.isArray(input) || Array.isArray(obj(input).cards);
const STEP = /(^|[\n.:;]\s*)(\(?\d+[.)]\s|[-•*]\s|step\s*(\d|one|two)|first(ly)?\b|second(ly)?\b|then\b|next\b|after that\b|finally\b|lastly\b)/gi;
const COUNTABLE = /\d|\b(every|each|none|zero|nothing|both|one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|hundred)\b|\ball (the|of|its|their|my|our)\b/i;

/** Problems with one card. An empty list means the card is ready. */
export function lintCard(card) {
  const out = [];
  const miss = (field, why) => out.push(`${field}: ${why}`);
  if (!card || typeof card !== 'object' || Array.isArray(card)) return ['card: not a card. A card is { small, goal, size, ask, number, scope, done, check, fails_if, true_if }.'];
  if (!text(card.small)) miss('small', 'missing. The ask exactly as it was typed.');
  if (!text(card.goal)) miss('goal', 'missing. What the small ask was for.');
  else if (same(card.goal, card.small)) miss('goal', 'same as the small ask. Ask "what is this for?" once more.');
  if (!SIZES.includes(card.size)) miss('size', `must be one of ${SIZES.join(', ')}.`);
  const ask = text(card.ask);
  if (!ask) miss('ask', 'missing. The big ask, as an outcome.');
  else {
    if (same(ask, card.small)) miss('ask', 'same as the small ask. Nothing got bigger.');
    else if (holds(ask, card.small)) miss('ask', 'it is the small ask with words added. Write the ask the goal calls for.');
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
  else if (NOBODY.test(by) || feeling(by) || /^(me|you|us|i|we)\s*[,;:.(-]/i.test(by) || /^(somebody|someone|anyone|the team|a colleague|a person|people)\b/i.test(by)) miss('check.by', 'the check is you, Claude or a feeling. Name something outside: a record, the live web, a count, a fresh agent, a named person.');
  const how = text(check.how);
  if (words(how) < 5) miss('check.how', 'say how the check is done, in a sentence someone else could follow.');
  else if (feeling(how)) miss('check.how', 'it asks Claude or a feeling to judge. Say what is compared with what.');
  else if (!/\d|\b(every|each|all|none|word for word|yes or no|match\w*|opens?|recalculat\w*|compar\w*|count\w*|predict\w*)\b/i.test(how)) miss('check.how', 'it gives no number and no yes or no. Say what is counted, opened or compared.');
  if (!text(card.true_if)) miss('true_if', 'missing. One line: what would have to be true for this to work.');
  if (!text(card.fails_if)) miss('fails_if', 'missing. The result that would show this ask failed: "5 or fewer of the 10 predictions are right".');
  else if (!COUNTABLE.test(card.fails_if)) miss('fails_if', 'nobody could count it. A failure is a number too: "fewer than 90 of the 100 rows pass".');
  else if (same(card.fails_if, card.done) || holds(card.fails_if, card.done)) miss('fails_if', 'it is done again. Say what a bad result looks like.');
  else if (/\bof 0\b/i.test(card.fails_if)) miss('fails_if', 'it can never happen. Name a result that could come back.');
  else if (!/\b(fewer|less|more|any|no|not|none|never|zero|nothing|differ\w*|missing|empty|wrong|older|under|below|fail\w*|without|cuts?|refus\w*)\b|n't\b/i.test(card.fails_if)) miss('fails_if', 'it does not describe a bad result. Use the words of a failure: "fewer than", "more than", "any", "none", "differs", "missing".');
  return out;
}

/** Problems with the map: the thinking that has to exist before a card is shown. */
export function lintMap(map, cards = []) {
  if (!map || typeof map !== 'object' || Array.isArray(map)) {
    return { problems: ['map: missing. A card file is { "map": {...}, "cards": [...] }. The map is the form\'s 4 answers, the whys, what the small ask assumed, the one limit, the sizes in hours, and the reasons it could fail.'], notes: [] };
  }
  const out = [], notes = [];
  const miss = (field, why) => out.push(`${field}: ${why}`);
  const small = text(obj(cards[0]).small);

  const form = obj(map.form);
  const none = (v) => /^(none|nothing|no rules?)\b/i.test(text(v));
  for (const k of Object.keys(FORM)) if (blank(form[k]) && !(k === 'rules' && none(form[k]))) miss(`map.form.${k}`, `missing. Their answer from the form, in their words: ${FORM[k]}. No answer yet? Ask, and stop. They skipped the form? Write "assumed: " and your first option.`);
  const cardGoal = text(obj(cards[0]).goal);
  if (!blank(form.goal) && cardGoal && !same(text(form.goal).replace(/^assumed:\s*/i, ''), cardGoal)) miss('map.form.goal', 'it is not the goal on the cards. The goal on the cards is their first answer, word for word.');

  const whys = list(map.whys).map(text).filter(Boolean);
  if (whys.length < 3) miss('map.whys', `${whys.length} line${whys.length === 1 ? '' : 's'}. Ask "why?" at least 3 times, starting from the small ask. One line per answer.`);
  else {
    if (new Set(whys.map(norm)).size !== whys.length) miss('map.whys', 'two lines say the same thing. Each "why?" has to go one step up.');
    if (small && whys.some((w) => same(w, small) || holds(w, small))) miss('map.whys', 'a line repeats the small ask. The first line is the first answer to "why?".');
    if (whys.some((w) => dwords(w) < 3)) miss('map.whys', 'a line is under 3 words. Each line is a reason, in a sentence.');
    const goal = text(obj(cards[0]).goal);
    if (goal && !whys.some((w) => same(w, goal))) miss('map.whys', 'the goal on the cards is not one of these lines. The goal is the line they picked in the form, word for word.');
    else if (goal && same(whys[whys.length - 1], goal)) notes.push('the whys stop at the goal. Add the line above it, so the page shows what was left for later.');
  }

  const assumed = list(map.assumptions).filter((a) => a && typeof a === 'object');
  if (assumed.length < 3) miss('map.assumptions', `${assumed.length} listed. List at least 3 things the small ask took for granted.`);
  assumed.forEach((a, i) => {
    const at = `map.assumptions[${i + 1}]`;
    if (blank(a.assumed)) miss(at, 'missing "assumed": what the small ask took for granted.');
    if (typeof a.kind !== 'string' || !Object.hasOwn(ASSUMED, a.kind)) miss(at, `"kind" must be one of ${Object.keys(ASSUMED).join(', ')}.`);
    if (dwords(a.because) < 3) miss(at, 'missing "because": the evidence for that kind, in at least 3 words.');
  });
  if (new Set(assumed.map((a) => norm(a.assumed))).size !== assumed.length) miss('map.assumptions', 'two of them say the same thing.');
  if (assumed.length >= 3 && !assumed.some((a) => a.kind === 'habit')) miss('map.assumptions', 'no habit found. If nothing in the small ask is a habit, there is nothing to make bigger: look again at "one", "a few", "the latest", "a summary".');
  if (assumed.length >= 3 && assumed.every((a) => a.kind === 'habit')) notes.push('every assumption is called a habit. Something is usually a law or a limit: a date, a budget, a permission.');

  if (dwords(map.constraint) < 3) miss('map.constraint', 'missing. The one thing that limits the result today, in a sentence.');

  // The sizes, as rough hours of a skilled person's work by hand. Rough on purpose: right within a factor of 10 is enough.
  const sizes = obj(map.sizes);
  const hours = MAP_SIZES.map((s) => obj(sizes[s]).hours);
  const okHours = (h) => typeof h === 'number' && h >= 0.05 && h <= 20000;
  MAP_SIZES.forEach((s, i) => {
    const basis = text(obj(sizes[s]).basis);
    if (!okHours(hours[i])) miss(`map.sizes.${s}`, 'missing "hours": about how long this would take a skilled person by hand, as a number from 0.05 (3 minutes) to 20,000. A rough number is fine.');
    else if (!/\d/.test(basis) || words(basis) < 2) miss(`map.sizes.${s}`, 'missing "basis": the arithmetic behind the hours, with its numbers: "214 calls x 30 min".');
  });
  if (hours.every(okHours)) {
    if (hours.some((h, i) => i > 0 && h <= hours[i - 1])) miss('map.sizes', 'a bigger size takes no more hours than a smaller one. Each size is more work than the one before.');
    else if (hours[3] < 2 * hours[0]) miss('map.sizes', 'the biggest size is under 2 times the small ask. Nothing got bigger.');
  }

  const pre = list(map.premortem).filter((r) => r && typeof r === 'object');
  if (pre.length < 2) miss('map.premortem', `${pre.length} listed. Imagine the biggest ask failed. Give at least 2 reasons, each with what in the card answers it.`);
  pre.forEach((r, i) => {
    if (dwords(r.reason) < 3) miss(`map.premortem[${i + 1}]`, 'missing "reason": why it failed, in a sentence.');
    if (dwords(r.answer) < 3 && !/^nothing yet/i.test(text(r.answer))) miss(`map.premortem[${i + 1}]`, 'missing "answer": the line in the card that deals with it, or "nothing yet", which then goes in true_if.');
  });
  if (new Set(pre.map((r) => norm(r.reason))).size !== pre.length) miss('map.premortem', 'two reasons say the same thing.');
  if (!SIZES.includes(map.pick)) miss('map.pick', `missing. The size you would run: one of ${SIZES.join(', ')}. It is the size they see first: delusional, unless its check can't be run this week.`);
  return { problems: out, notes };
}

/** Lint one card, or a card file: the map and its three cards. */
export function lint(input) {
  const cards = cardsOf(input);
  const results = cards.map((card, i) => ({ name: (card && SIZES.includes(card.size) && card.size) || `card ${i + 1}`, problems: lintCard(card) }));
  const set = [];
  let map = { problems: [], notes: [] };
  if (isSet(input)) {
    if (cards.length !== 3) set.push(`${cards.length} cards. A card file is one card, or three: 10x, 100x, delusional.`);
    const sizes = cards.map((c) => c && c.size);
    if (new Set(sizes).size !== sizes.length) set.push('two cards have the same size. Make one of each: 10x, 100x, delusional.');
    const asks = cards.map((c) => norm(c && c.ask)).filter(Boolean);
    if (new Set(asks).size !== asks.length || asks.some((a, i) => asks.some((o, j) => i !== j && o.split(' ').length >= 2 && a.includes(o)))) set.push('two cards have the same ask. Each size is a different ask, not the same one with a bigger adjective.');
    if (new Set(cards.map((c) => norm(c && c.small))).size > 1) set.push('the cards start from different small asks. All three come from the same one.');
    if (new Set(cards.map((c) => norm(c && c.goal))).size > 1) set.push('the cards have different goals. The goal is one line of the map, and all three sizes serve it.');
    map = lintMap(Array.isArray(input) ? undefined : input.map, cards);
  }
  const count = results.reduce((n, r) => n + r.problems.length, 0) + set.length + map.problems.length;
  const warnings = [...map.notes];
  if (cards.some((c) => c && typeof c === 'object' && !(Array.isArray(c.sources) && c.sources.length))) warnings.push('no sources on at least one card: the rewrite comes from memory, not from research.');
  return { ready: count === 0, count, results, set, map: map.problems, warnings, whole: isSet(input) };
}

export function lintReport(r) {
  const lines = [];
  for (const res of r.results) {
    lines.push(`${res.name.padEnd(11)} ${res.problems.length ? `${res.problems.length} to fix` : 'READY'}`);
    for (const p of res.problems) lines.push(`  - ${p}`);
  }
  for (const s of r.set) lines.push(`  - ${s}`);
  if (r.map && r.map.length) {
    lines.push(`${'map'.padEnd(11)} ${r.map.length} to fix`);
    for (const p of r.map) lines.push(`  - ${p}`);
  }
  for (const w of r.warnings) lines.push(`note: ${w}`);
  const what = r.whole === false ? 'CARD' : 'REWRITE'; // one card alone is never a rewrite: that takes the map and all three
  lines.push(r.ready ? `${what} READY` : `${what} NOT READY: ${r.count} to fix`);
  return lines.join('\n');
}

/** The card as one prompt. Short on purpose: the goal, what done means, the check, what failure is, the way, the rules and the guard, the floor. */
export function render(card) {
  const rules = text(card.rules).replace(/[.;\s]+$/, '');
  return [
    text(card.ask),
    `Done means: ${text(card.done)}`,
    `The check is ${text(card.check.by)}, never your opinion or mine: ${text(card.check.how)}`,
    `It has failed if: ${text(card.fails_if)}`,
    WAY_LINE,
    `${rules ? `Whatever you do: ${rules}. ` : ''}${GUARD_LINE}`,
    FLOOR_LINE,
  ].join('\n\n');
}

/** 0.5 -> "30 min", 10 -> "10 h", 120 -> "120 h (3 weeks)". A week is 40 hours. */
export function hoursText(h) {
  if (!(Number.isFinite(h) && h > 0)) return '?';
  if (h < 1) return `${Math.round(h * 60)} min`;
  const n = h >= 10 ? Math.round(h) : Math.round(h * 10) / 10;
  const weeks = h / 40;
  const w = weeks >= 10 ? Math.round(weeks) : Math.round(weeks * 2) / 2;
  const span = h < 8 ? '' : weeks < 1 ? ` (${Math.round(h / 8)} day${Math.round(h / 8) === 1 ? '' : 's'})` : ` (${w} week${w === 1 ? '' : 's'})`;
  return `${n.toLocaleString('en-US')} h${span}`;
}

const wrap = (s, n = 96) => text(s).split('\n').map((line) => {
  const out = []; let cur = '';
  for (const w of line.split(' ')) { if (cur && (cur + ' ' + w).length > n) { out.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w; }
  return [...out, cur].join('\n');
}).join('\n');
const times = (x) => (x >= 10 ? Math.round(x).toLocaleString('en-US') : (Math.round(x * 10) / 10).toString());
const NAME = { '10x': '10x', '100x': '100x', delusional: 'Delusional' };
export const CLOSING_NOTE = 'It ends like every prompt: find the way yourself and tell me what I didn\'t ask, everything stays a draft until my yes, and show me how far you got.';

/** The page the person sees, in Markdown: the ask to make instead, in full, then why it is the ask, then the other sizes. */
export function showText(input) {
  const cards = cardsOf(input).filter((c) => c && typeof c === 'object');
  const map = obj(obj(input).map);
  const small = text(obj(cards[0]).small), goal = text(obj(cards[0]).goal);
  const sizes = obj(map.sizes);
  const hours = (s) => Number(obj(sizes[s]).hours);
  const by = (s) => `about ${hoursText(hours(s))} of work by hand`;
  const picked = cards.find((c) => c.size === map.pick) || cards[cards.length - 1];
  const out = [];
  out.push(`**You were about to ask:** ${small}`, `That is ${by('1x')}: ${text(obj(sizes['1x']).basis)}.`, '');
  out.push('## Ask this instead', '');
  // "about N times your ask" is printed only when it is 100 or more: under that, the number says less than the hours do.
  const ratio = hours(picked.size) / hours('1x');
  out.push(`**${NAME[picked.size] || picked.size}** · ${by(picked.size)} (${text(obj(sizes[picked.size]).basis)})${ratio >= 100 ? ` · about ${times(ratio)} times your ask` : ''}`, '');
  out.push('```text', wrap(render(picked)), '```', '');
  out.push(`**For it to work:** ${text(picked.true_if)}`, '');
  // What they need to choose comes before the reasons: the two other sizes.
  const others = SIZES.map((s) => cards.find((c) => c.size === s)).filter((c) => c && c !== picked);
  if (others.length) {
    out.push('## The other sizes', '', '| Size | By hand | The ask | Checked by | It has failed if |', '|---|---|---|---|---|');
    for (const c of others) out.push(`| **${NAME[c.size]}** | about ${hoursText(hours(c.size))} | ${cell(c.ask)} | ${cell(obj(c.check).by)} | ${cell(c.fails_if)} |`);
    out.push('');
  }
  out.push('## Why this is the ask', '');
  out.push('**What your ask is for.** Each line is the reason for the one before it.', '');
  const whys = list(map.whys).map(text).filter(Boolean);
  const at = whys.findIndex((w) => same(w, goal));
  whys.forEach((w, i) => out.push(`${i + 1}. ${i === at ? `**${w}** ← your goal` : w}${at >= 0 && i > at ? ' *(left for later)*' : ''}`));
  out.push('', '**What your ask took for granted.**', '', '| | Your ask assumed | What happens to it |', '|---|---|---|');
  const order = ['habit', 'limit', 'law'];
  const does = { habit: 'It goes.', limit: 'It can be lifted.', law: 'It stays.' };
  for (const a of list(map.assumptions).filter((x) => x && typeof x === 'object').sort((x, y) => order.indexOf(x.kind) - order.indexOf(y.kind))) {
    out.push(`| ${cell(a.kind).replace(/^./, (c) => c.toUpperCase())} | ${cell(a.assumed)} | ${does[a.kind] || ''} ${cell(a.because)} |`);
  }
  out.push('', `**The one thing in the way today.** ${text(map.constraint)}`, '');
  const pre = list(map.premortem).filter((r) => r && typeof r === 'object');
  if (pre.length) {
    out.push('**If it fails, it will be because:**', '');
    for (const r of pre) out.push(`- ${text(r.reason)} → ${text(r.answer)}`);
    out.push('');
  }
  // Their answers are repeated only when nobody gave them: the page then says what was assumed.
  const form = obj(map.form);
  const guessed = ['goal', 'material', 'rules', 'proof'].filter((k) => /^assumed:/i.test(text(form[k])));
  if (guessed.length) out.push(`**Nobody answered the form, so I assumed.** Goal: ${text(form.goal).replace(/^assumed:\s*/i, '')} · All of it: ${text(form.material).replace(/^assumed:\s*/i, '')} · Rules: ${text(form.rules).replace(/^assumed:\s*/i, '')} · Proof: ${text(form.proof).replace(/^assumed:\s*/i, '')}`, '');
  return out.join('\n').replace(/\n+$/, '');
}
export const mapText = showText; // the old name

/** The second form, as the input of an AskUserQuestion call: the size to run first, then the two others, then "Just the prompts". */
export function formInput(input) {
  const cards = cardsOf(input).filter((c) => c && typeof c === 'object');
  const map = obj(obj(input).map);
  const picked = cards.find((c) => c.size === map.pick) || cards[cards.length - 1];
  const rest = [...SIZES].reverse().map((s) => cards.find((c) => c.size === s)).filter((c) => c && c !== picked);
  const option = (c) => ({
    label: `${NAME[c.size]}${c === picked ? ' (Recommended)' : ''}`,
    description: `About ${hoursText(Number(obj(obj(map.sizes)[c.size]).hours))} of work by hand. Checked by ${text(obj(c.check).by)}.`,
    // The 4 parts that differ from one size to the next. The 3 closing lines are the same in every prompt, and the page shows them once.
    preview: wrap([text(c.ask), `Done means: ${text(c.done)}`, `The check is ${text(obj(c.check).by)}, never your opinion or mine: ${text(obj(c.check).how)}`, `It has failed if: ${text(c.fails_if)}`, CLOSING_NOTE].join('\n\n'), 76),
  });
  return { questions: [{ question: 'Which one do I run?', header: 'Run', multiSelect: false, options: [
    option(picked), ...rest.map(option),
    { label: 'Just the prompts', description: 'All three, ready to paste in a new chat. Nothing runs.' },
  ] }] };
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
  if (words(text(proof).replace(/^not refereed:?/i, '')) < 2 || VAGUE.test(proof)) throw new Error('the proof is missing: what shows it got that far. A count, a file, a link, a name. Not "it looks good".');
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

/** The referee's answer, as JSON or as its lines. REACH, PROOF and STOPPED are read; WRONG and MISSED are for Claude, not for the log. */
export function parseResult(raw) {
  const s = text(raw);
  if (s.startsWith('{')) {
    try { const r = JSON.parse(s); return { reach: r.reach, proof: r.proof, stopped: r.stopped }; } catch (e) { throw new Error(`the result is not valid JSON: ${e.message}`); }
  }
  const line = (name) => { const m = s.match(new RegExp(`^\\s*${name}\\s*:\\s*(.*)$`, 'im')); return m ? m[1].trim() : undefined; };
  const stopped = line('STOPPED');
  // "62", "62%", "62 (of 100)", "62/100" and "62 out of 100" are all 62. "7 of 10" is not a reach: it is refused.
  const reach = line('REACH'); const m = reach && reach.match(/^(\d{1,3}(?:\.\d+)?)\s*%?\s*(?:$|\(|\/\s*100\b|(?:out )?of 100\b|[.,;])/i);
  return { reach: m ? m[1] : reach, proof: line('PROOF'), stopped: stopped && /^nothing\.?$/i.test(stopped) ? '' : stopped };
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

  lint <cards.json>     Was the thinking done, and is each rewrite a big ask that can be checked?
                        Last line: REWRITE READY, or what to fix.
  show <cards.json>     The page the person sees: the ask to make instead, in full, why it is the ask, the other sizes.
  form <cards.json>     The second form ("Which one do I run?"), as the input of one AskUserQuestion call.
  render <cards.json> [--size 100x]
                        The card as one prompt, and a link that opens Claude Code with it typed in. No size: all three.
  log <cards.json> --size 100x --result <result.txt>
                        Write down what came back. The result file holds 3 lines: REACH: 62 / PROOF: ... / STOPPED: ...
                        (or --reach 62 --proof '...' --stopped '...', in single quotes). --again logs a second run.
  score                 Your asks so far, and your floor: the size Claude won't recommend under.
  checks                The 7 kinds of outside check.
  assumed               The 3 kinds of thing a small ask takes for granted.
  init                  Create the memory folder (me.md, asks.jsonl).
  home                  Print the memory folder.
  mode on|off|status    Delusional mode: Claude ends a small ask with the bigger one.

A card file is { "map": {...}, "cards": [10x, 100x, delusional] }, or one card alone. "-" reads it from stdin.
Memory folder: $DELUSIONAL_HOME, else the nearest .delusional folder from here up, else ~/my-delusional.`;

function readCards(file) {
  if (!file) throw new Error('give a card file, or "-" to read it from stdin.');
  let raw;
  try { raw = readFileSync(file === '-' ? 0 : file, 'utf8'); } catch (e) { throw new Error(`can't read ${file}: ${e.code || e.message}`); }
  try { return JSON.parse(raw.replace(/^\uFEFF/, '')); } catch (e) { throw new Error(`${file} is not valid JSON: ${e.message}`); }
}

function pick(input, size) {
  const list = cardsOf(input).filter((c) => c && typeof c === 'object');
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
    else if (a === '--again') out.again = true; // a flag with no value: it must not swallow the file name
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
    case 'show': case 'map': {
      const input = readCards(f._[0]);
      if (!isSet(input)) { print('This file is one card, with no map. The map needs { "map": {...}, "cards": [...] }.'); return 1; }
      const r = lint(input);
      if (!r.ready) { print(lintReport(r)); return 1; }
      print(mapText(input));
      return 0;
    }
    case 'form': {
      const input = readCards(f._[0]);
      if (!isSet(input)) { print('This file is one card. The form needs { "map": {...}, "cards": [...] }.'); return 1; }
      const r = lint(input);
      if (!r.ready) { print(lintReport(r)); return 1; }
      print(JSON.stringify(formInput(input), null, 1));
      return 0;
    }
    case 'render': {
      const input = readCards(f._[0]);
      if (isSet(input) && !lint(input).ready) { print(lintReport(lint(input))); return 1; }
      if (isSet(input) && (!f.size || f.size === true)) { // no size: all three, smallest first
        for (const c of SIZES.map((s) => cardsOf(input).find((x) => x.size === s))) print(`## ${NAME[c.size]}\n\n${render(c)}\n\nOpen it in Claude Code: ${link(render(c))}\n`);
        return 0;
      }
      const card = pick(input, f.size);
      const problems = lintCard(card);
      if (problems.length) { print(`This card is not ready:\n${problems.map((p) => `  - ${p}`).join('\n')}`); return 1; }
      const prompt = render(card);
      print(`${prompt}\n\n---\nOpen it in Claude Code: ${link(prompt)}`);
      return 0;
    }
    case 'log': {
      const input = readCards(f._[0]);
      if (isSet(input) && !lint(input).ready) throw new Error(`this file is not ready, so nothing from it can be logged. Run lint on it first (${lint(input).count} to fix).`);
      const card = pick(input, f.size);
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
    case 'assumed': for (const [k, v] of Object.entries(ASSUMED)) print(`${k.padEnd(6)} ${v}`); return 0;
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
