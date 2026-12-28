/* Which AI is available */
let engine = "local", serverUp = false;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
async function loadEngines() {
  let list;
  try { const r = await fetch("api/engines"); if (!r.ok) throw 0; list = await r.json(); serverUp = true; } catch { serverUp = false; }
  if (!serverUp) { el("engines").innerHTML = `<p class="small">The AI server is not running, so new checks are off. ${EXAMPLE ? "You can still open a saved example." : ""} To start it, follow server/README.md.</p>`; return; }
  if (!list[engine].ready) engine = list.local.ready ? "local" : list.paid.ready ? "paid" : "local";
  el("engines").innerHTML = Object.entries(list).map(([k, v]) => `<label><input type="radio" name="engine" value="${k}" ${k === engine ? "checked" : ""} ${v.ready ? "" : "disabled"}><span>${esc(v.name)}<span class="small">${esc(v.note)}</span></span></label>`).join("");
  el("engines").onchange = e => { engine = e.target.value; };
}

// Sends a request and calls `each` for every progress line.
async function stream(url, body, each) {
  let r;
  try { r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); } catch { throw new Error("The AI server is not running. Start it, then try again."); }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "The AI server had a problem.");
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader(); let rest = "", result;
  for (;;) {
    const { value, done } = await reader.read(); if (done) break;
    const lines = (rest + value).split("\n"); rest = lines.pop();
    for (const l of lines) { const o = JSON.parse(l); if (o.error) throw new Error(o.error); if (o.result) result = o.result; else each(o); }
  }
  if (!result) throw new Error("The check stopped before it finished. Try again.");
  return result;
}

/* Check my ad */
let picture = null, stills = null, last = null;
const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
function showPicture(c, video) {
  picture = c; stills = video || null; el("saidBox").hidden = el("fileNote").hidden = !video;
  if (video) el("fileNote").textContent = `We took ${video.length} stills from your video. We check the words on them, but not the sound.`; else el("said").value = "";
  el("dropText").innerHTML = ""; const i = new Image(); i.src = c.toDataURL("image/jpeg", .9); i.alt = "Your ad"; el("dropText").append(i);
}
// Takes six stills, spread across the video. The video itself never leaves the page.
async function takeVideo(f) {
  const v = document.createElement("video"), u = URL.createObjectURL(f);
  const on = name => new Promise((ok, no) => { const t = setTimeout(no, 15000), end = fn => () => { clearTimeout(t); fn(); }; v.addEventListener(name, end(ok), { once: true }); v.addEventListener("error", end(no), { once: true }); });
  try {
    v.muted = v.playsInline = true; v.preload = "auto"; const ready = on("loadeddata"); v.src = u; await ready;
    if (!v.videoWidth || !isFinite(v.duration)) throw 0;
    const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)), out = [];
    for (let i = 0; i < 6; i++) {
      const seek = on("seeked"); v.currentTime = v.duration * (i + .5) / 6; await seek;
      const c = document.createElement("canvas"); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
      c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); out.push(c);
    }
    return out;
  } finally { v.removeAttribute("src"); v.load(); URL.revokeObjectURL(u); }
}
async function takeFile(f) {
  el("adErr").textContent = "";
  if (f.type.startsWith("video/")) {
    el("fileNote").hidden = false; el("fileNote").textContent = "Reading the video";
    try { const s = await takeVideo(f); showPicture(s[0], s); } catch { el("fileNote").hidden = !stills; el("adErr").textContent = "This browser cannot open that video. Try an MP4 file."; }
    return;
  }
  try {
    const u = URL.createObjectURL(f), i = await loadImage(u); URL.revokeObjectURL(u);
    const k = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement("canvas");
    c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); showPicture(c);
  } catch { el("adErr").textContent = "That file is not a picture we can open. Try a JPG or PNG."; }
}
el("pic").onchange = e => e.target.files[0] && takeFile(e.target.files[0]);
["dragover", "drop"].forEach(t => el("drop").addEventListener(t, e => { e.preventDefault(); if (t === "drop" && e.dataTransfer.files[0]) takeFile(e.dataTransfer.files[0]); }));

