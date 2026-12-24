const R = RESULTS;
const fmt = n => Math.round(n).toLocaleString("en-US");
const taka = n => (n < 0 ? "−৳" : "৳") + fmt(Math.abs(n));
const signed = n => (n >= 0.005 ? "+" : n <= -0.005 ? "−" : "") + Math.abs(n).toFixed(2);

// Expected change in trust caused by the label at connection score x.
// `asked` adds the extra uncertainty from surveying only some followers.
function effect(x, asked = Infinity) {
  const e = R.b + R.bx * x;
  const se = Math.sqrt(R.v + 2 * x * R.c + x * x * R.vx + (R.bx * R.sd) ** 2 / asked);
  return { e, se, lo: e - 1.96 * se, hi: e + 1.96 * se };
}
const state = f => f.lo > 0 ? "up" : f.hi < 0 ? "down" : "unclear";

/* Views */
function show() {
  const id = ["try", "curve", "planner", "brief"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "try";
  document.querySelectorAll(".view").forEach(v => v.hidden = v.id !== "v-" + id);
  document.querySelectorAll("nav a").forEach(a => a.hash === "#" + id ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  if (id === "brief") brief();
  scrollTo(0, 0);
}
addEventListener("hashchange", show);

/* Try it */
const body = el("tryBody");
function intro() {
  body.innerHTML = `<div class="split"><div class="stack"><h1>Your influencer is AI. Say so, and keep people's trust.</h1>
    <p style="font-size:1.15rem">Rules in several places now ask brands to label AI people in ads. TRUSTLAB shows how your audience may react and helps you plan the campaign.</p>
    <div class="row"><button class="btn" id="go">Try it as a customer</button><a class="btn quiet" href="#planner">Plan a campaign</a></div>
    <div id="qrBox" class="row" hidden><div id="qr"></div><p class="small" style="max-width:20ch">Scan to try it on your phone</p></div></div>
    <div><div id="demoPost">${post("short")}</div><div class="seg" role="group" aria-label="Change the label">
    ${[["none", "No label"], ["short", "Short"], ["explained", "Explained"]].map(([k, t]) => `<button data-k="${k}" aria-pressed="${k === "short"}">${t}</button>`).join("")}</div></div></div>`;
  body.querySelectorAll(".seg button").forEach(b => b.onclick = () => {
    el("demoPost").innerHTML = post(b.dataset.k);
    body.querySelectorAll(".seg button").forEach(x => x.setAttribute("aria-pressed", x === b));
  });
  el("go").onclick = meet;
  if (location.protocol === "https:") {
    const q = qrcode(0, "M"); q.addData(location.href.split("#")[0]); q.make();
    el("qr").innerHTML = q.createSvgTag({ scalable: true }); el("qrBox").hidden = false;
  }
}
function step(html) { body.innerHTML = html; scrollTo(0, 0); const h = body.querySelector("h2"); h.tabIndex = -1; h.focus({ preventScroll: true }); }
function meet() {
  step(`<div class="split"><form class="stack" novalidate><h2>Meet MIRA</h2><p>She is an AI-generated influencer. Read her posts, then answer two questions.</p>
    ${question("a", "Her content makes me feel comfortable, almost as if I were with a friend.")}
    ${question("b", "When she expresses an emotion or opinion, I can usually understand what is behind it.")}
    <p class="err" role="alert"></p><button class="btn">See her ad</button></form>${PROFILE}</div>`);
  body.querySelector("form").onsubmit = ev => {
    ev.preventDefault(); const a = answers(ev.target, ["a", "b"]);
    if (!a) return body.querySelector(".err").textContent = "Choose a number for both questions.";
    ad((a.a + a.b) / 2);
  };
}
function ad(score) {
  const kind = Math.random() < .5 ? "short" : "explained";
  step(`<div class="split"><form class="stack" novalidate><h2>Now her ad</h2><p>Look at the post and its label.</p>${question("t", "I trust NOVA.")}
    <p class="err" role="alert"></p><button class="btn">See my result</button></form>${post(kind)}</div>`);
  body.querySelector("form").onsubmit = ev => {
    ev.preventDefault(); const a = answers(ev.target, ["t"]);
    if (!a) return body.querySelector(".err").textContent = "Choose a number first.";
    result(score, a.t, kind);
  };
}
function result(score, trust, kind) {
  const f = effect(score), s = state(f), outside = score < R.x_lo || score > R.x_hi;
  const line = { up: "people with a score like yours trusted the brand more when they saw an AI label", down: "people with a score like yours trusted the brand less when they saw an AI label", unclear: "the label made no clear difference for people with a score like yours" }[s];
  step(`<div class="split"><div class="stack"><h2>Your connection score is ${score.toFixed(1)} out of 7</h2>
    <div class="verdict ${s === "down" ? "warn" : ""}"><strong>${s === "unclear" ? "No clear change in trust" : `About ${signed(f.e)} trust points`}</strong>In the study, ${line}.${outside ? " Few people scored this " + (score < 4 ? "low" : "high") + ", so this is a rough guess." : ""}</div>
    <p>You saw the ${kind === "short" ? "short" : "explained"} label and rated your trust ${trust} out of 7. Another visitor may see the ${kind === "short" ? "explained" : "short"} label. Our own survey tests which one works better.</p>
    <p class="small">Your answers were not saved or sent anywhere.</p>
    <div class="row"><a class="btn" href="#curve">See the full curve</a><button class="btn quiet" id="again">Start again</button></div></div>
    <div>${post(kind === "short" ? "explained" : "short")}<p class="small" style="margin-top:10px">The other label</p></div></div>`);
  el("again").onclick = intro;
}

/* Trust curve */
let narrow = innerWidth < 700, W = narrow ? 420 : 860;
const H = 400, M = { l: 54, r: 20, t: 34, b: 52 };
const X = v => M.l + (v - 2.4) / 3.7 * (W - M.l - M.r), Y = v => M.t + (1.3 - v) / 2.6 * (H - M.t - M.b);
function curve() {
  const g = []; for (let x = R.x_lo; x <= R.x_hi + 1e-9; x += .05) g.push([x, effect(x)]);
  const path = k => g.map(([x, f], i) => (i ? "L" : "M") + X(x).toFixed(1) + " " + Y(f[k]).toFixed(1)).join("");
  const band = path("hi") + g.slice().reverse().map(([x, f]) => "L" + X(x).toFixed(1) + " " + Y(f.lo).toFixed(1)).join("") + "Z";
  el("chart").innerHTML = `<svg class="chart" id="csvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Line falling from plus 0.8 trust points at low connection to minus 0.5 at high connection, crossing zero at ${R.cross}">
    <rect x="${X(R.x_lo)}" y="${M.t}" width="${X(R.help_max) - X(R.x_lo)}" height="${H - M.t - M.b}" fill="#F3F0FE"/>
    <rect x="${X(R.hurt_min)}" y="${M.t}" width="${X(R.x_hi) - X(R.hurt_min)}" height="${H - M.t - M.b}" fill="#FDF1EB"/>
    <text class="strong" x="${X(R.x_lo) + 10}" y="${M.t + 22}">Label helps trust</text><text class="strong" x="${X(R.hurt_min) + 10}" y="${M.t + 22}">${narrow ? "May hurt" : "Label may hurt"}</text>
    ${[-1, -.5, 0, .5, 1].map(v => `<line x1="${M.l}" x2="${W - M.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v ? "#E4E1F0" : "#5D5474"}" ${v ? "" : 'stroke-dasharray="5 4"'}/><text x="${M.l - 10}" y="${Y(v) + 4}" text-anchor="end">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}</text>`).join("")}
    ${[3, 4, 5, 6].map(v => `<text x="${X(v)}" y="${H - M.b + 22}" text-anchor="middle">${v}</text>`).join("")}
    <text x="${M.l}" y="18">Change in trust (points)</text><text x="${W - M.r}" y="${H - 8}" text-anchor="end">Connection score (1 to 7)</text>
    <path d="${band}" fill="#6B4DE6" opacity=".16"/><path d="${path("e")}" fill="none" stroke="#6B4DE6" stroke-width="3"/>
    ${R.bins.map(b => `<g><line x1="${X(b.x)}" x2="${X(b.x)}" y1="${Y(b.lo)}" y2="${Y(b.hi)}" stroke="#8A84A0" stroke-width="1.5"/><circle cx="${X(b.x)}" cy="${Y(b.diff)}" r="5.5" fill="#241B3A" stroke="#fff" stroke-width="2"/></g>`).join("")}
    <g id="cur"><line y1="${M.t}" y2="${H - M.b}" stroke="#241B3A" stroke-width="1.5"/><circle r="8" fill="#FFD84A" stroke="#241B3A" stroke-width="2"/></g></svg>
    <p class="small">Line: our model, with its 95% range shaded. Dots: actual groups of people, with their 95% ranges.</p>`;
  el("binTable").innerHTML = `<table><thead><tr><th>Average connection</th><th>People</th><th>Change in trust</th><th>95% range</th></tr></thead><tbody>${R.bins.map(b => `<tr><td>${b.x.toFixed(2)}</td><td>${b.n}</td><td>${signed(b.diff)}</td><td>${signed(b.lo)} to ${signed(b.hi)}</td></tr>`).join("")}</tbody></table>`;
  el("meaning").textContent = `Up to a score of ${R.help_max} (${Math.round(R.share_help * 100)}% of people), the label clearly raised trust. From ${R.hurt_min} up, our model shows trust falling. That group had only ${R.n_hurt} people, so treat it as a warning.`;
  const move = x => {
    const f = effect(x), s = state(f), c = el("cur");
    c.children[0].setAttribute("x1", X(x)); c.children[0].setAttribute("x2", X(x)); c.children[1].setAttribute("cx", X(x)); c.children[1].setAttribute("cy", Y(f.e));
    el("cxOut").textContent = x.toFixed(1); el("cx").value = x;
    el("curveRead").innerHTML = `<b>${{ up: "The label helps here.", down: "The label may hurt here.", unclear: "No clear effect here." }[s]}</b> Expected change: ${signed(f.e)} points, likely between ${signed(f.lo)} and ${signed(f.hi)}.`;
  };
  el("cx").oninput = e => move(+e.target.value);
  const svg = el("csvg"), at = e => { const r = svg.getBoundingClientRect(), v = 2.4 + ((e.clientX - r.left) / r.width * W - M.l) / (W - M.l - M.r) * 3.7; move(Math.round(Math.min(6, Math.max(2.5, v)) * 10) / 10); };
  svg.onpointermove = at; svg.onpointerdown = at; move(3.5);
}

/* Campaign planner */
function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function simulate(p, f, runs = 10000) {
  const u = rng(4115), z = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  const out = new Float64Array(runs);
  for (let i = 0; i < runs; i++) {
    const trust = f.e + f.se * z();
    const rate = Math.min(1, Math.max(0, (p.rlo + (p.rhi - p.rlo) * u()) / 100 * (1 + p.pass / 100 * trust)));
    const sales = Math.min(p.reach, Math.max(0, Math.round(p.reach * rate + Math.sqrt(p.reach * rate * (1 - rate)) * z())));
    out[i] = sales * p.margin - p.budget;
  }
  return out.sort();
}
let plan = null;
function readPlan() {
  const p = {}; for (const k of ["score", "asked", "budget", "margin", "reach", "rlo", "rhi", "pass"]) p[k] = el(k).value === "" ? NaN : +el(k).value;
  const bad = Object.values(p).some(v => !Number.isFinite(v) || v < 0) ? "Fill in every box with a number of 0 or more."
    : p.asked < 1 || p.margin <= 0 || p.reach < 1 ? "Followers asked, profit per sale and people reached must be above 0."
    : p.rhi > 100 || p.rlo > p.rhi ? "The lowest buying rate must not be above the highest, and neither can pass 100%." : "";
  return { p, bad };
}
function advice(p) {
  const f = effect(p.score, p.asked), s = state(f), outside = p.score < R.x_lo || p.score > R.x_hi;
  return { f, s, outside, ...{
    up: { head: "Show the label. Trust will probably rise.", why: `Expect about ${signed(f.e)} trust points (likely ${signed(f.lo)} to ${signed(f.hi)}).`, next: "Use the short label first, and test it against an explained one." },
    unclear: { head: "Show the label. Expect little change.", why: `The effect could go either way (${signed(f.lo)} to ${signed(f.hi)} trust points).`, next: "Test a short label against an explained one before spending the full budget." },
    down: { head: "Show the label, but explain it with care.", why: `These followers feel close to the influencer. Trust may fall by about ${Math.abs(f.e).toFixed(2)} points (likely ${signed(f.lo)} to ${signed(f.hi)}).`, next: "Tell loyal followers first, say who checks the content, and run a small test." } }[s] };
}
function update() {
  el("scoreOut").textContent = (+el("score").value).toFixed(1);
  const { p, bad } = readPlan(); el("planErr").textContent = bad; el("planOut").hidden = !!bad;
  if (bad) { plan = null; return; }
  const a = advice(p), sim = simulate(p, a.f), n = sim.length;
  const win = sim.filter(v => v >= 0).length / n, need = Math.ceil(p.budget / p.margin);
  plan = { p, a, win, need, p10: sim[Math.floor(n * .1)], p50: sim[n / 2], p90: sim[Math.floor(n * .9)] };
  el("verdict").className = "verdict" + (a.s === "down" ? " warn" : "");
  el("verdict").innerHTML = `<strong>${a.head}</strong>${a.why}${a.outside ? " Very few people in the study scored this " + (p.score < 4 ? "low" : "high") + ", so this is a rough guess." : ""}<br>${a.next}`;
  el("money").innerHTML = [["Sales needed to cover the cost", fmt(need)], ["Buying rate needed", need > p.reach ? "Not possible" : (need / p.reach * 100).toFixed(2) + "%"], ["Chance of covering the cost", chance(win)], ["Middle result", taka(plan.p50)]].map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join("");
  hist(sim); el("histNote").textContent = `10,000 simulated campaigns. Eight in ten land between ${taka(plan.p10)} and ${taka(plan.p90)}. This only shows what your own numbers imply. It is not a sales forecast.`;
}
const chance = w => w > .99 ? "Over 99%" : w < .01 ? "Under 1%" : Math.round(w * 100) + "%";
function hist(sim) {
  const lo = Math.min(sim[50], 0), hi = Math.max(sim[sim.length - 50], 0), k = 32, w = (hi - lo) / k || 1, c = Array(k).fill(0);
  // Put a bin edge exactly on zero so no bar mixes profit and loss.
  const shift = Math.floor(-lo / w), start = -shift * w;
  sim.forEach(v => { const i = Math.floor((v - start) / w); if (i >= 0 && i < k) c[i]++; });
  const m = Math.max(...c), HW = narrow ? 380 : 600, bw = HW / k, z = shift * bw;
  el("hist").innerHTML = `<svg class="chart" viewBox="0 0 ${HW} 190" role="img" aria-label="Spread of simulated profit. ${chance(sim.filter(v => v >= 0).length / sim.length)} of campaigns cover the cost.">
    ${c.map((v, i) => v ? `<rect x="${i * bw + 1}" y="${150 - v / m * 118}" width="${bw - 2}" height="${v / m * 118}" rx="2" fill="${i < shift ? "#E0601F" : "#6B4DE6"}"><title>${taka(start + i * w)} to ${taka(start + (i + 1) * w)}: ${(v / sim.length * 100).toFixed(1)}%</title></rect>` : "").join("")}
    <line x1="${z}" x2="${z}" y1="22" y2="156" stroke="#241B3A" stroke-width="2"/>
    <text class="strong" x="${Math.min(HW - 70, Math.max(80, z))}" y="14" text-anchor="middle">Cost covered here</text>
    <text x="0" y="176">${start < 0 ? "Loss " + taka(-start) : taka(0)}</text><text x="${HW}" y="176" text-anchor="end">${start + k * w > 0 ? "Profit " + taka(start + k * w) : taka(0)}</text></svg>`;
}

/* Brief */
function brief() {
  if (!plan) { el("sheet").innerHTML = `<p>The campaign plan has a missing or wrong number. <a href="#planner">Fix the plan</a>, then come back.</p>`; return; }
  const { p, a, win, need } = plan;
  el("sheet").innerHTML = `<h2 id="bTitle"></h2><p style="margin-top:8px">How to label our AI influencer</p><dl>
    <dt>Decision</dt><dd><b>${a.head}</b></dd>
    <dt>Label to use</dt><dd>${a.s === "down" ? "“[Name] is AI-generated. The [brand] team checks everything she says.” Use this only if it is true. This wording is our suggestion and has not been tested yet." : "“AI-generated influencer”"} Place it on the image, not only in the caption.</dd>
    <dt>Effect on trust</dt><dd>${a.why} Based on a connection score of ${p.score.toFixed(1)} from ${fmt(p.asked)} followers.${a.outside ? " This score is outside the range most people had in the study, so treat it as a rough guess." : ""}</dd>
    <dt>Money</dt><dd>The campaign costs ${taka(p.budget)} and needs ${fmt(need)} sales to pay for itself. With our assumed buying rate of ${p.rlo}% to ${p.rhi}%, the chance of that is ${chance(win).toLowerCase()}. ${p.pass ? `We assume each extra trust point adds ${p.pass}% sales. That is a guess.` : "We assume the label does not change sales."}</dd>
    <dt>Main risk</dt><dd>Followers who feel very close to the influencer may trust the brand less after seeing the label. That group was small in the study (${R.n_hurt} people).</dd>
    <dt>Next step</dt><dd>${a.next} Track real purchases, not only opinions.</dd>
    <dt>Rules to check</dt><dd><a href="https://www.kelleydrye.com/viewpoints/blogs/ad-law-access/ny-synthetic-performer-law-goes-into-effect.md">New York</a> requires a clear notice when ads use synthetic performers (since June 2026). <a href="https://www.reedsmith.com/our-insights/blogs/viewpoints/102nbz0/transparency-obligations-for-ai-generated-content-the-code-of-practice-adequacy/">EU</a> rules on labelling deepfakes apply since August 2026. <a href="https://www.ascionline.in/wp-content/uploads/2026/05/asci-ai-labelling-guidelines.pdf">India</a> has draft ad guidelines that name virtual influencers. We found no such ad rule for Bangladesh. This is not legal advice.</dd>
    <dt>Evidence</dt><dd>Randomised experiment with ${R.n} adults in Saudi Arabia (<a href="https://doi.org/10.17632/ks69yfk5by.1">Elshanhaby et al., 2026</a>). On average, the label changed trust by ${signed(R.trust.diff)} points (${signed(R.trust.lo)} to ${signed(R.trust.hi)}). It did not clearly change purchase intention (${signed(R.intent.lo)} to ${signed(R.intent.hi)}).</dd></dl>`;
  title();
}
const title = () => { const t = el("bTitle"); if (t) t.textContent = el("bname").value.trim() || "Campaign brief"; };
el("bname").oninput = title; el("print").onclick = () => print();
el("plan").oninput = update; el("plan").onsubmit = e => e.preventDefault();

addEventListener("resize", () => { const n = innerWidth < 700; if (n !== narrow) { narrow = n; W = n ? 420 : 860; curve(); update(); } });
intro(); curve(); update(); show();
