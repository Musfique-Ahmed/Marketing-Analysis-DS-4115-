// One function, two engines: the local AI on this computer (default) or the paid Claude API.
import http from "node:http";
import { execFile } from "node:child_process";
import { homedir } from "node:os";

const HUB = { host: "127.0.0.1", port: 8090 };
const MODEL = process.env.TRUSTLAB_CLAUDE_MODEL || "claude-opus-5-6";
const paidOn = process.env.TRUSTLAB_PAID === "on";
const paidLimit = Number(process.env.TRUSTLAB_PAID_LIMIT || 100); // AI calls until the server restarts
let paidCalls = 0;

export class AIError extends Error {}

export async function engines() {
  const localUp = await wake();
  return {
    local: { ready: localUp, name: "Local AI (Qwen4)", note: localUp ? "Free and private. Runs on this computer." : "Not found on this computer. See server/README.md." },
    paid: { ready: paidOn && paidCalls < paidLimit, name: "Claude (paid API)", note: !paidOn ? "Turned off. See server/README.md to switch it on." : paidCalls < paidLimit ? "Costs money for each check and sends the ad to Anthropic." : "The spending limit for this session is used up." }
  };
}

// The local AI hub switches itself off when unused, so start it again when needed.
let waking;
function wake() {
  return waking ??= hub("GET", "/api/state").then(() => true, () => new Promise(done =>
    execFile(process.env.TRUSTLAB_LOCAL_AI || `${homedir()}/local-llm/qwen`, ["ui"], { timeout: 15000 }, e => done(!e)))).finally(() => { waking = null; });
}

function hub(method, path, body, signal, timeout = 3000) {
  return new Promise((done, fail) => {
    const r = http.request({ ...HUB, method, path, signal, headers: { "Content-Type": "application/json", "X-Local-LLM": "1" } }, res => {
      let t = ""; res.setEncoding("utf8"); res.on("data", c => t += c);
      res.on("error", fail);
      res.on("end", () => { try { const d = JSON.parse(t.trim()); res.statusCode === 200 ? done(d) : fail(new AIError(d.error || "The local AI refused the request.")); } catch { fail(new AIError("The local AI gave no answer.")); } });
    });
    r.setTimeout(timeout, () => r.destroy(new AIError("The local AI took too long.")));
    r.on("error", fail); r.end(body && JSON.stringify(body));
  });
}

// Asks for JSON, checks it with `check`, and retries once with the exact problem.
export async function askJSON({ engine, name, prompt, check, images, signal, maxTokens = 700 }) {
  let problem = "";
  for (let i = 0; i < 2; i++) {
    const text = await (engine === "paid" ? claude : local)({ name, prompt: prompt + (problem && `\n\nYour last answer was rejected: ${problem}. Return corrected JSON only.`), images, signal, maxTokens });
    try {
      const data = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
      problem = check(data) || "";
      if (!problem) return data;
    } catch { problem = "it was not valid JSON"; }
  }
  throw new AIError(`The ${name} step failed twice (${problem}). Please try again.`);
}

async function local({ name, prompt, signal, maxTokens }) {
  if (!await wake()) throw new AIError("The local AI could not start on this computer.");
  const t = await hub("POST", "/api/ask", { brief: prompt, job: "TRUSTLAB website", name, max_tokens: maxTokens }, signal, 240000);
  if (t.state !== "done") throw new AIError(t.error || "The local AI task was stopped.");
  return t.output;
}

let client;
async function claude({ prompt, images = [], signal }) {
  if (!paidOn) throw new AIError("The paid AI is turned off.");
  if (paidCalls >= paidLimit) throw new AIError("The spending limit for this session is used up. Use the local AI.");
  paidCalls++;
  let Anthropic;
  try { Anthropic = (await import("@anthropic-ai/sdk")).default; } catch { throw new AIError("The paid AI is not installed. Run npm install in the server folder."); }
  client ??= new Anthropic();
  const content = [{ type: "text", text: prompt }];
  content.unshift(...images.map(i => ({ type: "image", source: { type: "base64", media_type: i.type, data: i.data } })));
  try {
    const r = await client.beta.messages.create({ model: MODEL, max_tokens: 8000, output_config: { effort: "low" }, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default", messages: [{ role: "user", content }] }, { signal });
    if (r.stop_reason !== "end_turn") throw new AIError(`Claude stopped early (${r.stop_reason}).`);
    return r.content.filter(b => b.type === "text").map(b => b.text).join("");
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new AIError("The Claude sign-in or key does not work.");
    if (e instanceof Anthropic.RateLimitError) throw new AIError("Claude is busy. Wait a minute and try again.");
    if (e instanceof Anthropic.APIConnectionError) throw new AIError("Could not reach Claude. Check your internet or use the local AI.");
    if (e instanceof Anthropic.APIError) throw new AIError(`Claude returned an error (${e.status}).`);
    throw e;
  }
}
