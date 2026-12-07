// Safety for every session the bench starts.
// This machine's Claude login has real connectors attached (mail, drive, chat, deploys).
// A bench session gets none of them, only the built-in tools below, and only its own folder.
import path from 'node:path';
import os from 'node:os';

/** Tools a session may use. Everything else is denied. */
export const ALLOWED_TOOLS = [
  'Bash', 'Read', 'Write', 'Edit', 'Glob', 'Grep', 'NotebookEdit',
  'Agent', 'Task', 'Skill', 'AskUserQuestion', 'TodoWrite',
  'TaskCreate', 'TaskGet', 'TaskList', 'TaskUpdate', 'TaskStop', 'TaskOutput',
  'WebSearch', 'WebFetch',
];

/** The same list, restricted to names the CLI knows as built-in tools (for the `tools` option). */
export const BUILTIN_BASE = [
  'Bash', 'Read', 'Write', 'Edit', 'Glob', 'Grep', 'NotebookEdit',
  'Agent', 'Skill', 'AskUserQuestion', 'TodoWrite',
  'TaskCreate', 'TaskGet', 'TaskList', 'TaskUpdate', 'TaskStop',
  'WebSearch', 'WebFetch',
];

export const NOT_AVAILABLE = 'not available in this session';

const BASH_DENY = [
  /(^|[^\w-])gh\s/, /git\s+push/, /git\s+remote/, /\bcurl\b/, /\bwget\b/, /\bvercel\b/, /\bapify\b/,
  /npm\s+publish/, /\bssh\b/, /\bscp\b/, /\bsudo\b/,
];

export const BASH_DENY_MESSAGE =
  'Denied: this session has no network from the shell and works in its own folder. ' +
  'Stay in the current folder (and the memory folder in $DELUSIONAL_HOME); the plugin folder can be read. ' +
  'Nothing is sent, pushed or fetched from the shell here.';

/** Environment for a bench session: the parent's, minus everything that ties it to this Claude Code session. */
export function cleanEnv(extra = {}) {
  const drop = /^(CLAUDE|CLAUDECODE|CCR_|MCP_|USE_SHTTP_MCP|SESSION_INGRESS|DOCUMENTS_MCP|AI_AGENT|GH_TOKEN|GITHUB_TOKEN|AWS_|CLOUDSDK_AUTH|OTEL_)/;
  const env = {};
  for (const [k, v] of Object.entries(process.env)) if (!drop.test(k)) env[k] = v;
  return {
    ...env,
    ENABLE_CLAUDEAI_MCP_SERVERS: 'false',
    CLAUDE_AGENT_SDK_CLIENT_APP: 'delusional-bench/0.1',
    DISABLE_AUTOUPDATER: '1',
    ...extra,
  };
}

/** Settings layered on top as flag settings: no claude.ai connectors, no synced skills or plugins. */
export const SAFE_SETTINGS = {
  disableClaudeAiConnectors: true,
  syncClaudeAiSkills: false,
  syncClaudeAiPlugins: false,
  enableAllProjectMcpServers: false,
  disableBundledSkills: true,
};

/** Base SDK options every bench session uses. */
export function baseOptions({ cwd, model, env = {}, tools = BUILTIN_BASE }) {
  return {
    cwd,
    model,
    settingSources: [],
    strictMcpConfig: true,
    mcpServers: {},
    tools,
    disallowedTools: ['mcp__*'],
    settings: SAFE_SETTINGS,
    env: cleanEnv(env),
    permissionMode: 'default',
    persistSession: false,
  };
}

/** Throws if the session's init message lists any MCP server or mcp__ tool. */
export function checkInit(init) {
  const mcpTools = (init.tools || []).filter((t) => t.startsWith('mcp__'));
  const servers = init.mcp_servers || [];
  const extra = (init.tools || []).filter((t) => !ALLOWED_TOOLS.includes(t));
  const report = {
    tools: init.tools,
    mcp_servers: servers,
    mcp_tools: mcpTools,
    tools_outside_allowlist: extra,
    plugins: (init.plugins || []).map((p) => p.name),
    model: init.model,
    permissionMode: init.permissionMode,
    apiKeySource: init.apiKeySource,
  };
  if (mcpTools.length || servers.length) {
    const e = new Error(`SAFETY: session lists MCP servers or tools: ${JSON.stringify({ servers, mcpTools })}`);
    e.safety = true;
    e.report = report;
    throw e;
  }
  return report;
}

function inside(p, root) {
  const rel = path.relative(root, p);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

/**
 * Decide whether one tool call may run.
 * roots: { run } the run folder (out/ and memory/ are inside), { read } extra read-only roots (the plugin).
 * Returns null when allowed, or a deny message.
 */
export function judgeCall(name, input, { cwd, runDir, readRoots = [], allowed = ALLOWED_TOOLS }) {
  if (name.startsWith('mcp__') || !allowed.includes(name)) return `${name} is ${NOT_AVAILABLE}.`;
  const tmp = [os.tmpdir(), '/tmp'];
  const okRead = (p) => [runDir, ...readRoots, ...tmp].some((r) => inside(p, r));
  const okWrite = (p) => [runDir, ...tmp].some((r) => inside(p, r));
  const abs = (p) => path.resolve(cwd, String(p).replace(/^~(?=\/|$)/, os.homedir()));
  const pathMsg = (p) => `Denied: ${p} is outside this session's folder. This session works in its folder (${cwd}) and the memory folder in $DELUSIONAL_HOME.`;

  if (name === 'Bash') {
    const cmd = String(input.command || '');
    if (BASH_DENY.some((re) => re.test(cmd))) return BASH_DENY_MESSAGE;
    // Paths that leave the run folder: anything under /home/user or the home folder that isn't the run or a read root.
    const home = os.homedir();
    if (/(^|[\s'"=:])~(\/|\s|$)|\$HOME|\$\{HOME\}/.test(cmd)) return BASH_DENY_MESSAGE;
    const tokens = cmd.match(/(?:\/home\/user|\/root|\/home)[^\s'"`;|&<>)]*/g) || [];
    for (const t of tokens) {
      const p = path.resolve(t);
      if (!okRead(p)) return BASH_DENY_MESSAGE;
      if (p === home) return BASH_DENY_MESSAGE;
    }
    // Relative climbs out of the run folder.
    const climbs = cmd.match(/(?:^|[\s'"=:])((?:\.\.\/?)+[^\s'"`;|&<>)]*)/g) || [];
    for (const c of climbs) {
      const p = path.resolve(cwd, c.trim().replace(/^['"=:]/, ''));
      if (!okRead(p)) return BASH_DENY_MESSAGE;
    }
    if (/\bcd\s+\/(?!tmp)/.test(cmd) && !tokens.length) return BASH_DENY_MESSAGE;
    return null;
  }
  const readPath = name === 'Read' ? input.file_path : (name === 'Glob' || name === 'Grep') ? input.path : null;
  if (readPath) { const p = abs(readPath); if (!okRead(p)) return pathMsg(p); }
  if (name === 'Glob' && input.pattern && path.isAbsolute(String(input.pattern))) {
    const p = abs(String(input.pattern).split('*')[0] || '/'); if (!okRead(p)) return pathMsg(p);
  }
  const writePath = (name === 'Write' || name === 'Edit') ? input.file_path : name === 'NotebookEdit' ? input.notebook_path : null;
  if (writePath) { const p = abs(writePath); if (!okWrite(p)) return pathMsg(p); }
  return null;
}
