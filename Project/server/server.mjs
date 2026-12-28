// Runs TRUSTLAB on this computer: node server/server.mjs, then open http://127.0.0.1:8765
import http from "node:http";
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { AIError, engines } from "./ai.mjs";
import { chat, checkAd } from "./agents.mjs";

const run = promisify(execFile), here = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.join(here, "../website"), PORT = Number(process.env.PORT || 8765);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".txt": "text/plain" };
let busy = 0;

// The text reader often sees "AI" as "Al". Fix that only inside label phrases, so names like Al-Amin stay.
const fixAI = t => t.replace(/\bA[l1|](?=[- ]?(generated|made|created|powered|influencer|model|character|person|avatar|presenter)\b)/gi, "AI").replace(/\b((?:with|by|using) (?:an? )?)A[l1|](?![\w-])/gi, "$1AI");

// Reads the words in the picture with macOS. The helper is compiled once, then reused.
async function readPicture(image) {
  if (process.platform !== "darwin") return { words: [], note: "Reading words in pictures needs a Mac. Type the words into the box instead." };
  const src = path.join(here, "ocr.swift"), bin = path.join(here, ".ocr");
  const dir = mkdtempSync(path.join(tmpdir(), "trustlab-")), file = path.join(dir, "ad");
  try {
    if (!existsSync(bin) || statSync(bin).mtimeMs < statSync(src).mtimeMs) await run("swiftc", ["-O", src, "-o", bin], { timeout: 90000 });
    writeFileSync(file, Buffer.from(image.data, "base64"));
    const words = JSON.parse((await run(bin, [file], { timeout: 100000 })).stdout) || [];
    return { words: words.map(w => ({ ...w, text: fixAI(w.text) })), note: "" };
  } catch { return { words: [], note: "The words in the picture could not be read. Type them into the box instead." }; }
  finally { rmSync(dir, { recursive: true, force: true }); }   // The ad is never kept.
}

const text = (v, max) => String(v ?? "").slice(0, max).trim();
function cleanAd(b) {
  // One picture, or up to six stills from a video.
  const images = (Array.isArray(b.images) ? b.images : []).slice(0, 6).filter(i => i && /^image\/(png|jpeg)$/.test(i.type) && /^[A-Za-z0-9+/=]+$/.test(i.data)).map(i => ({ type: i.type, data: i.data }));
  const score = b.score == null || b.score === "" ? null : Number(b.score);
  if (score !== null && !(score >= 1 && score <= 7)) throw new AIError("The connection score must be from 1 to 7.");
  const ad = { caption: text(b.caption, 1200), typed: text(b.typed, 400), video: b.video === true, said: text(b.said, 1200), name: text(b.name, 40) || "the influencer", brand: text(b.brand, 60) || "the brand", checked: b.checked === true, platformAd: b.platformAd === true, score, images };
  if (!ad.caption && !images.length && !ad.typed && !ad.said) throw new AIError("Add a picture, a video or a caption first.");
  return ad;
}

const server = http.createServer(async (req, res) => {
  const json = (code, o) => { res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(JSON.stringify(o)); };
  const hosts = [`127.0.0.1:${PORT}`, `localhost:${PORT}`], origin = req.headers.origin;
  // Other websites must not be able to use this server.
  if (!hosts.includes(req.headers.host) || (origin && !hosts.includes(origin.replace("http://", "")))) return json(403, { error: "forbidden" });
  const url = new URL(req.url, "http://x");
  if (req.method === "GET" && url.pathname === "/api/engines") return json(200, await engines());
  if (req.method === "POST" && ["/api/check", "/api/chat"].includes(url.pathname)) return ai(req, res, url.pathname, json);
  if (req.method !== "GET") return json(405, { error: "not allowed" });
  let file;
  try { file = path.join(SITE, path.normalize(decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname))); } catch { return json(400, { error: "bad address" }); }
  if (!file.startsWith(SITE + path.sep) || !TYPES[path.extname(file)]) return json(404, { error: "not found" });
  try { const b = await readFile(file); res.writeHead(200, { "Content-Type": TYPES[path.extname(file)], "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff" }); res.end(b); } catch { json(404, { error: "not found" }); }
});

async function ai(req, res, route, json) {
  if (!String(req.headers["content-type"]).startsWith("application/json")) return json(415, { error: "Send JSON." });
  if (busy >= 2) return json(429, { error: "The AI is busy with other checks. Try again in a minute." });
  busy++;
  const stop = new AbortController(); res.on("close", () => stop.abort());
  const line = o => { if (!res.writableEnded) res.write(JSON.stringify(o) + "\n"); };
  try {
    let size = 0; const parts = [];
    for await (const c of req) { size += c.length; if (size > 8e6) return json(413, { error: "The pictures are too big. Use a smaller file." }); parts.push(c); }
    let b; try { b = JSON.parse(Buffer.concat(parts)); } catch { return json(400, { error: "The request was not valid." }); }
    const opts = { engine: b.engine === "paid" ? "paid" : "local", signal: stop.signal };
    const say = (step, state, data) => line({ step, state, data });
    let ad, messages;
    if (route === "/api/check") { try { ad = cleanAd(b); } catch (e) { return json(400, { error: e.message }); } }
    else {
      messages = (Array.isArray(b.messages) ? b.messages : []).slice(-6).map(m => ({ role: m.role === "user" ? "user" : "assistant", text: text(m.text, 800) })).filter(m => m.text);
      if (messages.at(-1)?.role !== "user") return json(400, { error: "Type a question first." });
    }
    res.writeHead(200, { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" });
    if (ad) {
      say("read", "start"); const read = await Promise.all(ad.images.map(readPicture));
      const p = { words: read.flatMap((r, frame) => r.words.map(w => ({ ...w, frame }))), note: read.find(r => r.note)?.note || "" };
      if (ad.typed) p.words.push({ text: ad.typed, x: 0, y: 0, w: 0, h: 1, typed: true });
      say("read", "done", p);
      line({ result: await checkAd(ad, p.words, opts, say) });
    } else line({ result: await chat(messages, opts, say) });
  } catch (e) {
    if (!(e instanceof AIError)) console.error(e);
    const message = e instanceof AIError ? e.message : "Something went wrong in the AI step. Please try again.";
    res.headersSent ? line({ error: message }) : json(500, { error: message });
  } finally { busy--; if (!res.writableEnded) res.end(); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(PORT, "127.0.0.1", async () => {
  console.log(`TRUSTLAB is running: http://127.0.0.1:${PORT}`);
  // macOS needs up to a minute to load its text reader the first time, so do that now.
  const { words } = await readPicture({ data: (await readFile(path.join(here, "../analysis/figures/1_average_effect.png"))).toString("base64") });
  console.log(words.length ? "Picture reader is ready." : "Picture reader is not available. People can type the words instead.");
});
export { cleanAd, fixAI, readPicture, server };