const DEMO = { caption: "I wore these NOVA sneakers all day and my feet feel amazing! Use code MIRA10 for 10% off.", name: "MIRA", brand: "NOVA" };
async function demoPicture() {
  const i = await loadImage(MIRA), c = document.createElement("canvas"); c.width = c.height = 1080;
  await document.fonts.load("700 80px Bricolage"); const g = c.getContext("2d");
  g.drawImage(i, 0, 0, 1080, 1080); g.fillStyle = "#241B3A"; g.font = "700 84px Bricolage"; g.fillText("NOVA", 50, 120);
  g.font = "500 38px Bricolage"; g.fillText("Run lighter", 54, 172); g.fillStyle = "#fff"; g.font = "500 22px Bricolage"; g.textAlign = "right"; g.fillText("Digital lifestyle creator", 1050, 1050); return c;
}
el("adDemo").onclick = async () => {
  el("cap").value = DEMO.caption; el("who").value = DEMO.name; el("br").value = DEMO.brand; el("human").checked = true; el("partner").checked = false;
  el("typed").value = el("conn").value = ""; showPicture(await demoPicture());
  if (serverUp) el("adForm").requestSubmit(); else if (EXAMPLE) { last = { ad: { ...DEMO, checked: true }, r: EXAMPLE.result, saved: EXAMPLE.made }; report(); }
  else el("adErr").textContent = "Start the AI server to check this ad.";
};

const STEPS = { read: ["Picture reader", "reads the words on your picture or video", "built into this Mac"], inspect: ["Inspector", "looks for the label and risky claims", "AI agent"], rules: ["Rule checker", "compares the ad with saved rules", "fixed rules, no AI"],
  trust: ["Trust analyst", "estimates the effect on trust", "our study's model, no AI"], write: ["Writer", "rewrites the caption in English and Bangla", "AI agent"], critic: ["Critic", "checks the new version and sends it back if needed", "AI agent"] };
function stepNote(k, d) {
  if (k === "read") { const t = [...new Set(d.words.map(w => w.text))]; return d.note || (t.length ? `Found ${t.length} piece${t.length > 1 ? "s" : ""} of text: ${t.slice(0, 5).map(w => `“${esc(w)}”`).join(", ")}` : `No words on the ${stills ? "video" : "picture"}`); }
  if (k === "inspect") return `${d.clear ? "Clear AI label found" : d.label ? `“${esc(d.label)}” is not a clear AI label` : "No AI label found"}. ${d.claims.length ? `${d.claims.length} false personal claim${d.claims.length > 1 ? "s" : ""}.` : "No false personal claims."}`;
  if (k === "rules") { const n = d.filter(r => r.result === "fix").length; return n ? `${n} of ${d.filter(r => r.result !== "info").length} checks need a fix` : "No problems found"; }
  if (k === "trust") return trustLine(d);
  if (k === "write") return `New caption: “${esc(d.caption_en)}”`;
  return d.ok ? `Approved${d.round > 1 ? ` after ${d.round} rounds` : ""}` : `Sent back: ${esc(d.problems.join("; "))}`;
}
const trustLine = t => t.score == null ? `On average, a clear AI label changed trust by ${signed(t.average.diff)} points in our study` : `At a connection score of ${t.score}, expect about ${signed(t.change)} trust points (likely ${signed(t.lo)} to ${signed(t.hi)})`;

el("adForm").onsubmit = async ev => {
  ev.preventDefault(); const go = el("adGo"); if (go.disabled) return;
  el("adErr").textContent = "";
  const ad = { caption: el("cap").value.trim(), name: el("who").value.trim(), brand: el("br").value.trim(), checked: el("human").checked, platformAd: el("partner").checked, typed: el("typed").value.trim(), video: !!stills, said: stills ? el("said").value.trim() : "", score: el("conn").value === "" ? null : +el("conn").value };
  if (!picture && !ad.caption && !ad.typed) return el("adErr").textContent = "Add a picture, a video or a caption first.";
  if (!serverUp) { await loadEngines(); if (!serverUp) return el("adErr").textContent = "The AI server is not running. Start it, then try again."; }
  const at = {}; const t0 = Date.now(); go.disabled = true; go.textContent = "Checking";
  const draw = () => { el("adOut").innerHTML = `<div class="panel"><h3>Your ad is being checked</h3><p class="small">${engine === "local" ? "The local AI usually needs 30 to 90 seconds. The first check is slower because the model has to load." : "This usually takes under a minute."}</p><ol class="steps">${Object.entries(STEPS).map(([k, [n, what, kind]]) => { const s = at[k]; return `<li class="${s ? s.state === "done" ? "done" : "now" : "wait"}"><span class="dot">${s?.state === "done" ? "✓" : ""}</span><div><b>${n}</b><span class="kind">${kind}</span><br>${s?.state === "done" ? stepNote(k, s.data) : s ? `${what[0].toUpperCase() + what.slice(1)}${s.data?.round > 1 ? `, round ${s.data.round}` : ""}` : what[0].toUpperCase() + what.slice(1)}</div></li>`; }).join("")}</ol></div>`; };
  draw(); if (innerWidth < 820) el("adOut").scrollIntoView({ block: "start" });
  try {
    const images = (stills || (picture ? [picture] : [])).map(c => ({ type: "image/jpeg", data: c.toDataURL("image/jpeg", .85).split(",")[1] }));
    const r = await stream("api/check", { ...ad, images, engine }, o => { at[o.step] = o; draw(); });
    last = { ad, r, words: at.read.data.words, engine, seconds: Math.round((Date.now() - t0) / 1000) };
    if (ad.score) { el("score").value = ad.score; update(); }
    report();
  } catch (e) { el("adOut").innerHTML = ""; el("adErr").textContent = e.message; }
  finally { go.disabled = false; go.textContent = "Check my ad"; }
};

