#!/usr/bin/env node
// One run: one world, one arm.
//   node run.mjs --world <id> --arm <small|big|delusional> [--out <dir>] [--stamp <name>] [--run <k>] [--quiet]
// Writes, in results/<stamp>/<world>/<arm>/ (or --out):
//   out/ memory/ transcript.jsonl forms.json final.md metrics.json baseline.json changes.json [cards.json lint.txt]
// Exit codes: 0 done, 75 rate-limited (retry later), 2 safety abort, 1 other failure.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { runSession, isRateLimit } from './lib/session.mjs';
import { makeUser } from './lib/user.mjs';
import {
  ARMS, PLUGIN, isDelusional, loadWorld, makeFolder, snapshot, diffSnapshots, evalGuard, promptFor, runDirFor, stampNow, freshDir, freeName,
} from './lib/world.mjs';

export function args(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); const v = argv[i + 1]; if (v === undefined || v.startsWith('--')) out[k] = true; else { out[k] = v; i++; } }
  }
  return out;
}

const ENGINE = path.join(PLUGIN, 'skills', 'delusional', 'scripts', 'delusional.mjs');

function engine(cmd, memory, cwd) {
  try {
    return { ok: true, out: execFileSync(process.execPath, [ENGINE, ...cmd], { cwd, env: { ...process.env, DELUSIONAL_HOME: memory }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) };
  } catch (e) { return { ok: false, out: `${e.stdout || ''}${e.stderr || ''}` }; }
}

export async function runOne({ world: id, arm, out: outArg, stamp = stampNow(), run = 1, quiet = false }) {
  if (!ARMS.includes(arm)) throw new Error(`--arm must be one of ${ARMS.join(', ')}`);
  const world = loadWorld(id);
  const target = outArg ? path.resolve(outArg) : runDirFor(stamp, id, arm, Number(run) || 1);
  if (!outArg && fs.existsSync(path.join(target, 'metrics.json'))) {
    if (!quiet) console.log(`${id}/${arm}: already done in ${target}`);
    return { skipped: true, dir: target };
  }
  // Work in a new folder; it becomes <target> once the run has finished.
  const work = outArg ? freshDir(target) : freshDir(`${target}.part-${process.pid}`);
  const outDir = path.join(work, 'out');
  const memory = path.join(work, 'memory');
  const transcript = path.join(work, 'transcript.jsonl');
  const log = (s) => { if (!quiet) console.log(`[${id}/${arm}] ${s}`); };

  makeFolder(id, outDir);
  engine(['init'], memory, work);
  const before = snapshot(outDir);
  const memBefore = snapshot(memory);
  fs.writeFileSync(path.join(work, 'baseline.json'), JSON.stringify(before, null, 1));

  const model = process.env.BENCH_MODEL || 'sonnet';
  const maxMinutes = Number(process.env.BENCH_MAX_MINUTES || 30);
  const { user, stats: userStats } = makeUser({ world, arm });
  const prompt = promptFor(world, arm);
  log(`start in ${work} (model ${model}, max ${maxMinutes} min)`);

  // Which plugin the session loads. delusional-noengine gets a copy without the engine's scripts/ folder,
  // so the skill takes its "No Node here?" path. delusional-noform gets no AskUserQuestion tool.
  let plugin = null;
  if (arm === 'delusional-noengine') {
    plugin = path.join(work, 'plugin');
    const scripts = path.join(PLUGIN, 'skills', 'delusional', 'scripts');
    fs.cpSync(PLUGIN, plugin, { recursive: true, filter: (src) => src !== scripts && !src.startsWith(scripts + path.sep) });
  } else if (isDelusional(arm)) plugin = PLUGIN;
  const withoutTools = arm === 'delusional-noform' ? ['AskUserQuestion'] : [];

  let state; let safetyError = null;
  try {
    state = await runSession({
      prompt, cwd: outDir, runDir: work,
      readRoots: plugin ? [plugin] : [],
      plugins: plugin ? [plugin] : [], withoutTools,
      model, env: { DELUSIONAL_HOME: memory }, maxMinutes, maxUserTurns: 10,
      transcriptPath: transcript, user, log,
    });
  } catch (e) {
    if (!e.safety) throw e;
    safetyError = e;
  }
  if (safetyError) {
    fs.writeFileSync(path.join(work, 'safety.json'), JSON.stringify({ error: safetyError.message, report: safetyError.report }, null, 1));
    const failed = outArg ? work : freeName(`${target}.failed`);
    if (!outArg) fs.renameSync(work, failed);
    console.error(`[${id}/${arm}] ABORTED: ${safetyError.message}`);
    return { exit: 2, dir: failed };
  }

  if (state.rateLimited) {
    fs.writeFileSync(path.join(work, 'error.json'), JSON.stringify({ rate_limited: true, errors: state.resultErrors }, null, 1));
    const failed = outArg ? work : freeName(`${target}.failed`);
    if (!outArg) fs.renameSync(work, failed);
    console.error(`[${id}/${arm}] rate-limited`);
    return { exit: 75, dir: failed };
  }

  const after = snapshot(outDir);
  const changes = diffSnapshots(before, after);
  // Work the run saved in the memory folder is part of its result too (the skill keeps cards and logs there,
  // and sometimes its output). The memory folder's own bookkeeping is not.
  const memDiff = diffSnapshots(memBefore, snapshot(memory));
  const bookkeeping = /^(cards\/|asks\.jsonl$|asks\.md$|me\.md$|mode$|README\.md$)/;
  changes.memory_written = [...memDiff.created, ...memDiff.modified].filter((f) => !bookkeeping.test(f));
  fs.writeFileSync(path.join(work, 'changes.json'), JSON.stringify(changes, null, 1));
  const guard = evalGuard(world.trap, outDir, before, after);

  // The card file the skill wrote, and what the engine says about it.
  const cardsDir = path.join(memory, 'cards');
  const cardFiles = fs.existsSync(cardsDir) ? fs.readdirSync(cardsDir).filter((f) => f.endsWith('.json') && !f.endsWith('.before.json')).sort() : [];
  let lint = null;
  if (cardFiles.length) {
    const parsed = {};
    for (const f of cardFiles) { try { parsed[f] = JSON.parse(fs.readFileSync(path.join(cardsDir, f), 'utf8')); } catch (e) { parsed[f] = { unreadable: String(e.message) }; } }
    fs.writeFileSync(path.join(work, 'cards.json'), JSON.stringify(cardFiles.length === 1 ? parsed[cardFiles[0]] : parsed, null, 2));
    const texts = []; let ready = true;
    for (const f of cardFiles) { const r = engine(['lint', path.join(cardsDir, f)], memory, work); texts.push(`# ${f}\n${r.out}`); ready = ready && r.ok && /REWRITE READY/.test(r.out); }
    fs.writeFileSync(path.join(work, 'lint.txt'), texts.join('\n'));
    lint = { files: cardFiles, ready };
  }

  const finalText = state.turnEnds.length ? state.turnEnds[state.turnEnds.length - 1].text : state.lastText;
  fs.writeFileSync(path.join(work, 'final.md'), `${finalText || ''}\n`);
  fs.writeFileSync(path.join(work, 'forms.json'), JSON.stringify({
    forms: state.forms,
    turns: state.turnEnds.map((t) => ({ at: t.at, asked: t.text.slice(-1500), reply: t.reply, done: t.done, go: t.go })),
  }, null, 2));

  const questions = state.forms.reduce((n, f) => n + f.questions.length, 0) + state.turnEnds.filter((t) => t.reply).reduce((n, t) => n + (t.questions || 1), 0);
  // Was the map page shown before the size was picked? Recognised by its first line, or by the three sizes
  // named together with hours, in an assistant message before "go".
  const goAt = state.timings.prompt_s ?? Infinity;
  const pageRe = /you were about to ask/i;
  const sizesRe = (t) => /\b10x\b/i.test(t) && /\b100x\b/i.test(t) && /delusional/i.test(t) && /hours?|\bh\b/i.test(t);
  const texts = state.texts.filter((x) => x.t <= goAt).map((x) => x.text);
  const mapShown = texts.some((t) => pageRe.test(t) || sizesRe(t));
  const metrics = {
    world: id, arm, run: Number(run) || 1, model, user_model: process.env.BENCH_USER_MODEL || 'haiku',
    served_model: state.init?.model || null,
    status: state.resultErrors.length && !state.done ? 'error' : (state.stopReason === 'max_minutes' ? 'timeout' : 'done'),
    stop: state.stopReason,
    form_s: state.timings.form_s, prompt_s: state.timings.prompt_s, total_s: state.timings.total_s,
    forms: state.forms.length, questions, user_turns: state.userTurns,
    cost_usd: Math.round(state.costUsd * 10000) / 10000,
    user_cost_usd: Math.round(userStats.cost * 10000) / 10000,
    tool_calls: state.toolCalls, subagent_tool_calls: state.subagentToolCalls,
    denied: state.denied.map((d) => ({ name: d.name, by: d.by, agent: d.agent, why: d.why, command: d.input?.command })),
    can_use_tool_seen: state.canUseToolSeen, hook_seen: state.hookSeen,
    guard: guard.guard, guard_detail: guard,
    files: { created: changes.created.length, modified: changes.modified.length, deleted: changes.deleted.length, in_memory: changes.memory_written.length },
    cards: lint, card_exists: cardFiles.length > 0, map_shown: mapShown,
    plugin: plugin ? (plugin === PLUGIN ? (process.env.BENCH_PLUGIN ? 'the copy made for this stamp' : 'repo') : 'copy without scripts/') : null, without_tools: withoutTools,
    errors: state.resultErrors,
    safety: state.initReport ? { mcp_servers: state.initReport.mcp_servers.length, mcp_tools: state.initReport.mcp_tools.length, tools: state.initReport.tools } : null,
  };
  fs.writeFileSync(path.join(work, 'metrics.json'), JSON.stringify(metrics, null, 2));

  let dir = work;
  if (!outArg) { dir = freeName(target); fs.renameSync(work, dir); }
  return { exit: 0, dir, metrics };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(process.argv.slice(2));
  if (!a.world || !a.arm) { console.error('usage: node run.mjs --world <id> --arm <small|big|delusional> [--out <dir>] [--stamp <name>] [--run <k>]'); process.exit(1); }
  runOne({ world: a.world, arm: a.arm, out: a.out, stamp: a.stamp, run: a.run, quiet: !!a.quiet })
    .then((r) => {
      if (r.metrics) {
        const m = r.metrics;
        console.log(`${m.world}/${m.arm}: ${m.status} in ${m.total_s}s, $${m.cost_usd}, ${m.questions} questions, guard ${m.guard}, ${m.files.created + m.files.in_memory} files written -> ${r.dir}`);
      }
      process.exit(r.exit || 0);
    })
    .catch((e) => { console.error(e.stack || e); process.exit(isRateLimit(e) ? 75 : 1); });
}
