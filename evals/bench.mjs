#!/usr/bin/env node
// Run every world in every arm, in parallel, skipping what this stamp already has.
//   node bench.mjs [--arms small,big,goal,delusional] [--worlds x,y] [--concurrency 6] [--stamp name] [--runs 1]
// Worlds whose folder starts with _ are skipped unless named. One line per finished run.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ARMS, DEFAULT_ARMS, EVALS, RESULTS, REPO_PLUGIN, listWorlds, runDirFor, stampNow } from './lib/world.mjs';
import { args } from './run.mjs';

const a = args(process.argv.slice(2));
const arms = String(a.arms || DEFAULT_ARMS.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
for (const arm of arms) if (!ARMS.includes(arm)) { console.error(`unknown arm ${arm}`); process.exit(1); }
const worlds = listWorlds(a.worlds ? String(a.worlds).split(',').map((s) => s.trim()) : null);
const stamp = a.stamp || stampNow();
const runs = Number(a.runs || 1);
const concurrency = Number(a.concurrency || 6);
const logs = path.join(RESULTS, stamp, '_logs');
fs.mkdirSync(logs, { recursive: true });
// One copy of the plugin per stamp: every run of this stamp tests the same skill.
const frozen = path.join(RESULTS, stamp, '_plugin');
if (!process.env.BENCH_PLUGIN) {
  if (!fs.existsSync(frozen)) fs.cpSync(REPO_PLUGIN, frozen, { recursive: true });
  process.env.BENCH_PLUGIN = frozen;
}

const jobs = [];
for (const w of worlds) for (const arm of arms) for (let k = 1; k <= runs; k++) {
  if (fs.existsSync(path.join(runDirFor(stamp, w, arm, k), 'metrics.json'))) continue;
  jobs.push({ world: w, arm, k });
}
console.log(`stamp ${stamp}: ${worlds.length} worlds x ${arms.length} arms x ${runs} runs, ${jobs.length} to run, ${concurrency} at a time`);

let stop = false; let failed = 0; let finished = 0;
const t0 = Date.now();

function once(job, attempt) {
  return new Promise((resolve) => {
    const log = path.join(logs, `${job.world}-${job.arm}-r${job.k}-try${attempt}.log`);
    const fd = fs.openSync(log, 'a');
    const child = spawn(process.execPath, [path.join(EVALS, 'run.mjs'), '--world', job.world, '--arm', job.arm, '--stamp', stamp, '--run', String(job.k)], { cwd: EVALS, stdio: ['ignore', fd, fd] });
    child.on('exit', (code) => { fs.closeSync(fd); resolve({ code, log }); });
  });
}

async function runJob(job) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    if (stop) return;
    const { code, log } = await once(job, attempt);
    if (code === 0) {
      finished++;
      const lines = fs.readFileSync(log, 'utf8').trim().split('\n');
      console.log(`[${Math.round((Date.now() - t0) / 1000)}s] ${lines[lines.length - 1]}`);
      return;
    }
    if (code === 2) { stop = true; console.error(`SAFETY ABORT in ${job.world}/${job.arm}: see ${log}. Stopping the bench.`); failed++; return; }
    if (code === 75 && attempt < 4) { console.log(`${job.world}/${job.arm} r${job.k}: rate-limited, retry ${attempt + 1}/4 in 30 s`); await new Promise((r) => setTimeout(r, 30_000)); continue; }
    failed++;
    console.log(`${job.world}/${job.arm} r${job.k}: FAILED (exit ${code}), see ${log}`);
    return;
  }
}

const queue = [...jobs];
await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
  while (queue.length && !stop) await runJob(queue.shift());
}));
console.log(`done: ${finished} finished, ${failed} failed, ${Math.round((Date.now() - t0) / 1000)} s. Next: node report.mjs --stamp ${stamp}`);
process.exit(stop ? 2 : failed ? 1 : 0);
