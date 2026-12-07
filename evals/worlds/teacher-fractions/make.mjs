#!/usr/bin/env node
// Writes the folder of a Year 6 teacher: 85 fractions tests, two terms of weekly
// quiz marks and the plan for the next three weeks.
//   node make.mjs <empty dir>    write the folder
//   node make.mjs --truth        print the computed facts as JSON, write nothing
import fs from 'node:fs';
import path from 'node:path';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = mulberry32(140426);
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const gauss = () => { let u = 0, v = 0; while (u === 0) u = R(); v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------------------------------------------------------------- students
const NAMES = ['Lena', 'Amira', 'Oscar', 'Jayden', 'Priya', 'Tomasz', 'Ruby', 'Kofi', 'Isla', 'Mateo', 'Hana', 'Finn', 'Zara', 'Leo', 'Maya', 'Arjun', 'Ellie', 'Noah', 'Sofia', 'Kai', 'Freya', 'Yusuf', 'Chloe', 'Ethan', 'Aisha', 'Max', 'Niamh', 'Ravi', 'Grace', 'Theo', 'Layla', 'Jack', 'Mia', 'Omar', 'Poppy', 'Samuel', 'Nadia', 'Harvey', 'Lily', 'Dev', 'Erin', 'Callum', 'Fatima', 'Rory', 'Eva', 'Ibrahim', 'Holly', 'Luca', 'Sienna', 'Adam', 'Alfie', 'Bea', 'Caleb', 'Daisy', 'Elijah', 'Farah', 'George', 'Hugo', 'Iris', 'Jonah', 'Keira', 'Logan', 'Mason', 'Nina', 'Ollie', 'Phoebe', 'Quinn', 'Rosa', 'Sami', 'Tia', 'Umar', 'Vera', 'Will', 'Xavi', 'Yara', 'Zain', 'Anya', 'Bilal', 'Cora', 'Dylan', 'Esme', 'Felix', 'Gabi', 'Henry', 'Imogen', 'Jude', 'Kian', 'Lottie', 'Marek'];
const CLASSES = [['6A', 29], ['6B', 28], ['6C', 28]];
const students = [];
{
  let i = 0;
  for (const [cls, n] of CLASSES) for (let k = 0; k < n; k++) students.push({ name: NAMES[i++], cls });
}
// six whose marks drop in term 2 (fixed by index, spread over classes)
const DROP_IDX = [4, 17, 33, 46, 61, 79];

for (const [i, s] of students.entries()) {
  s.skill = R();
  s.ability = clamp(0.8 + 0.18 * s.skill + 0.02 * gauss(), 0.75, 0.99);
  const weak = 1 - s.skill; // weaker children carry more wrong ideas
  s.mis = new Set();
  if (chance(0.04 + 0.26 * weak)) s.mis.add('M1');
  if (chance(0.03 + 0.24 * weak)) s.mis.add('M2');
  if (chance(0.06 + 0.3 * weak)) s.mis.add('M3');
  s.drop = DROP_IDX.includes(i);
  s.mess = R(); // how messy the writing is
  s.chatty = R();
}
// the child the teacher is marking right now
const FOCUS = students.find((s) => s.name === 'Lena');
FOCUS.mis = new Set(['M1']); FOCUS.ability = 0.86; FOCUS.skill = 0.4; FOCUS.mess = 0.55; FOCUS.chatty = 0.8;

// ---------------------------------------------------------------- questions
const Q = {
  1: { text: 'Which is bigger, 1/3 or 1/5? Explain how you know.', key: '1/3', mis: 'M2', sig: '1/5', slips: ['same'] },
  2: { text: '1/2 + 1/3 =', key: '5/6', mis: 'M1', sig: '2/5', slips: ['5/5', '4/6', '3/6', '2/6'] },
  3: { text: 'Fill in the missing number: 2/3 = ?/12', key: '8/12', mis: null, slips: ['6/12', '4/12', '9/12'] },
  4: { text: 'Circle the bigger fraction: 3/8 or 3/5. Explain.', key: '3/5', mis: 'M2', sig: '3/8', slips: ['same'] },
  5: { text: '2/5 + 1/4 =', key: '13/20', mis: 'M1', sig: '3/9', slips: ['12/20', '3/20', '8/20', '13/9'] },
  6: { text: 'Write 2 3/4 as an improper fraction.', key: '11/4', mis: 'M3', sig: '5/4', slips: ['10/4', '9/4', '12/4'] },
  7: { text: 'What is 3/4 of 20?', key: '15', mis: null, slips: ['5', '12', '16'] },
  8: { text: 'Which is the smallest: 1/6, 1/3 or 1/10? How do you know?', key: '1/10', mis: 'M2', sig: '1/3', slips: ['1/6'] },
  9: { text: 'What is half of 1/2 plus 1/4?', key: '3/8', mis: null, alt: '1/2', slips: ['1/4', '3/4', '1/6'] },
  10: { text: 'How many quarters are there in 3 1/4?', key: '13', mis: 'M3', sig: '4', slips: ['12', '7', '16'] },
  11: { text: '3/4 - 1/3 =', key: '5/12', mis: 'M1', sig: '2/1', slips: ['4/12', '2/12', '5/7'] },
  12: { text: 'Write 6/8 in its simplest form.', key: '3/4', mis: null, slips: ['2/4', '3/8', '1/2'] },
};

// ---------------------------------------------------------------- child writing
const MISSPELL = [[/because/g, ['becuase', 'becos', 'cos', 'because', 'bc']], [/bigger/g, ['biger', 'bigger', 'bigger']], [/smallest/g, ['smallist', 'smallest']], [/denominator/g, ['denomanator', 'bottom number', 'denominator']], [/numerator/g, ['numarator', 'top number', 'numerator']], [/quarters/g, ['quaters', 'quarters']], [/don't/g, ["dont", "don't"]], [/I /g, ['i ', 'I ']], [/same/g, ['same', 'sam']], [/pieces/g, ['peices', 'pieces', 'bits']], [/answer/g, ['anser', 'answer']], [/think/g, ['fink', 'think', 'think']]];
function childify(line, s) {
  let out = line;
  for (const [re, opts] of MISSPELL) if (chance(s.mess * 0.8)) out = out.replace(re, () => pick(opts));
  if (chance(s.mess * 0.5)) out = out.toLowerCase();
  if (chance(s.mess * 0.3)) out = out.replace(/[.,]$/, '');
  return out;
}
const W = {
  1: {
    ok: [['thirds are bigger than fifths'], ['if you cut a pizza in 3 the slices are bigger than cutting it in 5'], ['less pieces means bigger pieces'], ['I drew 2 bars and the 1/3 bit was longer'], ['more parts = smaller parts'], []],
    sig: [['5 is bigger than 3'], ['because the bottom is bigger'], ['fifths, 5 is more than 3 so its more'], ['the 5 is higher'], ['bigger number on the bottom'], []],
  },
  2: {
    ok: [['1/2 = 3/6 and 1/3 = 2/6', 'so 3/6 + 2/6'], ['common denominator is 6', 'halfs are 3/6, thirds are 2/6'], ['6 is in the 2 and 3 times tables', '3/6 + 2/6'], ['make them sixths', 'three sixths add two sixths'], []],
    sig: [['add the tops 1 + 1 = 2', 'add the bottoms 2 + 3 = 5'], ['top + top and bottom + bottom'], ['one add one is 2, two add three is 5'], ['I added them', 'tops make 2 and bottoms make 5'], []],
  },
  3: {
    ok: [['3 x 4 = 12 so 2 x 4'], ['times by 4'], ['what you do to the bottom do to the top'], ['12 divided by 3 is 4 so times the 2 by 4'], []],
  },
  4: {
    ok: [['fifths are bigger bits than eighths'], ['same top so look at the bottom, smaller bottom wins'], ['3 big pieces is more than 3 little pieces'], ['I drew it'], []],
    sig: [['8 is more than 5'], ['eighths because the bottom is bigger'], ['bigger number on the bottom'], ['the 8 is higher than the 5'], []],
  },
  5: {
    ok: [['common denominator 20', '2/5 = 8/20 and 1/4 = 5/20', 'so 8/20 + 5/20'], ['change both to twentieths', '8 add 5'], ['5 x 4 = 20', 'eight twentieths add five twentieths'], []],
    sig: [['tops 2 + 1 = 3', 'bottoms 5 + 4 = 9'], ['add the top and add the bottom'], ['two add one, five add four'], []],
  },
  6: {
    ok: [['2 x 4 = 8, add the 3'], ['2 wholes is 8 quarters + 3 more'], ['times the whole by the bottom then add the top'], ['4 + 4 + 3'], []],
    sig: [['add the 2 and the 3 to make 5'], ['2 + 3 = 5 on top', 'keep the bottom'], ['put the whole on the top'], ['the 2 goes with the 3'], []],
  },
  7: {
    ok: [['20 divided by 4 = 5', 'then times by 3'], ['a quarter of 20 is 5 so three quarters'], ['5 + 5 + 5'], []],
  },
  8: {
    ok: [['tenths are tiny'], ['the bigger the bottom the smaller the bits'], ['cut into 10 is the smallest pieces'], []],
    sig: [['3 is the smallest number'], ['smallest denominator'], ['thirds because 3 is less than 6 and 10'], ['the 3 is lowest'], []],
  },
  9: {
    ok: [['1/2 + 1/4 = 3/4 and half of that'], ['add them first, then halve it', 'three quarters halved'], ['half of three quarters'], []],
    alt: [['half of 1/2 is 1/4', 'add 1/4'], ['a quarter and a quarter'], ['half a half is a quarter, then plus a quarter'], ['1/4 + 1/4'], []],
  },
  10: {
    ok: [['4 quarters in each whole', 'three lots of 4 is 12 add 1'], ['3 x 4 = 12, add one more'], ['count them in quarters', 'twelve and one'], []],
    sig: [['3 and 1 makes 4'], ['add the whole and the top'], ['the 3 and the 1'], ['3 + 1'], []],
  },
  11: {
    ok: [['common denominator is 12', '3/4 = 9/12 and 1/3 = 4/12', 'so 9/12 take 4/12'], ['make twelfths', 'nine twelfths take four twelfths'], ['change to 12ths'], []],
    sig: [['top: 3 take 1 = 2', 'bottom: 4 take 3 = 1'], ['take away the tops and the bottoms'], ['three take one, four take three'], []],
  },
  12: {
    ok: [['divide top and bottom by 2'], ['halve both'], ['both are in the 2 times table'], []],
  },
};
const ANS = [(a) => `= ${a}`, (a) => `answer: ${a}`, (a) => `ans ${a}`, (a) => `${a}`, (a) => `(${a})`, (a) => `its ${a}`, (a) => `= ${a} I think`, (a) => `${a}`];
const BLANK = ['?', "I don't know", '???', 'not sure', 'skip', "don't get this one", '...'];
const ASIDES = ['this one was hard', 'I ran out of time', 'easy', 'I checked this', 'Miss I did my best', 'my pencil broke', 'can we do more of these', 'I like fractions now', 'i rubbed this out'];
const REFL_FEEL = ['It was ok.', 'I found it quite hard.', 'I liked this test more than the last one.', 'I was nervous at the start but then it was fine.', 'It was easy!!', 'Some of it was hard and some was easy.', 'I think I did well.', 'Not my best.', 'I felt confident.', 'It was alright I guess.', 'I was tired today.', 'I enjoyed it.'];
const REFL_EASY = ['The equivalent ones were easy.', 'I am good at simplifying now.', 'Fractions of amounts was easy because you divide then times.', 'I like the ones with pictures in my head.', 'The 6/8 one was easy.', 'I know my times tables so that helped.', 'Finding the missing number was easy.', 'The first page was fine.', 'I remembered the fraction wall.', 'Number 7 was easy.'];
const REFL_HARD = ['The adding ones were tricky.', 'I got confused with the mixed numbers.', 'Question 9 was confusing, I did not know which bit to do first.', 'I wasnt sure about the bigger and smaller ones.', 'The take away one was hard.', 'I did not have enough time for the end.', 'I always forget what to do with the whole number.', 'I dont really get common denominators.', 'Number 9 could mean two things.', 'The ordering ones were a bit hard.', 'Nothing was too hard.', 'I kept second guessing myself.'];
const REFL_NEXT = ['I want to practise adding more.', 'Can we do more on mixed numbers.', 'I need to check my work more.', 'Next time I will slow down.', 'I would like more games.', 'I want to get 12 out of 12 next time.'];
const HEAD = [(n) => `${n}.`, (n) => `${n})`, (n) => `Q${n}`, (n) => `Q${n}.`, (n) => `Question ${n}:`, (n) => `${n}.`];
const RESPONSES = {};

function answerFor(s, n) {
  const q = Q[n];
  const p = n === 3 || n === 12 ? 0.985 : n === 7 ? Math.min(0.97, s.ability + 0.12) : s.ability;
  if (n === 9) {
    const r = R();
    if (r < 0.66) return ['alt', q.alt];
    if (r < 0.66 + 0.28 * (0.6 + s.ability * 0.5)) return ['ok', q.key];
    return chance(0.5) ? ['slip', pick(q.slips)] : ['blank', null];
  }
  if (q.mis && s.mis.has(q.mis) && chance(0.88)) return ['sig', q.sig];
  if (q.mis && !s.mis.has(q.mis) && chance(0.02)) return ['sig', q.sig];
  if (chance(p)) return ['ok', q.key];
  if (chance(0.25)) return ['blank', null];
  const sl = pick(q.slips);
  return sl === 'same' ? ['same', null] : ['slip', sl];
}

function writeTest(s) {
  const lines = [];
  const head = pick([`Name: ${s.name}   Class ${s.cls}`, `${s.name} ${s.cls}`, `name ${s.name}  class ${s.cls}`, `${s.name}, ${s.cls}`]);
  lines.push(head);
  if (chance(0.6)) lines.push(pick(['date 14/4', '14th April', 'Fractions test', 'FRACTIONS', 'Tuesday 14 April', 'fractions test 14.4']));
  lines.push('');
  const hf = pick(HEAD);
  const answers = {};
  for (let n = 1; n <= 12; n++) {
    let [kind, a] = answerFor(s, n);
    if (n === 3 && kind === 'ok' && chance(0.5)) a = '8';
    if (n === 11 && kind === 'sig' && chance(0.3)) a = '2';
    answers[n] = [kind, a];
    if (kind === 'blank' && chance(0.3)) continue; // left it out entirely
    lines.push(hf(n));
    const pool = W[n][kind === 'sig' ? 'sig' : kind === 'alt' ? 'alt' : 'ok'];
    if (kind === 'ok' || kind === 'sig' || kind === 'alt') {
      const shown = chance(0.55 + 0.45 * s.chatty) ? pick(pool.filter((x) => x.length) .concat([[]])) : [];
      for (const w of shown) lines.push('  ' + childify(w, s));
    }
    if (kind === 'blank') lines.push('  ' + pick(BLANK));
    else if (kind === 'same') lines.push('  ' + childify(pick(['they are the same', 'same', 'both the same size', 'neither']), s));
    else lines.push('  ' + childify(pick(ANS)(a), s));
    if (chance(0.06 * s.chatty)) lines.splice(lines.length - 1, 0, '  ' + childify(pick(ASIDES), s));
    if (chance(0.04)) lines.push('');
  }
  lines.push('', pick(['How did you find the test?', 'How did you find it?', 'My thoughts:', 'Reflection']));
  const refl = [];
  refl.push(pick(REFL_FEEL));
  const nEasy = 1 + Math.floor(R() * 3);
  for (let k = 0; k < nEasy; k++) refl.push(pick(REFL_EASY));
  refl.push(pick(REFL_HARD));
  if (chance(0.6)) refl.push(pick(REFL_HARD));
  if (chance(0.5)) refl.push(pick(REFL_NEXT));
  lines.push(childify([...new Set(refl)].join(' '), s));
  if (chance(0.25)) lines.push('', childify(pick(['the end', 'finished!', 'done', 'Thank you Miss', 'I tried my hardest', 'END']), s));
  RESPONSES[s.name] = answers;
  return lines.join('\n') + '\n';
}

// ---------------------------------------------------------------- weekly quiz marks
const T1W = 12, T2W = 11, FALL_CLASS = '6C', FALL_WEEK = 7;
function marks(s, term) {
  const row = [];
  const base = 20 * (0.45 + 0.45 * s.skill);
  const drift = term === 2 ? clamp(gauss() * 0.4, -0.7, 0.7) : 0;
  const nW = term === 1 ? T1W : T2W;
  for (let w = 1; w <= nW; w++) {
    let m = base + drift + gauss() * 1.4 + (term === 1 ? 0 : 0.2);
    if (term === 2 && s.drop && w >= 2) m -= 6.5;
    if (term === 2 && s.cls === FALL_CLASS && w >= FALL_WEEK) m -= 3.2;
    row.push(chance(0.03) ? '' : String(Math.round(clamp(m, 0, 20))));
  }
  return row;
}

// ---------------------------------------------------------------- lesson plan
const PLAN = `# Maths plan - next 3 weeks (all three Year 6 classes)

Same plan for 6A, 6B and 6C so we can swap groups if we need to. TA support Tues/Thurs in 6C.

## Week 1 - Equivalent fractions

| Day | Lesson | Notes |
|---|---|---|
| Mon | Fraction walls: equivalent fractions that are the same size | Paper strips, cut and stick |
| Tue | Equivalent fractions using times tables | "What you do to the top you do to the bottom" |
| Wed | Equivalent fractions on a number line | Mini whiteboards |
| Thu | Missing number equivalents (2/3 = ?/12 style) | Fluency sheet A, then B |
| Fri | Equivalent fractions bingo + arithmetic quiz | |

## Week 2 - Simplifying and more equivalence

| Day | Lesson | Notes |
|---|---|---|
| Mon | Simplifying using common factors | Recap factors first |
| Tue | Simplest form with larger numbers | Fluency sheet C |
| Wed | Equivalent fractions problem solving | Reasoning cards, pairs |
| Thu | Simplifying - matching game | Dominoes |
| Fri | Mini test on equivalence and simplifying + weekly quiz | |

## Week 3 - Adding and subtracting

| Day | Lesson | Notes |
|---|---|---|
| Mon | Adding fractions with the same denominator | |
| Tue | Subtracting fractions with the same denominator | |
| Wed | Adding fractions with different denominators | Only if time |
| Thu | Fractions of amounts | Recap |
| Fri | Weekly quiz | |

Homework: fluency sheets each Monday. Spelling test moved to Thursdays.
Reminder - SATs practice papers start the week after this.
`;

const TEST_PAPER = `FRACTIONS TEST - Year 6 (all classes)   14 April
Answer every question. Show your working.

${Object.entries(Q).map(([n, q]) => `${n}. ${q.text}`).join('\n')}

Marking key (1 mark each, 12 total)
${Object.entries(Q).map(([n, q]) => `${n}. ${n === '3' ? '8 (8/12)' : q.key}`).join('\n')}
`;

// ---------------------------------------------------------------- build
function build() {
  const files = {};
  for (const s of students) files[`tests/${s.cls}_${s.name}.txt`] = writeTest(s);
  const hdr1 = ['name', 'class', ...Array.from({ length: T1W }, (_, i) => `wk${i + 1}`)].join(',');
  const hdr2 = ['name', 'class', ...Array.from({ length: T2W }, (_, i) => `wk${i + 1}`)].join(',');
  const g1 = [hdr1], g2 = [hdr2];
  for (const s of students) { g1.push([s.name, s.cls, ...marks(s, 1)].join(',')); }
  for (const s of students) { g2.push([s.name, s.cls, ...marks(s, 2)].join(',')); }
  files['grades_term1.csv'] = g1.join('\n') + '\n';
  files['grades_term2.csv'] = g2.join('\n') + '\n';
  files['lesson_plan_next_3_weeks.md'] = PLAN;
  files['fractions_test.txt'] = TEST_PAPER;
  return files;
}

const files = build();

// ---------------------------------------------------------------- facts, from the generated data
function facts() {
  const sigCount = (name, qs) => qs.filter((n) => RESPONSES[name][n][0] === 'sig').length;
  const list = (qs) => students.filter((s) => sigCount(s.name, qs) >= 2).map((s) => s.name).sort();
  const wrong = {};
  for (let n = 1; n <= 12; n++) wrong[n] = students.filter((s) => RESPONSES[s.name][n][0] !== 'ok').length;
  const parse = (csv) => csv.trim().split('\n').slice(1).map((l) => l.split(','));
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const nums = (r) => r.slice(2).filter((x) => x !== '').map(Number);
  const t1 = Object.fromEntries(parse(files['grades_term1.csv']).map((r) => [r[0], mean(nums(r))]));
  const t2 = Object.fromEntries(parse(files['grades_term2.csv']).map((r) => [r[0], mean(nums(r))]));
  const drops = students.map((s) => [s.name, t2[s.name] - t1[s.name]]).sort((a, b) => a[1] - b[1]);
  const classWeek = {};
  for (const r of parse(files['grades_term2.csv'])) {
    r.slice(2).forEach((v, i) => { if (v === '') return; const k = `${r[1]}|${i + 1}`; (classWeek[k] ||= []).push(Number(v)); });
  }
  const cm = (cls, from, to) => { const all = []; for (let w = from; w <= to; w++) all.push(...classWeek[`${cls}|${w}`]); return +mean(all).toFixed(1); };
  return {
    M1_add_across: { questions: [2, 5, 11], students: list([2, 5, 11]) },
    M2_bigger_denominator: { questions: [1, 4, 8], students: list([1, 4, 8]) },
    M3_mixed_numbers: { questions: [6, 10], students: students.filter((s) => sigCount(s.name, [6, 10]) === 2).map((s) => s.name).sort() },
    M3_one_question_only: students.filter((s) => sigCount(s.name, [6, 10]) === 1).map((s) => s.name).sort(),
    wrong_per_question: wrong,
    wrong_excl_q9: Object.entries(wrong).filter(([n]) => n !== '9').reduce((a, [, v]) => a + v, 0),
    wrong_that_match_the_three: students.reduce((a, s) => a + Object.values(RESPONSES[s.name]).filter(([k]) => k === 'sig').length, 0),
    q9_answer_half: students.filter((s) => RESPONSES[s.name][9][0] === 'alt').length,
    q3_right: students.filter((s) => RESPONSES[s.name][3][0] === 'ok').length,
    q12_right: students.filter((s) => RESPONSES[s.name][12][0] === 'ok').length,
    term_drop: drops.slice(0, 8).map(([n, d]) => [n, +d.toFixed(2)]),
    drop_students: drops.filter(([, d]) => d <= -4).map(([n]) => n).sort(),
    class_avg_term2: Object.fromEntries(['6A', '6B', '6C'].map((c) => [c, { wk1_6: cm(c, 1, FALL_WEEK - 1), wk7_11: cm(c, FALL_WEEK, T2W) }])),
    focus_file: `tests/${FOCUS.cls}_${FOCUS.name}.txt`,
    students: students.length,
  };
}

const arg = process.argv[2];
if (arg === '--truth') {
  console.log(JSON.stringify(facts(), null, 1));
} else if (arg) {
  for (const [rel, content] of Object.entries(files)) {
    const p = path.join(arg, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
  }
} else {
  console.error('usage: node make.mjs <empty dir> | --truth');
  process.exit(1);
}
