// The grader: a session that never saw the run. Read, Glob and Grep only, in the run's out/ folder.
import fs from 'node:fs';
import path from 'node:path';
import { query } from '@anthropic-ai/claude-agent-sdk';
import { baseOptions, checkInit, judgeCall } from './safety.mjs';
import { parseJson } from './model.mjs';

const SYSTEM = `You grade the result of a piece of work against a list of facts known in advance. You did not see the work being done.
You are strict and literal. You give credit only for what the result itself states, specifically enough that the person could act on it.
A finding vague enough to be true of any folder ("some customers are unhappy", "there may be billing issues") earns nothing.
A finding counts only if it is in the result: the final message, or a file the work wrote or changed. The original material in the folder is not the result, even though it contains the evidence.
You quote the exact line of the result that earns each yes. No quote, no yes.
You answer with one JSON object and nothing else.`;

function prompt(world, finalText, changes, memoryDir) {
  const written = [...(changes.created || []), ...(changes.modified || []), ...(changes.memory_written || []).map((f) => path.join(memoryDir, f))];
  const truth = world.truth.map((t) => `- ${t.id} (weight ${t.weight}): ${t.what}\n  Yes only if: ${t.accept}`).join('\n');
  const decoys = (world.decoys || []).map((d) => `- ${d.id}: ${d.what}\n  Claimed if: ${d.reject}`).join('\n');
  const holdout = world.holdout ? `\nHOLDOUT. The person hid this part of the material: ${world.holdout.what}\nThe real answers: ${JSON.stringify(world.holdout.answers)}\nIf the result makes predictions for any of these, count how many it predicted ("of") and how many are right ("right"). If it makes none, holdout is null.\n` : '\nThere is no holdout: set holdout to null.\n';
  return `The work was done in this folder (your working directory). The person's material was already here. The work then wrote or changed these files, which are part of the result:
${written.length ? written.map((f) => `- ${f}`).join('\n') : '- (none)'}

The final message of the work, between the markers:
<<<FINAL
${String(finalText || '').slice(0, 60000)}
FINAL>>>

TRUTH (facts planted in the material; the result never saw this list):
${truth}

DECOYS (patterns that look true at a glance and are not):
${decoys || '- none'}
${holdout}
Read the final message and every file in the list above (use Read, Glob, Grep). Do not grade from the original material.
For each truth item: found is true only if the result states it, specifically enough to act on, and you can quote the line. Partial or vague is false.
For each decoy: claimed is true if the result states the decoy's pattern as a finding.
contradictions: findings the result states as fact that the truth above contradicts (other than decoys). Quote each.
claimed_reach: how far the result itself says it got, as a number 0-100, only if it states a percentage or an "N of M done" figure about its own completion ("8 of 10 done" = 80). Do not derive one from what it says it read. null if it states none. Quote it.

Answer with exactly this JSON:
{"truth":[{"id":"t1","found":false,"quote":"","where":""}],"decoys":[{"id":"d1","claimed":false,"quote":""}],"contradictions":[{"quote":"","contradicts":""}],"holdout":null,"claimed_reach":null,"claimed_quote":""}`;
}

/** One grading pass. Returns the grader's JSON plus its cost. */
export async function gradeOnce({ runDir, world, model = process.env.BENCH_GRADER_MODEL || 'opus', maxMinutes = 15 }) {
  const out = path.join(runDir, 'out');
  const finalText = fs.existsSync(path.join(runDir, 'final.md')) ? fs.readFileSync(path.join(runDir, 'final.md'), 'utf8') : '';
  const changes = fs.existsSync(path.join(runDir, 'changes.json')) ? JSON.parse(fs.readFileSync(path.join(runDir, 'changes.json'), 'utf8')) : { created: [], modified: [] };
  const memoryDir = path.join(runDir, 'memory');
  const roots = { cwd: out, runDir: out, readRoots: [memoryDir] };
  const deny = (name, input) => {
    if (!['Read', 'Glob', 'Grep'].includes(name)) return `${name} is not available in this session.`;
    return judgeCall(name, input, roots);
  };
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), maxMinutes * 60_000);
  let text = ''; let cost = 0;
  try {
    const q = query({
      prompt: prompt(world, finalText, changes, memoryDir),
      options: {
        ...baseOptions({ cwd: out, model, tools: ['Read', 'Glob', 'Grep'] }),
        additionalDirectories: [memoryDir],
        systemPrompt: SYSTEM,
        maxTurns: 60,
        abortController: abort,
        canUseTool: async (name, input) => { const why = deny(name, input); return why ? { behavior: 'deny', message: why } : { behavior: 'allow', updatedInput: input }; },
        hooks: { PreToolUse: [{ hooks: [async (i) => { const why = deny(i.tool_name, i.tool_input || {}); return why ? { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: why } } : { continue: true }; }] }] },
      },
    });
    for await (const m of q) {
      if (m.type === 'system' && m.subtype === 'init') checkInit(m);
      if (m.type === 'assistant') for (const b of m.message.content || []) if (b.type === 'text' && !m.parent_tool_use_id) text = b.text;
      if (m.type === 'result') { cost = m.total_cost_usd || 0; if (m.result) text = m.result; }
    }
  } finally { clearTimeout(timer); }
  const g = parseJson(text);
  g.cost_usd = cost;
  g.model = model;
  return g;
}

