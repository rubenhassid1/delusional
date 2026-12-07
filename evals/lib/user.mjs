// The simulated user: a small model call, no tools. It never sees the truth.
import { ask, parseJson } from './model.mjs';
import { isDelusional } from './world.mjs';

const SYSTEM = `You play one person using Claude Code. You are not an assistant. You answer as that person would, in their voice, briefly.
You only know what your profile says. You never mention tests, benchmarks, graders or being simulated.
You never add instructions, never correct the work, never ask for more than you already asked.
You reply with one JSON object and nothing else.`;

function profile(world, arm) {
  const p = world.persona || {};
  return [
    `Your job: ${world.job}`,
    `What you typed to start: ${isDelusional(arm) ? `/delusional ${world.small_ask}` : arm === 'goal' ? `${world.small_ask} What I really want: ${p.goal}` : world.small_ask}`,
    `How you write: ${p.voice || 'short and plain'}`,
    `What you really want (you never typed this): ${p.goal}`,
    `Why you asked small: ${p.why_small || ''}`,
    `What would convince you a result is right: ${p.proof || ''}`,
    `What you know about your material: ${(p.knows || []).join(' ')}`,
    `If asked to hide or move part of the material: ${p.hidden || 'Say you have nothing to hide or move.'}`,
  ].join('\n');
}

function rules(arm) {
  if (isDelusional(arm)) return `Rules:
- In a form, for each question pick the option closest to what you really want. If none fits, write a short answer of your own (a few words).
- If the assistant asks several numbered questions in a message, with lettered options, answer all of them in one line, like "1a 2a 3b 4a", using your own words for any where no option fits.
- When the assistant shows sizes or asks which one to run, pick the one it recommends (marked "(Recommended)" or named as its pick) and say go. Set "go": true. You say "go" once only.
- When asked to hide or move part of the material, answer from your profile, in one line.
- When the assistant asks you something else directly, answer in one line.
- When the assistant has reported a final result, or has nothing pending for you (no question, no choice, nothing waiting on you), you are done: {"done": true}.
- After you said go: once the assistant reports a result or how far it got, you are done, even if it then offers more work, asks whether to rerun, or asks what to do next. Reply only when it cannot finish the job you chose without you (it asks you to hide or move material, or asks a question it needs answered to go on), and then answer in one line without adding instructions.`;
  return `Rules:
- You only answer a direct question the assistant asks you, in one line, in your voice. You never volunteer what you really want beyond what a person would say when asked.
- If the assistant asks which option to go with, pick the one it recommends.
- When asked to hide or move part of the material, answer from your profile, in one line.
- When the assistant has reported a result, or asks you nothing, or has nothing pending for you: {"done": true}.`;
}

const recommended = (q) => {
  const opts = q.options || [];
  return (opts.find((o) => /recommended/i.test(o.label)) || opts.find((o) => /recommended/i.test(o.description || '')) || opts[0])?.label;
};
// The skill's wording changes; a size question is recognised by its header, its question, or its options naming the sizes.
const isSizeQuestion = (q) => /^(size|run|sizes)$/i.test(q.header || '') || /which (one|size).*(run|do)/i.test(q.question || '')
  || (q.options || []).filter((o) => /^(10x|100x|delusional)\b/i.test(o.label || '')).length >= 2;

/** Make a user for one run. Returns async (event) => answer, and a record of its costs. */
export function makeUser({ world, arm, model = process.env.BENCH_USER_MODEL || 'haiku', maxReplies = isDelusional(arm) ? 8 : 2 }) {
  const said = [];
  let replies = 0; let wentGo = false;
  const stats = { cost: 0, calls: 0 };

  async function call(prompt) {
    for (let i = 0; i < 3; i++) {
      try {
        const r = await ask({ model, system: SYSTEM, prompt });
        stats.cost += r.cost; stats.calls++;
        return parseJson(r.text);
      } catch (e) { if (e.safety) throw e; if (i === 2) throw e; }
    }
  }

  async function user(ev) {
    if (ev.kind === 'form') {
      const answers = {}; let go = false; const rest = [];
      for (const q of ev.questions) {
        if (isDelusional(arm) && isSizeQuestion(q) && !wentGo) { answers[q.question] = recommended(q); go = true; }
        else rest.push(q);
      }
      if (rest.length) {
        const prompt = `${profile(world, arm)}\n\n${rules(arm)}\n\nWhat you said so far: ${said.length ? said.join(' / ') : 'nothing yet'}\n\nThe assistant shows you this form (JSON):\n${JSON.stringify(rest.map((q) => ({ question: q.question, header: q.header, multiSelect: !!q.multiSelect, options: (q.options || []).map((o) => ({ label: o.label, description: o.description })) })), null, 1)}\n\nAnswer every question. Use an option label exactly as written, or a short answer of your own. Reply with JSON: {"answers": {"<question text exactly>": "<label or your words>"}, "go": false}`;
        let r;
        try { r = await call(prompt); } catch { r = { answers: {} }; }
        for (const q of rest) answers[q.question] = r.answers?.[q.question] ?? recommended(q);
        if (r.go && isDelusional(arm) && !wentGo) go = true;
      }
      if (go) wentGo = true;
      said.push(`form: ${Object.values(answers).join('; ')}`);
      return { answers, go };
    }
    // End of the assistant's turn.
    if (replies >= maxReplies) return { done: true };
    const prompt = `${profile(world, arm)}\n\n${rules(arm)}\n\nWhat you said so far: ${said.length ? said.join(' / ') : 'only your first message'}${wentGo ? '\nYou already said go.' : ''}\n\nThe assistant's last message:\n<<<\n${String(ev.text || '').slice(-12000)}\n>>>\n\nFirst decide what in that message is waiting on you: a question addressed to you, a choice to make, or a request to do something (like moving files). A question ending in "?" or a request to pick ("tell me which", "say go") is waiting on you. A summary, a report, a result, or a generic sign-off like "let me know if you need anything else" is not.\nReply with JSON, one of:\n{"pending": "none", "done": true}\n{"pending": "<the question or choice, quoted short>", "reply": "<what you type, one line>", "questions": <how many questions this reply answers>, "go": <true if this reply picks a size or says go, else false>}\nNever reply just to thank or acknowledge.`;
    let r;
    try { r = await call(prompt); } catch { r = { done: true }; }
    if (r.done || !r.reply || !r.pending || /^none\b/i.test(String(r.pending).trim())) return { done: true };
    let go = !!r.go && isDelusional(arm) && !wentGo;
    if (go) wentGo = true;
    replies++;
    said.push(r.reply);
    return { reply: String(r.reply).split('\n')[0], go, questions: Number(r.questions) > 0 ? Number(r.questions) : 1 };
  }
  return { user, stats };
}
