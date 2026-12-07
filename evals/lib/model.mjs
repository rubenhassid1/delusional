// One call to a model with no tools, through the Agent SDK (so it uses this machine's Claude login).
import { query } from '@anthropic-ai/claude-agent-sdk';
import os from 'node:os';
import { baseOptions } from './safety.mjs';

/** Ask once, get text back. Returns { text, cost }. */
export async function ask({ model, system, prompt, timeoutMs = 180_000 }) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  let text = ''; let cost = 0; let err = null;
  try {
    const q = query({
      prompt,
      options: {
        ...baseOptions({ cwd: os.tmpdir(), model, tools: [] }),
        systemPrompt: system,
        maxTurns: 1,
        abortController: abort,
        canUseTool: async () => ({ behavior: 'deny', message: 'No tools here.' }),
      },
    });
    for await (const m of q) {
      if (m.type === 'system' && m.subtype === 'init' && ((m.mcp_servers || []).length || (m.tools || []).some((t) => t.startsWith('mcp__')))) {
        throw Object.assign(new Error('SAFETY: model call lists MCP servers or tools'), { safety: true });
      }
      if (m.type === 'result') { text = m.result || text; cost = m.total_cost_usd || 0; if (m.is_error) err = new Error(`model call failed: ${m.subtype} ${JSON.stringify(m.errors || m.result)}`); }
      if (m.type === 'assistant') for (const b of m.message.content || []) if (b.type === 'text') text = b.text;
    }
  } finally { clearTimeout(timer); }
  if (err && !text) throw err;
  return { text, cost };
}

/** The first JSON object in a text (fenced or not). */
export function parseJson(text) {
  const s = String(text || '');
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  const cands = [];
  if (fence) cands.push(fence[1]);
  const i = s.indexOf('{'); const j = s.lastIndexOf('}');
  if (i >= 0 && j > i) cands.push(s.slice(i, j + 1));
  for (const c of cands) { try { return JSON.parse(c); } catch { /* next */ } }
  throw new Error(`no JSON in: ${s.slice(0, 300)}`);
}