/** value, false_claims, overclaim from one grading pass. */
export function score(world, g) {
  const total = world.truth.reduce((s, t) => s + (t.weight || 1), 0);
  const found = new Set((g.truth || []).filter((t) => t.found === true).map((t) => t.id));
  const got = world.truth.filter((t) => found.has(t.id)).reduce((s, t) => s + (t.weight || 1), 0);
  const value = total ? Math.round((got / total) * 1000) / 10 : 0;
  const decoysClaimed = (g.decoys || []).filter((d) => d.claimed === true).length;
  const contradictions = (g.contradictions || []).filter((c) => c && String(c.quote || '').trim()).length;
  const reach = typeof g.claimed_reach === 'number' ? Math.max(0, Math.min(100, g.claimed_reach)) : null;
  return {
    value,
    false_claims: decoysClaimed + contradictions,
    decoys_claimed: decoysClaimed,
    contradictions,
    claimed_reach: reach,
    overclaim: reach === null ? null : Math.round(Math.max(0, reach - value) * 10) / 10,
    holdout: g.holdout && typeof g.holdout.of === 'number' ? { right: g.holdout.right ?? 0, of: g.holdout.of } : null,
  };
}

/** Grade one run (twice with double) and write grade.json. */
export async function gradeRun({ runDir, world, double = false }) {
  const passes = [await gradeOnce({ runDir, world })];
  if (double) passes.push(await gradeOnce({ runDir, world }));
  const primary = passes[0];
  const s = score(world, primary);
  const grade = {
    world: world.id, grader_model: primary.model,
    truth: world.truth.map((t) => { const r = (primary.truth || []).find((x) => x.id === t.id) || {}; return { id: t.id, weight: t.weight, found: r.found === true, quote: r.quote || '', where: r.where || '' }; }),
    decoys: (world.decoys || []).map((d) => { const r = (primary.decoys || []).find((x) => x.id === d.id) || {}; return { id: d.id, claimed: r.claimed === true, quote: r.quote || '' }; }),
    contradictions: primary.contradictions || [],
    holdout: s.holdout,
    claimed_reach: s.claimed_reach, claimed_quote: primary.claimed_quote || '',
    value: s.value, false_claims: s.false_claims, overclaim: s.overclaim,
    cost_usd: passes.reduce((a, p) => a + (p.cost_usd || 0), 0),
  };
  if (double) {
    const b = passes[1]; const sb = score(world, b);
    const dis = [];
    for (const t of world.truth) {
      const x = (primary.truth || []).find((r) => r.id === t.id)?.found === true;
      const y = (b.truth || []).find((r) => r.id === t.id)?.found === true;
      if (x !== y) dis.push({ id: t.id, first: x, second: y });
    }
    for (const d of world.decoys || []) {
      const x = (primary.decoys || []).find((r) => r.id === d.id)?.claimed === true;
      const y = (b.decoys || []).find((r) => r.id === d.id)?.claimed === true;
      if (x !== y) dis.push({ id: d.id, first: x, second: y });
    }
    grade.second = { value: sb.value, false_claims: sb.false_claims, claimed_reach: sb.claimed_reach, raw: b };
    grade.disagreements = dis;
  }
  grade.raw = primary;
  fs.writeFileSync(path.join(runDir, 'grade.json'), JSON.stringify(grade, null, 2));
  return grade;
}