// Draws the label on the ad, in the emptiest corner unless the person picks a place.
const SPOTS = { tl: "Top left", tr: "Top right", bl: "Bottom left", br: "Bottom right" };
function drawLabel(c, src, text, spot, words, alone) {
  const W = c.width = src.width, H = c.height = src.height, g = c.getContext("2d"); if (!alone) g.drawImage(src, 0, 0);
  const size = Math.max(20, W * .034), pad = size * .55, max = W * .62; g.font = `650 ${size}px Bricolage, "Kohinoor Bangla", "Noto Sans Bengali", sans-serif`;
  const lines = [""]; for (const w of text.split(" ")) { const t = (lines.at(-1) + " " + w).trim(); g.measureText(t).width > max && lines.at(-1) ? lines.push(w) : lines[lines.length - 1] = t; }
  const bw = Math.max(...lines.map(l => g.measureText(l).width)) + pad * 3, bh = lines.length * size * 1.3 + pad * 1.2, m = W * .03;
  const at = s => [s[1] === "l" ? m : W - bw - m, s[0] === "t" ? m : H - bh - m];
  const hit = s => { const [x, y] = at(s); return (words || []).filter(w => !w.typed && w.x * W < x + bw && (w.x + w.w) * W > x && w.y * H < y + bh && (w.y + w.h) * H > y).length; };
  spot ||= Object.keys(SPOTS).sort((a, b) => hit(a) - hit(b))[0];
  const [x, y] = at(spot); g.fillStyle = "#FFD84A"; g.beginPath(); g.moveTo(x + pad, y); g.lineTo(x + bw, y); g.lineTo(x + bw, y + bh); g.lineTo(x + pad, y + bh); g.lineTo(x, y + bh / 2); g.fill();
  g.fillStyle = "#241B3A"; g.textBaseline = "middle"; lines.forEach((l, i) => g.fillText(l, x + pad * 2, y + pad * .6 + size * 1.3 * (i + .5))); return spot;
}
const BADGE = { fix: "Fix this", ok: "Good", todo: "Also do", info: "Note" };
function report() {
  const pic = picture;   // Keeps this report on its own picture if a new file is chosen.
  const { ad, r, words, saved } = last, fixes = r.rules.filter(x => x.result === "fix").length, order = { fix: 0, todo: 1, ok: 2, info: 3 }, f = r.fix;
  el("adOut").innerHTML = `<div class="panel stack"><div><h2>${fixes ? `${fixes} thing${fixes > 1 ? "s" : ""} to fix before you post` : "Your ad looks ready"}</h2>
    <p class="small">${saved ? `Saved example, checked on ${esc(saved)}. It is not a new check.` : `Checked by ${last.engine === "paid" ? "Claude" : "the local AI"} in ${last.seconds} seconds.`} AI can make mistakes. This is not legal advice.</p></div>
    <div>${[...r.rules].sort((a, b) => order[a.result] - order[b.result]).map(x => `<div class="rule"><span class="badge b-${x.result}">${BADGE[x.result]}</span><div><b>${esc(x.name)}</b><span class="kind">${esc(x.status)}</span><p>${esc(x.why || x.rule)}</p>${x.fix ? `<p><b>What to do:</b> ${esc(x.fix)}</p>` : ""}${x.source ? `<a class="small" href="${esc(x.source)}" target="_blank" rel="noopener">Read the rule</a>` : ""}</div></div>`).join("")}</div>
    <div class="verdict"><strong>What it means for trust</strong>${trustLine(r.trust)}.${r.trust.state === "down" ? " These followers feel close to her, so explain the label with care. Do not hide it." : ""} We found no clear effect on sales.</div></div>
    <div class="panel stack" style="margin-top:20px"><h2>Your corrected ad</h2>
    ${r.verdict.ok ? "" : `<p class="err">The Critic is still not happy: ${esc(r.verdict.problems.join("; "))}. Edit the text before you use it.</p>`}
    ${pic ? `<div class="pair"><figure><figcaption>Before</figcaption><img id="was" alt="Original ad"></figure><figure><figcaption>After</figcaption><canvas id="fixed" role="img" aria-label="Ad with the new label"></canvas></figure></div>
    <div class="row noprint"><div class="field"><label for="lab">Label</label><select id="lab" class="pick">${[f.short_label, f.explained_label, f.label_bn].map(t => `<option>${esc(t)}</option>`).join("")}</select></div>
    <div class="field"><label for="spot">Place</label><select id="spot" class="pick">${Object.entries(SPOTS).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></div></div>` : `<p><b>Label:</b> ${esc(f.short_label)}<br><b>Longer label:</b> ${esc(f.explained_label)}<br><b>Bangla label:</b> ${esc(f.label_bn)}</p>`}
    ${[["Caption", f.caption_en, "en"], ["Bangla caption", f.caption_bn, "bn"]].map(([t, v, l]) => `<div class="copy"><b>${t}</b><p lang="${l}">${esc(v)}</p><button class="link noprint" data-copy="${esc(v)}">Copy</button></div>`).join("")}
    ${r.found.spoken?.length ? `<div class="verdict warn"><strong>Record this part again</strong>She says “${r.found.spoken.map(esc).join("”, “")}”. A new caption cannot fix the sound. Say what the product does instead.</div>` : ""}
    <p><b>What changed:</b> ${esc(f.why)}</p><p class="small">Ask a Bangla speaker to read the Bangla text before you post it. We do not yet know if the short or the longer label works better. Our survey will test that.</p>
    ${ad.video ? `<p class="small">The label is a see-through picture in the same shape as your video. Add it on top in your video app, for the whole video.</p>` : ""}
    <div class="row noprint">${pic ? `<button class="btn" id="save">${ad.video ? "Download the label" : "Download the fixed picture"}</button>` : ""}<button class="btn quiet" id="pdf">Save report as PDF</button></div><p class="err" id="saveErr" role="alert"></p></div>`;
  if (pic) {
    el("was").src = pic.toDataURL("image/jpeg", .9);
    el("spot").value = drawLabel(el("fixed"), pic, el("lab").value, "", words || EXAMPLE?.words);
    el("lab").onchange = el("spot").onchange = () => drawLabel(el("fixed"), pic, el("lab").value, el("spot").value);
    const out = () => { if (!ad.video) return el("fixed"); const c = document.createElement("canvas"); drawLabel(c, pic, el("lab").value, el("spot").value, words, true); return c; };
    el("save").onclick = () => out().toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = ad.video ? "ai-label.png" : "labelled-ad.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, "image/png");
  }
  el("pdf").onclick = () => print();
  el("adOut").querySelectorAll("[data-copy]").forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Copied"; } catch { b.textContent = "Select the text to copy it"; } setTimeout(() => b.textContent = "Copy", 2000); });
}
el("adOut").innerHTML = `<div class="empty"><h3 style="color:var(--ink)">What you will get</h3><ul><li>Each problem, with the platform rule behind it</li><li>A new label and caption, in English and Bangla</li><li>Your picture with the label added, or a label to put on your video</li><li>How the label may affect trust, from our 600-person study</li></ul><p>Your ad stays on this computer with the local AI. We never store it.</p></div>`;

/* Ask TRUSTLAB */
const talk = [];
el("chips").innerHTML = ["Does the label increase sales?", "My followers score 5.5. What should I do?", "What does Instagram want?", "Can we target by age or gender?"].map(t => `<button type="button">${t}</button>`).join("");
el("chips").onclick = e => { if (e.target.tagName === "BUTTON") { el("askText").value = e.target.textContent; el("askForm").requestSubmit(); } };
el("askForm").onsubmit = async ev => {
  ev.preventDefault(); const q = el("askText").value.trim(), go = el("askGo"); if (!q || go.disabled) return;
  const box = el("talk"), add = h => { const d = document.createElement("div"); d.innerHTML = h; box.append(d); return d; };
  talk.push({ role: "user", text: q }); add(`<div class="me">${esc(q)}</div>`); const wait = add(`<p class="small">Thinking. The local AI can take up to a minute.</p>`);
  el("askText").value = ""; go.disabled = true;
  try {
    const a = await stream("api/chat", { messages: talk.slice(-5), engine }, () => { wait.innerHTML = `<p class="small">Using our study's calculator.</p>`; });
    talk.push({ role: "assistant", text: a.answer });
    wait.innerHTML = `<p>${esc(a.answer)}</p>${a.sources.length || a.used ? `<details class="small"><summary>Where this comes from</summary><ul>${a.used ? `<li>Calculated with our ${a.used.tool === "trust_effect" ? "trust model" : "break-even formula"}</li>` : ""}${a.sources.map(s => `<li>${esc(s.text)}${s.link ? ` <a href="${esc(s.link)}" target="_blank" rel="noopener">Source</a>` : ""}</li>`).join("")}</ul></details>` : ""}`;
  } catch (e) { talk.pop(); wait.innerHTML = `<p class="err">${esc(e.message)}</p>`; el("askText").value = q; }
  finally { go.disabled = false; el("askText").focus(); }
};
loadEngines();
