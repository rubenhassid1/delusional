// One multi-turn session with the Agent SDK.
// Streaming input: an async generator feeds user turns into one live session.
// Every event goes to transcript.jsonl with seconds since start.
import fs from 'node:fs';
import { query } from '@anthropic-ai/claude-agent-sdk';
import { baseOptions, checkInit, judgeCall, ALLOWED_TOOLS, BUILTIN_BASE } from './safety.mjs';

/** A queue the input generator waits on. push(msg) to send a turn, close() to end the input. */
function inbox() {
  const items = []; let wake = null; let closed = false;
  return {
    push(m) { items.push(m); if (wake) { wake(); wake = null; } },
    close() { closed = true; if (wake) { wake(); wake = null; } },
    async *messages() {
      for (;;) {
        if (items.length) { yield items.shift(); continue; }
        if (closed) return;
        await new Promise((r) => { wake = r; });
      }
    },
  };
}

const userMessage = (text) => ({
  type: 'user',
  message: { role: 'user', content: text },
  parent_tool_use_id: null,
  origin: { kind: 'human' },
});

function textOf(content) {
  if (typeof content === 'string') return content;
  return (content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
}

export function isRateLimit(err) {
  const s = String(err?.message || err || '');
  return /rate.?limit|\b429\b|overloaded|\b529\b|too many requests|usage limit/i.test(s);
}

/**
 * Run one session.
 * opts: { prompt, cwd, runDir, readRoots, plugins, model, env, maxMinutes, maxUserTurns, transcriptPath, user, onInit, log }
 * user(event) is called with { kind: 'form', questions, at } -> { answers: {question: answer}, go? }
 *                        or { kind: 'turn_end', text, at, turn } -> { reply, go? } | { done: true }
 */
export async function runSession(opts) {
  const {
    prompt, cwd, runDir, readRoots = [], plugins = [], model, env = {},
    maxMinutes = 30, maxUserTurns = 10, transcriptPath, user, log = () => {}, withoutTools = [],
  } = opts;
  const allowed = ALLOWED_TOOLS.filter((t) => !withoutTools.includes(t));
  const tools = BUILTIN_BASE.filter((t) => !withoutTools.includes(t));
  const t0 = Date.now();
  const sec = () => Math.round((Date.now() - t0) / 100) / 10;
  const out = transcriptPath ? fs.createWriteStream(transcriptPath, { flags: 'a' }) : null;
  const write = (o) => out && out.write(JSON.stringify({ t: sec(), ...o }) + '\n');

  const state = {
    init: null, initReport: null, forms: [], turnEnds: [], toolCalls: {}, subagentToolCalls: {},
    denied: [], canUseToolSeen: { main: 0, subagent: 0, subagentTools: {} }, hookSeen: { main: 0, subagent: 0 },
    userTurns: 0, costUsd: 0, lastText: '', lastAssistantText: '', resultErrors: [], rateLimited: false,
    timings: { form_s: null, prompt_s: null, total_s: null }, stopReason: null, sessionId: null, liveTasks: [],
    modelUsage: null, texts: [],
  };

  const box = inbox();
  box.push(userMessage(prompt));
  write({ kind: 'user', text: prompt });

  const abort = new AbortController();
  const timer = setTimeout(() => { state.stopReason = 'max_minutes'; abort.abort(); }, maxMinutes * 60_000);

  const roots = { cwd, runDir, readRoots, allowed };

  // PreToolUse sees every call, from the main thread and from subagents, including the ones that need no permission.
  const preToolUse = async (input) => {
    const who = input.agent_id ? 'subagent' : 'main';
    state.hookSeen[who]++;
    const name = input.tool_name;
    const bucket = input.agent_id ? state.subagentToolCalls : state.toolCalls;
    bucket[name] = (bucket[name] || 0) + 1;
    write({ kind: 'tool_call', via: 'hook', name, agent: input.agent_id || null, input: input.tool_input });
    const why = judgeCall(name, input.tool_input || {}, roots);
    if (why) {
      state.denied.push({ t: sec(), name, by: 'hook', agent: input.agent_id || null, input: input.tool_input, why });
      write({ kind: 'denied', by: 'hook', name, why });
      return { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: why } };
    }
    return { continue: true };
  };

  const canUseTool = async (name, input, o) => {
    const who = o?.agentID ? 'subagent' : 'main';
    state.canUseToolSeen[who]++;
    if (o?.agentID) state.canUseToolSeen.subagentTools[name] = (state.canUseToolSeen.subagentTools[name] || 0) + 1;
    write({ kind: 'can_use_tool', name, agent: o?.agentID || null });
    const why = judgeCall(name, input, roots);
    if (why) {
      state.denied.push({ t: sec(), name, by: 'canUseTool', agent: o?.agentID || null, input, why });
      write({ kind: 'denied', by: 'canUseTool', name, why });
      return { behavior: 'deny', message: why };
    }
    if (name === 'AskUserQuestion') {
      const at = sec();
      if (state.timings.form_s === null) state.timings.form_s = at;
      const questions = input.questions || [];
      let answer;
      try { answer = await user({ kind: 'form', questions, at }); }
      catch (e) { answer = { answers: {} }; write({ kind: 'user_error', error: String(e.message || e) }); }
      // A person needs time to read a form. The first form is answered no sooner than BENCH_READ_SECONDS after it opens.
      const read = Number(process.env.BENCH_READ_SECONDS ?? 20) - (sec() - at);
      if (!state.forms.length && read > 0) await new Promise((r) => setTimeout(r, read * 1000));
      const answers = {};
      for (const q of questions) {
        let a = answer.answers?.[q.question];
        if (a === undefined || a === null || a === '') a = q.options?.[0]?.label ?? 'Yes';
        answers[q.question] = Array.isArray(a) ? a.join(', ') : String(a);
      }
      if (answer.go && state.timings.prompt_s === null) state.timings.prompt_s = at;
      state.forms.push({ at, questions, answers, go: !!answer.go });
      write({ kind: 'form', questions, answers, go: !!answer.go });
      log(`[${at}s] form: ${questions.map((q) => `${q.header || q.question} -> ${answers[q.question]}`).join(' | ')}`);
      return { behavior: 'allow', updatedInput: { ...input, answers } };
    }
    return { behavior: 'allow', updatedInput: input };
  };

  const options = {
    ...baseOptions({ cwd, model, env, tools }),
    additionalDirectories: [runDir],
    plugins: plugins.map((p) => ({ type: 'local', path: p })),
    canUseTool,
    hooks: { PreToolUse: [{ hooks: [preToolUse] }] },
    abortController: abort,
    stderr: (d) => write({ kind: 'stderr', text: String(d).slice(0, 2000) }),
  };

  const q = query({ prompt: box.messages(), options });
  let turn = 0;
  let done = false;
  try {
    for await (const m of q) {
      if (m.type === 'stream_event') continue;
      if (m.type === 'system' && m.subtype === 'init') {
        state.init = m; state.sessionId = m.session_id;
        write({ kind: 'init', tools: m.tools, mcp_servers: m.mcp_servers, plugins: m.plugins, model: m.model, skills: m.skills, permissionMode: m.permissionMode });
        try { state.initReport = checkInit(m); }
        catch (e) { write({ kind: 'safety_abort', error: e.message }); state.stopReason = 'safety'; abort.abort(); q.close?.(); throw e; }
        log(`init: ${m.tools.length} tools, ${m.mcp_servers.length} MCP servers, model ${m.model}`);
        continue;
      }
      if (m.type === 'system' && m.subtype === 'background_tasks_changed') {
        state.liveTasks = (m.tasks || []).filter((t) => !t.ambient);
        write({ kind: 'tasks', tasks: state.liveTasks.map((t) => ({ id: t.task_id, type: t.task_type, d: t.description })) });
        continue;
      }
      if (m.type === 'rate_limit_event') {
        write({ kind: 'rate_limit', info: m.rate_limit_info });
        if (m.rate_limit_info?.status === 'rejected') state.rateLimited = true;
        continue;
      }
      if (m.type === 'assistant') {
        const sub = m.parent_tool_use_id || null;
        for (const b of m.message.content || []) {
          if (b.type === 'text') { write({ kind: 'text', sub, text: b.text }); if (!sub) { state.lastText = b.text; state.texts.push({ t: sec(), text: b.text }); } }
          else if (b.type === 'tool_use') write({ kind: 'tool_use', sub, name: b.name, id: b.id, input: b.input });
        }
        if (!sub) { const t = textOf(m.message.content); if (t.trim()) state.lastAssistantText = t; }
        continue;
      }
      if (m.type === 'user') {
        const c = m.message?.content;
        if (Array.isArray(c)) for (const b of c) if (b.type === 'tool_result') {
          const txt = typeof b.content === 'string' ? b.content : textOf(b.content);
          write({ kind: 'tool_result', sub: m.parent_tool_use_id || null, id: b.tool_use_id, error: !!b.is_error, text: String(txt).slice(0, 4000) });
        }
        continue;
      }
      if (m.type === 'system' && (m.subtype === 'thinking_tokens' || m.subtype === 'task_progress')) continue;
      if (m.type === 'system') { write({ kind: 'system', subtype: m.subtype, ...(m.subtype === 'task_notification' ? { status: m.status, summary: m.summary } : {}) }); continue; }
      if (m.type !== 'result') continue;

      // End of a turn.
      turn++;
      state.costUsd = m.total_cost_usd ?? state.costUsd;
      state.modelUsage = m.modelUsage || state.modelUsage;
      if (m.is_error || m.subtype !== 'success') state.resultErrors.push({ subtype: m.subtype, errors: m.errors, result: m.result });
      const text = m.result ?? state.lastAssistantText;
      write({ kind: 'turn_end', turn, subtype: m.subtype, cost: m.total_cost_usd, text });
      log(`[${sec()}s] turn ${turn} ended (${m.subtype}), $${(m.total_cost_usd || 0).toFixed(2)}`);
      if ((m.errors || []).some(isRateLimit) || isRateLimit(m.result) && m.is_error) state.rateLimited = true;
      if (state.rateLimited) { state.stopReason = 'rate_limit'; break; }
      if ((m.queued_turn_count || 0) > 0) continue;
      if (state.liveTasks.length) { write({ kind: 'wait', why: 'background tasks running', n: state.liveTasks.length }); continue; }
      if (m.subtype !== 'success') { state.stopReason = 'error'; break; }
      if (state.userTurns >= maxUserTurns) { state.stopReason = 'max_user_turns'; break; }

      const at = sec();
      state.lastText = text;
      let r;
      try { r = await user({ kind: 'turn_end', text, at, turn }); }
      catch (e) { write({ kind: 'user_error', error: String(e.message || e) }); r = { done: true }; }
      state.turnEnds.push({ at, text, reply: r.reply ?? null, done: !!r.done, go: !!r.go });
      if (r.done || !r.reply) { write({ kind: 'user_done' }); state.stopReason = 'user_done'; done = true; break; }
      if (state.timings.form_s === null) state.timings.form_s = at;
      if (r.go && state.timings.prompt_s === null) state.timings.prompt_s = at;
      state.turnEnds[state.turnEnds.length - 1].questions = r.questions || 1;
      state.userTurns++;
      write({ kind: 'user', text: r.reply, go: !!r.go });
      log(`[${at}s] user: ${r.reply}`);
      box.push(userMessage(r.reply));
    }
  } catch (e) {
    if (e.safety) throw e;
    if (abort.signal.aborted && state.stopReason === 'max_minutes') write({ kind: 'timeout' });
    else {
      state.resultErrors.push({ subtype: 'exception', errors: [String(e.message || e)] });
      if (isRateLimit(e)) { state.rateLimited = true; state.stopReason = 'rate_limit'; }
      else state.stopReason = state.stopReason || 'exception';
      write({ kind: 'exception', error: String(e.stack || e) });
    }
  } finally {
    clearTimeout(timer);
    box.close();
    try { q.close?.(); } catch { /* already closed */ }
    state.timings.total_s = sec();
    state.done = done;
    write({ kind: 'end', stop: state.stopReason, total_s: state.timings.total_s, cost: state.costUsd });
    if (out) await new Promise((r) => out.end(r));
  }
  return state;
}
